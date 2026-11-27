const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'panel', 'panel.js'), 'utf8');

test('panel.js loadCss has adopted CSSStyleSheet path', () => {
  assert.ok(src.includes('new CSSStyleSheet()'), 'CSSStyleSheet path missing');
  assert.ok(src.includes('adoptedStyleSheets'), 'adoptedStyleSheets assignment missing');
});

test('panel.js loadCss has <style> fallback branch', () => {
  assert.ok(/catch\s*\(e\)/.test(src), 'catch branch missing');
  assert.ok(src.includes('createElement("style")'), '<style> fallback missing');
});
