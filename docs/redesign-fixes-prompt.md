# Task: redesign follow-up fixes

Read `CLAUDE.md` and `AGENTS.md` first. This task follows commit b196d05 (the light identity and redesign). The owner reviewed your report on 2026-12-16 and approved the decisions below. Do not change eligibility logic beyond what is listed here.

## Already done (do not redo)
- `docs/spec.md` section 5 is updated by the owner:
  - The GCC national ID rule now says «لا تقل صلاحيتها عن 3 أشهر».
  - A new always-on item for citizens covers passport activation after renewal.
  - Official sources for the passport and ID rules are listed.

## Required changes

### 1. Official source for passport and ID rules (CLAUDE.md rule 2)
These rules appear on the country page (passport fact card) and on the home page:
- passport validity: 3 months for Arab countries, 6 months for others;
- GCC national ID;
- passport activation.

Today they have no official source. Fix this:
- Add a typed constants module, e.g. `src/lib/official-rules.ts`. It holds each rule's source name, source URL and verification date. Do not add a database table or migration for this.
  - Passport validity (3/6 months): source «المديرية العامة للجوازات (واس)», URL https://www.spa.gov.sa/N2096509
  - GCC national ID at least 3 months, the digital ID not valid for travel, passport activation after renewal: source «المديرية العامة للجوازات (واس)», URL https://www.spa.gov.sa/N2460408
  - Verification date for both: 2026-12-16.
- Wherever these rules are shown, show the source line and the verification date in the same style as the country data source line.
- Make the passport fact card use this source, not the country's own source.
- Update `passportRule` wording if needed so the GCC text says «لا تقل صلاحيتها عن 3 أشهر», matching spec section 5. Update the tests accordingly.

### 2. Restore the passport activation item
In the «قبل أن تغادر المملكة» card on the home page, change the third item back to passport activation. Use the wording from spec section 5:
«إن جدّدت جوازك، فعّله قبل السفر في إدارة الجوازات أو المنفذ الدولي، ومعك الجواز السابق»
Keep the Absher item only if the card still has room for four items without breaking the design. Otherwise drop it from this card.

### 3. One colour per entry status everywhere
The count cards must use the same status colours as the badges:
- `visaFree` and `gcc`: `--entry-free` on `--entry-free-bg`
- `onArrival` and `electronic`: `--entry-eta` on `--entry-eta-bg`
- `visaRequired`: `--entry-visa` on `--entry-visa-bg`

`--sun` and `--sun-tint` are decoration only. They must never mark an entry status. Check every place a status is shown, and confirm no status uses another colour.

### 4. GCC count card on mobile
Do not hide any count card on mobile. Show the four cards as a 2×2 grid, and the fifth (GCC) card below them spanning the full width.

## Constraints
- All new UI text goes in `messages/ar.json`. The UI stays Arabic.
- No colours outside `design/tokens.css`.
- Do not touch the «قريباً» approach or other parts of the redesign.

## Verification before finishing
- `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`.
- Check the home page, Georgia, the UAE (gcc), and one country that needs a visa:
  - at 1440px and at 390px wide;
  - in light and dark mode.

## Git
One commit titled «إصلاحات ما بعد إعادة التصميم: مصادر قواعد الجواز وتوحيد ألوان الحالات», including `docs/spec.md` and this file. Then push.

## Report
End with a short report in English:
- what changed;
- every deviation from this file, with its reason;
- anything left pending.
