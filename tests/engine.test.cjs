// Rules-engine regression tests. They run the real engine sliced out of index.html.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const golden = require('./golden/baseline.json');
const { loadEngine, simulateMatch } = require('./lib/load-engine.cjs');
const { SEEDS, GAMES_PER_SEED, randomDeck, cardDataHash, engineFingerprint } = require('./lib/fixtures.cjs');

test('engine loads headless without touching UI/3D/audio globals', () => {
  const api = loadEngine({ seed: 1 });
  simulateMatch(api, api.STARTER, api.STARTER);
  assert.deepEqual([...api.stubCalls], [], 'engine reached outside the rules block: ' + [...api.stubCalls].join(','));
});

test('card data and config are unchanged (assets preserved)', () => {
  const api = loadEngine();
  assert.equal(Object.keys(api.CARDS).length, golden.cardCount);
  assert.equal(api.CARD_IDS.length, golden.collectibleCount);
  assert.equal(cardDataHash(api), golden.cardDataSha256,
    'CARDS/CONFIG/STARTER changed. If intended, run `node tests/update-golden.cjs` and record why.');
});

test('save data stays backward compatible', () => {
  const api = loadEngine();
  assert.equal(api.SAVE_KEY, golden.saveKey, 'save key changed: existing players would lose their data');
  const keys = Object.keys(api.defSave());
  for (const k of golden.saveTopLevelKeys) assert.ok(keys.includes(k), `save field removed: ${k}`);
  assert.equal(api.defSave().v, 1);
});

test('deck codes round-trip and old codes stay readable', () => {
  const api = loadEngine();
  assert.equal(api.deckCode(api.STARTER), golden.starterDeckCode);
  assert.deepEqual(api.parseCode(golden.starterDeckCode), api.STARTER);
  // a shorter code from before new cards existed must still parse
  const short = golden.starterDeckCode.slice(0, 'GATE1-'.length + 12);
  assert.deepEqual(api.parseCode(short), api.STARTER);
  assert.equal(api.parseCode('GATE1-999'), null, 'illegal deck must be rejected');
  assert.equal(api.parseCode('<script>'), null);
});

test(`every simulated match ends legally (${SEEDS.length * GAMES_PER_SEED} CPU-vs-CPU games)`, () => {
  for (const seed of SEEDS) {
    const api = loadEngine({ seed });
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let g = 0; g < GAMES_PER_SEED; g++) {
      const r = simulateMatch(api, randomDeck(api, rnd), randomDeck(api, rnd));
      assert.ok(r.over, `seed ${seed} game ${g}: no winner after ${r.turns} turns`);
      assert.ok(r.winner === 0 || r.winner === 1);
      assert.deepEqual(r.violations, [], `seed ${seed} game ${g}`);
    }
  }
});

test('deterministic replay: same seed -> same results (needed for server authority)', () => {
  assert.deepEqual(engineFingerprint(), engineFingerprint());
});

test('rules + CPU behaviour match the recorded baseline', () => {
  assert.deepEqual(engineFingerprint(), golden.engine,
    'Match outcomes changed. If a rules/CPU change is intended, run `node tests/update-golden.cjs` and record why.');
});
