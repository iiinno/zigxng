# ZigXNG

![ZigXNG: One ranking from many search engines](docs/assets/zigxng-readme-en.png)

[日本語](README.ja.md) · [Website](https://iiinno.github.io/zigxng/en/) · [Film (31 seconds)](https://iiinno.github.io/zigxng/film/film-en.mp4)

ZigXNG is a metasearch command for terminal users and AI agents. It queries the search engines that fit your prompt in parallel, merges their results into one ranking, and reports any engine that failed to respond. It is a single Zig binary for Linux, macOS, and Windows, requiring no daemon, account, or API key.

> ZigXNG finds the pages. [Zrawl](https://github.com/iiinno/zrawl) reads them.

- Puts primary sources first. For technical queries, ZigXNG also searches for official documentation and boosts government agencies, standards bodies, and project sites.
- Never hides failures. Refused or timed-out engines are returned with typed reasons such as `blocked` or `timeout`, so failures never masquerade as zero results.
- Never waits on the slowest engine. Once enough results arrive, remaining requests are canceled.
- Protects your IP and rate limits. Requests are paced per engine, even across separate processes, and any engine that pushes back enters a cooldown.

## Results

On 2026-12-28, ZigXNG v0.1.0 and RustXNG 1.6.1 were evaluated on the same query set, none of which was used to tune ZigXNG. "full+5" restores five search engines from the 1.0.0 `full` profile to the current `full` profile.

| | ZigXNG | RustXNG full+5 | RustXNG full |
|---|---|---|---|
| Correct page ranked #1 (120 queries) | **98** | 66 | 48 |
| Correct page in top 5 (120 queries) | **109** | 93 | 61 |
| Correct page in top 5 (58 Japanese sentence queries) | 1 | **14** | 0 |
| Median latency | **0.70 s** | 0.88 s | 0.88 s |
| 95th percentile latency | **0.90 s** | 2.20 s | 2.42 s |
| Peak memory | 51 MiB | 96 MiB | **42 MiB** |
| Median excerpt length | 141 characters | **299 characters** | 154 characters |

Latency and excerpt length are measured across the 120 queries. ZigXNG struggles with full-sentence Japanese queries such as "I want to split a large Rust project into several libraries"; pass the product name and key terms instead. Methodology, additional metrics, and comparison limits are in [docs/BENCHMARK.md](docs/BENCHMARK.md) (Japanese).

## Quick start

Download the archive for your platform from the [releases page](https://github.com/iiinno/zigxng/releases/latest).

| System | Archive |
|---|---|
| Linux x86_64, glibc 2.17 or later | `zigxng-v0.1.1-linux-x86_64.tar.gz` |
| macOS 13 or later, Apple silicon | `zigxng-v0.1.1-macos-arm64.tar.gz` |
| macOS 13 or later, Intel | `zigxng-v0.1.1-macos-x86_64.tar.gz` |
| Windows 10 or later, x86_64 | `zigxng-v0.1.1-windows-x86_64.zip` |

On Linux and macOS:

```sh
tar xzf zigxng-v0.1.1-linux-x86_64.tar.gz
./zigxng-v0.1.1-linux-x86_64/zigxng search "sqlite wal checkpoint" --text
```

On Windows, extract the zip and keep `zigxng.exe` and `libcurl-impersonate.dll` in the same folder. Checksums are in `SHA256SUMS` on the releases page.

The binaries are unsigned. If macOS blocks a binary downloaded via browser, run `xattr -d com.apple.quarantine zigxng`. Windows may prompt for confirmation on first run.

### Build from source

On Linux x86_64 or arm64 (aarch64), you need:

- Zig 0.17.1 (`zig` in your `PATH`)
- `git`, `curl`, `cmake`, `make`, `cc`, `ninja`, `perl`, `patch`, `unzip`, `bzip2`, `openssl`, `flock`, `nm`, and `objcopy`

```sh
./scripts/fetch-zig-deps.sh --build-no-idn2
zig build -Doptimize=ReleaseFast
./zig-out/bin/zigxng search "sqlite wal checkpoint" --text
```

The first command builds pinned C libraries into `~/.cache/zrawl-zig-deps` (shared with Zrawl). Release binaries run on glibc 2.17 or later with SQLite compiled in.

On macOS and Windows, `./scripts/fetch-zig-deps.sh` and `zig build -Doptimize=ReleaseFast` are enough. They require Zig 0.17.1, `git`, `curl`, and `openssl`, plus Xcode Command Line Tools on macOS and Git Bash on Windows.

## Examples

```sh
zigxng search "sqlite wal checkpoint"                          # JSON
zigxng search "sqlite wal checkpoint" --text                   # readable output
zigxng search "tokio runtime" --include-domains tokio.rs,docs.rs
zigxng search "bank of japan policy rate" --freshness week

# Search, then read the pages
zigxng search "sqlite wal checkpoint" --max-results 4 --urls-only \
  | zrawl auto --stdin --public-only --query "checkpoint"

zigxng serve --port 29484      # GET /search?q=...&format=json on 127.0.0.1
zigxng mcp                     # tools for AI agents over stdio
zigxng check-engines           # test every engine once
```

Exit codes are 0 when results are found, 1 when none are returned, and 2 for invalid arguments.

## How a search works

1. ZigXNG selects engines based on the query's language and terms. Every search starts with Yahoo! JAPAN, which also maintains a broad English index. Brave, Wikipedia, MDN, Zenn, arXiv, OpenAlex, and others join when relevant. When Brave is unavailable, long English queries are also retried in shortened form.
2. Selected engines are queried in parallel. Engines still silent 250 ms after enough results arrive are canceled, with a minimum wait of 900 ms from the start. If too few results return, or no general web engine responds, ZigXNG falls back to Startpage, DuckDuckGo, and others.
3. Rankings are combined using weighted reciprocal rank fusion (RRF), boosting pages found by multiple engines and capping each site at two results.

ZigXNG supports 23 engines. Google, Bing, Mojeek, Marginalia, and Hacker News are queried only when explicitly selected with `--engines`. Full engine tables are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (Japanese).

## Options

| Option | Effect |
|---|---|
| `--format json\|jsonl\|urls\|text` | Output format (`--json`, `--jsonl`, `--urls-only`, and `--text` also work) |
| `--max-results N` | Maximum number of results to return (default: 10) |
| `--max-per-domain N` | Maximum results kept per site (default: 2; 0 disables the limit) |
| `--max-chars N` | Cap total snippet length |
| `--freshness day\|week\|month\|year` | Filter to recent pages; engines without date filtering are skipped |
| `--include-domains`, `--exclude-domains` | Comma-separated domains to keep or exclude |
| `--engines LIST` | Query only these engines and wait for all of them |
| `--lang CODE` | Explicit query language when ambiguous from the text |
| `--no-second-query` | Query Yahoo! JAPAN once only (by default, technical queries also add `documentation`, and long queries retry in shortened form) |
| `--no-cache` | Bypass the 10-minute cache |
| `--timeout-ms N`, `--proxy URL`, `--state-dir PATH` | Per-engine timeout, proxy URL, and state directory |
| `--explain` | Include detected category and responding engines |

`zigxng serve` returns SearXNG- and RustXNG-compatible JSON, so existing clients only need their endpoint URL updated. If every engine fails, it returns HTTP 503 instead of an empty list.

## Known limits

- Benchmarks above are from Linux only. macOS and Windows pass the same tests, but have not been benchmarked.
- ZigXNG parses live search result pages, which can change layout or block requests at any time. In testing, Yahoo! JAPAN blocked requests after roughly 70–90 queries in 6–7 minutes, and Brave after about 25 in 5 minutes. When blocked, ZigXNG retries once with a different browser profile, then falls back to other engines and reports the block. Review each engine's terms before relying on it.
- Snippets are short. ZigXNG forwards what engines return, typically around 100 characters. Use Zrawl to read full pages.
- Tuned for Japanese and English. Other languages work, but have not been tuned or benchmarked.

[SECURITY.md](SECURITY.md) describes ZigXNG's security model and how to report vulnerabilities.

## Documents

[docs/README.md](docs/README.md) lists the design documents (Japanese). [CONTRIBUTING.md](CONTRIBUTING.md) explains how to build, test, and submit changes.

## License

[BSD 3-Clause](LICENSE). The binary contains no GPL, LGPL, or AGPL code. Linked libraries are listed in [NOTICE](NOTICE).

ZigXNG is an independent project and is not affiliated with SearXNG, RustXNG, or any search engine.
