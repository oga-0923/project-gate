'use strict';
const crypto = require('crypto');
const { loadEngine, simulateMatch } = require('./load-engine.cjs');

const SEEDS = [1, 7, 42, 2026, 31337];
const GAMES_PER_SEED = 40;

// A random but legal 20-card deck (respects each card's copy limit), from a seeded engine.
function randomDeck(api, rnd) {
  const deck = {};
  let n = 0;
  let guard = 0;
  while (n < api.CONFIG.deckSize && guard++ < 10000) {
    const id = api.CARD_IDS[Math.floor(rnd() * api.CARD_IDS.length)];
    if ((deck[id] || 0) < api.cardLimit(id)) { deck[id] = (deck[id] || 0) + 1; n++; }
  }
  return deck;
}

function cardDataHash(api) {
  const data = JSON.stringify({ CONFIG: api.CONFIG, CARDS: api.CARDS, STARTER: api.STARTER });
  return crypto.createHash('sha256').update(data).digest('hex');
}

// Deterministic match results for each seed: the fingerprint of the current rules + CPU.
function engineFingerprint() {
  const out = {};
  for (const seed of SEEDS) {
    const api = loadEngine({ seed });
    const rnd = (() => { let a = seed * 9973; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
    const rows = [];
    for (let g = 0; g < GAMES_PER_SEED; g++) {
      const a = g % 2 ? randomDeck(api, rnd) : { ...api.STARTER };
      const b = g % 3 ? randomDeck(api, rnd) : { ...api.STARTER };
      const r = simulateMatch(api, a, b);
      rows.push(`${r.winner}:${r.turns}:${r.life.join('/')}`);
    }
    out[seed] = rows;
  }
  return out;
}

module.exports = { SEEDS, GAMES_PER_SEED, randomDeck, cardDataHash, engineFingerprint };
