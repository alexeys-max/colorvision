const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');

test('manifest.json parses', () => {
  JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
});

test('manifest core fields', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.strictEqual(m.manifest_version, 3);
  assert.strictEqual(m.name, '__MSG_extName__');
  assert.strictEqual(m.default_locale, 'en');
  assert.strictEqual(m.version, fs.readFileSync(path.join(root, 'VERSION'), 'utf8').trim());
});

test('all manifest paths exist on disk', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  const paths = Object.values(m.icons);
  paths.push(m.options_ui.page, m.background.service_worker, ...m.content_scripts[0].js, 'onboarding.html');
  for (const locale of ['en', 'ru', 'de', 'fr']) paths.push(path.join('_locales', locale, 'messages.json'));
  for (const p of paths) {
    assert.ok(fs.existsSync(path.join(root, p)), `missing file: ${p}`);
  }
});

test('toolbar click toggles: no default_popup, options_ui present, gray icons on disk', () => {
  const raw = fs.readFileSync(path.join(root, 'manifest.json'), 'utf8');
  const m = JSON.parse(raw);
  assert.ok(!('default_popup' in m.action), 'action.default_popup must be absent');
  assert.strictEqual(m.options_ui.page, 'popup/popup.html');
  assert.strictEqual(m.options_ui.open_in_tab, false);
  for (const size of [16, 32, 48, 128]) {
    const p = path.join(root, 'icons', `icon${size}-gray.png`);
    assert.ok(fs.existsSync(p), `missing gray icon: ${p}`);
    const buf = fs.readFileSync(p);
    assert.ok(buf.length > 100, `gray icon too small: ${p}`);
    assert.deepStrictEqual([...buf.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47], `not a PNG: ${p}`);
  }
});

test('permissions minimal, no forbidden keys', () => {
  const raw = fs.readFileSync(path.join(root, 'manifest.json'), 'utf8');
  const m = JSON.parse(raw);
  assert.deepStrictEqual(m.permissions, ['storage']);
  for (const bad of ['tabs', 'scripting', 'activeTab', 'webRequest', 'unlimitedStorage', 'offscreen', 'externally_connectable']) {
    assert.ok(!raw.includes(`"${bad}"`), `forbidden key present: ${bad}`);
  }
});

test('content scripts order and run_at', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.deepStrictEqual(m.content_scripts[0].js, ['filters.js', 'content.js']);
  assert.strictEqual(m.content_scripts[0].run_at, 'document_start');
});

test('manifest commands: toggle-color-correction + toggle-panel (v0.9.0)', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.deepStrictEqual(Object.keys(m.commands), ['toggle-color-correction', 'toggle-panel']);
  assert.strictEqual(m.commands['toggle-panel'].suggested_key.default, 'Ctrl+Shift+P');
  assert.strictEqual(m.commands['toggle-panel'].suggested_key.mac, 'Command+Shift+P');
  assert.strictEqual(m.commands['toggle-panel'].description, '__MSG_cmdTogglePanel__');
  assert.strictEqual(m.commands['toggle-color-correction'].suggested_key.default, 'Ctrl+Shift+U');
});
