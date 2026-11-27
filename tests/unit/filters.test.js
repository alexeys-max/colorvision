const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

require(path.join(__dirname, '..', '..', 'filters.js'));
const CV = globalThis.CV;

function mulMatVec(m, v) {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
  ];
}

function mulMatMat(a, b) {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    }
  }
  return r;
}

function simLinear(linear, kind, severity) {
  return mulMatVec(CV.getSimMatrix(kind, severity), linear);
}


function linearToXyz(lin) {
  return [
    0.4124564 * lin[0] + 0.3575761 * lin[1] + 0.1804375 * lin[2],
    0.2126729 * lin[0] + 0.7151522 * lin[1] + 0.0721750 * lin[2],
    0.0193339 * lin[0] + 0.1191920 * lin[1] + 0.9503041 * lin[2]
  ];
}

const XN = linearToXyz([1, 1, 1]);

function f(t) {
  return t > 0.008856451679 ? Math.cbrt(t) : (903.3 * t + 16) / 116;
}

function xyzToLab(xyz) {
  const fx = f(xyz[0] / XN[0]);
  const fy = f(xyz[1] / XN[1]);
  const fz = f(xyz[2] / XN[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function linToLab(lin) {
  return xyzToLab(linearToXyz(lin));
}

function deltaE2000(lab1, lab2) {
  const [L1, a1, b1] = lab1;
  const [L2, a2, b2] = lab2;
  const kL = 1, kC = 1, kH = 1;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cbar = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Math.pow(Cbar, 7) / (Math.pow(Cbar, 7) + Math.pow(25, 7))));
  const ap1 = a1 * (1 + G);
  const ap2 = a2 * (1 + G);
  const Cp1 = Math.hypot(ap1, b1);
  const Cp2 = Math.hypot(ap2, b2);
  const hp1 = Math.atan2(b1, ap1) >= 0 ? Math.atan2(b1, ap1) : Math.atan2(b1, ap1) + 2 * Math.PI;
  const hp2 = Math.atan2(b2, ap2) >= 0 ? Math.atan2(b2, ap2) : Math.atan2(b2, ap2) + 2 * Math.PI;
  const dLp = L2 - L1;
  const dCp = Cp2 - Cp1;
  let dhp = 0;
  if (Cp1 * Cp2 !== 0) {
    dhp = hp2 - hp1;
    if (dhp > Math.PI) dhp -= 2 * Math.PI;
    else if (dhp < -Math.PI) dhp += 2 * Math.PI;
  }
  const dHp = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin(dhp / 2);
  const Lbarp = (L1 + L2) / 2;
  const Cbarp = (Cp1 + Cp2) / 2;
  let hbarp = hp1 + hp2;
  if (Cp1 * Cp2 !== 0) {
    if (Math.abs(hp1 - hp2) > Math.PI) hbarp += (hp1 + hp2 < 2 * Math.PI ? 2 * Math.PI : -2 * Math.PI);
    hbarp /= 2;
  } else {
    hbarp /= 1;
  }
  const T = 1 - 0.17 * Math.cos(hbarp - Math.PI / 6) + 0.24 * Math.cos(2 * hbarp) +
    0.32 * Math.cos(3 * hbarp + Math.PI / 30) - 0.20 * Math.cos(4 * hbarp - 63 * Math.PI / 180);
  const dtheta = 30 * Math.PI / 180 * Math.exp(-Math.pow((hbarp - 275 * Math.PI / 180) / (25 * Math.PI / 180), 2));
  const Rc = 2 * Math.sqrt(Math.pow(Cbarp, 7) / (Math.pow(Cbarp, 7) + Math.pow(25, 7)));
  const Sl = 1 + (0.015 * Math.pow(Lbarp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbarp - 50, 2));
  const Sc = 1 + 0.045 * Cbarp;
  const Sh = 1 + 0.015 * Cbarp * T;
  const Rt = -Math.sin(2 * dtheta) * Rc;
  return Math.sqrt(
    Math.pow(dLp / (kL * Sl), 2) +
    Math.pow(dCp / (kC * Sc), 2) +
    Math.pow(dHp / (kH * Sh), 2) +
    Rt * (dCp / (kC * Sc)) * (dHp / (kH * Sh))
  );
}

test('E_protan matches Fidaner 2005 doc/conv_img.m err2mod', () => {
  const e = CV.getShiftMatrix('protan');
  assert.deepStrictEqual(e, [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1]);
});

test('E_deutan/E_tritan match derivation.md justification', () => {
  const ref = fs.readFileSync(path.join(__dirname, '..', 'reference', 'derivation.md'), 'utf8');
  assert.ok(ref.includes('E_deutan') && ref.includes('E_tritan'), 'derivation.md must document both matrices');
  assert.deepStrictEqual(CV.getShiftMatrix('deutan'), [1, 0, 0, 0, 0, 0, -0.3, 0, 1]);
  assert.deepStrictEqual(CV.getShiftMatrix('tritan'), [1, 0, 0, 0, 1, 0, 0, -0.3, 1]);
});

test('L * L^-1 == I (tolerance 1e-4)', () => {
  const p = mulMatMat(CV.L.flat(), CV.L_INV.flat());
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  p.forEach((v, i) => assert.ok(Math.abs(v - I[i]) < 1e-4, 'L*L^-1[' + i + ']=' + v));
});

test('D == I at severity 0 for any intensity (tolerance 1e-6)', () => {
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (const kind of ['protan', 'deutan', 'tritan']) {
    for (const intensity of [0, 0.3, 0.6, 1]) {
      const d = CV.getCorrectionMatrix(kind, 0, intensity);
      d.forEach((v, i) => assert.ok(Math.abs(v - I[i]) < 1e-6, kind + ' int=' + intensity + ' [' + i + ']=' + v));
    }
  }
});

test('decode/encode tables within 1/510 of spec formulas (independent reference)', () => {
  // Reference straight from the sRGB spec (plan §4.4), deliberately NOT CV.decode/CV.encode:
  // comparing the table against the same function that built it would be a tautology.
  const specDecode = (x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  const specEncode = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);
  for (const [table, fn] of [[CV.buildDecodeTable(), specDecode], [CV.buildEncodeTable(), specEncode]]) {
    for (let i = 0; i < 256; i++) {
      const exact = fn(i / 255);
      assert.ok(Math.abs(table[i] - exact) <= 1 / 510, 'table[' + i + '] diff=' + Math.abs(table[i] - exact));
    }
  }
});

test('formatTable roundtrip keeps 1/510 accuracy (SVG string path)', () => {
  const svg = CV.buildFilterSvg('deutan', 1.0, 0.6);
  const values = svg.match(/tableValues="([^"]+)"/g).map((m) => m.match(/"([^"]+)"/)[1].split(' ').map(Number));
  assert.strictEqual(values.length, 6, 'expected 6 tableValues blocks (decode+encode × RGB)');
  const refs = [CV.buildDecodeTable(), CV.buildDecodeTable(), CV.buildDecodeTable(), CV.buildEncodeTable(), CV.buildEncodeTable(), CV.buildEncodeTable()];
  values.forEach((parsed, idx) => {
    assert.strictEqual(parsed.length, 256);
    for (let i = 0; i < 256; i++) {
      assert.ok(Math.abs(parsed[i] - refs[idx][i]) <= 1 / 510, 'block ' + idx + ' [' + i + '] diff');
    }
  });
});

