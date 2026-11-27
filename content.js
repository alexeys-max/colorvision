const KINDS = ['protan', 'deutan', 'tritan'];

let decision = { enabled: false, kind: 'deutan', severity: 1.0, intensity: 0.6 };
let lastRepair = 0;
let svgId = null;
let filterId = null;
let svgKind = null;
let svgSeverity = null;
let svgIntensity = null;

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

function applyDecision() {
  const html = document.documentElement;
  if (decision.enabled) {
    const svgPresent = Boolean(svgId && document.getElementById(svgId));
    const paramsChanged = svgPresent && (svgKind !== decision.kind || svgSeverity !== decision.severity || svgIntensity !== decision.intensity);
    if (!svgPresent || paramsChanged) {
      if (paramsChanged) {
        const stale = document.getElementById(svgId);
        if (stale) stale.remove();
        svgId = null;
        filterId = null;
      }
      {
      const svgMarkup = CV.buildFilterSvg(decision.kind, decision.severity, decision.intensity);
      const token = (svgMarkup.match(/cv-f-([a-z0-9]+)/) || [])[1];
      if (!token) return;
      svgId = 'cv-svg-' + token;
      filterId = 'cv-f-' + token;
      svgKind = decision.kind;
      svgSeverity = decision.severity;
      svgIntensity = decision.intensity;
      const holder = document.createElement('div');
      holder.innerHTML = svgMarkup;
      const svg = holder.firstChild;
      svg.style.position = 'fixed';
      svg.style.width = '0';
      svg.style.height = '0';
      svg.style.pointerEvents = 'none';
      html.insertBefore(svg, html.firstChild);
      }
    }
    html.style.setProperty('filter', 'url(#' + filterId + ')', 'important');
    html.dataset.cv = 'on';
  } else {
    html.style.removeProperty('filter');
    html.dataset.cv = 'off';
  }
}

async function readSessionCache() {
  try {
    const got = await chrome.storage.session.get(location.hostname);
    return got && got[location.hostname] ? got[location.hostname] : null;
  } catch (e) {
    return null;
  }
}

async function writeSessionCache(value) {
  try {
    await chrome.storage.session.set({ [location.hostname]: value });
  } catch (e) {}
}

async function refresh() {
  const cached = await readSessionCache();
  if (cached && cached.enabled !== undefined) {
    decision = { enabled: cached.enabled, kind: cached.kind || 'deutan', severity: cached.severity, intensity: cached.intensity };
    applyDecision();
  }
  let state;
  try {
    const got = await chrome.storage.local.get('state');
    state = sanitizeState(got ? got.state : null);
  } catch (e) {
    state = sanitizeState(null);
  }
  const override = state.siteOverrides[location.hostname];
  const enabled = state.enabled && !(override && override.enabled === false);
  decision = { enabled: enabled, kind: state.kind, severity: state.severity, intensity: state.intensity };
  applyDecision();
  writeSessionCache(decision);
}

function ensureIntact() {
  if (!decision.enabled) return;
  if (!svgId || !document.getElementById(svgId)) {
    applyDecision();
    return;
  }
  if (document.documentElement.style.filter.indexOf(filterId) === -1) {
    document.documentElement.style.setProperty('filter', 'url(#' + filterId + ')', 'important');
  }
}

let repairTimer = 0;

const observer = new MutationObserver(() => {
  if (!decision.enabled) return;
  const svgGone = !svgId || !document.getElementById(svgId);
  const tokenGone = !filterId || document.documentElement.style.filter.indexOf(filterId) === -1;
  if (!svgGone && !tokenGone) return;
  const idle = 250 - (Date.now() - lastRepair);
  if (idle > 0) {
    if (!repairTimer) repairTimer = setTimeout(() => {
      repairTimer = 0;
      lastRepair = Date.now();
      applyDecision();
    }, idle);
    return;
  }
  lastRepair = Date.now();
  applyDecision();
});

observer.observe(document.documentElement, { childList: true, attributes: true, attributeFilter: ['style'] });

document.addEventListener('pageshow', ensureIntact);
document.addEventListener('visibilitychange', ensureIntact);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.state) refresh();
});

refresh();
