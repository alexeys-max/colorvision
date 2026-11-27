const KINDS = ['protan', 'deutan', 'tritan'];

function sanitizeState(state) {
  const s = state && typeof state === 'object' ? state : {};
  if (typeof s.schema !== 'number' || s.schema > 1) return { schema: 1, enabled: true, kind: 'deutan', severity: 1.0, intensity: 0.6, panelPosition: { x: 16, y: 16 }, siteOverrides: {} };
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

const enabledInput = document.getElementById('cv-enabled');
const kindGroup = document.getElementById('cv-kind');
const severityInput = document.getElementById('cv-severity');
const intensityInput = document.getElementById('cv-intensity');
const presetGroup = document.getElementById('cv-intensity-preset');

function reflect(state) {
  enabledInput.checked = state.enabled;
  const radio = kindGroup.querySelector(`input[value="${state.kind}"]`);
  if (radio) radio.checked = true;
  severityInput.value = String(state.severity);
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

enabledInput.addEventListener('change', (e) => {
  const checked = e.target.checked;
  updateState((s) => { s.enabled = checked; });
});

kindGroup.addEventListener('change', (e) => {
  const value = e.target.value;
  updateState((s) => { s.kind = value; });
});

severityInput.addEventListener('input', (e) => {
  const value = e.target.value;
  updateState((s) => { s.severity = parseFloat(value); });
});

intensityInput.addEventListener('input', (e) => {
  const value = e.target.value;
  updateState((s) => { s.intensity = parseFloat(value); });
});

presetGroup.addEventListener('click', (e) => {
  const el = e.target.closest('.popup__preset');
  if (!el) return;
  const v = parseFloat(el.dataset.preset);
  updateState((s) => { s.intensity = v; });
  intensityInput.value = String(v);
});

chrome.storage.local.get('state', (got) => {
  reflect(sanitizeState(got ? got.state : null));
});

const hotkeyHint = document.getElementById('cv-hotkey-hint');
if (hotkeyHint) {
  const msg = chrome.i18n.getMessage('cv_popup_hotkey_hint');
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  hotkeyHint.textContent = isMac ? msg.replace('Ctrl', 'Cmd') : msg;
}
