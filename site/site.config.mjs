// 公開先。持ち主やリポジトリ名が変わったら、ここだけを直す。
const owner = 'iiinno';
const repo = 'zigxng';
const partnerRepo = 'zrawl';

const host = `https://${owner}.github.io`;

export const site = {
  origin: host,
  base: `/${repo}/`,
  repo: `https://github.com/${owner}/${repo}`,
  partner: `${host}/${partnerRepo}/`,
  portfolio: 'https://portfolio.inoino.workers.dev',
};
