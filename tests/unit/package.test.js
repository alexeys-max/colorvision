const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');

test('package.json parses, private true', () => {
  const p = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.strictEqual(p.private, true);
});

test('playwright is exact-pinned (no ^ or ~)', () => {
  const p = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const v = p.devDependencies && p.devDependencies.playwright;
  assert.ok(v, 'playwright devDependency missing');
  assert.ok(!v.startsWith('^') && !v.startsWith('~'), `playwright must be exact-pinned, got: ${v}`);
});
