# ZigXNG

![ZigXNG: 検索先ごとに違う順位を 1 つにまとめる](docs/assets/zigxng-readme-ja.png)

[English](README.md) · [公式サイト](https://iiinno.github.io/zigxng/) · [動画（31 秒）](https://iiinno.github.io/zigxng/film/film-ja.mp4)

ZigXNG は端末で調べものをする人と AI エージェントのためのメタ検索コマンドです。質問に合う検索先へ同時に問い合わせ、結果を 1 つの順位にまとめ、応答しなかった検索先も知らせます。Zig で書いた単一の実行ファイルで、Linux・macOS・Windows で動きます。常駐サービスも登録も API キーも要りません。

> 見つけるのは ZigXNG、読むのは [Zrawl](https://github.com/iiinno/zrawl)。

- 一次資料を優先します。技術的な質問では公式文書を探す検索も同時に出し、公的機関・規格・開発元のサイトを上位に上げます。
- 失敗を隠しません。断られた検索先や時間切れの検索先は `blocked` や `timeout` などの理由を付けて返します。失敗を 0 件に見せることはありません。
- いちばん遅い検索先を待ちません。十分な結果がそろった時点で残りの検索を打ち切ります。
- 利用者の回線を守ります。検索先ごとに間隔を空け、断られたらしばらく休みます。間隔は別プロセスとも共有します。

## 測った結果

2026-12-28 に ZigXNG v0.1.0 と RustXNG 1.6.1 へ同じ質問を出して比べました。どの質問も ZigXNG の調整には使っていません。「full+5」は 1.0.0 の `full` にあった 5 つの検索先を現行の `full` に戻した構成です。

| | ZigXNG | RustXNG full+5 | RustXNG full |
|---|---|---|---|
| 正解のページが 1 位（120 問） | **98 問** | 66 問 | 48 問 |
| 正解のページが上位 5 件（120 問） | **109 問** | 93 問 | 61 問 |
| 正解のページが上位 5 件（日本語の文章で書いた 58 問） | 1 問 | **14 問** | 0 問 |
| 応答時間の中央値 | **0.70 秒** | 0.88 秒 | 0.88 秒 |
| 応答時間の 95 パーセンタイル | **0.90 秒** | 2.20 秒 | 2.42 秒 |
| メモリの最大 | 51 MiB | 96 MiB | **42 MiB** |
| 抜粋の長さの中央値 | 141 字 | **299 字** | 154 字 |

応答時間と抜粋の長さは 120 問の値です。「Rustで大きくなったプロジェクトを複数のライブラリに分けたい」のような文章形式の質問は苦手です。製品名と要点となる語を並べて渡してください。計測方法やほかの数値、比較の限界は [docs/BENCHMARK.md](docs/BENCHMARK.md) にあります。

## 使い始める

[リリースのページ](https://github.com/iiinno/zigxng/releases/latest)から、お使いの OS 向けのアーカイブをダウンロードします。

| OS | ファイル |
|---|---|
| Linux x86_64、glibc 2.17 以降 | `zigxng-v0.1.1-linux-x86_64.tar.gz` |
| macOS 13 以降、Apple シリコン | `zigxng-v0.1.1-macos-arm64.tar.gz` |
| macOS 13 以降、Intel | `zigxng-v0.1.1-macos-x86_64.tar.gz` |
| Windows 10 以降、x86_64 | `zigxng-v0.1.1-windows-x86_64.zip` |

Linux と macOS では次のように展開して実行します。

```sh
tar xzf zigxng-v0.1.1-linux-x86_64.tar.gz
./zigxng-v0.1.1-linux-x86_64/zigxng search "確定申告 医療費控除" --text
```

Windows では zip を展開し、`zigxng.exe` と `libcurl-impersonate.dll` を同じフォルダに置いたまま使います。チェックサムはリリースページの `SHA256SUMS` にあります。

実行ファイルは未署名です。ブラウザでダウンロードしたファイルを macOS が開かせないときは `xattr -d com.apple.quarantine zigxng` を実行してください。Windows でも初回実行時に確認画面が出ることがあります。

### ソースからビルドする

Linux x86_64 と arm64（aarch64）では次の環境が必要です。

- Zig 0.17.1（`zig` で呼び出せること）
- `git`、`curl`、`cmake`、`make`、`cc`、`ninja`、`perl`、`patch`、`unzip`、`bzip2`、`openssl`、`flock`、`nm`、`objcopy`

```sh
./scripts/fetch-zig-deps.sh --build-no-idn2
zig build -Doptimize=ReleaseFast
./zig-out/bin/zigxng search "確定申告 医療費控除" --text
```

最初のコマンドは版を固定した C ライブラリを `~/.cache/zrawl-zig-deps` に構築します（Zrawl と共用です）。リリース版は glibc 2.17 以降で動作し、SQLite を内蔵しています。

macOS と Windows では `./scripts/fetch-zig-deps.sh` と `zig build -Doptimize=ReleaseFast` でビルドできます。Zig 0.17.1・`git`・`curl`・`openssl` に加え、macOS では Xcode Command Line Tools、Windows では Git Bash が必要です。

## 例

```sh
zigxng search "確定申告 医療費控除"                # JSON
zigxng search "確定申告 医療費控除" --text         # 読みやすい形
zigxng search "tokio runtime" --include-domains tokio.rs,docs.rs
zigxng search "日銀 政策金利" --freshness week

# 検索して、そのページを読む
zigxng search "確定申告 医療費控除" --max-results 4 --urls-only \
  | zrawl auto --stdin --public-only --query "控除額の計算"

zigxng serve --port 29484      # 127.0.0.1 で GET /search?q=...&format=json に答える
zigxng mcp                     # AI エージェント用。標準入出力で話す
zigxng check-engines           # すべての検索先を 1 回ずつ試す
```

終了コードは結果があれば 0、0 件なら 1、引数の誤りは 2 です。

## 検索の流れ

1. 質問の言語と単語から検索先を選びます。英語ページも広く探せるため、最初は必ず Yahoo! JAPAN に問い合わせます。質問内容に応じて Brave・Wikipedia・MDN・Zenn・arXiv・OpenAlex などを加えます。Brave に聞けないとき、長い英語の質問は短くした語句でも探します。
2. 選んだ検索先へ同時に問い合わせます。十分な結果が返ってから 250 ミリ秒たっても応答がない検索先は打ち切ります（ただし開始から 900 ミリ秒までは待ちます）。結果が足りない場合や、Web 全体を探す検索先が 1 つも答えなかった場合は、Startpage や DuckDuckGo などへフォールバックします。
3. 重み付きの RRF で順位を 1 つにまとめます。複数の検索先が見つけたページほど上位に上がり、同じサイトは最大 2 件までに抑えます。

対応する検索先は 23 個です。Google・Bing・Mojeek・Marginalia・Hacker News は `--engines` で明示したときだけ使います。一覧は [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) にあります。オプション一覧は [README.md](README.md#options) または `zigxng --help` で確認できます。

`zigxng serve` は SearXNG や RustXNG と互換性のある JSON を返すため、既存のクライアントは接続先を変えるだけで移行できます。すべての検索先が失敗したときは空の一覧ではなく HTTP 503 を返します。

## 知っておいてほしいこと

- 速度と精度の計測は Linux のみです。macOS と Windows でも同じテストを通していますが、計測は行っていません。
- 各検索先の結果ページを取得して解析する仕組みのため、検索先がページ構造を変えたりリクエストを断ったりすることがあります。試した範囲では、Yahoo! JAPAN は 6〜7 分に 70〜90 回ほど、Brave は 5 分に 25 回ほど問い合わせた時点で断られました。断られたときは別のブラウザを名乗って 1 回だけ聞き直し、それでも失敗したらほかの検索先へ切り替えて結果を知らせます。利用前に各検索先の規約をご確認ください。
- 検索先が返す抜粋をそのまま渡すため、抜粋は 100 字ほどと短めです。ページの中身を読むときは Zrawl を使ってください。
- 日本語と英語に合わせて調整しています。ほかの言語でも動きますが、調整や計測は行っていません。

保護対象と脆弱性の報告方法は [SECURITY.md](SECURITY.md) にまとめています。

## 文書とライセンス

設計文書は [docs/README.md](docs/README.md)、変更の出し方は [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。

ライセンスは [BSD 3-Clause](LICENSE) です。GPL・LGPL・AGPL のコードは含みません。リンクしているライブラリは [NOTICE](NOTICE) に記載しています。

ZigXNG は SearXNG・RustXNG・各検索先とは無関係の独立したプロジェクトです。
