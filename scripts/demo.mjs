import { analyze, lookalike_score, defaultWatchlist } from '../src/lookalike.mjs';

const samples = [
  'davidkirsch.me',
  'dаvidkirsch.me',
  'davidkirsch.mе',
  'dav1dkirsch.me',
  'david-kirsch.me',
  'davidkirsch.com',
  'hulu.com',
  'gmail.com',
  'ghm.examp1e',
  'c0vos.example',
];

for (const domain of samples) {
  const detail = analyze(domain, defaultWatchlist);
  console.log(
    `${domain.padEnd(24)} score=${lookalike_score(domain, defaultWatchlist).toFixed(3)} reason=${detail.reason} match=${detail.match ?? '-'}`,
  );
}
