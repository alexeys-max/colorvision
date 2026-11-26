const CV = {};

CV.buildDecodeTable = function () {
  const t = new Array(256);
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    t[i] = x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  }
  return t;
};

CV.buildEncodeTable = function () {
  const t = new Array(256);
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    t[i] = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  }
  return t;
};

CV.formatTable = function (arr) {
  return Array.from(arr, (v) => v.toFixed(7)).join(' ');
};

const IDENTITY_MATRIX = '1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0';

CV.buildFilterSvg = function (kind, severity, intensity) {
  const token = Math.random().toString(36).slice(2, 10);
  const decode = CV.formatTable(CV.buildDecodeTable());
  const encode = CV.formatTable(CV.buildEncodeTable());
  return (
    '<svg id="cv-svg-' + token + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
    '<filter id="cv-f-' + token + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">' +
    '<feComponentTransfer in="SourceGraphic" result="lin">' +
    '<feFuncR type="table" tableValues="' + decode + '"/>' +
    '<feFuncG type="table" tableValues="' + decode + '"/>' +
    '<feFuncB type="table" tableValues="' + decode + '"/>' +
    '</feComponentTransfer>' +
    '<feColorMatrix in="lin" type="matrix" values="' + IDENTITY_MATRIX + '"/>' +
    '<feComponentTransfer>' +
    '<feFuncR type="table" tableValues="' + encode + '"/>' +
    '<feFuncG type="table" tableValues="' + encode + '"/>' +
    '<feFuncB type="table" tableValues="' + encode + '"/>' +
    '</feComponentTransfer>' +
    '</filter>' +
    '</svg>'
  );
};

globalThis.CV = CV;
