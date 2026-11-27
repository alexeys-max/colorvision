const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
require(path.join(root, 'filters.js'));
const CV = globalThis.CV;

function read(p) {
  return fs.readFileSync(path.join(root, p), 'utf8');
}

function countOccurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

test('buildSimSvg returns full decode/encode SVG pipeline', () => {
  const svg = CV.buildSimSvg('deutan');
  assert.ok(typeof svg === 'string' && svg.length > 0);
  assert.ok(svg.includes('<svg id="cv-svg-'));
  assert.ok(svg.includes('<filter id="cv-f-'));
  assert.ok(svg.includes('color-interpolation-filters="sRGB"'));
  assert.ok(svg.includes('tableValues='));
  const decode = CV.formatTable(CV.buildDecodeTable());
  const encode = CV.formatTable(CV.buildEncodeTable());
  assert.ok(svg.includes(decode));
  assert.ok(svg.includes(encode));
  assert.strictEqual((svg.match(/<feComponentTransfer/g) || []).length, 2);
  assert.strictEqual((svg.match(/<feColorMatrix/g) || []).length, 1);
});

test('buildSimSvg feColorMatrix values equal getSimMatrix(kind, 1.0) layout', () => {
  for (const kind of ['protan', 'deutan', 'tritan']) {
    const svg = CV.buildSimSvg(kind);
    const m = svg.match(/<feColorMatrix in="lin" type="matrix" values="([^"]+)"/);
    assert.ok(m, `feColorMatrix values not found for ${kind}`);
    const got = m[1].split(' ').map(Number);
    assert.strictEqual(got.length, 20);
    const d = CV.getSimMatrix(kind, 1.0);
    const expected = [d[0], d[1], d[2], 0, 0, d[3], d[4], d[5], 0, 0, d[6], d[7], d[8], 0, 0, 0, 0, 0, 1, 0]
      .map((v) => Number(v.toFixed(7)));
    assert.deepStrictEqual(got, expected);
  }
});

test('buildSimSvg works for all kinds and matrices differ', () => {
  const values = {};
  for (const kind of ['protan', 'deutan', 'tritan']) {
    const svg = CV.buildSimSvg(kind);
    assert.ok(svg);
    const m = svg.match(/type="matrix" values="([^"]+)"/);
    assert.ok(m);
    values[kind] = m[1];
  }
  assert.notStrictEqual(values.protan, values.deutan);
  assert.notStrictEqual(values.deutan, values.tritan);
  assert.notStrictEqual(values.protan, values.tritan);
  assert.strictEqual(CV.buildSimSvg('nope'), null);
});

test('onboarding DOM-id contract: each id appears exactly once per file', () => {
  const idContract = [
    { id: 'cv-onb-kind', files: ['onboarding.html', 'onboarding.js'] },
    { id: 'cv-onb-intensity', files: ['onboarding.html', 'onboarding.js'] },
    { id: 'cv-onb-skip', files: ['onboarding.html', 'onboarding.js'] },
    { id: 'cv-onb-done', files: ['onboarding.html', 'onboarding.js'] }
  ];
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

test('onboarding.html loads filters.js before onboarding.js', () => {
  const src = read('onboarding.html');
  const fi = src.indexOf('<script src="filters.js"></script>');
  const ii = src.indexOf('<script src="i18n.js"></script>');
  const oi = src.indexOf('<script src="onboarding.js"></script>');
  assert.ok(fi !== -1 && ii !== -1 && oi !== -1);
  assert.ok(fi < ii && ii < oi);
});

test('onboarding i18n contract: data-i18n keys exist in en, locale key sets match', () => {
  const locales = ['en', 'ru', 'de', 'fr'];
  const keys = {};
  for (const l of locales) keys[l] = new Set(Object.keys(JSON.parse(read(path.join('_locales', l, 'messages.json')))));
  const used = new Set();
  for (const m of read('onboarding.html').matchAll(/data-i18n(?:-placeholder|-title|-aria-label)?="([^"]+)"/g)) used.add(m[1]);
  assert.ok(used.size > 0, 'no data-i18n keys found in onboarding.html');
  for (const key of used) assert.ok(keys.en.has(key), `data-i18n key ${key} missing in en`);
  for (const l of ['ru', 'de', 'fr']) {
    assert.deepStrictEqual([...keys[l]].sort(), [...keys.en].sort(), `locale ${l} key set differs from en`);
  }
});

test('criterion E4b(5): no test/diagnose wording in any locale messages', () => {
  for (const l of ['en', 'ru', 'de', 'fr']) {
    const msgs = JSON.parse(read(path.join('_locales', l, 'messages.json')));
    for (const [key, value] of Object.entries(msgs)) {
      const text = [key, value.message, value.description].filter(Boolean).join(' ');
      assert.ok(!/test|diagnos/i.test(text), `${l}: test/diagnos wording in ${key}`);
    }
  }
});
