const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'content.js'), 'utf8');

test('content.js has no subtree observer', () => {
  assert.ok(!src.includes('subtree: true'), 'subtree: true is forbidden');
  assert.ok(!src.includes("subtree:true"), 'subtree:true is forbidden');
});

test('content.js has no setInterval', () => {
  assert.ok(!src.includes('setInterval('), 'setInterval is forbidden');
});

test('content.js has exactly one MutationObserver', () => {
  const count = (src.match(/new MutationObserver/g) || []).length;
  assert.strictEqual(count, 1, 'expected exactly one MutationObserver, got ' + count);
});

test('content.js uses CSSOM, not style attribute', () => {
  assert.ok(src.includes("setProperty('filter'"), 'must apply filter via CSSOM setProperty');
  assert.ok(!src.includes('setAttribute('), 'setAttribute is forbidden in content.js');
});

test('content.js has no network or messaging APIs', () => {
  for (const bad of ['fetch(', 'XMLHttpRequest', 'sendMessage']) {
    assert.ok(!src.includes(bad), 'forbidden API in content.js: ' + bad);
  }
});
