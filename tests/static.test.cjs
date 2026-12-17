// Static checks on the shipped files: XR entry points, languages, offline cache, third-party code.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

test('WebXR entry points are still present (VR, MR, hand-tracking, controllers)', () => {
  for (const s of [
    "isSessionSupported('immersive-vr')", "isSessionSupported('immersive-ar')",
    "requestSession(mode,{optionalFeatures:['local-floor','hand-tracking']})",
    "renderer.xr.enabled=true", 'renderer.xr.getController(i)', "addEventListener('select',onXRSelect)",
    'function updateXRHud()', 'id="vrBtn"', 'id="mrBtn"',
  ]) assert.ok(html.includes(s), `missing XR code: ${s}`);
});

test('all 12 languages are listed', () => {
  const m = html.match(/const LANGS = (\[.*\]);/);
  assert.ok(m);
  const langs = JSON.parse(m[1].replace(/'/g, '"'));
  assert.deepEqual(langs.map((l) => l[0]), ['ja', 'en', 'zh', 'es', 'ko', 'pt', 'hi', 'ar', 'fr', 'bn', 'ru', 'id']);
});

test('third-party scripts are only the known, version-pinned ones', () => {
  const srcs = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(srcs, [
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.50.0/dist/umd/supabase.min.js',
  ], 'a new external script was added: review licence and security first');
});

test('offline cache lists files that exist and match the page', () => {
  const shell = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of shell) assert.ok(fs.existsSync(path.join(ROOT, f)), `sw.js caches missing file ${f}`);
  for (const ext of html.matchAll(/<script[^>]*src="(https:[^"]+)"/g)) {
    assert.ok(sw.includes(ext[1]), `sw.js does not cache ${ext[1]} (offline play would break)`);
  }
});

test('every sound sample is used by the game, loads as JSON and is credited', () => {
  assert.ok(html.includes('sounds/${name}.json'), 'sample loader path changed');
  const files = fs.readdirSync(path.join(ROOT, 'sounds')).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 18, `expected the 18 instrument files, found ${files.length}`);
  for (const f of files) {
    const name = f.replace(/\.json$/, '');
    assert.ok(html.includes(`'${name}'`), `sounds/${f} is not referenced by index.html`);
    JSON.parse(fs.readFileSync(path.join(ROOT, 'sounds', f), 'utf8'));
  }
  assert.match(fs.readFileSync(path.join(ROOT, 'sounds', 'CREDITS.txt'), 'utf8'), /Creative Commons Attribution 3\.0/);
});

test('payments stay switched off in the client build', () => {
  assert.match(html, /payments:\s*false/, 'CLOUD.payments was turned on: needs management approval');
});

test('no secret keys are shipped in the page', () => {
  assert.doesNotMatch(html, /sk_live_|sk_test_|service_role|SUPABASE_SERVICE_ROLE_KEY|whsec_/);
});
