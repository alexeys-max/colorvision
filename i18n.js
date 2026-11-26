function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const msg = chrome.i18n.getMessage(el.dataset.i18n);
    if (msg) el.textContent = msg;
  });
  const attrMap = { dataI18nPlaceholder: 'placeholder', dataI18nTitle: 'title', dataI18nAriaLabel: 'aria-label' };
  for (const [datasetKey, attr] of Object.entries(attrMap)) {
    document.querySelectorAll(`[data-${attr === 'aria-label' ? 'i18n-aria-label' : attr === 'placeholder' ? 'i18n-placeholder' : 'i18n-title'}]`).forEach((el) => {
      const msg = chrome.i18n.getMessage(el.dataset[datasetKey]);
      if (msg) el.setAttribute(attr, msg);
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', applyI18n);
} else {
  applyI18n();
}
