try {
  chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' }).catch(() => {});
} catch (e) {}

chrome.runtime.onStartup.addListener(() => {
  try {
    chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' }).catch(() => {});
  } catch (e) {}
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') chrome.tabs.create({ url: 'onboarding.html' });
  chrome.storage.local.get('state', (got) => {
    applyIcon(Boolean(sanitizeState(got ? got.state : null).enabled));
  });
});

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

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-color-correction') toggleCorrection();
  if (command === 'toggle-panel') togglePanel();
});

/* v0.9.0: toggle-panel без messaging API (запрет юнит-гварда не ослабляли):
   chrome.tabs.query({active, currentWindow}) работает без permission tabs,
   а tab.url приходит полным из-за host_permissions <all_urls>.
   Панель оживает через существующий storage.onChanged панели. */
function togglePanel() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = tabs[0] && tabs[0].url;
    if (!url || !/^https?:/i.test(url)) return;  // chrome:// — тихо
    const host = new URL(url).hostname;
    chrome.storage.local.get('state', (got) => {
      const state = sanitizeState(got ? got.state : null);
      const o = state.siteOverrides[host] || {};
      if (o.panelHidden) delete o.panelHidden; else o.panelHidden = true;
      if (Object.keys(o).length) state.siteOverrides[host] = o; else delete state.siteOverrides[host];
      chrome.storage.local.set({ state });
    });
  });
}

chrome.action.onClicked.addListener(toggleCorrection);

function toggleCorrection() {
  chrome.storage.local.get('state', (got) => {
    const state = sanitizeState(got ? got.state : null);
    state.enabled = !state.enabled;
    chrome.storage.local.set({ state });
  });
}

const ICON_COLOR = { 16: 'icons/icon16.png', 32: 'icons/icon32.png', 48: 'icons/icon48.png', 128: 'icons/icon128.png' };
const ICON_GRAY = { 16: 'icons/icon16-gray.png', 32: 'icons/icon32-gray.png', 48: 'icons/icon48-gray.png', 128: 'icons/icon128-gray.png' };

function applyIcon(enabled) {
  try {
    chrome.action.setIcon({ path: enabled ? ICON_COLOR : ICON_GRAY }).catch(() => {});
  } catch (e) {}
}

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.get('state', (got) => {
    applyIcon(Boolean(sanitizeState(got ? got.state : null).enabled));
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.state) return;
  applyIcon(Boolean(sanitizeState(changes.state.newValue).enabled));
});
