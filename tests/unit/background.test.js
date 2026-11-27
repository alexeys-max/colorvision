const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'background.js'), 'utf8');

test('background.js registers commands.onCommand listener', () => {
  assert.ok(src.includes('chrome.commands.onCommand.addListener'), 'missing onCommand listener');
});

test('background.js handles toggle-color-correction', () => {
  assert.ok(src.includes("'toggle-color-correction'"), 'command name missing');
});

test('background.js flips enabled and persists state', () => {
  assert.ok(/enabled\s*=\s*!state\.enabled/.test(src), 'flip pattern missing');
  assert.ok(src.includes('chrome.storage.local.set({ state })'), 'state write missing');
  assert.ok(src.includes('chrome.storage.local.get('), 'state read missing');
});

test('background.js setAccessLevel rejections are caught', () => {
  const calls = (src.match(/setAccessLevel/g) || []).length;
  const catches = (src.match(/\.catch\(/g) || []).length;
  assert.ok(calls >= 2, 'expected at least 2 setAccessLevel calls, got ' + calls);
  assert.ok(catches >= calls, 'each setAccessLevel must have .catch(');
});

test('background.js wires toolbar click and icon sync', () => {
  assert.ok(src.includes('chrome.action.onClicked.addListener'), 'action.onClicked listener missing');
  assert.ok(src.includes('chrome.action.setIcon'), 'setIcon missing');
  assert.ok(src.includes('toggleCorrection'), 'shared toggle function missing');
  assert.ok(src.includes('applyIcon'), 'applyIcon missing');
  assert.ok(src.includes('-gray.png'), 'gray icon path map missing');
});

test('background.js has no network or messaging APIs', () => {
  for (const bad of ['fetch(', 'XMLHttpRequest', 'sendMessage']) {
    assert.ok(!src.includes(bad), 'forbidden API in background.js: ' + bad);
  }
});

test('background.js handles toggle-panel via tabs.query, no messaging', () => {
  assert.ok(src.includes("'toggle-panel'"), 'command name missing');
  assert.ok(src.includes('togglePanel'), 'togglePanel function missing');
  assert.ok(src.includes('chrome.tabs.query'), 'tabs.query missing');
  assert.ok(/panelHidden/.test(src), 'panelHidden merge missing');
  // no messaging: the v0.9 guard stays intact
  assert.ok(!src.includes('sendMessage'), 'sendMessage crept in');
});

test('background.js togglePanel ignores non-web URLs', () => {
  const fn = /function togglePanel\(\) \{[\s\S]*?\n\}/.exec(src);
  assert.ok(fn, 'togglePanel not found');
  assert.ok(/\^https\?:/i.test(fn[0]), 'http(s) URL guard missing in togglePanel');
});
