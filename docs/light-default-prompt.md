# Task: light theme by default, with a toggle for dark

Read `CLAUDE.md` and `AGENTS.md` first. The owner decided this on 2026-12-16.

## The problem
Today the site follows the visitor's system setting through `@media (prefers-color-scheme: dark)` in `design/tokens.css`. So everyone whose device is in dark mode sees only the dark theme. The approved identity is light.

## Required behaviour
- The light theme is the default for every visitor, whatever their system setting is.
- The visitor can switch between light and dark at any time with a toggle button in the site header.
- The choice is remembered on that browser, and it survives navigation and reloads.
- There must be no flash of the wrong theme on load. Apply the stored choice before first paint with a tiny inline script in the root layout, and set `suppressHydrationWarning` on `<html>` if needed.
- Without JavaScript, the site shows the light theme and the toggle is not shown.

## Implementation notes
- In `design/tokens.css`:
  - Remove the whole `@media (prefers-color-scheme: dark)` block.
  - Keep the `:root[data-theme="dark"]` block as the only source of dark values.
  - Update the header comment, which says the file is generated from `tokens.json`, to mention this change.
  - Do not change any colour value.
- In `design/tokens.json`, do not change the colour values.
- The toggle:
  - Use a real `<button>` with `aria-pressed`, a visible focus ring and a 44px minimum hit target.
  - Its accessible name and visible text come from `messages/ar.json`, e.g. «الوضع الداكن» / «الوضع الفاتح».
  - Place it in `SiteHeader`, on desktop and inside the mobile menu, with the header's existing styles.
  - Store the choice with `localStorage` under a single key, e.g. `theme`. Wrap reads and writes in try/catch; if storage fails, fall back to light.
- Do not add a new npm dependency for this.
- Set `<meta name="theme-color">` to the light ground colour, if the layout sets one.

## Constraints
- No colours outside `design/tokens.css`.
- Do not change any other part of the design or any eligibility logic.

## Verification before finishing
- Run `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build`.
- With the operating system in dark mode, confirm that a fresh visit shows light.
- Switch to dark, reload, and confirm it stays dark. Switch back to light, reload, and confirm it stays light.
- Check the home page and Georgia at 1440px and at 390px wide, in both themes.
- Confirm the toggle works from the keyboard.

## Git
One commit titled «الوضع الفاتح افتراضياً مع زر التبديل للداكن», including this file. Then push.

## Report
End with a short report in English:
- what changed;
- every deviation from this file, with its reason;
- anything left pending.
