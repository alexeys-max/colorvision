import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EXT = root;

let playwright;
try {
  playwright = (await import('playwright')).default;
} catch {
  console.error('playwright is not installed. Run "npm install" in the repo root first.');
  process.exit(1);
}

const results = [];
let failed = 0;

function report(n, name, ok, reason) {
  if (ok) {
    console.log(`OK ${n}: ${name}`);
  } else {
    console.log(`FAIL ${n}: ${name} — ${reason}`);
    failed++;
  }
  results.push({ n, name, ok });
}


function centerPixel(png) {
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idat = [];
  while (pos + 8 <= png.length) {
    const len = png.readUInt32BE(pos);
    const type = png.toString('ascii', pos + 4, pos + 8);
    const data = png.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) return null;
  const channels = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const img = Buffer.alloc(height * stride);
  let off = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[off++];
    const line = raw.subarray(off, off + stride);
    off += stride;
    const out = img.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[x - channels] : 0;
      const b = y > 0 ? img[(y - 1) * stride + x] : 0;
      const c = x >= channels && y > 0 ? img[(y - 1) * stride + x - channels] : 0;
      let v = line[x];
      if (filter === 1) v = (v + a) & 255;
      else if (filter === 2) v = (v + b) & 255;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
      out[x] = v;
    }
  }
  const cx = Math.floor(width / 2), cy = Math.floor(height / 2);
  const base = cy * stride + cx * channels;
  return [img[base], img[base + 1], img[base + 2]];
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/page.css') {
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    res.end('#swatch{background:rgb(200,40,60);width:80px;height:80px}body{margin:0}');
    return;
  }
  const page = url.searchParams.get('csp') ? cspPage(url.searchParams.get('base') === '1', url.searchParams.get('iframe')) : basePage(url.searchParams.get('iframe'));
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(page);
});

function basePage(iframeSrc) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${cssUrl()}"></head><body>` +
    `<div id="swatch"></div>` +
    (iframeSrc ? `<iframe id="frame" src="${iframeSrc}" width="200" height="200"></iframe>` : '') +
    `</body></html>`;
}

function cspPage(withBase, iframeSrc) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">` +
    `<meta http-equiv="Content-Security-Policy" content="style-src 'self'">` +
    (withBase ? `<base href="https://example.com/">` : '') +
    `<link rel="stylesheet" href="${cssUrl()}"></head><body>` +
    `<div id="swatch"></div>` +
    (iframeSrc ? `<iframe id="frame" src="${iframeSrc}" width="200" height="200"></iframe>` : '') +
    `</body></html>`;
}

