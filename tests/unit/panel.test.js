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

test('toggle label shows the NEXT action (collapsed -> expand), not the current state', () => {
  // Feedback v0.8.2: labels were inverted. Convention: the button always shows
  // what clicking it WILL do, so the collapsed initial label must be the expand key.
  const init = /toggle\.append\(el\("span", "", chrome\.i18n\.getMessage\("(\w+)"\)\)\)/.exec(src);
  assert.ok(init, 'initial toggle label not found');
  assert.strictEqual(init[1], 'cv_panel_toggle_expand', 'collapsed panel must show the expand action');
  const swap = /getMessage\(collapsed \? "(\w+)" : "(\w+)"\)/.exec(src);
  assert.ok(swap, 'collapsed ternary not found');
  assert.strictEqual(swap[1], 'cv_panel_toggle_expand', 'collapsed -> click must expand');
  assert.strictEqual(swap[2], 'cv_panel_toggle_collapse', 'expanded -> click must collapse');
});

test('panel disable button uses cv_panel_disable_site key (renamed from cv_popup_hide_site)', () => {
  assert.ok(src.includes('cv_panel_disable_site'), 'disable-site key missing in panel.js');
  assert.ok(!src.includes('cv_popup_hide_site'), 'old hide-site key still referenced in panel.js');
});
