# Changelog

All notable changes to ZigXNG. The reasons for them are in `docs/DECISIONS.md`.

## Unreleased

### Platforms
- ZigXNG builds and runs natively on Linux ARM64 (aarch64), such as a Raspberry Pi. Releases will include a `linux-arm64` binary for glibc 2.17 or later. Thanks to @eitaar (#3).

## 0.1.1 (2026-12-28)

### Care for the engines
- An engine that answers HTTP 429 is left alone for a while and then asked again as the same browser, with the same cookies. Before, it was asked again at once as another browser, without the cookies.
- Only a block (HTTP 403 or a challenge page) drops the cookies and changes the browser. The engine is then asked once more. If that second request gets HTTP 429, the browser is not changed again.
- Yahoo! JAPAN is asked at most 60 times in 5 minutes, instead of 10 times in 10 seconds. It had answered HTTP 429 after about 90 requests in 6 minutes, which the old limit allowed.

## 0.1.0 (2026-12-28)

The first version of ZigXNG. The measured results are in `docs/BENCHMARK.md`.

### Search
- `zigxng search` sends a query to the engines that suit it and merges their results into one ranking. It knows 23 engines, for the web, news, technical sites, papers, laws and Wikipedia.
- A technical question is asked a second time for the official documentation.
- A long English query, as AI agents write them, is judged by how many of its words a result has. Brave counts double, and when it cannot be asked, Yahoo! JAPAN is also asked in seven words.
- `--freshness`, `--include-domains` and `--exclude-domains` limit the results. An engine that cannot honour the time range is not asked.
- An engine that does not answer is listed with a typed reason, such as `blocked`, `rate_limited` or `timeout`.
- A search does not wait for slow engines once it has enough results.

### Interfaces
- Output as JSON, JSONL, URLs only or plain text.
- `zigxng serve` answers `GET /search?format=json` in the form of SearXNG and RustXNG.
- `zigxng mcp` offers the search to AI agents.
- `zigxng check-engines` tries every engine once.

### Care for the engines
- Requests are spaced out for each engine, and the spacing holds across processes.
- An engine that refuses is asked once more as another browser (Chrome, Firefox or Safari). The browser it answers is remembered. When it refuses again, it is left alone for a while. Results are cached for 10 minutes.
- Requests to one site share a connection, which is closed when the site refuses.
- Spacing varies by up to 30% above its minimum. The links of Brave and Google that hide the page are read one at a time, and where they lead is remembered for 24 hours.

### Distribution
- There are binaries for Linux x86_64 (glibc 2.17 or later), macOS 13 or later (Apple silicon and Intel) and Windows x86_64. SQLite is compiled in, and no GPL or LGPL code is linked.
