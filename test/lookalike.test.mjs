import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyze,
  defaultWatchlist,
  lookalike_score,
  parseDomain,
  skeleton,
} from '../src/lookalike.mjs';

const WATCH = ['davidkirsch.me'];

test('exact real domain is not a lookalike', () => {
  assert.equal(lookalike_score('davidkirsch.me', WATCH), 0);
  assert.equal(analyze('DAVIDKIRSCH.ME.', WATCH).reason, 'exact-real-domain');
});

test('cyrillic a substitution scores as homoglyph-equal', () => {
  const score = lookalike_score('dаvidkirsch.me', WATCH);
  assert.equal(score, 1);
  assert.equal(analyze('dаvidkirsch.me', WATCH).reason, 'homoglyph-equal');
});

test('cyrillic e in the tld scores as homoglyph-equal', () => {
  const score = lookalike_score('davidkirsch.mе', WATCH);
  assert.equal(score, 1);
  assert.equal(analyze('davidkirsch.mе', WATCH).reason, 'homoglyph-equal');
});

test('leetspeak digit substitution scores high', () => {
  const score = lookalike_score('dav1dkirsch.me', WATCH);
  assert.ok(score >= 0.85, `expected >= 0.85, got ${score}`);
});

test('digit substitution on watchlist entries ghm and covos', () => {
  const watch = ['ghm.example', 'covos.example'];
  assert.equal(lookalike_score('ghm.examp1e', watch), 1);
  assert.equal(lookalike_score('c0vos.example', watch), 1);
});

test('multiple confusables in one name still resolve', () => {
  assert.equal(skeleton('dаvіdkіrsch'), 'davidkirsch');
});

test('unrelated domains stay low', () => {
  assert.ok(lookalike_score('hulu.com', WATCH) < 0.5);
  assert.ok(lookalike_score('gmail.com', WATCH) < 0.5);
});

test('false positive: same label different tld is flagged high', () => {
  const result = analyze('davidkirsch.com', WATCH);
  assert.ok(result.score >= 0.8, `expected >= 0.8, got ${result.score}`);
  assert.equal(result.reason, 'label-equal-tld-differs');
});

test('false positive: hyphenated variant is flagged high', () => {
  const score = lookalike_score('david-kirsch.me', WATCH);
  assert.ok(score >= 0.8, `expected >= 0.8, got ${score}`);
});

test('default watchlist includes the three placeholder entries', () => {
  assert.deepEqual(defaultWatchlist, ['davidkirsch.me', 'ghm.example', 'covos.example']);
});

test('parseDomain normalises case and trailing dots', () => {
  assert.deepEqual(parseDomain('Mail.DavidKirsch.ME.'), {
    host: 'mail.davidkirsch.me',
    name: 'mail.davidkirsch',
    tld: 'me',
    labels: ['mail', 'davidkirsch', 'me'],
  });
});

test('invalid input scores zero with an explicit reason', () => {
  assert.equal(lookalike_score('not a domain', WATCH), 0);
  assert.equal(analyze('', WATCH).reason, 'invalid-domain');
});
