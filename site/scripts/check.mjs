// node scripts/check.mjs         ビルド済みの dist/ を調べる。1 つでも当たれば失敗で終わる
// node scripts/check.mjs --text  サイトに出る文字を書き出す(fonts.sh が使う)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { site } from '../site.config.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
const pages = Object.fromEntries(files.filter((f) => f.endsWith('.html')).map((f) => [path.relative(dist, f), fs.readFileSync(f, 'utf8')]));
const wide = (text) => new Set([...text].filter((c) => c > '\u02ff'));
const visible = (html) => html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '');

if (process.argv.includes('--text')) {
  // facts.json の値と、動画が入ったときに出る言葉も含める
  const source = fs.readFileSync(path.join(root, 'src/copy.ts'), 'utf8');
  process.stdout.write([...wide(Object.values(pages).map(visible).join('') + source)].sort().join(''));
  process.exit(0);
}

const problems = [];
const report = (kind, detail) => problems.push(`${kind}: ${detail}`);

// 1. リンク、画像、書体、ページ内の行き先が実在するか
const exists = (url) => {
  const file = path.join(dist, decodeURIComponent(url.pathname.slice(site.base.length)));
  return fs.existsSync(url.pathname.endsWith('/') ? path.join(file, 'index.html') : file);
};
for (const [name, html] of Object.entries(pages)) {
  const here = new URL(site.base + name.replace(/index\.html$/, ''), site.origin);
  const refs = [...html.matchAll(/(?:href|src|poster|content)="([^"]+)"|url\(([^)]+)\)/g)].map((m) => (m[1] ?? m[2]).replace(/&amp;/g, '&')).filter((r) => /^(?:https?:|\/|#[a-z]|\.)/.test(r));
  for (const ref of new Set(refs)) {
    const url = new URL(ref, here);
    if (url.origin !== site.origin) {
      const inRepo = ref.split(`${site.repo}/blob/main/`)[1];
      if (!ref.startsWith(site.repo) && ref !== site.portfolio) report('知らない外部の参照', `${name} ${ref}`);
      else if (inRepo && !fs.existsSync(path.join(root, '..', inRepo))) report('リポジトリにない文書へのリンク', `${name} ${inRepo}`);
    } else if (url.href.startsWith(site.partner)) continue;
    else if (!url.pathname.startsWith(site.base)) report('base の外へのリンク', `${name} ${ref}`);
    else if (!exists(url)) report('リンク切れ', `${name} ${ref}`);
    else if (url.hash && url.pathname === here.pathname && !html.includes(`id="${url.hash.slice(1)}"`)) report('行き先のない #', `${name} ${ref}`);
  }
  if (/<(?:script|link|img|video|source|iframe)\b[^>]+(?:src|href)="https?:/.test(html.replaceAll(site.origin, ''))) report('外部から読み込む物', name);
}

// 2. 公開してはいけない文字
// ビルドした PC のユーザー名とホスト名は、ここに書かずに実行時に取って照らす
const local = [os.userInfo().username, os.hostname()].filter((name) => name.length > 3);
const secret = ['/home/', '/run/user', '.ts.net', 'localhost', ...local].map((s) => s.toLowerCase());
for (const file of files) {
  const text = fs.readFileSync(file, 'latin1').toLowerCase();
  for (const s of secret) if (text.includes(s)) report('公開してはいけない文字', `${path.relative(dist, file)} ${s}`);
  const mail = /\.(?:html|xml)$/.test(file) && text.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/);
  if (mail) report('メールアドレス', `${path.relative(dist, file)} ${mail[0]}`);
}
const owner = new URL(site.origin).hostname.split('.')[0];
const sources = ['src', 'scripts', 'deploy', 'public', 'package.json', 'astro.config.mjs', 'README.md'].flatMap((p) => {
  const full = path.join(root, p);
  if (!fs.existsSync(full)) return [];
  return fs.statSync(full).isFile() ? [full] : fs.readdirSync(full, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
});
for (const file of sources) if (fs.readFileSync(file, 'latin1').includes(owner)) report('持ち主の名前が設定の外にある', path.relative(root, file));

// 3. 書体に入れていない文字
const usedFile = path.join(root, 'src/fonts/used.txt');
const covered = new Set(fs.existsSync(usedFile) ? fs.readFileSync(usedFile, 'utf8') : '');
const inFont = (c) => covered.has(c) || (c >= '\u3000' && c <= '\u30ff') || (c >= '\uff01' && c <= '\uff5e');
for (const [name, html] of Object.entries(pages)) {
  const missing = [...wide(visible(html))].filter((c) => !inFont(c));
  if (missing.length) report('書体にない文字(scripts/fonts.sh を実行する)', `${name} ${missing.join('')}`);
}

// 4. 検索先の表が、いまの src/router.zig と同じか
const router = path.join(root, '../src/router.zig');
if (fs.existsSync(router)) {
  const zig = fs.readFileSync(router, 'utf8');
  const list = (text) => [...text.matchAll(/\.(\w+)/g)].map((m) => m[1]);
  const body = zig.slice(zig.indexOf('switch (category)'));
  const branch = (from, to) => body.slice(body.indexOf(from), body.indexOf(to, body.indexOf(from)));
  const primary = (text) => [...text.matchAll(/setPrimary\([^{]*?&\.\{([^}]*)\}|\n\s+&\.\{([^}]*)\}\)/g)].map((m) => list(m[1] ?? m[2]));
  const now = {
    ja: primary(branch('.ja_general =>', '.en_general =>'))[0], // 法令の語があるとき
    en: primary(branch('.en_general =>', '.tech =>'))[0],
    tech: primary(branch('.tech =>', '.academic =>'))[1],
    paper: primary(branch('.academic =>', '.domain_scoped =>'))[1],
    site: primary(branch('.domain_scoped =>', 'if (req.time_range'))[0],
  };
  const routes = JSON.parse(fs.readFileSync(path.join(root, 'src/data/routes.json'), 'utf8'));
  const sorted = (a) => [...(a ?? [])].sort().join(',');
  for (const q of routes.queries) if (sorted(q.asks) !== sorted(now[q.kind])) report('router.zig と違う', `${q.kind}: サイト ${sorted(q.asks)} / コード ${sorted(now[q.kind])}`);
  const facts = JSON.parse(fs.readFileSync(path.join(root, 'src/data/facts.json'), 'utf8'));
  const ids = list(fs.readFileSync(path.join(root, '../src/types.zig'), 'utf8').match(/pub fn name\(self: EngineId\)[\s\S]*?\n    \}/)[0].replace(/"[^"]*"/g, ''));
  const shown = routes.groups.flatMap((g) => g.engines);
  if (sorted(ids) !== sorted(shown) || shown.length !== facts.zigxng.engines) report('検索先の数か名前が違う', `サイト ${shown.length} / コード ${ids.length} / facts ${facts.zigxng.engines}`);
}

console.log(problems.length ? problems.join('\n') : `問題なし(${Object.keys(pages).length} ページ、${files.length} ファイル)`);
process.exit(problems.length ? 1 : 0);
