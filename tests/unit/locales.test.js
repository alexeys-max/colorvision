const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const locales = ['en', 'ru', 'de', 'fr'];

function load(locale) {
  return JSON.parse(fs.readFileSync(path.join(root, '_locales', locale, 'messages.json'), 'utf8'));
}

test('all messages.json parse', () => {
  for (const l of locales) load(l);
});

test('en keys == keys of every other locale', () => {
  const en = Object.keys(load('en')).sort();
  for (const l of ['ru', 'de', 'fr']) {
    assert.deepStrictEqual(Object.keys(load(l)).sort(), en, `locale ${l} key set differs from en`);
  }
});

test('every en message is non-empty', () => {
  const en = load('en');
  for (const [key, val] of Object.entries(en)) {
    assert.ok(val.message && val.message.length > 0, `empty message: ${key}`);
    assert.ok(val.description && val.description.length > 0, `missing description in en: ${key}`);
  }
});
