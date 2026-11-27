# Color Vision

A Chrome extension (Manifest V3) that corrects color perception for color-blind users.

**Free forever. No accounts. No servers. No data collection.**

Color Vision adjusts how web pages are displayed so that colors become distinguishable
for people with red-green color vision deficiency (protanopia / deuteranopia) and other
types of color blindness — about 8% of men and 0.5% of women.

## Privacy

Color Vision works 100% locally:

- **No data collection.** Nothing about you or the pages you visit ever leaves your browser.
- **No external requests.** The extension talks to no server, ever.
- **No accounts, no analytics, no tracking.**

This is a hard design constraint, not a policy promise: the extension contains no network
code at all.

## Status

First public-ready version: install, pick your deficiency type in the 10-second
onboarding, done. See the [Releases](https://github.com/alexeys-max/colorvision/releases)
page and the Web Store listing when it appears.

## Translations

The interface ships in English, Russian, German and French. Additional languages are
welcome — the strings live in `_locales/<lang>/messages.json` (English is the source of
truth); a pull request adding a locale is the easiest contribution.

## What's new

### v0.9.0 (2026-11-28) — hide the panel without losing your correction

The panel now has a small cross button (visible even while collapsed): it hides
the panel on the current site only — the color correction itself keeps running.
The way back: a new keyboard shortcut (Ctrl+Shift+P, Command+Shift+P on Mac) or
the "Panel is hidden on these sites" section in the settings. The old
"Disable on this site" button still turns everything off and now merges with
the new flag instead of overwriting it. The type dropdown is a fixed-height box
for even text centering, and the panel's dark theme actually works for the first
time (its dark colors were declared before the base light ones and never applied).

### v0.8.2 (2026-11-27) — usability fixes from first-user feedback

Panel toggle button now labels the action it performs (expanded panel shows
"Collapse panel", collapsed shows "Expand panel" — the labels were swapped).
"Hide on this site" renamed to "Disable on this site" to match what it actually does
(it turns off both the correction and the panel for that site), and the settings page
gained a "Correction is off on these sites" list with an Enable button per site —
the way back after disabling. Onboarding hints where settings live (right-click the
toolbar icon). Russian store description reworded.

### v0.8.0 (2026-11-27) — toolbar click toggles

Clicking the toolbar icon turns correction on or off; the icon turns gray while it is
off (the global state — per-site overrides do not affect the icon color). Settings
moved to the right-click context menu ("Options"); the keyboard shortcut and the
in-page panel work as before.

### v0.7.0 (2026-11-27) — hotkey + polish

Toggle correction from the keyboard (Ctrl+Shift+U, Cmd+Shift+U on macOS) with the
shortcut hinted in the popup and onboarding. Service worker hardened (session access
level errors can no longer surface as unhandled rejections). E2E suite extended to 18
checks: a kind switch at working parameters now proves the filter matrix actually
changes, and the panel is verified to render with its CSSOM styling active
(outside the closed shadow DOM, which tests cannot inspect).

### v0.6.0 (2026-11-27) — onboarding

After install the extension opens a one-screen welcome page: pick the deficiency type
from three simulated preview cards (rendered with the same daltonization engine),
set correction strength, done in three clicks. Skip restores the default (deuteranopia,
full severity, 60 % strength) — everything remains adjustable in the popup later.

### v0.5.0 (2026-11-27) — settings UI

Popup configurator (enable, deficiency type, severity, strength with 30/60/100 % presets)
and a draggable in-page panel (collapsed by default, per-page site override).
Interface localized in English, Russian, German and French.

### v0.4.0 (2026-11-27) — color correction math

Real daltonization replaces the placeholder filter: the canonical Fidaner 2005 procedure
with Machado 2009 simulation matrices in linear RGB, collapsed into a single 3×3 matrix
per filter. Severity (0.1–1.0, all 11 Machado steps with lerp) and intensity (0–1, default
0.6) are independent parameters. Verified references live in `tests/reference/`
(derivation, double-pass ΔE2000 metrics, out-of-gamut fractions). For tritan
(rare, ~0.01%), correction is best-effort: colors stay above the visibility
threshold, but full separation of some confusable pairs is not guaranteed —
deeper tritan research is planned for v1.1.

### v0.3.0 (2026-11-26) — filter mechanics

Top-frame content script: SVG filter injection with per-injection id token,
CSSOM application (`!important`), `storage.onChanged` reactivity, per-site
overrides, self-healing against page style writes, zero-flash session cache.
E2E suite (Playwright): 8 criteria incl. strict CSP, `<base href>`, iframe
coverage without double application.

### v0.2.0 (2026-11-26) — skeleton

Extension skeleton: manifest (MV3, 4 locales, commands), popup/panel scaffolding,
extension icons, i18n helper, unit tests (`node tests/run.js`).

## Links

- Project home: [aktivbruecke.de](https://aktivbruecke.de)

## License

[MIT](LICENSE) — Copyright (c) 2026 Alex
