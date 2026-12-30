# ZigXNG

![ZigXNG: One ranking from many search engines](docs/assets/zigxng-readme-en.png)

[日本語](README.ja.md) · [Website](https://iiinno.github.io/zigxng/en/) · [Film (31 seconds)](https://iiinno.github.io/zigxng/film/film-en.mp4)

ZigXNG is a metasearch command for people and AI agents who look things up from a terminal. It asks the search engines that suit your question, merges their answers into one ranking, and tells you which engines did not answer. It is one Linux program written in Zig. It needs no server, no account and no API key.

> ZigXNG finds the pages. [Zrawl](https://github.com/iiinno/zrawl) reads them.

- **It puts the primary source first.** A technical question is also asked for the official documentation, and the sites of agencies, standards and projects count for more.
- **It does not hide failures.** An engine that refused or timed out is listed with a typed reason, such as `blocked` or `timeout`. A failure never looks like zero results.
- **It does not wait for the slowest engine.** Once enough results are in, the rest are stopped.
- **It takes care of your address.** Requests are spaced out, also between processes, and an engine that refuses is left alone for a while.

## Results

ZigXNG v0.1.0 and RustXNG 1.6.1 were asked the same questions on 2026-12-28. None of them played a part in tuning ZigXNG. "full+5" is the `full` profile with five search engines turned back on that it had in version 1.0.0.

| | ZigXNG | RustXNG full+5 | RustXNG full |
|---|---|---|---|
| The right page is first (120 questions) | **98** | 66 | 48 |
| The right page is in the top 5 (120 questions) | **109** | 93 | 61 |
| The right page is in the top 5 (58 questions written as Japanese sentences) | 1 | **14** | 0 |
| Median answer time | **0.70 s** | 0.88 s | 0.88 s |
| 95th percentile | **0.90 s** | 2.20 s | 2.42 s |
| Peak memory | 51 MiB | 96 MiB | **42 MiB** |
| Median excerpt length | 141 characters | **299 characters** | 154 characters |

The answer times and excerpts are from the 120 questions. ZigXNG does poorly on whole Japanese sentences such as "I want to split a large Rust project into several libraries". Give it the product name and the key words instead. The method, the other numbers and the limits of the comparison are in [docs/BENCHMARK.md](docs/BENCHMARK.md) (Japanese).

## Quick start

Download the archive for your system from the [releases page](https://github.com/iiinno/zigxng/releases/latest).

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

On Windows, unpack the zip and keep `zigxng.exe` and `libcurl-impersonate.dll` in the same folder. `SHA256SUMS` on the releases page holds the checksums.

The programs are not signed. If macOS refuses to open one that you downloaded with a browser, run `xattr -d com.apple.quarantine zigxng`. Windows may ask before the first run.

### Build from source

On Linux x86_64 or arm64 (aarch64) you need:

- Zig 0.17.1, as `zig` in your `PATH`
- `git`, `curl`, `cmake`, `make`, `cc`, `ninja`, `perl`, `patch`, `unzip`, `bzip2`, `openssl`, `flock`, `nm` and `objcopy`

```sh
./scripts/fetch-zig-deps.sh --build-no-idn2
zig build -Doptimize=ReleaseFast
./zig-out/bin/zigxng search "sqlite wal checkpoint" --text
```

The first command builds the pinned C libraries into `~/.cache/zrawl-zig-deps`, which Zrawl uses too. A release binary runs on glibc 2.17 or later. SQLite is compiled in.

On macOS and Windows, `./scripts/fetch-zig-deps.sh` and `zig build -Doptimize=ReleaseFast` are enough. They need Zig 0.17.1, `git`, `curl` and `openssl`, plus the Xcode command line tools on macOS and Git Bash on Windows.

## Examples

```sh
zigxng search "sqlite wal checkpoint"                          # JSON
zigxng search "sqlite wal checkpoint" --text                   # for reading
zigxng search "tokio runtime" --include-domains tokio.rs,docs.rs
zigxng search "bank of japan policy rate" --freshness week

# Search, then read the pages
zigxng search "sqlite wal checkpoint" --max-results 4 --urls-only \
  | zrawl auto --stdin --public-only --query "checkpoint"

zigxng serve --port 29484      # GET /search?q=...&format=json on 127.0.0.1
zigxng mcp                     # tools for AI agents, over standard input and output
zigxng check-engines           # try every engine once
```

The exit code is 0 when there are results, 1 when there are none and 2 for wrong arguments.

## How a search works

1. **Choose.** The language and the words of the query decide which engines are asked. Every search starts with Yahoo! JAPAN, which has a broad index for English too. Brave, Wikipedia, MDN, Zenn, arXiv, OpenAlex and others join when they suit the question. A long English query is also asked in fewer words when Brave cannot be asked.
2. **Ask at the same time.** Engines that are still silent 250 ms after a good answer are stopped, but not before 900 ms have passed. If too few results came back, or no engine that searches the whole web answered, Startpage, DuckDuckGo and others are asked next.
3. **Merge.** The rankings are fused with weighted reciprocal rank fusion. A page that several engines found rises. At most two pages of one site are kept.

ZigXNG knows 23 engines. Google, Bing, Mojeek, Marginalia and Hacker News are asked only when you name them with `--engines`. The full tables are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), in Japanese.

## Options

| Option | Effect |
|---|---|
| `--format json\|jsonl\|urls\|text` | Output format. `--json`, `--jsonl`, `--urls-only` and `--text` also work |
| `--max-results N` | How many results to return. The default is 10 |
| `--max-per-domain N` | How many results of one site to keep. The default is 2, and 0 means no limit |
| `--max-chars N` | Limit the total length of the snippets |
| `--freshness day\|week\|month\|year` | Only recent pages. An engine that cannot filter by date is not asked |
| `--include-domains`, `--exclude-domains` | Comma-separated sites to keep or drop |
| `--engines LIST` | Ask these engines and wait for all of them |
| `--lang CODE` | Language of the query, when it is not clear from the text |
| `--no-second-query` | Ask Yahoo! JAPAN only once. Without it, a technical question is also asked with `documentation` added, and a long one in fewer words |
| `--no-cache` | Do not read the 10-minute cache |
| `--timeout-ms N`, `--proxy URL`, `--state-dir PATH` | Limit per engine, proxy, and where the state is kept |
| `--explain` | Add the category and the engines that answered |

`zigxng serve` answers in the form of SearXNG and RustXNG, so programs written for them can use it by changing the address. If every engine failed, it answers HTTP 503 instead of an empty list.

## Known limits

- **Platform.** The measurements above come from Linux. macOS and Windows run the same tests, but we have not measured them.
- **It reads the result pages of search engines.** They can change their pages or refuse you at any time. In our tests Yahoo! JAPAN refused after roughly 70 to 90 requests in six or seven minutes, and Brave after about 25 in five. ZigXNG asks once more as another browser, then uses the other engines and tells you so. Check the terms of each engine before you rely on it.
- **Snippets are short.** ZigXNG passes on what the engines show, usually about 100 characters. Use Zrawl to read the page.
- **It leans toward Japanese and English.** Other languages work, but we have not tuned or measured them.

[SECURITY.md](SECURITY.md) describes what ZigXNG protects and how to report a vulnerability.

## Documents

[docs/README.md](docs/README.md) lists the design documents, in Japanese. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to build, test and propose a change.

## License

[BSD 3-Clause](LICENSE). The binary contains no GPL, LGPL or AGPL code. [NOTICE](NOTICE) lists the libraries it links.

ZigXNG is not affiliated with SearXNG, RustXNG, or any of the search engines.
