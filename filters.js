const CV = {};

const MACHADO = {
  protan: [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [0.856167, 0.182038, -0.038205, 0.029342, 0.955115, 0.015544, -0.002880, -0.001563, 1.004443],
    [0.734766, 0.334872, -0.069637, 0.051840, 0.919198, 0.028963, -0.004928, -0.004209, 1.009137],
    [0.630323, 0.465641, -0.095964, 0.069181, 0.890046, 0.040773, -0.006308, -0.007724, 1.014032],
    [0.539009, 0.579343, -0.118352, 0.082546, 0.866121, 0.051332, -0.007136, -0.011959, 1.019095],
    [0.458064, 0.679578, -0.137642, 0.092785, 0.846313, 0.060902, -0.007494, -0.016807, 1.024301],
    [0.385450, 0.769005, -0.154455, 0.100526, 0.829802, 0.069673, -0.007442, -0.022190, 1.029632],
    [0.319627, 0.849633, -0.169261, 0.106241, 0.815969, 0.077790, -0.007025, -0.028051, 1.035076],
    [0.259411, 0.923008, -0.182420, 0.110296, 0.804340, 0.085364, -0.006276, -0.034346, 1.040622],
    [0.203876, 0.990338, -0.194214, 0.112975, 0.794542, 0.092483, -0.005222, -0.041043, 1.046265],
    [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998]
  ],
  deutan: [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [0.866435, 0.177704, -0.044139, 0.049567, 0.939063, 0.011370, -0.003453, 0.007233, 0.996220],
    [0.760729, 0.319078, -0.079807, 0.090568, 0.889315, 0.020117, -0.006027, 0.013325, 0.992702],
    [0.675425, 0.433850, -0.109275, 0.125303, 0.847755, 0.026942, -0.007950, 0.018572, 0.989378],
    [0.605511, 0.528560, -0.134071, 0.155318, 0.812366, 0.032316, -0.009376, 0.023176, 0.986200],
    [0.547494, 0.607765, -0.155259, 0.181692, 0.781742, 0.036566, -0.010410, 0.027275, 0.983136],
    [0.498864, 0.674741, -0.173604, 0.205199, 0.754872, 0.039929, -0.011131, 0.030969, 0.980162],
    [0.457771, 0.731899, -0.189670, 0.226409, 0.731012, 0.042579, -0.011595, 0.034333, 0.977261],
    [0.422823, 0.781057, -0.203881, 0.245752, 0.709602, 0.044646, -0.011843, 0.037423, 0.974421],
    [0.392952, 0.823610, -0.216562, 0.263559, 0.690210, 0.046232, -0.011910, 0.040281, 0.971630],
    [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881]
  ],
  tritan: [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [0.926670, 0.092514, -0.019184, 0.021191, 0.964503, 0.014306, 0.008437, 0.054813, 0.936750],
    [0.895720, 0.133330, -0.029050, 0.029997, 0.945400, 0.024603, 0.013027, 0.104707, 0.882266],
    [0.905871, 0.127791, -0.033662, 0.026856, 0.941251, 0.031893, 0.013410, 0.148296, 0.838294],
    [0.948035, 0.089490, -0.037526, 0.014364, 0.946792, 0.038844, 0.010853, 0.193991, 0.795156],
    [1.017277, 0.027029, -0.044306, -0.006113, 0.958479, 0.047634, 0.006379, 0.248708, 0.744913],
    [1.104996, -0.046633, -0.058363, -0.032137, 0.971635, 0.060503, 0.001336, 0.317922, 0.680742],
    [1.193214, -0.109812, -0.083402, -0.058496, 0.979410, 0.079086, -0.002346, 0.403492, 0.598854],
    [1.257728, -0.139648, -0.118081, -0.078003, 0.975409, 0.102594, -0.003316, 0.501214, 0.502102],
    [1.278864, -0.125333, -0.153531, -0.084748, 0.957674, 0.127074, -0.000989, 0.601151, 0.399838],
    [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900]
  ]
};

CV.L = [
  [0.178824, 0.435161, 0.041193],
  [0.034556, 0.271554, 0.038671],
  [0.000300, 0.001843, 0.014671]
];

CV.L_INV = [
  [8.09444, -13.05043, 11.67206],
  [-1.02485, 5.40193, -11.36147],
  [-0.03653, -0.41216, 69.35132]
];

const SHIFT = {
  protan: [[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]],
  deutan: [[1, 0, 0], [0, 0, 0], [-0.3, 0, 1]],
  tritan: [[1, 0, 0], [0, 1, 0], [0, -0.3, 1]]
};