test('buildSimSvg applies its filter to the preview content', () => {
  const svg = CV.buildSimSvg('deutan');
  assert.ok(svg.includes('filter="url(#cv-f-'), 'content is not wrapped in a filtered group');
  assert.strictEqual((svg.match(/<circle /g) || []).length, 9, 'expected 9 preview circles');
  const token = svg.match(/filter id="cv-f-([^"]+)"/)[1];
  assert.ok(svg.includes('filter="url(#cv-f-' + token + ')"'), 'group must reference its own filter token');
  assert.strictEqual((svg.match(/filter="url\(#cv-f-/g) || []).length, 1, 'only the content group carries the filter');
});

const PAIRS = {
  redGreen: [[220, 40, 40], [40, 180, 60]],
  orangeYellow: [[240, 150, 30], [235, 220, 60]],
  pinkGray: [[230, 150, 170], [150, 150, 150]],
  blueViolet: [[40, 70, 210], [130, 60, 200]],
  brownGreen: [[140, 90, 40], [80, 150, 60]]
};

const distortions = [];

for (const kind of ['protan', 'deutan', 'tritan']) {
  test('double pass: ' + kind + ' raises distinguishability above JND', () => {
    for (const [name, [a, b]] of Object.entries(PAIRS)) {
      const linA = a.map((v) => v / 255).map(CV.decode);
      const linB = b.map((v) => v / 255).map(CV.decode);
      const M = CV.getSimMatrix(kind, 1.0);
      const D = CV.getCorrectionMatrix(kind, 1.0, 1.0);
      const simCA = mulMatVec(M, mulMatVec(D, linA));
      const simCB = mulMatVec(M, mulMatVec(D, linB));
      const base = deltaE2000(linToLab(mulMatVec(M, linA)), linToLab(mulMatVec(M, linB)));
      const corrected = deltaE2000(linToLab(simCA), linToLab(simCB));
      const distortionA = deltaE2000(linToLab(mulMatVec(M, linA)), linToLab(simCA));
      const distortionB = deltaE2000(linToLab(mulMatVec(M, linB)), linToLab(simCB));
      const pass = corrected >= (kind === 'tritan' ? 1.0 : Math.max(1.0, base));
      distortions.push({ kind, pair: name, base: +base.toFixed(3), corrected: +corrected.toFixed(3), distortionA: +distortionA.toFixed(3), distortionB: +distortionB.toFixed(3), pass });
      if (kind === 'tritan') {
        assert.ok(corrected >= 1.0, `${kind}/${name}: corrected ΔE=${corrected.toFixed(3)} < JND 1.0`);
      } else {
        assert.ok(
          corrected >= Math.max(1.0, base),
          `${kind}/${name}: corrected ΔE=${corrected.toFixed(3)} < max(JND, base=${base.toFixed(3)})`
        );
      }
    }
  });
}

test('distortion measure (ΔE sim(orig) vs sim(corrected)) recorded, threshold reportable', () => {
  assert.strictEqual(distortions.length, 15);
  const failedGate = distortions.filter((d) => !d.pass);
  assert.ok(
    failedGate.every((d) => d.kind === 'tritan'),
    'gate failures outside tritan are not allowed: ' + JSON.stringify(failedGate)
  );
  const maxDist = Math.max(...distortions.map((d) => Math.max(d.distortionA, d.distortionB)));
  fs.writeFileSync(
    path.join(__dirname, '..', 'reference', 'double-pass.json'),
    JSON.stringify(distortions, null, 2) + '\n'
  );
  assert.ok(maxDist > 0, 'distortion values must be positive');
});

test('out-of-gamut fractions recorded in gamut.json', () => {
  const gamut = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'reference', 'gamut.json'), 'utf8'));
  const computed = computeGamutFractions(32);
  const results = [];
  for (const kind of ['protan', 'deutan', 'tritan']) {
    for (const intensity of [1.0, 0.6]) {
      const entry = gamut.find((g) => g.kind === kind && g.intensity === intensity && g.severity === 1.0);
      assert.ok(entry, `missing gamut entry ${kind} @ ${intensity}`);
      const c = computed.find((g) => g.kind === kind && g.intensity === intensity);
      assert.ok(
        Math.abs(entry.outOfGamutFraction - c.outOfGamutFraction) <= 0.01,
        `gamut.json stale: ${kind}@${intensity} stored ${entry.outOfGamutFraction}, computed ${c.outOfGamutFraction}`
      );
      results.push(entry);
    }
  }
  fs.writeFileSync(path.join(__dirname, '..', 'reference', 'gamut.json'), JSON.stringify(computed.map((g) => ({ ...g, severity: 1.0 })), null, 2) + '\n');
});

function computeGamutFractions(N) {
  const results = [];
  for (const kind of ['protan', 'deutan', 'tritan']) {
    for (const intensity of [1.0, 0.6]) {
      const D = CV.getCorrectionMatrix(kind, 1.0, intensity);
      let total = 0;
      let out = 0;
      for (let r = 0; r < N; r++) {
        for (let g = 0; g < N; g++) {
          for (let b = 0; b < N; b++) {
            const lin = [(r + 0.5) / N, (g + 0.5) / N, (b + 0.5) / N];
            const o = mulMatVec(D, lin);
            total++;
            if (o.some((c) => c < -1e-9 || c > 1 + 1e-9)) out++;
          }
        }
      }
      results.push({ kind, severity: 1.0, intensity, outOfGamutFraction: +(out / total).toFixed(4) });
    }
  }
  return results;
}
