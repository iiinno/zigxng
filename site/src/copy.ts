import facts from './data/facts.json';

export type Lang = 'ja' | 'en';

const n = facts.zigxng.engines;

/** <wbr> は改行してよい所。数字と単位は &nbsp; で離さない。 */
export const copy = {
  ja: {
    title: 'ZigXNG: 手元で動くメタ検索',
    description: `${n} の検索先からクエリに合うものを選んで同時に問い合わせ、結果を 1 つの順位にまとめるコマンド。API キーも登録も要りません。`,
    skip: '本文へ移動',
    nav: { label: 'メイン', ask: '検索先', rank: '順位', fail: '失敗', use: '使い方', other: 'English' },
    start: '使い始める',
    github: 'GitHub で見る',
    copyButton: 'コピー',
    copied: 'コピーしました',
    copyFailed: '選んでコピーしてください',
    engines: { doc_catalog: '公式文書のカタログ', egov_laws: 'e-Gov 法令検索' } as Record<string, string>,
    roles: { web: 'Web 全般', news: 'ニュース', tech: '技術', paper: '論文', ref: '百科・法令', manual: '指定したときだけ' } as Record<string, string>,

    h1: '検索先ごとに<wbr>違う順位を<wbr>1つにまとめる',
    lead: 'ZigXNG は、手元の PC で動くメタ検索です。クエリに合う検索先へ同時に問い合わせ、結果を 1&nbsp;つの順位にまとめて返します。',
    pick: 'クエリを選ぶと、検索先が変わります',
    ranOn: '<time datetime="2026-12-27">2026-12-27</time> に実行した結果',
    merge: '順位をまとめる',
    split: '元に戻す',
    results: (q: string) => `「${q}」の検索結果`,
    empty: '該当なし',

    film: { label: '紹介の動画', watch: '動画を見る', stop: '止める', play: '動かす' },

    ask: {
      h: '検索先は<wbr>クエリに合わせて<wbr>選ぶ',
      p: `対応する検索先は ${n}&nbsp;個ですが、毎回すべてには問い合わせません。日本語か英語か、技術的な内容か、論文を探しているか、サイトの指定があるかを見て、合う検索先にだけ同時に問い合わせます。結果が足りなければ、Startpage などの予備にも問い合わせます。`,
      legend: 'クエリを選ぶ',
      kinds: { ja: '日本語', en: '英語', tech: '技術', paper: '論文', site: 'サイトの指定' } as Record<string, string>,
      count: (k: number) => `最初の検索先は <b>${k}</b>&nbsp;個`,
    },
    rank: {
      h: '順位に<wbr>重みを付けて<wbr>足し合わせる',
      p: '検索先ごとの順位を、重みつきの RRF という計算で 1&nbsp;つの一覧にします。同じページは 1&nbsp;件にまとめ、同じサイトばかりが続かないようにします。',
      at: (name: string, p: number) => `<b>${name}</b><span>で <em>${p}</em>&nbsp;位</span>`,
      merged: (p: number) => `まとめると <em>${p}</em>&nbsp;位`,
    },
    fail: {
      h: '応答しなかった検索先も<wbr>結果に含める',
      p: '検索先に断られたのに「0&nbsp;件」と返すと、本当に該当するページがないのか区別できません。ZigXNG は、応答しなかった検索先とその理由を、結果と一緒に返します。',
      kinds: [
        ['blocked', '確認画面などで断られた'],
        ['rate_limited', '回数の制限に達した'],
        ['timeout', '時間内に応答がなかった'],
      ],
    },
    pace: {
      h: 'レート制限時は<wbr>自動で待機する',
      p: '検索先ごとに間隔を空けて問い合わせます。回数の制限に達した検索先や、断られた検索先には、しばらく問い合わせません。この記録は手元の SQLite に保存し、同時に動いている別のプロセスとも共有します。',
      lanes: ['プロセス 1', 'プロセス 2'],
      ask: '検索',
      rest: '待機',
      time: '時間',
      alt: '2 つのプロセスが、同じ検索先に交互に、間隔を空けて問い合わせる。プロセス 1 が blocked になると、両方が待機し、その後で問い合わせを再開する。',
    },
    use: {
      h: '端末からも、<wbr>サーバーとしても、<wbr>エージェントからも<wbr>使える',
      rows: [
        ['サイトを絞って検索する', 'zigxng search "tokio runtime" --include-domains tokio.rs,docs.rs'],
        ['新しいページだけを検索する', 'zigxng search "日銀 政策金利" --freshness day'],
        ['SearXNG や RustXNG と互換性のある JSON を返す HTTP サーバーを動かす', 'zigxng serve --bind 127.0.0.1 --port 29484'],
        ['AI エージェントから MCP で呼び出す', 'zigxng mcp'],
      ],
      note: '出力は JSON、JSONL、URL だけ、読みやすいテキストから選べます。',
    },
    facts: {
      h: '自分の PC で<wbr>測った結果',
      hit5: (q: number) => `${q}&nbsp;問のうち、正解のページが上位 5&nbsp;件に入った割合`,
      median: '応答時間の中央値（ミリ秒）',
      peak: 'メモリの最大値（MiB）',
      binary: '実行ファイルのサイズ（MiB）',
      note: (link: string) => `正解の割合は、順位の調整に使っていない質問を 2026-12-28 に 1&nbsp;回だけ出した結果です。日本語の文章で書いた質問は別に測り、上位 5&nbsp;件に入ったのは 58&nbsp;問のうち 1&nbsp;問でした。計測方法と、ほかのツールに負けた項目は<a class="link" href="${link}">測定の文書</a>にあります。`,
    },
    pair: {
      h: '見つけたページを<wbr>Zrawl&nbsp;で読む',
      p: '見つけるのは ZigXNG、読むのは Zrawl です。<code>--urls-only</code> で URL だけを出力し、パイプ（<code>|</code>）で Zrawl に渡すと、上位のページの本文を取得できます。',
      button: 'Zrawl を見る',
      credit: '本文の例は SQLite の公式文書（パブリックドメイン）から、途中を省いて引用',
    },
    build: {
      h: 'ダウンロードして<wbr>すぐ使える',
      p: 'Zig で書いた実行ファイルを配布しています。常駐サービスも登録も API キーも要りません。ここでは Linux の例を示します。macOS と Windows の手順は README にあります。',
      needs: '動く環境: Linux x86_64、macOS 13 以降、Windows 10 以降',
      steps: ['ダウンロードする', '展開する', '検索する'],
      docs: '詳しい文書',
      links: { readme: 'README', bench: '測定結果と計測方法', arch: '設計の説明', principles: '設計の原則', zrawl: 'Zrawl との連携' },
    },
    footer: { license: 'ライセンス: BSD-3-Clause', fonts: '書体: Archivo、Murecho、Martian Mono（OFL-1.1）', nav: 'フッター', portfolio: '作者のサイト' },
  },

  en: {
    title: 'ZigXNG: metasearch on your own machine',
    description: `A command that picks from ${n} search engines, queries them in parallel and merges the results into one ranking. No API key, no sign-up.`,
    skip: 'Skip to content',
    nav: { label: 'Main', ask: 'Engines', rank: 'Ranking', fail: 'Failures', use: 'Usage', other: '日本語' },
    start: 'Set it up',
    github: 'View on GitHub',
    copyButton: 'Copy',
    copied: 'Copied',
    copyFailed: 'Select and copy',
    engines: { doc_catalog: 'Official docs catalog', egov_laws: 'e-Gov Law Search' } as Record<string, string>,
    roles: { web: 'Whole web', news: 'News', tech: 'Technical', paper: 'Papers', ref: 'Reference, law', manual: 'Only when named' } as Record<string, string>,

    h1: 'One ranking from <wbr>many search engines',
    lead: 'ZigXNG is a metasearch engine that runs on your own PC. It queries the engines that fit your search in parallel and returns one ranked list.',
    pick: 'Pick a query to see which engines it uses',
    ranOn: 'Results from <time datetime="2026-12-27">2026-12-27</time>',
    merge: 'Merge the rankings',
    split: 'Separate them again',
    results: (q: string) => `Results for “${q}”`,
    empty: 'no match',

    film: { label: 'Product film', watch: 'Watch the film', stop: 'Pause', play: 'Play' },

    ask: {
      h: 'Your query picks the engines',
      p: `ZigXNG supports ${n} search engines but never queries them all at once. It checks whether the query is Japanese or English, technical, about papers, or limited to a site, and queries only the ones that fit. If too few results come back, it falls back to others such as Startpage.`,
      legend: 'Pick a query',
      kinds: { ja: 'Japanese', en: 'English', tech: 'Technical', paper: 'Papers', site: 'One site' } as Record<string, string>,
      count: (k: number) => `<b>${k}</b> engines queried first`,
    },
    rank: {
      h: 'Many rankings become one list',
      p: 'Each engine’s ranking gets a weight, and the weighted ranks are added up into one list (weighted RRF). The same page appears once, and no single site takes over the results.',
      at: (name: string, p: number) => `<b>${name}</b><span>ranked it <em>${p}</em>${['th', 'st', 'nd', 'rd'][p] ?? 'th'}</span>`,
      merged: (p: number) => `Merged rank <em>${p}</em>`,
    },
    fail: {
      h: 'Engines that fail to respond are reported too',
      p: 'If an engine blocks the request and the tool says “0 results”, you cannot tell whether anything exists. ZigXNG lists the engines that failed to respond, and why, alongside the results.',
      kinds: [
        ['blocked', 'Refused, for example by a challenge page'],
        ['rate_limited', 'Hit a rate limit'],
        ['timeout', 'No response in time'],
      ],
    },
    pace: {
      h: 'Backs off automatically when rate-limited',
      p: 'ZigXNG paces its requests to each engine. An engine that rate-limits or refuses a request goes into a cooldown. This state lives in a local SQLite file, shared with other ZigXNG processes running at the same time.',
      lanes: ['Process 1', 'Process 2'],
      ask: 'ask',
      rest: 'rest',
      time: 'time',
      alt: 'Two processes take turns querying the same engine, with a gap between requests. When process 1 is blocked, both wait out a cooldown, then start querying again.',
    },
    use: {
      h: 'Use it from a terminal, as a server or from an agent',
      rows: [
        ['Search within chosen sites', 'zigxng search "tokio runtime" --include-domains tokio.rs,docs.rs'],
        ['Search recent pages only', 'zigxng search "interest rate decision" --freshness day'],
        ['Run an HTTP server with SearXNG- and RustXNG-compatible JSON', 'zigxng serve --bind 127.0.0.1 --port 29484'],
        ['Let an AI agent call it over MCP', 'zigxng mcp'],
      ],
      note: 'Output comes as JSON, JSONL, plain URLs or readable text.',
    },
    facts: {
      h: 'Measured on one PC',
      hit5: (q: number) => `of ${q} questions had the right page in the top 5`,
      median: 'ms, median response time',
      peak: 'MiB, peak memory',
      binary: 'MiB, size of the binary',
      note: (link: string) => `The questions played no part in tuning and were asked once, on 2026-12-28. Questions written as whole Japanese sentences were measured separately: 1 of 58 had the right page in the top 5. The method, and where another tool did better, is in the <a class="link" href="${link}">benchmark notes</a> (Japanese).`,
    },
    pair: {
      h: 'Read what you found with Zrawl',
      p: 'ZigXNG finds the pages. Zrawl reads them. <code>--urls-only</code> prints nothing but URLs; pipe (<code>|</code>) them into Zrawl to get the text of the top pages.',
      button: 'See Zrawl',
      credit: 'Sample text quoted, with cuts, from the SQLite documentation (public domain)',
    },
    build: {
      h: 'Download it and run it',
      p: 'ZigXNG comes as a binary written in Zig. It needs no daemon, account or API key. These are the commands for Linux. The README has the steps for macOS and Windows.',
      needs: 'Runs on: Linux x86_64, macOS 13 or later, Windows 10 or later',
      steps: ['Download', 'Unpack', 'Search'],
      docs: 'Documentation',
      links: { readme: 'README', bench: 'Benchmark (Japanese)', arch: 'Architecture (Japanese)', principles: 'Design principles (Japanese)', zrawl: 'Working with Zrawl (Japanese)' },
    },
    footer: { license: 'License: BSD-3-Clause', fonts: 'Typefaces: Archivo, Murecho, Martian Mono (OFL-1.1)', nav: 'Footer', portfolio: 'Author’s site' },
  },
} as const;

const engineNames: Record<string, string> = {
  yahoo_jp: 'Yahoo! JAPAN', startpage: 'Startpage', brave: 'Brave', ddg: 'DuckDuckGo', mwmbl: 'Mwmbl',
  google_news: 'Google News', mdn: 'MDN', zenn: 'Zenn', qiita: 'Qiita', stackexchange: 'Stack Exchange', github: 'GitHub',
  arxiv: 'arXiv', openalex: 'OpenAlex', europepmc: 'Europe PMC', dblp: 'DBLP', wikipedia: 'Wikipedia',
  google: 'Google', bing: 'Bing', mojeek: 'Mojeek', marginalia: 'Marginalia', hackernews: 'Hacker News',
};

export const engineName = (id: string, lang: Lang) => copy[lang].engines[id] ?? engineNames[id] ?? id;
