# Task: soft world-map background behind the home page's first screen

Read `CLAUDE.md` and `AGENTS.md` first. The owner approved this on 2026-12-16. Reference: option «د» on the design canvas, https://claude.ai/artifact/Bk9DDTAwUbZr5zqbKfwBVf

## Goal
Behind the first screen of the home page, from under the header to the end of the count cards, show the whole world as a soft, decorative outline map:
- country borders only;
- no fills and no status colours;
- deliberately soft and not sharp or detailed.

This is decoration only. It is separate from the interactive world map section further down, and it must not compete with it.

## Look (match the approved mockup)
- Lines in `--ink` at about 20% opacity, with a slight blur (around 0.8px) so the borders look soft and not precise.
- The whole world is visible across the full width of the first screen, with nothing cropped (`contain`-style fit), and it is centred vertically in that area.
- Reuse the borders from `src/data/world-map.ts`, which is the Saudi point-of-view data. Do not use any other map source or image.
- For the background, a coarser simplification is fine and preferred, because detail is not wanted. You may generate a separate lighter outline asset with `scripts/build-world-map.ts` (for example a new output option). Do not change the interactive map's data.
- If the lines make the small paragraph under the headline harder to read, soften the map only behind the text column, with a gentle fade or a soft light halo. Keep the rest of the screen as in the mockup.
- Dark theme: use the dark `--ink` value at an opacity that looks equally soft. Check it visually.

## Mobile
On narrow screens, do not stretch or crop the map into a zoomed fragment. Show the whole world at full screen width near the top of the hero, at the same softness. Report which approach you used.

## Implementation rules
- The map is purely decorative: `aria-hidden="true"`, `pointer-events: none`, and it is not focusable.
- Render it on the server as inline SVG, or as a static SVG file in `public/`, whichever is lighter. No client JavaScript, no new runtime dependency.
- Do not let it cause layout shift. Report its size in KB.
- No colours outside `design/tokens.css`.
- Do not change anything else in the design, the interactive map, or any logic.

## Verification before finishing
- Run `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build`.
- Check the home page at 1440px, 1920px and 390px wide, in light and dark mode.
- The headline, paragraph and search must stay fully readable.

## Git
One commit titled «خريطة خلفية ناعمة للشاشة الأولى في الرئيسية», including this file. Then push.

## Report
End with a short report in English:
- what changed;
- every deviation from this file, with its reason;
- anything left pending.
