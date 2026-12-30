# ZigXNG の公式サイト

ZigXNG を紹介する静的サイトです。Astro で作り、GitHub Pages で配信します。日本語は `/`、英語は `/en/` にあります。

## 動かす

Node.js 22.23.4 以上が必要です。

```sh
npm ci
npm run dev        # 直しながら見る
npm run build      # dist/ に書き出す
npm run check      # dist/ を調べる
npm run preview    # dist/ を配信して見る
```

`npm run check` は、次の 4 つを調べます。1 つでも当たると失敗し、配信も止まります。

- リンク、画像、ページ内の行き先が実在するか。外部から読み込む物がないか
- 手元のフォルダの場所など、公開してはいけない文字が入っていないか
- 書体に入れていない文字がページに出ていないか
- 検索先の表が、リポジトリの `src/router.zig` と `src/types.zig` に合っているか

## 直す場所

| 直すもの | ファイル |
|---|---|
| 持ち主、リポジトリ名、公開先 | `site.config.mjs` |
| 日本語と英語の文言 | `src/copy.ts` |
| 測った数字 | `src/data/facts.json` |
| 最初の画面の検索結果 | `src/data/samples.json` |
| 検索先の表 | `src/data/routes.json` |
| 色、余白、動きの時間 | `src/styles/tokens.css` |

`facts.json` の値が `null` の項目は、ページに出ません。ZigXNG の数字がすべて `null` なら、節ごと消えます。

## 動画を置く

次のファイルを `public/film/` に入れてビルドすると、最初の画面のすぐ下に動画が出ます。言語ごとに、本編と静止画の両方がそろったときだけ出ます。

| ファイル | 使い方 |
|---|---|
| `film-ja.mp4`、`film-en.mp4` | 本編。ボタンを押すと音つきで始まる |
| `poster-ja.jpg`、`poster-en.jpg` | 本編が始まる前の静止画 |
| `loop-ja.mp4`、`loop-en.mp4` | 音のない短い繰り返し。なければ静止画を出す |

どれも縦横比は 16:9 です。大きさは本編と静止画が 1920x1080、繰り返しが 1280x720 です。音の素材の出どころは `public/film/CREDITS.md` にあります。

## 書体を作り直す

書体のファイルには、ページに出る文字だけを入れています。文言を変えたあとの検査で「書体にない文字」と出たら、次を実行してからビルドし直します。`uv` と、元の書体を置いたデザインの `brand/` フォルダが必要です。

```sh
scripts/fonts.sh <brand フォルダ>
```

書体のライセンス(OFL-1.1)の文は `public/fonts/` にあります。

## 配信する

GitHub の Settings → Pages で Source を GitHub Actions にします。`main` の `site/` が変わるたびに、`.github/workflows/pages.yml` がビルドと検査を行い、通ったものを配信します。
