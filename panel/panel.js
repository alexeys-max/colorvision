const PANEL_CSS = `/*
  Color Vision — in-page панель (каркас Э1, финальная стилизация Э4a).
  Панель инъецируется через Shadow DOM. Токены те же, что у popup: единая
  дизайн-система; отличие — изоляция (панель живёт внутри чужих страниц).

  ВАЖНО (§5.2 плана): фильтр стоит на html, панель — его потомок, поэтому
  фильтр действует и на панель. Это осознанно (элементы управления видны так же,
  как страница); цветовых образцов в панели нет именно поэтому.
*/

/* Токены живут на .panel, а НЕ на :root: внутри shadow tree :root не матчится
   с host-контейнером (селектор :root = корень document/shadow root, а корень
   shadow tree — сам .panel, элемент, не html). Custom properties наследуются
   по дереву shadow, поэтому определив их на .panel, мы делаем их видимыми
   всем потомкам — это и есть точка определения дизайн-системы панели. */

.panel {
  /* Токены — копия popup.css (SSOT разнесён по двум поверхностям умышленно:
     popup и панель грузятся в разных контекстах, общего бандла нет).
     Подобраны под WCAG AA ≥ 4.5:1 (расчёт контраста — в отчёте Э1). */
  --cv-color-bg: #f4f5fb;
  --cv-color-surface: #ffffff;
  --cv-color-text: #1a1a2e;
  --cv-color-text-muted: #3a3a55;
  --cv-color-accent: #1d4ed8;
  --cv-color-accent-text: #ffffff;
  --cv-color-border: #c5c9dd;

  --cv-space-2: 8px;
  --cv-space-3: 12px;
  --cv-radius: 8px;
  --cv-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --cv-font-size: 14px;
  --cv-target: 44px;         /* цель клика ≥ 44×44 (HIG) */
  --cv-panel-width: 220px;

  /* Фиксированное позиционирование поверх контента страницы. top/left panel.js
     задаёт инлайном из state.panelPosition — здесь только дефолт. z-index —
     максимальный int32: панель выше всего, включая fixed-шапки сайтов. */
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 2147483647;

  /* Drag не должен выделять текст панели */
  user-select: none;

  /* Срезает наследование сайта (all: initial работает в shadow DOM — в него
     панель и инъецируется); дальше все свойства заданы явно. */
  all: initial;

  /* all: initial сбрасывает и наши объявления выше — повторяем значимые.
     color-scheme — строго ПОСЛЕ all:initial (оно его сбрасывает): нативные
     контролы (select/checkbox) рендерятся в нужной цветовой схеме. */
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 2147483647;
  user-select: none;
  color-scheme: light;
  display: flex;
  flex-direction: column;
  gap: var(--cv-space-2);
  box-sizing: border-box;
  width: var(--cv-panel-width);
  padding: var(--cv-space-3);
  background: var(--cv-color-bg);
  color: var(--cv-color-text);
  border: 1px solid var(--cv-color-border);
  border-radius: var(--cv-radius);
  font: var(--cv-font-size)/1.4 var(--cv-font);
}

/* Свёрнутое состояние: видны только toggle и крестик скрытия (head-строка).
   Модификатор тоглится panel.js. */
.panel--collapsed .panel__body {
  display: none;
}

/* Toggle — рукоять drag: курсор grab/grabbing — только визуальная часть;
   JS различает drag и клик по порогу перемещения указателя. touch-action: none
   запрещает странице скроллить жест по кнопке — Pointer Events drag работает. */
.panel__toggle {
  box-sizing: border-box;
  flex: 1 1 auto;
  min-width: 0;
  min-height: var(--cv-target);
  border: 1px solid var(--cv-color-border);
  border-radius: var(--cv-radius);
  background: var(--cv-color-surface);
  color: var(--cv-color-text);
  font: inherit;
  text-align: left;
  cursor: grab;
  touch-action: none;
  white-space: normal; /* de/fr-подпись переносится, не обрезается */
  word-break: break-word;
}

.panel__toggle:active {
  cursor: grabbing;
}

.panel__toggle:hover {
  border-color: var(--cv-color-accent);
}

/* Head-строка (v0.9.0): toggle + крестик «скрыть панель» рядом. Крестик —
   сиблинг toggle НЕ в body: панель стартует свёрнутой (body скрыт), кнопка
   в body повторила бы жалобу «в свёрнутом виде не убрать». Крестик
   44x44 (--cv-target) — цель клика HIG; drag-рукоять остаётся только на
   toggle (план: pointer capture живёт на toggle, клик по крестику в
   collapse-путь физически не попадает). */
.panel__head {
  display: flex;
  gap: var(--cv-space-2);
}

.panel__cross {
  box-sizing: border-box;
  flex: 0 0 auto;
  width: var(--cv-target);
  min-width: var(--cv-target);
  height: var(--cv-target);
  padding: 0;
  border: 1px solid var(--cv-color-border);
  border-radius: var(--cv-radius);
  background: var(--cv-color-surface);
  color: var(--cv-color-text);
  font: inherit;
  font-size: 18px;      /* глиф × читаемее системного размера кнопки */
  line-height: 1;
  cursor: pointer;
}

.panel__cross:hover {
  border-color: var(--cv-color-accent);
}

/* «Disable on this site» — вторичная кнопка (не акцентная), переезжала из popup */
.panel__hide {
  box-sizing: border-box;
  min-height: var(--cv-target);
  padding: 0 var(--cv-space-3);
  border: 1px solid var(--cv-color-border);
  border-radius: var(--cv-radius);
  background: var(--cv-color-surface);
  color: var(--cv-color-text);
  font: inherit;
  cursor: pointer;
  white-space: normal; /* длинная de/fr-подпись переносится внутри кнопки */
  word-break: break-word;
}

.panel__hide:hover {
  border-color: var(--cv-color-accent);
}

.panel__body {
  display: flex;
  flex-direction: column;
  gap: var(--cv-space-2);
}

/* Строки: wrap + min-width: 0 — длинные подписи переносятся, цели клика не сжимаются */
.panel__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--cv-space-2);
  min-width: 0;
  min-height: var(--cv-target);
  cursor: pointer;
}

.panel__checkbox {
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--cv-color-accent);
  flex: 0 0 auto;
}

.panel__label {
  color: var(--cv-color-text);
  min-width: 0;
}

.panel__select-wrap {
  cursor: default;
}

.panel__select {
  box-sizing: border-box;
  flex: 1 1 100%;      /* select на всю ширину строки: длинные option-имена не ломают раскладку */
  height: var(--cv-target);   /* фиксированный бокс: предсказуемое центрирование текста на всех ОС */
  padding: 0 var(--cv-space-2);
  border: 1px solid var(--cv-color-border);
  border-radius: var(--cv-radius);
  background: var(--cv-color-surface);
  color: var(--cv-color-text);
  font: inherit;
}

.panel__select:focus-visible,
.panel__toggle:focus-visible,
.panel__cross:focus-visible,
.panel__hide:focus-visible,
.panel__checkbox:focus-visible {
  outline: 2px solid var(--cv-color-accent);
  outline-offset: 2px;
}

/* Тела страницы не анимируем; правило фиксирует запрет на будущее */
@media (prefers-reduced-motion: reduce) {
  .panel * {
    transition: none !important;
    animation: none !important;
  }
}

/* Тёмная тема: блок в КОНЦЕ файла (конвенция popup.css) — при равной
   специфичности побеждает позднее объявление; в начале файла его глотал
   базовый .panel ниже, и dark-режим панели не работал (v0.9.0). */
@media (prefers-color-scheme: dark) {
  .panel {
    color-scheme: dark;
    --cv-color-bg: #1d3557;
    --cv-color-surface: #252a3d;
    --cv-color-text: #f4f5fb;
    --cv-color-text-muted: #cdd8fb;
    --cv-color-accent: #9db8f0;
    --cv-color-accent-text: #1d3557;
    --cv-color-border: #4a5a7d;
  }
}
`;

