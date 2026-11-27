const KINDS = ['protan', 'deutan', 'tritan'];

const DEFAULT_STATE = { schema: 1, enabled: true, kind: 'deutan', severity: 1.0, intensity: 0.6, panelPosition: { x: 16, y: 16 }, siteOverrides: {} };

function sanitizeState(state) {
  const s = state && typeof state === 'object' ? state : {};
  if (typeof s.schema !== 'number' || s.schema > 1) return Object.assign({}, DEFAULT_STATE);
  return {
    schema: 1,
    enabled: Boolean(s.enabled),
    kind: KINDS.includes(s.kind) ? s.kind : 'deutan',
    severity: typeof s.severity === 'number' && s.severity >= 0.1 && s.severity <= 1.0 ? s.severity : 1.0,
    intensity: typeof s.intensity === 'number' && s.intensity >= 0 && s.intensity <= 1 ? s.intensity : 0.6,
    panelPosition: s.panelPosition && typeof s.panelPosition === 'object' ? s.panelPosition : { x: 16, y: 16 },
    siteOverrides: s.siteOverrides && typeof s.siteOverrides === 'object' ? s.siteOverrides : {}
  };
}

const kindGroup = document.getElementById('cv-onb-kind');
const intensityInput = document.getElementById('cv-onb-intensity');
const skipButton = document.getElementById('cv-onb-skip');
const doneButton = document.getElementById('cv-onb-done');

function reflect(state) {
  const radio = kindGroup.querySelector(`input[value="${state.kind}"]`);
  if (radio) radio.checked = true;
  for (const label of kindGroup.querySelectorAll('.onb__card')) {
    const input = label.querySelector('input');
    label.classList.toggle('onb__card--active', Boolean(input && input.checked));
  }
  intensityInput.value = String(state.intensity);
}

function updateState(mutate) {
  chrome.storage.local.get('state', (got) => {
    const state = sanitizeState(got ? got.state : null);
    mutate(state);
    chrome.storage.local.set({ state });
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.state) return;
  reflect(sanitizeState(changes.state.newValue));
});

kindGroup.addEventListener('change', (e) => {
  const value = e.target.value;
  updateState((s) => { s.kind = value; });
});

intensityInput.addEventListener('input', (e) => {
  const value = e.target.value;
  updateState((s) => { s.intensity = parseFloat(value); });
});

skipButton.addEventListener('click', () => {
  chrome.storage.local.set({ state: Object.assign({}, DEFAULT_STATE) }, () => window.close());
});

doneButton.addEventListener('click', () => {
  window.close();
});

for (const preview of document.querySelectorAll('.onb__preview[data-sim]')) {
  const svg = CV.buildSimSvg(preview.dataset.sim);
  if (svg) {
    const holder = document.createElement('div');
    holder.innerHTML = svg;
    preview.appendChild(holder.firstChild);
  }
}

chrome.storage.local.get('state', (got) => {
  reflect(sanitizeState(got ? got.state : null));
});

const hotkeyHint = document.getElementById('cv-onb-hotkey-hint');
if (hotkeyHint) {
  const msg = chrome.i18n.getMessage('cv_onb_hotkey_hint');
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  hotkeyHint.textContent = isMac ? msg.replace('Ctrl', 'Cmd') : msg;
}
