const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..', '..');

function read(p) {
  return fs.readFileSync(path.join(root, p), 'utf8');
}

function countOccurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

const idContract = [
  { id: 'cv-enabled', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-kind', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-severity', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-intensity', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-intensity-preset', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-disabled-sites', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-disabled-list', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-hide-site', files: ['panel/panel.html', 'panel/panel.js'] },
  { id: 'cv-panel-hide', files: ['panel/panel.html', 'panel/panel.js'] },
  { id: 'cv-hidden-sites', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-hidden-list', files: ['popup/popup.html', 'popup/popup.js'] },
  { id: 'cv-panel', files: ['panel/panel.html', 'panel/panel.js'] },
  { id: 'cv-panel-toggle', files: ['panel/panel.html', 'panel/panel.js'] },
  { id: 'cv-panel-enabled', files: ['panel/panel.html', 'panel/panel.js'] },
  { id: 'cv-panel-kind', files: ['panel/panel.html', 'panel/panel.js'] }
];

test('DOM-id contract: each id appears exactly once per file', () => {
  for (const { id, files } of idContract) {
    for (const f of files) {
      const src = read(f);
      const n = f.endsWith('.js')
        ? countOccurrences(src, "'" + id + "'") + countOccurrences(src, '"' + id + '"')
        : countOccurrences(src, `id="${id}"`);
      assert.ok(n === 1, `id ${id} expected exactly once in ${f}, got ${n}`);
    }
  }
});

test('i18n contract: data-i18n keys exist in en and locales key sets match', () => {
  const locales = ['en', 'ru', 'de', 'fr'];
  const keys = {};
  for (const l of locales) keys[l] = new Set(Object.keys(JSON.parse(read(path.join('_locales', l, 'messages.json')))));
  const used = new Set();
  for (const f of ['popup/popup.html', 'panel/panel.html', 'onboarding.html']) {
    for (const m of read(f).matchAll(/data-i18n(?:-placeholder|-title|-aria-label)?="([^"]+)"/g)) used.add(m[1]);
  }
  for (const key of used) {
    assert.ok(keys.en.has(key), `data-i18n key ${key} missing in en`);
  }
  for (const l of ['ru', 'de', 'fr']) {
    assert.deepStrictEqual([...keys[l]].sort(), [...keys.en].sort(), `locale ${l} key set differs from en`);
  }
  for (const f of ['popup/popup.js', 'panel/panel.js', 'onboarding.js', 'i18n.js']) {
    for (const m of read(f).matchAll(/getMessage\((["'`])([A-Za-z0-9_]+)\1/g)) {
      if (f.endsWith('.js') && /panel\.js$/.test(f) && m[2].endsWith('_')) continue;
      assert.ok(keys.en.has(m[2]), `getMessage key ${m[2]} in ${f} missing in en`);
    }
  }
});

test('event targets are captured synchronously before async state writes', () => {
  for (const f of ['popup/popup.js', 'panel/panel.js', 'onboarding.js']) {
    for (const [i, line] of read(f).split('\n').entries()) {
      const m = line.match(/e\.target\.(value|checked)/);
      if (!m) continue;
      assert.ok(/^const (value|checked) = e\.target\./.test(line.trim()),
        `${f}:${i + 1} reads e.target.${m[1]} outside a synchronous const capture`);
    }
  }
});

test('no hardcoded UI strings in HTML (title and numeric presets allowed)', () => {
  const allow = ['<title>Color Vision</title>', '<title>Color Vision — panel</title>'];
  for (const f of ['popup/popup.html', 'panel/panel.html', 'onboarding.html']) {
    const src = read(f);
    const body = src.replace(/<head>[\s\S]*?<\/head>/, '');
    for (const m of body.matchAll(/>([^<>]*)</g)) {
      const text = m[1].trim();
      if (!text) continue;
      if (/^[0-9.\s%]+$/.test(text)) continue;
      assert.ok(false, `hardcoded string in ${f}: "${text}"`);
    }
    for (const t of src.matchAll(/<title>[^<]*<\/title>/g)) {
      assert.ok(allow.includes(t[0]), `unexpected title in ${f}: ${t[0]}`);
    }
  }
});

test('PANEL_CSS in panel.js matches panel/panel.css', () => {
  const js = read('panel/panel.js');
  const m = js.match(/const PANEL_CSS = `([\s\S]*?)`;/);
  assert.ok(m, 'PANEL_CSS template literal not found in panel.js');
  const norm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  assert.strictEqual(norm(m[1]), norm(read('panel/panel.css')));
});

test('manifest content_scripts[1] injects panel.js at document_idle', () => {
  const m = JSON.parse(read('manifest.json'));
  assert.strictEqual(m.content_scripts.length, 2);
  assert.deepStrictEqual(m.content_scripts[1].js, ['panel/panel.js']);
  assert.strictEqual(m.content_scripts[1].run_at, 'document_idle');
  assert.strictEqual(m.content_scripts[1].matches[0], '<all_urls>');
  assert.ok(!('all_frames' in m.content_scripts[1]), 'all_frames must be absent (top frame only)');
});

test('panel.js perf guard', () => {
  const src = read('panel/panel.js');
  for (const bad of ['setInterval(', "setAttribute('style'", 'setAttribute("style"', 'new MutationObserver', 'subtree: true']) {
    assert.ok(!src.includes(bad), `forbidden in panel.js: ${bad}`);
  }
});

test('popup.js and panel.js pass node --check', () => {
  for (const f of ['popup/popup.js', 'panel/panel.js']) {
    execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' });
  }
});