(() => {
const KINDS = ["protan", "deutan", "tritan"];

function sanitizeState(state) {
  const s = state && typeof state === "object" ? state : {};
  if (typeof s.schema !== "number" || s.schema > 1) return { schema: 1, enabled: true, kind: "deutan", severity: 1.0, intensity: 0.6, panelPosition: { x: 16, y: 16 }, siteOverrides: {} };
  return {
    schema: 1,
    enabled: Boolean(s.enabled),
    kind: KINDS.includes(s.kind) ? s.kind : "deutan",
    severity: typeof s.severity === "number" && s.severity >= 0.1 && s.severity <= 1.0 ? s.severity : 1.0,
    intensity: typeof s.intensity === "number" && s.intensity >= 0 && s.intensity <= 1 ? s.intensity : 0.6,
    panelPosition: s.panelPosition && typeof s.panelPosition === "object" ? s.panelPosition : { x: 16, y: 16 },
    siteOverrides: s.siteOverrides && typeof s.siteOverrides === "object" ? s.siteOverrides : {}
  };
}

let fallbackEl = null;

/* Фолбэк <style> — единственный JS-комментарий проекта, оправдан требованием
   закрытия аудита V5 («пометить аннотацией против CSP §2.6»). Почему:
   это осознанное отклонение от строгого CSP-минимализма — механическая
   страховка на случай отсутствия CSSStyleSheet; minimum_chrome_version 102
   делает её практически недостижимой, но оставлена ради degrade graceful
   (страница продолжает корректироваться без adopted stylesheets). */
function loadCss() {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(PANEL_CSS);
    return [sheet];
  } catch (e) {
    fallbackEl = document.createElement("style");
    fallbackEl.textContent = PANEL_CSS;
    return [fallbackEl];
  }
}

function clamp(x, y, w, h) {
  return {
    x: Math.max(0, Math.min(x, window.innerWidth - w)),
    y: Math.max(0, Math.min(y, window.innerHeight - h))
  };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function updateState(mutate) {
  chrome.storage.local.get("state", (got) => {
    const state = sanitizeState(got ? got.state : null);
    mutate(state);
    chrome.storage.local.set({ state });
  });
}

const HOST_ID = "cv-panel";

if (!document.documentElement || document.getElementById(HOST_ID)) return;

const host = document.createElement("div");
host.id = HOST_ID;
host.style.display = "none";
host.style.position = "fixed";
host.style.zIndex = "2147483647";
document.documentElement.insertBefore(host, document.documentElement.firstChild);

const shadow = host.attachShadow({ mode: "closed" });
try {
  shadow.adoptedStyleSheets = loadCss();
} catch (e) {
  shadow.append(fallbackEl);
}

const box = el("div", "panel panel--collapsed");
box.setAttribute("role", "toolbar");
box.setAttribute("aria-orientation", "vertical");

const toggle = el("button", "panel__toggle");
toggle.type = "button";
toggle.id = "cv-panel-toggle";
toggle.setAttribute("aria-expanded", "false");
toggle.setAttribute("aria-controls", "cv-panel-body");

/* Крестик «скрыть панель» (v0.9.0): прячет панель на этом домене, коррекция
   продолжает работать. Глиф программно (гвард хардкод-строк в HTML не задет);
   aria-label/title — из i18n. В head-строке рядом с toggle: панель стартует
   свёрнутой, кнопка в body была бы недоступна. */
const cross = el("button", "panel__cross");
cross.type = "button";
cross.id = "cv-panel-hide";
cross.textContent = "\u00d7";
cross.setAttribute("aria-label", chrome.i18n.getMessage("cv_panel_hide_panel"));
cross.setAttribute("title", chrome.i18n.getMessage("cv_panel_hide_panel"));
const head = el("div", "panel__head");
head.append(toggle, cross);
/* Подпись toggle = ДЕЙСТВИЕ при клике: панель стартует свёрнутой, поэтому
   начальный текст — expand-ключ (клик развернёт). Инверсия тернарника ниже —
   та же конвенция (фидбек оператора v0.8.2: подписи были перепутаны). */
toggle.append(el("span", "", chrome.i18n.getMessage("cv_panel_toggle_expand")));

const body = el("div", "panel__body");
body.id = "cv-panel-body";

const switchLabel = el("label", "panel__row panel__switch");
const enabled = document.createElement("input");
enabled.type = "checkbox";
enabled.id = "cv-panel-enabled";
enabled.className = "panel__checkbox";
switchLabel.append(enabled, el("span", "panel__label", chrome.i18n.getMessage("cv_panel_enabled_label")));

const kindLabel = el("label", "panel__row panel__select-wrap");
kindLabel.append(el("span", "panel__label", chrome.i18n.getMessage("cv_panel_kind_label")));
const kind = document.createElement("select");
kind.id = "cv-panel-kind";
kind.className = "panel__select";
for (const k of KINDS) {
  const opt = document.createElement("option");
  opt.value = k;
  opt.textContent = chrome.i18n.getMessage("cv_popup_kind_" + k);
  kind.append(opt);
}
kindLabel.append(kind);

const hide = el("button", "panel__hide", chrome.i18n.getMessage("cv_panel_disable_site"));
hide.type = "button";
hide.id = "cv-hide-site";

body.append(switchLabel, kindLabel, hide);
box.append(head, body);
box.style.position = "static";
shadow.append(box);

let current = sanitizeState(null);
let dragging = false;

function applyPosition(pos) {
  const c = clamp(pos.x, pos.y, host.offsetWidth || 60, host.offsetHeight || 60);
  host.style.left = c.x + "px";
  host.style.top = c.y + "px";
}

function applyVisibility(state) {
  const override = state.siteOverrides[location.hostname];
  // panelHidden прячет только панель; enabled:false — старое поведение, прячет всё.
  const on = state.enabled && !(override && (override.enabled === false || override.panelHidden));
  host.style.display = on ? "" : "none";
}

function reflect(state) {
  current = state;
  enabled.checked = state.enabled;
  kind.value = state.kind;
  applyPosition(state.panelPosition);
  applyVisibility(state);
}

let startX = 0, startY = 0, startPos = null, moved = false;

toggle.addEventListener("pointerdown", (e) => {
  dragging = true;
  moved = false;
  startX = e.clientX;
  startY = e.clientY;
  startPos = { x: parseInt(host.style.left, 10) || 0, y: parseInt(host.style.top, 10) || 0 };
  toggle.setPointerCapture(e.pointerId);
});

toggle.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;
  if (!moved && Math.abs(dx) + Math.abs(dy) <= 4) return;
  moved = true;
  applyPosition({ x: startPos.x + dx, y: startPos.y + dy });
});

