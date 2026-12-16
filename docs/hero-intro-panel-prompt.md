# Task: soft panel behind the hero paragraph

Read `CLAUDE.md` first. The owner approved this on 2026-12-16. This is a small change.

## Problem
The paragraph under the home headline («اكتب اسم الدولة، واعرف في ثوانٍ…») sits directly on the soft world-map background, so map lines pass behind the text. The status chip above the headline already has its own pill background. The paragraph should get a matching treatment.

## Required change
- Wrap the hero intro paragraph in a soft "frosted" panel:
  - background: `--surface-200` at about 75–80% opacity (use `color-mix()` with `transparent`), plus `backdrop-filter: blur(6px)` with a `-webkit-` prefix;
  - border: 1px solid `--line`;
  - radius: `--radius-md`;
  - padding: about 12px 18px;
  - width: the text's own width (`width: fit-content`, keeping the current `max-width` in characters), aligned to the start of the column like the chip above it.
- Remove any map fade or halo that was added behind the text column only for this paragraph, if the panel makes it unnecessary. Keep it if the headline still needs it. Explain the choice in the report.
- Dark theme: the same rule with the dark `--surface-200` value. It must look equally soft and stay readable.
- Mobile: the panel spans the full content width.
- No colours outside `design/tokens.css`. Do not change the text, the chip, the headline, the search box or anything else.

## Verification before finishing
- Run `npm run lint`, `npx tsc --noEmit` and `npm run build`.
- Check the home page at 1440px and 390px wide, in light and dark mode.

## Git
One commit titled «خلفية ناعمة لفقرة التعريف في الرئيسية», including this file. Then push.

## Report
End with a short report in English:
- what changed;
- every deviation from this file, with its reason.
