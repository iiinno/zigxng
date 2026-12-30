const std = @import("std");

const Deps = struct { curl: bool = false, lexbor: bool = false, sqlite: bool = false, quickjs: bool = false };

const TestStep = struct { name: []const u8, roots: []const []const u8, deps: Deps = .{} };

const test_steps = [_]TestStep{
    .{ .name = "test-core", .roots = &.{ "src/types.zig", "src/router.zig", "src/rank.zig", "src/cli.zig", "src/output.zig" } },
    .{ .name = "test-guard", .roots = &.{"src/guard.zig"}, .deps = .{ .sqlite = true } },
    .{ .name = "test-engines", .roots = &.{"src/main.zig"}, .deps = all_deps },
};

const static_curl = "libcurl-impersonate/libcurl-impersonate.a";
const curl_dll = "libcurl-impersonate/lib/libcurl-impersonate.dll";
const all_deps: Deps = .{ .curl = true, .lexbor = true, .sqlite = true, .quickjs = true };

const sqlite_flags = [_][]const u8{
    "-DSQLITE_THREADSAFE=1",
    "-DSQLITE_OMIT_LOAD_EXTENSION",
    "-DSQLITE_OMIT_DEPRECATED",
    "-DSQLITE_DEFAULT_MEMSTATUS=0",
    "-DSQLITE_DQS=0",
};

const quickjs_sources = [_][]const u8{ "quickjs.c", "dtoa.c", "libregexp.c", "libunicode.c" };
const quickjs_flags = [_][]const u8{ "-Os", "-D_GNU_SOURCE", "-funsigned-char" };

const portable_target: std.Target.Query = .{
    .cpu_arch = @import("builtin").cpu.arch,
    .os_tag = .linux,
    .abi = .gnu,
    .glibc_version = .{ .major = 2, .minor = 17, .patch = 0 },
};

fn defaultTarget(host: std.Target, optimize: std.builtin.Optimize) std.Target.Query {
    return switch (host.os.tag) {
        // The C libraries are built for the gnu ABI, not for the MSVC one that Zig picks on Windows.
        .windows => .{ .cpu_arch = .x86_64, .os_tag = .windows, .abi = .gnu },
        .linux => if (optimize == .debug) .{} else portable_target,
        .macos => if (optimize == .debug) .{} else .{ .cpu_arch = host.cpu.arch, .os_tag = .macos, .os_version_min = .{ .semver = .{ .major = 13, .minor = 0, .patch = 0 } } },
        else => .{},
    };
}

pub fn build(b: *std.Build) void {
    const optimize = b.standardOptimizeOption(.{});
    const ctx: Context = .{
        .b = b,
        .target = b.standardTargetOptions(.{ .default_target = defaultTarget(b.graph.host.result, optimize) }),
        .optimize = optimize,
        .strip = b.option(bool, "strip", "Drop symbols (default: all but Debug)") orelse (optimize != .debug),
        .deps_dir = b.option([]const u8, "deps-dir", "Prebuilt C libraries (default: ~/.cache/zrawl-zig-deps)") orelse
            b.pathJoin(&.{ b.graph.environ_map.get("HOME") orelse b.graph.environ_map.get("USERPROFILE") orelse ".", ".cache/zrawl-zig-deps" }),
    };

    const static = ctx.optimize != .debug;
    const os = ctx.target.result.os.tag;
    const exe = b.addExecutable(.{
        .name = "zigxng",
        .root_module = ctx.module("src/main.zig", all_deps),
        .use_llvm = if (static) true else null,
        // LLD cannot write the files of macOS.
        .use_lld = if (static and os != .macos) true else null,
    });
    b.installArtifact(exe);
    if (os == .windows) b.getInstallStep().dependOn(&b.addInstallBinFile(ctx.dep(curl_dll), "libcurl-impersonate.dll").step);

    const run = b.addRunArtifact(exe);
    run.addPassthruArgs();
    b.step("run", "Run zigxng").dependOn(&run.step);

    const test_all = b.step("test", "Run every test step");
    for (test_steps) |spec| {
        const step = b.step(spec.name, b.fmt("Test {s}", .{spec.name["test-".len..]}));
        for (spec.roots) |root| {
            const tests = b.addTest(.{ .name = std.fs.path.stem(root), .root_module = ctx.module(root, spec.deps) });
            step.dependOn(&b.addRunArtifact(tests).step);
        }
        test_all.dependOn(step);
    }
}

const Context = struct {
    b: *std.Build,
    target: std.Build.ResolvedTarget,
    optimize: std.builtin.Optimize,
    strip: bool,
    deps_dir: []const u8,

    fn module(ctx: Context, root: []const u8, deps: Deps) *std.Build.Module {
        const m = ctx.b.createModule(.{
            .root_source_file = ctx.b.path(root),
            .target = ctx.target,
            .optimize = ctx.optimize,
            .link_libc = true,
            .strip = ctx.strip,
        });
        if (deps.curl) ctx.linkCurl(m);
        if (deps.lexbor) m.addObjectFile(ctx.dep("lexbor/build/liblexbor_static.a"));
        if (deps.sqlite) m.addCSourceFile(.{ .file = ctx.dep("sqlite3/sqlite3.c"), .flags = &sqlite_flags });
        if (deps.quickjs) m.addCSourceFiles(.{
            .root = ctx.dep("quickjs-ng"),
            .files = &quickjs_sources,
            .flags = &quickjs_flags,
        });
        return m;
    }

    fn linkCurl(ctx: Context, m: *std.Build.Module) void {
        switch (ctx.target.result.os.tag) {
            .windows => {
                // The static library needs the C++ runtime of Visual Studio, so the DLL is shipped next to the program.
                // The tests find it through PATH.
                m.addObjectFile(ctx.dep("libcurl-impersonate/lib/libcurl-impersonate_imp.lib"));
                for ([_][]const u8{ "ws2_32", "crypt32", "advapi32", "bcrypt" }) |name| m.linkSystemLibrary(name, .{});
            },
            .macos => {
                m.addObjectFile(ctx.dep(static_curl));
                // Zig looks for the SDK by itself only when the target is exactly this machine.
                if (ctx.b.graph.host.result.os.tag == .macos) {
                    const sdk = std.mem.trim(u8, ctx.b.run(&.{ "xcrun", "--sdk", "macosx", "--show-sdk-path" }), " \n");
                    m.addSystemFrameworkPath(.{ .cwd_relative = ctx.b.pathJoin(&.{ sdk, "System/Library/Frameworks" }) });
                    m.addLibraryPath(.{ .cwd_relative = ctx.b.pathJoin(&.{ sdk, "usr/lib" }) });
                }
                for ([_][]const u8{ "Security", "CoreFoundation", "CoreServices" }) |name| m.linkFramework(name, .{});
                for ([_][]const u8{ "c++", "icucore", "iconv", "resolv" }) |name| m.linkSystemLibrary(name, .{});
            },
            // Debug links the shared library, which keeps rebuilds short.
            else => if (ctx.optimize == .debug) {
                const dir = ctx.dep("libcurl-impersonate");
                m.addLibraryPath(dir);
                m.addRPath(dir);
                m.linkSystemLibrary("curl-impersonate", .{ .use_pkg_config = .no });
            } else m.addObjectFile(ctx.dep(static_curl)),
        }
    }

    fn dep(ctx: Context, sub_path: []const u8) std.Build.LazyPath {
        return .{ .cwd_relative = ctx.b.pathJoin(&.{ ctx.deps_dir, sub_path }) };
    }
};
