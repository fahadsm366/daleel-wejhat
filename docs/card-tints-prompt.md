# Task: decorative card header tints must not look like entry statuses

Read `CLAUDE.md` first. This is a small follow-up to commit c79c464. The owner approved it on 2026-12-16.

## Problem
`src/components/CountryCard/CountryCard.module.css` gives each country card header one of four decorative tints, chosen by slug and not by entry status: `tintBrand`, `tintAccent`, `tintSun`, `tintSky`.
- `tintSky` uses `--entry-eta` / `--entry-eta-bg`, the exact electronic-visa status colours.
- `tintAccent` (coral) reads close to the `--entry-visa` red.
So a visa-free country can show a blue or red-looking header, which contradicts its status badge.

## Required change
- Keep only two decorative header tints:
  - `tintBrand`: `--brand-tint` with `--brand`.
  - `tintSun`: `--sun-tint` with `--sun-ink`.
- Remove `tintSky` and `tintAccent` from `CountryCard.module.css` and from the `TINTS` list in `CountryCard.tsx`.
- Keep the slug-based alternation, now over two tints.
- Keep the `tint` prop working. Map any passed index onto the two remaining tints.
- Search the whole `src/` folder for any other decorative use of `--entry-*` colours, or of `--accent` / `--accent-tint` next to country data. Remove what you find, or list it in the report if removing it would change the design beyond this task.

## Constraints
- Do not change the status badges, the count cards, or any eligibility logic.
- No colours outside `design/tokens.css`.

## Verification before finishing
- Run `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build`.
- Check the home page featured grid and the country list, at 1440px and at 390px wide, in light and dark mode.

## Git
One commit titled «رؤوس بطاقات الدول بلونين لا يشبهان ألوان الحالات», including this file. Then push.

## Report
End with a short report in English:
- what changed;
- every deviation from this file, with its reason;
- anything left pending.
