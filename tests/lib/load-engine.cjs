// Loads the real rules engine out of index.html (no copy of the rules is kept here),
// so the tests always exercise exactly what players run.
// The engine is the block from `const CONFIG` up to the "アプリ画面" section banner.
// Anything it touches outside that block (DOM, 3D, sound, i18n) is replaced by a no-op stub.
'use strict';
const fs = require('fs');
const path = require('path');

const INDEX = path.join(__dirname, '..', '..', 'index.html');

function sliceEngine(src) {
  const lines = src.split('\n');
  const start = lines.findIndex((l) => l.startsWith('const CONFIG = {'));
  const after = (from, text) => {
    for (let i = from + 1; i < lines.length; i++) if (lines[i].includes(text)) return i;
    return -1;
  };
  const i18nStart = after(start, '多言語データ。並び順');
  const saveStart = after(i18nStart, 'セーブデータ（この端末');
  const appStart = after(saveStart, 'アプリ画面：ホーム');
  if (start < 0 || i18nStart < 0 || saveStart < 0 || appStart < 0) {
    throw new Error('index.html layout changed: engine markers not found');
  }
  // card data + config (skip the large i18n tables), then save helpers + game logic
  const head = lines.slice(start, i18nStart - 1);
  const body = lines.slice(saveStart - 1, appStart - 1);
  return head.join('\n') + '\n' + body.join('\n');
}

// Deterministic PRNG (mulberry32) used in place of Math.random for reproducible games.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function loadEngine({ seed = 1 } = {}) {
  const src = fs.readFileSync(INDEX, 'utf8');
  const code = sliceEngine(src);
  const random = mulberry32(seed);
  const MathShim = Object.create(Math);
  MathShim.random = random;
  const noop = () => {};
  const stubCalls = new Set();
  const known = {
    Math: MathShim,
    console, JSON, Object, Array, String, Number, Boolean, Date, Set, Map, Promise, Error,
    parseInt, parseFloat, isNaN, Infinity, NaN, undefined, setTimeout: noop, clearTimeout: noop,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    navigator: { language: 'ja' },
    t: (k) => k,
    LANGS: [['ja', '日本語']],
    LANG: 'ja',
  };
  const scope = new Proxy(known, {
    has: () => true,
    get(target, key) {
      if (key === Symbol.unscopables) return undefined;
      if (key in target) return target[key];
      if (typeof key === 'string') {
        stubCalls.add(key);
        // unknown globals (render, toast, document helpers, 3D, sound…) become no-op stubs
        const stub = new Proxy(function () { return stub; }, {
          get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : stub),
          apply: () => stub,
        });
        return stub;
      }
      return undefined;
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  const exportsList = [
    'CONFIG', 'CARDS', 'CARD_IDS', 'STARTER', 'SAVE_KEY', 'defSave',
    'deckCode', 'parseCode', 'deckCount', 'buildDeck', 'newPlayer', 'beginTurn', 'closeTurn', 'canPlay',
    'doPlay', 'attack', 'canAttackWith', 'cpuPickPlay', 'cpuPickAttack', 'energyFor', 'cardLimit',
  ];
  const wrapped = `with (scope) {\n${code}\n;return { ${exportsList.join(', ')},
    getS: () => S, setS: (v) => { S = v; } }; }`;
  // eslint-disable-next-line no-new-func
  const api = new Function('scope', wrapped)(scope);
  api.stubCalls = stubCalls;
  return api;
}

// Plays one CPU-vs-CPU match headlessly with the game's own CPU logic.
function simulateMatch(api, deckA, deckB, { maxTurns = 200 } = {}) {
  const S = {
    p: [api.newPlayer(deckA), api.newPlayer(deckB)], turn: 0, turnNo: 0, sel: null, busy: false,
    over: false, overShown: false, winner: null, log: [], fx: [], hint: null, hintP: null, warn: false,
    gid: 1, mode: 'sim', sim: true, open: false, oppName: null,
  };
  api.setS(S);
  let pi = 0;
  const violations = [];
  const check = (where) => {
    for (const [i, p] of S.p.entries()) {
      if (p.life < 0 || p.life > api.CONFIG.maxLife) violations.push(`${where}: p${i} life ${p.life}`);
      if (p.hand.length > api.CONFIG.maxHand) violations.push(`${where}: p${i} hand ${p.hand.length}`);
      if (p.field.length !== api.CONFIG.maxField) violations.push(`${where}: p${i} field slots ${p.field.length}`);
      if (p.energy < 0) violations.push(`${where}: p${i} energy ${p.energy}`);
      for (const m of p.field) if (m && m.hp <= 0) violations.push(`${where}: p${i} dead monster ${m.id} on field`);
    }
  };
  while (!S.over && S.turnNo < maxTurns) {
    api.beginTurn(pi);
    check('begin');
    for (let g = 0; g < 14 && !S.over; g++) {
      const pick = api.cpuPickPlay(pi);
      if (!pick) break;
      api.doPlay(pi, pick.card, pick.target);
      check('play');
    }
    for (const m of [...S.p[pi].field]) {
      if (S.over) break;
      if (!m || !api.canAttackWith(pi, m) || !S.p[pi].field.includes(m)) continue;
      const tg = api.cpuPickAttack(m, pi);
      if (!tg) continue;
      api.attack(pi, m, tg);
      check('attack');
    }
    if (!S.over) api.closeTurn();
    pi = 1 - pi;
  }
  return { over: S.over, winner: S.winner, turns: S.turnNo, life: S.p.map((p) => p.life), violations };
}

module.exports = { loadEngine, simulateMatch, sliceEngine, INDEX };
