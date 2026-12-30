# ZigXNG

![ZigXNG: 検索先ごとに違う順位を 1 つにまとめる](docs/assets/zigxng-readme-ja.png)

[English](README.md) · [公式サイト](https://iiinno.github.io/zigxng/) · [動画（31 秒）](https://iiinno.github.io/zigxng/film/film-ja.mp4)

ZigXNG は、端末で調べものをする人と AI エージェントのためのメタ検索コマンドです。質問に合う検索先へ同時に聞き、結果を 1 つの順位にまとめ、答えなかった検索先も知らせます。Zig で書いた実行ファイルで、Linux、macOS、Windows で動きます。常駐サービスも、登録も、API キーも要りません。

> 見つけるのは ZigXNG、読むのは [Zrawl](https://github.com/iiinno/zrawl)。

- **一次資料を先に出します。** 技術の質問では、公式文書を探す検索も一緒に出します。公的機関、規格、開発元のサイトは順位を上げます。
- **失敗を隠しません。** 断られた検索先や時間切れの検索先は、`blocked` や `timeout` のような理由を付けて返します。失敗を 0 件に見せることはありません。
- **いちばん遅い検索先を待ちません。** 十分な結果がそろったら、残りを止めます。
- **利用者の回線を守ります。** 検索先ごとに間隔を空け、断られたらしばらく休みます。別のプロセスとも間隔を分け合います。

## 測った結果

ZigXNG v0.1.0 と RustXNG 1.6.1 に、2026-12-28 に同じ質問を出して比べました。どの質問も、ZigXNG の調整には使っていません。「full+5」は、1.0.0 の `full` にあった 5 つの検索先を、いまの `full` に戻した構成です。

| | ZigXNG | RustXNG full+5 | RustXNG full |
|---|---|---|---|
| 正解のページが 1 位（120 問） | **98 問** | 66 問 | 48 問 |
| 正解のページが上位 5 件（120 問） | **109 問** | 93 問 | 61 問 |
| 正解のページが上位 5 件（日本語の文章で書いた 58 問） | 1 問 | **14 問** | 0 問 |
| 応答時間の中央値 | **0.70 秒** | 0.88 秒 | 0.88 秒 |
| 応答時間の 95 パーセンタイル | **0.90 秒** | 2.20 秒 | 2.42 秒 |
| メモリの最大 | 51 MiB | 96 MiB | **42 MiB** |
| 抜粋の長さの中央値 | 141 字 | **299 字** | 154 字 |

応答時間と抜粋の長さは、120 問の値です。「Rustで大きくなったプロジェクトを複数のライブラリに分けたい」のような文章の質問は苦手です。製品名と要点の語を並べて渡してください。測り方、ほかの数字、比べ方の限界は [docs/BENCHMARK.md](docs/BENCHMARK.md) にあります。

## 使い始める

[リリースのページ](https://github.com/iiinno/zigxng/releases/latest)から、使う OS のファイルを落とします。

| OS | ファイル |
|---|---|
| Linux x86_64、glibc 2.17 以降 | `zigxng-v0.1.1-linux-x86_64.tar.gz` |
| macOS 13 以降、Apple シリコン | `zigxng-v0.1.1-macos-arm64.tar.gz` |
| macOS 13 以降、Intel | `zigxng-v0.1.1-macos-x86_64.tar.gz` |
| Windows 10 以降、x86_64 | `zigxng-v0.1.1-windows-x86_64.zip` |

Linux と macOS では、次のように使います。

```sh
tar xzf zigxng-v0.1.1-linux-x86_64.tar.gz
./zigxng-v0.1.1-linux-x86_64/zigxng search "確定申告 医療費控除" --text
```

Windows では zip を展開し、`zigxng.exe` と `libcurl-impersonate.dll` を同じフォルダに置いたまま使います。ファイルのハッシュは、リリースのページの `SHA256SUMS` にあります。

実行ファイルに署名はありません。ブラウザで落としたものを macOS が開かせないときは、`xattr -d com.apple.quarantine zigxng` を実行してください。Windows では、初めて動かすときに確認が出ることがあります。

速さと精度を測ったのは Linux だけです。

### ソースから組む

Linux x86_64 と arm64（aarch64）では、次のものが要ります。

- Zig 0.17.1(`zig` で呼び出せること)
- `git`、`curl`、`cmake`、`make`、`cc`、`ninja`、`perl`、`patch`、`unzip`、`bzip2`、`openssl`、`flock`、`nm`、`objcopy`

```sh
./scripts/fetch-zig-deps.sh --build-no-idn2
zig build -Doptimize=ReleaseFast
./zig-out/bin/zigxng search "確定申告 医療費控除" --text
```

最初のコマンドは、版を固定した C ライブラリを `~/.cache/zrawl-zig-deps` に作ります。この場所は Zrawl と共用です。リリース版は glibc 2.17 以降で動きます。

macOS と Windows では、`./scripts/fetch-zig-deps.sh` と `zig build -Doptimize=ReleaseFast` で組めます。Zig 0.17.1、`git`、`curl`、`openssl` のほかに、macOS では Xcode のコマンドラインツール、Windows では Git Bash が要ります。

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

終了コードは、結果があれば 0、0 件なら 1、引数の誤りは 2 です。

## 検索の流れ

1. **選ぶ。** 質問の言語と単語から、聞く検索先を決めます。最初は必ず Yahoo! JAPAN に聞きます。英語のページも広く探せるためです。Brave、Wikipedia、MDN、Zenn、arXiv、OpenAlex などは、質問に合うときに加わります。長い英語の質問は、Brave に聞けないとき、短くした質問でも探します。
2. **同時に聞く。** 十分な答えが返ってから 250 ミリ秒たっても黙っている検索先は止めます。ただし、開始から 900 ミリ秒までは待ちます。結果が足りないときと、Web 全体を探す検索先が 1 つも答えないときは、Startpage や DuckDuckGo などに聞きます。
3. **まとめる。** 順位は、重みを付けた RRF で 1 つにします。複数の検索先が見つけたページは上がります。同じサイトは 2 件までです。

検索先は 23 個です。Google、Bing、Mojeek、Marginalia、Hacker News には、`--engines` で名指ししたときだけ聞きます。表は [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) にあります。オプションの一覧は [README.md](README.md#options) か `zigxng --help` で見られます。

`zigxng serve` は、SearXNG や RustXNG と同じ形の JSON を返します。これらに向けて書いたプログラムは、接続先を変えるだけで使えます。すべての検索先が失敗したときは、空の一覧ではなく HTTP 503 を返します。

## 知っておいてほしいこと

- **検索先の結果ページを読む道具です。** 検索先は、ページの形を変えたり、断ったりすることがあります。試した範囲では、Yahoo! JAPAN は 6〜7 分に 70〜90 回ほど、Brave は 5 分に 25 回ほど聞いた所で断りました。そのときは別のブラウザを名乗って 1 回聞き直し、それでも断られたら、ほかの検索先を使って断られたことを知らせます。使う前に、各検索先の規約を確かめてください。
- **抜粋は短めです。** 検索先が見せる文をそのまま渡すので、100 字ほどです。中身を読むときは Zrawl を使ってください。
- **日本語と英語に合わせて調整しています。** ほかの言語でも動きますが、測っていません。

守っているものと、脆弱性の報告の仕方は [SECURITY.md](SECURITY.md) にあります。

## 文書とライセンス

設計の文書は [docs/README.md](docs/README.md) から、変更の出し方は [CONTRIBUTING.md](CONTRIBUTING.md) から読めます。

ライセンスは [BSD 3-Clause](LICENSE) です。GPL、LGPL、AGPL のコードは含みません。リンクしているライブラリは [NOTICE](NOTICE) にあります。

ZigXNG は、SearXNG、RustXNG、各検索先とは関係のない、独立したプロジェクトです。
