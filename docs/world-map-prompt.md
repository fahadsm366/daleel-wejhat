# Task: interactive world map on the home page

Read `CLAUDE.md` and `AGENTS.md` first. The owner approved this on 2026-12-16.

## Goal
Add a professional, interactive world map section on the home page, below the hero search and the count cards. Every country we cover is highlighted. A switch above the map changes the colouring between two modes.

## Map data and borders (Saudi official position, mandatory)
- Use Natural Earth admin-0 countries, the **Saudi Arabia point-of-view** edition (`ne_10m_admin_0_countries_sau` or `ne_50m_admin_0_countries_sau`, Natural Earth 5.1+). It is public domain.
- Before you build anything, check that this file exists. If it does not, use the default edition and apply these changes yourself:
  - Palestine: draw one shape named «فلسطين» covering the West Bank, Gaza and the territory labelled Israel. Do not label any shape «إسرائيل».
  - Western Sahara: part of Morocco, with no internal border.
  - Northern Cyprus: part of Cyprus. Somaliland: part of Somalia.
  - Saudi Arabia's borders: exactly as in the Saudi point-of-view data.
- Remove Antarctica.
- Write a build-time script under `scripts/` that converts the source into a compact module committed to the repo, e.g. `src/data/world-map.ts`.
  - Use dev-only tools such as `mapshaper` and `d3-geo`.
  - The module holds pre-projected SVG path strings keyed by ISO 3166-1 alpha-3 code.
  - Use the Equal Earth projection.
  - Simplify the shapes so the module stays under about 200 KB.
- The source file and the conversion command go in `scripts/README` or a header comment in the script. The script must show progress while it runs.
- Record the map source and its licence in the code, and as a one-line credit under the map from `messages/ar.json`.

## Linking countries to shapes
- `Country` has no ISO code today. Add `isoA3 String @unique` with a Prisma migration, add the code to every entry in `data/countries.json`, and import it in `prisma/seed.ts`.
- Add tests:
  - All 199 countries have a valid, unique `isoA3`.
  - Every `isoA3` exists in the map module.
  - The only exceptions are the territories that are merged above (Northern Cyprus, Somaliland, Western Sahara). The test must list them by name.
- On the map, a merged territory with its own country page stays clickable inside its parent shape only if it can be done cleanly. Otherwise leave it out of the map and report it.
- Do not change any other country data.

## Two colouring modes (a segmented switch above the map, default: entry status)
1. **By entry status:**
   - `--entry-free` for visa-free and GCC.
   - `--entry-eta` for on arrival and electronic.
   - `--entry-visa` for visa required.
   - `--line` / `--surface-200` for countries we do not cover.
   - Use the same grouping as `src/lib/entry-groups.ts`. Countries whose status is pending verification (`entryType = null`) get a distinct neutral pattern, with «قيد التحقق» in the legend.
2. **Covered / not covered:** `--brand` for countries with a page, neutral for the rest.

Rules for both modes:
- A legend with the status **word** next to each colour (CLAUDE.md rule 3), plus the count of countries in each group.
- No colours outside `design/tokens.css`. Both light and dark themes must work.

## Interaction
- Hover on desktop, or tap on mobile, shows a small card with the Arabic country name, the status badge (word and colour), the stay, and a link «عرض صفحة الدولة».
  - On desktop, clicking a country goes straight to its page.
  - On mobile, the first tap opens the card and the link inside the card navigates.
- Zoom in, zoom out and reset buttons (44px hit targets, Arabic labels from `messages/ar.json`), plus drag to pan when zoomed. Pinch zoom on touch devices.
- When the home search filters the country list, the map does not need to follow it. Keep the two independent.

## Accessibility
- The map SVG has `role="img"` and an Arabic `aria-label` summarising the counts per status.
- Do not make 199 country shapes separate tab stops. Keyboard and screen-reader users use the existing country list. Add a visible link under the map: «تصفح الدول في قائمة» that jumps to the list.
- The switch is a real radio group, and the zoom controls are real buttons with a visible focus ring.

## Performance and SEO
- The SVG is rendered on the server inside the statically generated home page. Client JavaScript is only for the card, the switch and zoom.
- No map tiles, no WebGL, no external map service, no API keys.
- The page must stay fast on mobile. Report the size of the map module and the home page's client JavaScript before and after.

## Constraints
- All UI text goes in `messages/ar.json`.
- Do not change eligibility logic, the redesign, or other pages.
- Add new runtime dependencies only if needed, and list every one in the report with the reason. Prefer dev-only dependencies for the conversion.

## Verification before finishing
- Run `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` and the migration.
- Check the home page at 1440px and at 390px wide, in light and dark mode, with both colouring modes.
- Check Palestine, Morocco, Cyprus, Somalia and Saudi Arabia on the map.

## Git
One commit titled «خريطة العالم التفاعلية في الرئيسية», including this file. Then push.

## Report
End with a short report in English:
- what changed;
- the map data source actually used;
- every deviation from this file, with its reason;
- anything left pending.