function mul3(a, b) {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    }
  }
  return r;
}

function lerpMat(a, b, k) {
  const r = new Array(9);
  for (let i = 0; i < 9; i++) r[i] = a[i] * k + b[i] * (1 - k);
  return r;
}

CV.decode = function (c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

CV.encode = function (c) {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
};

CV.buildDecodeTable = function () {
  const t = new Array(256);
  for (let i = 0; i < 256; i++) t[i] = CV.decode(i / 255);
  return t;
};

CV.buildEncodeTable = function () {
  const t = new Array(256);
  for (let i = 0; i < 256; i++) t[i] = CV.encode(i / 255);
  return t;
};

CV.formatTable = function (arr) {
  return Array.from(arr, (v) => v.toFixed(7)).join(' ');
};

CV.getSimMatrix = function (kind, severity) {
  const table = MACHADO[kind];
  if (!table) return null;
  const s = Math.min(Math.max(severity, 0), 1);
  const lower = Math.floor(s * 10 + 1e-9);
  const upper = Math.min(lower + 1, 10);
  const alpha = s * 10 - lower;
  const m1 = table[lower];
  const m2 = table[upper];
  return alpha === 0 ? m1.slice() : lerpMat(m2, m1, alpha);
};

CV.getShiftMatrix = function (kind) {
  const e = SHIFT[kind];
  return e ? e.flat() : null;
};

CV.getCorrectionMatrix = function (kind, severity, intensity) {
  const m = CV.getSimMatrix(kind, severity);
  const e = CV.getShiftMatrix(kind);
  if (!m || !e) return null;
  const i = Math.min(Math.max(intensity, 0), 1);
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const errMat = m.map((v, idx) => identity[idx] - v);
  const shifted = mul3(e, errMat);
  const d = new Array(9);
  for (let k = 0; k < 9; k++) d[k] = identity[k] + shifted[k];
  return lerpMat(d, identity, i);
};

function buildSvgWithMatrix(matrix, content) {
  const token = Math.random().toString(36).slice(2, 10);
  const decode = CV.formatTable(CV.buildDecodeTable());
  const encode = CV.formatTable(CV.buildEncodeTable());
  const d = matrix;
  const values = [d[0], d[1], d[2], 0, 0, d[3], d[4], d[5], 0, 0, d[6], d[7], d[8], 0, 0, 0, 0, 0, 1, 0]
    .map((v) => v.toFixed(7)).join(' ');
  const open = content
    ? '<svg id="cv-svg-' + token + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 300 300" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">'
    : '<svg id="cv-svg-' + token + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">';
  return (
    open +
    '<filter id="cv-f-' + token + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">' +
    '<feComponentTransfer in="SourceGraphic" result="lin">' +
    '<feFuncR type="table" tableValues="' + decode + '"/>' +
    '<feFuncG type="table" tableValues="' + decode + '"/>' +
    '<feFuncB type="table" tableValues="' + decode + '"/>' +
    '</feComponentTransfer>' +
    '<feColorMatrix in="lin" type="matrix" values="' + values + '"/>' +
    '<feComponentTransfer>' +
    '<feFuncR type="table" tableValues="' + encode + '"/>' +
    '<feFuncG type="table" tableValues="' + encode + '"/>' +
    '<feFuncB type="table" tableValues="' + encode + '"/>' +
    '</feComponentTransfer>' +
    '</filter>' +
    (content ? '<g filter="url(#cv-f-' + token + ')">' + content + '</g>' : '') +
    '</svg>'
  );
}

CV.buildFilterSvg = function (kind, severity, intensity) {
  return buildSvgWithMatrix(CV.getCorrectionMatrix(kind, severity, intensity) || [1, 0, 0, 0, 1, 0, 0, 0, 1]);
};

CV.buildSimSvg = function (kind) {
  const m = CV.getSimMatrix(kind, 1.0);
  if (!m) return null;
  const colors = ['#d32f2f', '#2e7d32', '#ef6c00', '#f9a825', '#ec407a', '#9e9e9e', '#1e88e5', '#7b1fa2', '#5d4037'];
  let content = '<rect width="300" height="300" fill="#fafafa"/>';
  for (let i = 0; i < 9; i++) {
    const cx = 50 + (i % 3) * 100;
    const cy = 50 + Math.floor(i / 3) * 100;
    content += '<circle cx="' + cx + '" cy="' + cy + '" r="40" fill="' + colors[i] + '"/>';
  }
  return buildSvgWithMatrix(m, content);
};

globalThis.CV = CV;
