import { domainToUnicode } from 'node:url';

const CONFUSABLE_PAIRS = [
  ['а', 'a'], ['е', 'e'], ['о', 'o'], ['р', 'p'], ['с', 'c'], ['у', 'y'],
  ['х', 'x'], ['і', 'i'], ['ј', 'j'], ['ѕ', 's'], ['һ', 'h'], ['ӏ', 'l'],
  ['ԁ', 'd'], ['ԛ', 'q'], ['ԝ', 'w'], ['ѵ', 'v'], ['ү', 'y'], ['ɡ', 'g'],
  ['α', 'a'], ['β', 'b'], ['γ', 'y'], ['ε', 'e'], ['η', 'n'], ['ι', 'i'],
  ['κ', 'k'], ['μ', 'u'], ['ν', 'v'], ['ο', 'o'], ['ρ', 'p'], ['τ', 't'],
  ['υ', 'u'], ['χ', 'x'], ['ω', 'w'],
  ['ɑ', 'a'], ['ı', 'i'], ['ȷ', 'j'], ['ℓ', 'l'], ['ʀ', 'r'], ['ꜱ', 's'],
  ['0', 'o'], ['1', 'l'], ['3', 'e'], ['4', 'a'], ['5', 's'], ['6', 'b'],
  ['7', 't'], ['8', 'b'], ['9', 'g'],
];

const CONFUSABLES = new Map(CONFUSABLE_PAIRS);

export const defaultWatchlist = ['davidkirsch.me', 'ghm.example', 'covos.example'];

function toUnicodeDomain(raw) {
  const value = String(raw ?? '').trim().toLowerCase().replace(/\.$/, '');
  if (!value) return '';
  try {
    return domainToUnicode(value).toLowerCase().replace(/\.$/, '');
  } catch {
    return value;
  }
}

export function parseDomain(raw) {
  const host = toUnicodeDomain(raw);
  if (!host || host.includes(' ') || !host.includes('.')) return null;
  const labels = host.split('.').filter(Boolean);
  if (labels.length < 2) return null;
  const tld = labels[labels.length - 1];
  const name = labels.slice(0, -1).join('.');
  return { host, name, tld, labels };
}

export function skeleton(label) {
  const folded = String(label)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  let out = '';
  for (const char of folded) out += CONFUSABLES.get(char) ?? char;
  return out.replace(/rn/g, 'm').replace(/vv/g, 'w');
}

function editDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = 0; i < rows; i += 1) grid[i][0] = i;
  for (let j = 0; j < cols; j += 1) grid[0][j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      grid[i][j] = Math.min(
        grid[i - 1][j] + 1,
        grid[i][j - 1] + 1,
        grid[i - 1][j - 1] + cost,
      );
    }
  }
  return grid[a.length][b.length];
}

function commonPrefixLength(a, b) {
  const limit = Math.min(a.length, b.length);
  let i = 0;
  while (i < limit && a[i] === b[i]) i += 1;
  return i;
}

export function analyze(domain, watchlist = defaultWatchlist) {
  const parsed = parseDomain(domain);
  if (!parsed) return { score: 0, match: null, reason: 'invalid-domain' };

  let best = { score: 0, match: null, reason: 'no-similarity' };

  for (const candidate of watchlist) {
    const target = parseDomain(candidate);
    if (!target) continue;

    if (parsed.host === target.host) {
      return { score: 0, match: candidate, reason: 'exact-real-domain' };
    }

    const sameTld = parsed.tld === target.tld;
    const domainSkeleton = `${skeleton(parsed.name)}.${skeleton(parsed.tld)}`;
    const targetSkeleton = `${skeleton(target.name)}.${skeleton(target.tld)}`;
    const nameSkeleton = skeleton(parsed.name);
    const targetNameSkeleton = skeleton(target.name);

    let score;
    let reason;

    if (domainSkeleton === targetSkeleton) {
      score = 1;
      reason = 'homoglyph-equal';
    } else if (nameSkeleton === targetNameSkeleton) {
      score = sameTld ? 0.95 : 0.85;
      reason = sameTld ? 'label-equal' : 'label-equal-tld-differs';
    } else {
      const distance = editDistance(nameSkeleton, targetNameSkeleton);
      const longest = Math.max(nameSkeleton.length, targetNameSkeleton.length, 1);
      const similarity = 1 - distance / longest;
      const prefix = commonPrefixLength(nameSkeleton, targetNameSkeleton);
      const shortName = Math.min(nameSkeleton.length, targetNameSkeleton.length);
      const prefixBoost = shortName >= 4 && prefix / shortName >= 0.6 ? 0.08 : 0;
      const tldFactor = sameTld ? 1 : 0.9;
      score = Math.min(1, (similarity + prefixBoost) * tldFactor);
      reason = 'edit-similarity';
    }

    if (score > best.score) best = { score, match: candidate, reason };
  }

  return best;
}

export function lookalike_score(domain, watchlist = defaultWatchlist) {
  return analyze(domain, watchlist).score;
}