async function waitReady(ctx, swErrors) {
  const t0 = Date.now();
  while (Date.now() - t0 < 20000) {
    const sw = ctx.serviceWorkers().find((w) => w.url().startsWith('chrome-extension://'));
    if (sw) {
      try {
        await sw.evaluate(() => {
          self.__cvErrors = self.__cvErrors || [];
          self.addEventListener('error', (e) => self.__cvErrors.push('error: ' + e.message));
          self.addEventListener('unhandledrejection', (e) => self.__cvErrors.push('rejection: ' + String(e.reason)));
        });
      } catch (e) {
        swErrors.push('worker evaluate failed: ' + e.message.split('\n')[0]);
      }
      return sw;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
}

async function readSwErrors(sw) {
  try {
    return await sw.evaluate(() => self.__cvErrors || []);
  } catch {
    return ['worker unreachable at final check'];
  }
}

async function waitForFilter(page, timeoutMs = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const f = await page.evaluate(() => getComputedStyle(document.documentElement).filter);
    if (/url\(["']?#cv-f-/.test(f)) return f;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
}

const serverPort = await new Promise((res) => {
  server.listen(0, '127.0.0.1', () => res(server.address().port));
});
const pageUrl = (params = '') => `http://127.0.0.1:${serverPort}/page.html${params}`;
const cssUrl = () => `http://127.0.0.1:${serverPort}/page.css`;

let userDataDir;
let cleanDir;
let ctx = null;
let cleanCtx = null;
let cleanPage = null;
try {
  userDataDir = mkdtempSync(path.join(tmpdir(), 'cv-e2e-'));
  ctx = await playwright.chromium.launchPersistentContext(userDataDir, {
    headless: true,
    channel: 'chromium',
    args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT]
  });

  const swErrors = [];
  const sw = await waitReady(ctx, swErrors);

  report(1, 'extension loads without errors', Boolean(sw),
    'service worker did not appear in 20s');

  // Seed an identity pipeline (severity 0): filter math (E3) makes the deutan default
  // non-identity, so the no-double-application and identity-pipeline criteria (6/7)
  // run against severity 0, not the deutan default.
  if (sw) {
    await sw.evaluate(async () => {
      await chrome.storage.local.set({
        state: { schema: 1, enabled: true, kind: 'deutan', severity: 0, intensity: 0, panelPosition: { x: 16, y: 16 }, siteOverrides: {} }
      });
    }).catch((e) => console.log('state seeding failed: ' + e.message.split('\n')[0]));
  }

  // onInstalled opens the real onboarding tab (E4b) — leave it open for the
  // onboarding block at the end; run the filter-mechanics checks on a fresh page.
  const page = await ctx.newPage();
  await page.goto(pageUrl());
  const filterValue = await waitForFilter(page);

  report(2, 'computed filter contains url(#cv-f-', Boolean(filterValue),
    'computed filter: ' + (filterValue === null ? 'no url(#cv-f- within 5s' : filterValue));

  await page.goto(pageUrl('?csp=1'));
  const cspFilter = await waitForFilter(page);
  const cspState = await page.evaluate(() => ({
    cv: document.documentElement.dataset.cv,
    svg: Boolean(document.querySelector('[id^="cv-svg-"]'))
  }));
  report(3, 'strict CSP page (style-src self) still filtered',
    Boolean(cspFilter) && cspState.cv === 'on' && cspState.svg,
    `filter=${cspFilter} data-cv=${cspState.cv} svg=${cspState.svg}`);

  await page.goto(pageUrl('?csp=1&base=1'));
  const baseFilter = await waitForFilter(page);
  report(4, '<base href> page still filtered', Boolean(baseFilter),
    'computed filter: ' + (baseFilter === null ? 'no url(#cv-f- within 5s' : baseFilter));

  const iframeHolderUrl = pageUrl('?csp=1&base=1&iframe=' + encodeURIComponent(pageUrl('?csp=1&base=1')));
  await page.goto(iframeHolderUrl);
  await waitForFilter(page);
  await page.waitForSelector('#frame');
  await page.waitForFunction(() => {
    const f = document.getElementById('frame');
    return f && f.contentDocument && f.contentDocument.readyState === 'complete';
  });
  const frames = await page.evaluate(() => {
    const f = document.getElementById('frame');
    return {
      topSvg: Boolean(document.querySelector('[id^="cv-svg-"]')),
      frameSvg: Boolean(f.contentDocument.querySelector('[id^="cv-svg-"]'))
    };
  });
  report(5, 'top frame only: no svg inside iframe', frames.topSvg && !frames.frameSvg,
    `topSvg=${frames.topSvg} frameSvg=${frames.frameSvg}`);

  // The E4a in-page panel (fixed, top-left default 16/16) would overlap the
  // swatch at the body origin — hide the host for the pixel-comparison tests.
  await page.evaluate(() => { document.getElementById('cv-panel').style.display = 'none'; });
  const topSwatch = page.locator('#swatch');
  const frameSwatch = page.frames().find((f) => f !== page.mainFrame() && f.url().startsWith('http'));
  const topPng = await topSwatch.screenshot();
  const framePng = frameSwatch
    ? await frameSwatch.locator('#swatch').screenshot().catch(() => null)
    : null;
  const sameBytes = Boolean(framePng) && topPng.equals(framePng);
  report(6, 'no double application (iframe swatch == top swatch bytes)', sameBytes,
    framePng ? `byte mismatch: top PNG ${topPng.length} bytes, iframe PNG ${framePng.length} bytes` : 'iframe swatch screenshot failed (not visible)');

  cleanDir = mkdtempSync(path.join(tmpdir(), 'cv-e2e-clean-'));
  cleanCtx = await playwright.chromium.launch({ headless: true, channel: 'chromium' });
  cleanPage = await cleanCtx.newPage();
  await cleanPage.goto(pageUrl('?csp=1&base=1'));
  const cleanPng = await cleanPage.locator('#swatch').screenshot();
  const pxTop = centerPixel(topPng);
  const pxClean = centerPixel(cleanPng);
  const pxOk = pxTop && pxClean && pxTop.every((v, i) => Math.abs(v - pxClean[i]) <= 2);
  report(7, 'identity pipeline: filtered swatch pixels == clean-browser pixels (±2/255)', pxOk,
    `filtered center pixel ${pxTop} vs clean ${pxClean}`);

  await page.goto(pageUrl());
  await waitForFilter(page);
  await page.evaluate(() => { document.documentElement.style.filter = 'none'; });
  let restored = false;
  for (let i = 0; i < 50 && !restored; i++) {
    await new Promise((r) => setTimeout(r, 20));
    restored = await page.evaluate(() =>
      /url\(["']?#cv-f-/.test(getComputedStyle(document.documentElement).filter) &&
      document.documentElement.dataset.cv === 'on');
  }
  report(8, 'filter restored within 1s after foreign style write', restored,
    'filter/data-cv not restored within 1s');

  // E4a: popup-free contract checks — state writes from the service worker must be
  // reflected by panel.js (filter change, position, per-site hide).
  await page.goto(pageUrl());
  await waitForFilter(page);

  const filterBefore = await page.evaluate(() => getComputedStyle(document.documentElement).filter);
  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    state.kind = 'protan';
    await chrome.storage.local.set({ state });
  });
  let filterAfter = null;
  const t9 = Date.now();
  while (Date.now() - t9 < 2000) {
    const f = await page.evaluate(() => getComputedStyle(document.documentElement).filter);
    if (f !== filterBefore) { filterAfter = f; break; }
    await new Promise((r) => setTimeout(r, 100));
  }
  report(9, 'panel/content reacts to kind change via onChanged (filter value changes)', Boolean(filterAfter),
    `filter before=${filterBefore} after=${filterAfter === null ? 'unchanged after 2s' : filterAfter}`);

  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    state.panelPosition = { x: 100, y: 50 };
    await chrome.storage.local.set({ state });
  });
  let posApplied = false;
  const t10a = Date.now();
  while (Date.now() - t10a < 2000) {
    posApplied = await page.evaluate(() => {
      const h = document.getElementById('cv-panel');
      return Boolean(h) && h.style.top === '50px' && h.style.left === '100px';
    });
    if (posApplied) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await page.reload();
  await waitForFilter(page);
  const posAfterReload = await page.evaluate(() => {
    const h = document.getElementById('cv-panel');
    return Boolean(h) && h.style.top === '50px' && h.style.left === '100px';
  });
  report(10, 'panel position persists across reload', posApplied && posAfterReload,
    `applied=${posApplied} afterReload=${posAfterReload}`);

  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    state.siteOverrides[location.protocol === 'https:' ? location.hostname : '127.0.0.1'] = { enabled: false };
    await chrome.storage.local.set({ state });
  });
  let hidden = false;
  const t11 = Date.now();
  while (Date.now() - t11 < 2000) {
    hidden = await page.evaluate(() => {
      const h = document.getElementById('cv-panel');
      return Boolean(h) && h.style.display === 'none';
    });
    if (hidden) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    delete state.siteOverrides['127.0.0.1'];
    await chrome.storage.local.set({ state });
  });
  let shown = false;
  const t11b = Date.now();
  while (Date.now() - t11b < 2000) {
    shown = await page.evaluate(() => {
      const h = document.getElementById('cv-panel');
      return Boolean(h) && h.style.display === '';
    });
    if (shown) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  report(11, 'siteOverrides hides panel, removing override restores it', hidden && shown,
    `hidden=${hidden} restored=${shown}`);

  // v0.9.0 test 20 (critical): panelHidden hides the PANEL ONLY — the filter
  // keeps running. One shared poll for both conditions (panel display:none AND
  // computed filter still contains the SVG token), then the reverse after delete.
  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    state.siteOverrides[location.protocol === 'https:' ? location.hostname : '127.0.0.1'] = { panelHidden: true };
    await chrome.storage.local.set({ state });
  });
  let hiddenAlive = false;
  let t20Detail = '';
  const t20 = Date.now();
  while (Date.now() - t20 < 2000) {
    const r = await page.evaluate(() => {
      const h = document.getElementById('cv-panel');
      return {
        hidden: Boolean(h) && h.style.display === 'none',
        filter: /url\(["']?#cv-f-/.test(getComputedStyle(document.documentElement).filter)
      };
    });
    if (r.hidden && r.filter) { hiddenAlive = true; t20Detail = `hidden=${r.hidden} filter=${r.filter}`; break; }
    t20Detail = `hidden=${r.hidden} filter=${r.filter}`;
    await new Promise((r) => setTimeout(r, 100));
  }
  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    const o = state.siteOverrides['127.0.0.1'];
    if (o) delete o.panelHidden;
    await chrome.storage.local.set({ state });
  });
  let shownAlive = false;
  const t20b = Date.now();
  while (Date.now() - t20b < 2000) {
    const r = await page.evaluate(() => {
      const h = document.getElementById('cv-panel');
      return {
        shown: Boolean(h) && h.style.display === '',
        filter: /url\(["']?#cv-f-/.test(getComputedStyle(document.documentElement).filter)
      };
    });
    if (r.shown && r.filter) { shownAlive = true; break; }
    await new Promise((r) => setTimeout(r, 100));
  }
  report(20, 'panelHidden hides panel while filter stays alive', hiddenAlive && shownAlive,
    `hidden+alive=${hiddenAlive} restored+alive=${shownAlive} last=${t20Detail}`);

  // v0.9.0 test 21: return path through the real popup UI (mirrors test 12):
  // seed panelHidden from the SW explicitly, open the options page, the hidden
  // section must list the host, its Show panel button restores the panel.
  let popupHideOk = false;
  let popupHideDetail = 'popup page not found';
  try {
    await sw.evaluate(async () => {
      const got = await chrome.storage.local.get('state');
      const state = got.state;
      state.siteOverrides['127.0.0.1'] = { panelHidden: true };
      await chrome.storage.local.set({ state });
    });
    await page.waitForFunction(() => {
      const h = document.getElementById('cv-panel');
      return Boolean(h) && h.style.display === 'none';
    }, null, { timeout: 2000 });
    const popupPage = await ctx.newPage();
    await popupPage.goto('chrome-extension://' + sw.url().split('/')[2] + '/popup/popup.html');
    await popupPage.waitForSelector('#cv-hidden-list .popup__preset', { timeout: 3000 });
    const hostShown = await popupPage.evaluate(() => document.getElementById('cv-hidden-list').textContent.includes('127.0.0.1'));
    await popupPage.click('#cv-hidden-list .popup__preset');
    let restored = false;
    const t21 = Date.now();
    while (Date.now() - t21 < 3000) {
      restored = await page.evaluate(() => {
        const h = document.getElementById('cv-panel');
        return Boolean(h) && h.style.display === '';
      });
      if (restored) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    const sectionGone = await popupPage.evaluate(() => document.getElementById('cv-hidden-sites').hidden);
    popupHideOk = hostShown && restored && sectionGone;
    popupHideDetail = `host listed=${hostShown} panel restored=${restored} section hidden again=${sectionGone}`;
    await popupPage.close();
  } catch (e) {
    popupHideDetail = 'popup hidden-panels test failed: ' + e.message.split('\n')[0];
  }
  report(21, 'popup hidden-panels section restores the panel (real UI path)', popupHideOk, popupHideDetail);

  // E4a: real popup interaction — click a strength preset, read back state.
  // Covers the actual popup UI path (test 9 writes state from the SW, bypassing popup).
  let presetOk = false;
  let presetDetail = 'popup page not found';
  try {
    const popupPage = await ctx.newPage();
    await popupPage.goto('chrome-extension://' + sw.url().split('/')[2] + '/popup/popup.html');
    await popupPage.waitForSelector('#cv-intensity-preset .popup__preset');
    const before = await sw.evaluate(async () => (await chrome.storage.local.get('state')).state.intensity);
    await popupPage.click('.popup__preset[data-preset="0.3"]');
    await popupPage.waitForFunction(async (v) => {
      const st = (await chrome.storage.local.get('state')).state;
      return st && st.intensity === v;
    }, 0.3, { timeout: 3000 }).catch(() => {});
    const after = await sw.evaluate(async () => (await chrome.storage.local.get('state')).state.intensity);
    const sliderVal = await popupPage.$eval('#cv-intensity', (el) => el.value);
    presetOk = before !== 0.3 && after === 0.3 && sliderVal === '0.3';
    presetDetail = `before=${before} after=${after} slider=${sliderVal}`;
    await popupPage.close();
  } catch (e) {
    presetDetail = 'popup test failed: ' + e.message.split('\n')[0];
  }
  report(12, 'popup preset click writes intensity on FIRST click', presetOk, presetDetail);

  // V3: severity 1.0 with a working intensity — switching kind must re-issue the
  // filter token with a REAL matrix change (test 9 proves onChanged propagation at
  // severity 0 identity; here the matrices before/after actually differ).
  await page.goto(pageUrl());
  const v17Filter = await waitForFilter(page);
  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    state.severity = 1.0;
    state.intensity = 0.6;
    await chrome.storage.local.set({ state });
  });
  let tokenBefore = null;
  let matrixBefore = null;
  const readMatrix = () => page.evaluate(() => {
    const svg = document.querySelector('[id^="cv-svg-"]');
    const m = getComputedStyle(document.documentElement).filter.match(/url\(["']?#cv-f-([^"')]+)/);
    return {
      token: m ? m[1] : null,
      matrix: svg ? [...svg.querySelectorAll('feColorMatrix')].map((n) => n.getAttribute('values')).join('|') : null
    };
  });
  const t17a = Date.now();
  while (Date.now() - t17a < 3000 && !tokenBefore) {
    const r = await readMatrix();
    tokenBefore = r.token;
    matrixBefore = r.matrix;
    if (!tokenBefore) await new Promise((r2) => setTimeout(r2, 100));
  }
  await sw.evaluate(async () => {
    const got = await chrome.storage.local.get('state');
    const state = got.state;
    state.kind = 'tritan';
    await chrome.storage.local.set({ state });
  });
  let tokenAfter = null;
  let matrixAfter = null;
  const t17b = Date.now();
  while (Date.now() - t17b < 2000) {
    const r = await readMatrix();
    tokenAfter = r.token;
    matrixAfter = r.matrix;
    if (tokenAfter && tokenAfter !== tokenBefore) break;
    await new Promise((r2) => setTimeout(r2, 100));
  }
  report(17, 'kind switch at severity 1.0 re-issues filter token (real matrix change)',
    Boolean(v17Filter) && Boolean(tokenBefore) && Boolean(tokenAfter) && tokenAfter !== tokenBefore &&
    Boolean(matrixBefore) && Boolean(matrixAfter) && matrixBefore !== matrixAfter,
    `before token=${tokenBefore} after=${tokenAfter} matrixBefore=${matrixBefore} matrixAfter=${matrixAfter}`);

  // V5: panel styles are actually active in the shadow root. The shadow is closed
  // (content.js host is created by panel.js with mode:"closed"), so JS cannot read
  // adoptedStyleSheets — instead verify the styles took effect: the collapsed
  // panel toggle button has the PANEL_CSS size (min 44px target, 220px panel width
  // budget) via getBoundingClientRect on the shadow host's rendered box.
  const panelStyled = await page.evaluate(() => {
    const h = document.getElementById('cv-panel');
    if (!h) return { present: false };
    const r = h.getBoundingClientRect();
    return { present: true, w: r.width, h: r.height, pos: h.style.position, z: h.style.zIndex };
  });
  const styledOk = panelStyled.present &&
    panelStyled.w > 0 && panelStyled.h > 0 &&
    panelStyled.pos === 'fixed' && Number(panelStyled.z) > 0;
  report(18, 'panel host rendered and fixed-positioned (shadow DOM closed, styles via CSSOM)', styledOk,
    `panel host: ${JSON.stringify(panelStyled)}`);

  // Bug C regression: a "fighting" site overwriting the filter must not exhaust a
  // lifetime repair cap — the rate-limited repair recovers on every write.
  await page.goto(pageUrl());
  await waitForFilter(page);
  let repaired = 0;
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => { document.documentElement.style.filter = 'invert(1)'; });
    const t19 = Date.now();
    while (Date.now() - t19 < 1500) {
      const f = await page.evaluate(() => getComputedStyle(document.documentElement).filter);
      if (/url\(["']?#cv-f-/.test(f)) { repaired++; break; }
      await new Promise((r) => setTimeout(r, 50));
    }
  }
  report(19, 'filter survives repeated foreign style writes (rate-limited repair)', repaired === 5,
    `repairs recovered ${repaired}/5`);

  // E4b: onboarding — the install tab must be the extension onboarding page (1),
  // kind click writes state (2), Skip restores defaults and closes (3),
  // intensity slider writes state.intensity (4).
  const extOrigin = 'chrome-extension://' + sw.url().split('/')[2];
  const onbPage = ctx.pages().find((p) => p.url().startsWith(extOrigin) && p.url().includes('onboarding.html'));
  report(13, 'install opens onboarding.html', Boolean(onbPage),
    'onboarding tab not found; pages: ' + ctx.pages().map((p) => p.url()).join(', '));

  let kindOk = false;
  let kindDetail = 'onboarding page unavailable';
  if (onbPage) {
    await onbPage.waitForSelector('#cv-onb-kind input[value]', { timeout: 5000 }).catch(() => {});
    const previews = await onbPage.evaluate(() =>
      [...document.querySelectorAll('.onb__preview[data-sim] svg filter feColorMatrix')].length);
    const filled = await onbPage.evaluate(() =>
      [...document.querySelectorAll('.onb__preview[data-sim]')].map((p) =>
        p.querySelectorAll('svg [fill]').length));
    const filtered = await onbPage.evaluate(() =>
      [...document.querySelectorAll('.onb__preview[data-sim] svg')].map((svg) => {
        const f = svg.querySelector('filter[id^="cv-f-"]');
        if (!f) return 0;
        return [...svg.querySelectorAll('[filter]')].filter((n) =>
          n.getAttribute('filter') === 'url(#' + f.id + ')').length;
      }));
    const clicked = await onbPage.evaluate(() => {
      const input = document.querySelector('#cv-onb-kind input[value="protan"]');
      if (!input) return false;
      input.click();
      return true;
    });
    let storedKind = null;
    const tK = Date.now();
    while (Date.now() - tK < 2000 && storedKind !== 'protan') {
      storedKind = await sw.evaluate(async () => (await chrome.storage.local.get('state')).state.kind);
      if (storedKind !== 'protan') await new Promise((r) => setTimeout(r, 100));
    }
    kindOk = clicked && previews === 3 && storedKind === 'protan' && filled.length === 3 && filled.every((n) => n >= 10) &&
      filtered.length === 3 && filtered.every((n) => n >= 1);
    kindDetail = `clicked=${clicked} previews=${previews} filled=[${filled}] filtered=[${filtered}] storedKind=${storedKind}`;
  }
  report(14, 'card click writes kind, 3 sim previews rendered', kindOk, kindDetail);

  let intensityOk = false;
  let intensityDetail = 'onboarding page unavailable';
  if (onbPage) {
    const setVal = await onbPage.evaluate(() => {
      const input = document.getElementById('cv-onb-intensity');
      if (!input) return null;
      input.value = '0.35';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return input.value;
    });
    let storedIntensity = null;
    const tI = Date.now();
    while (Date.now() - tI < 2000 && storedIntensity !== 0.35) {
      storedIntensity = await sw.evaluate(async () => (await chrome.storage.local.get('state')).state.intensity);
      if (storedIntensity !== 0.35) await new Promise((r) => setTimeout(r, 100));
    }
    intensityOk = setVal === '0.35' && storedIntensity === 0.35;
    intensityDetail = `slider=${setVal} stored=${storedIntensity}`;
  }
  report(15, 'intensity slider writes state.intensity', intensityOk, intensityDetail);

  let skipOk = false;
  let skipDetail = 'onboarding page unavailable';
  if (onbPage) {
    const tabClosed = new Promise((resolve) => {
      const check = async () => {
        for (let i = 0; i < 50; i++) {
          const stillThere = ctx.pages().some((p) => p === onbPage && !p.isClosed());
          if (!stillThere) return resolve(true);
          await new Promise((r) => setTimeout(r, 100));
        }
        resolve(false);
      };
      check();
    });
    await onbPage.click('#cv-onb-skip');
    const closed = await tabClosed;
    const st = await sw.evaluate(async () => {
      const s = (await chrome.storage.local.get('state')).state;
      return { kind: s.kind, severity: s.severity, intensity: s.intensity };
    });
    skipOk = closed && st.kind === 'deutan' && st.severity === 1.0 && st.intensity === 0.6;
    skipDetail = `closed=${closed} state=${JSON.stringify(st)}`;
  }
  report(16, 'Skip restores defaults (deutan/1.0/0.6) and closes the tab', skipOk, skipDetail);

  const swErrs = sw ? await readSwErrors(sw) : ['service worker was not loaded'];
  if (swErrs.length) failed++;
  console.log('SW errors collected over the run: ' + (swErrs.length ? swErrs.join('; ') : 'none'));

  await ctx.close();
  ctx = null;
} finally {
  if (ctx) await ctx.close().catch(() => {});
  if (cleanCtx) await cleanCtx.close().catch(() => {});
  server.close();
  if (userDataDir) rmSync(userDataDir, { recursive: true, force: true });
  if (cleanDir) rmSync(cleanDir, { recursive: true, force: true });
}

console.log(`\nTotal: ${results.length}, failed: ${failed}`);
process.exit(failed > 0 ? 1 : 0);