toggle.addEventListener("pointerup", () => {
  if (!dragging) return;
  dragging = false;
  if (moved) {
    const pos = { x: parseInt(host.style.left, 10) || 0, y: parseInt(host.style.top, 10) || 0 };
    updateState((s) => { s.panelPosition = pos; });
  } else {
    const collapsed = box.classList.toggle("panel--collapsed");
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.firstChild.textContent = chrome.i18n.getMessage(collapsed ? "cv_panel_toggle_expand" : "cv_panel_toggle_collapse");
  }
});

enabled.addEventListener("change", (e) => {
  const checked = e.target.checked;
  updateState((s) => { s.enabled = checked; });
});

kind.addEventListener("change", (e) => {
  const value = e.target.value;
  updateState((s) => { s.kind = value; });
});

hide.addEventListener("click", () => {
  updateState((s) => {
    // Мердж, не литерал: литерал стёр бы panelHidden соседнего флага (v0.9.0).
    const o = s.siteOverrides[location.hostname] || {};
    o.enabled = false;
    s.siteOverrides[location.hostname] = o;
  });
});

cross.addEventListener("click", () => {
  updateState((s) => {
    const o = s.siteOverrides[location.hostname] || {};
    o.panelHidden = true;
    s.siteOverrides[location.hostname] = o;
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.state || dragging) return;
  reflect(sanitizeState(changes.state.newValue));
});

chrome.storage.local.get("state", (got) => {
  const state = sanitizeState(got ? got.state : null);
  reflect(state);
  applyPosition(state.panelPosition);
  applyVisibility(state);
});
})();
