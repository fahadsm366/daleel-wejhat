import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { EntryType } from "../generated/prisma/enums";
import { countEntryGroups, ENTRY_GROUPS, entryGroup, latestVerifiedAt, passportRule } from "./entry-groups";

describe("entryGroup", () => {
  it("كل نوع دخول في مجموعة معروفة", () => {
    for (const type of Object.values(EntryType)) {
      assert.ok(ENTRY_GROUPS.includes(entryGroup(type)), type);
    }
  });

  it("الإلكترونية أو عند الوصول تُعدّ مع عند الوصول، والتصريح مع الإلكترونية", () => {
    assert.equal(entryGroup(EntryType.evisa_or_voa), "onArrival");
    assert.equal(entryGroup(EntryType.visa_on_arrival), "onArrival");
    assert.equal(entryGroup(EntryType.eta), "electronic");
    assert.equal(entryGroup(EntryType.evisa), "electronic");
  });
});

describe("countEntryGroups", () => {
  it("يعدّ كل دولة مرة واحدة ويهمل الحالة قيد التحقق", () => {
    const result = countEntryGroups([
      { entryType: EntryType.visa_free },
      { entryType: EntryType.visa_free },
      { entryType: EntryType.gcc },
      { entryType: EntryType.evisa_or_voa },
      { entryType: EntryType.eta },
      { entryType: EntryType.evisa },
      { entryType: EntryType.visa_required },
      { entryType: null },
    ]);
    assert.deepEqual(result, [
      { group: "visaFree", count: 2 },
      { group: "gcc", count: 1 },
      { group: "onArrival", count: 1 },
      { group: "electronic", count: 2 },
      { group: "visaRequired", count: 1 },
    ]);
  });

  it("المجموعات الفارغة تظهر بصفر", () => {
    assert.ok(countEntryGroups([]).every(({ count }) => count === 0));
  });
});

describe("latestVerifiedAt", () => {
  it("يعيد أحدث تاريخ", () => {
    assert.equal(
      latestVerifiedAt([{ verifiedAt: "2026-09-29" }, { verifiedAt: "2026-12-01" }, { verifiedAt: "2025-01-31" }]),
      "2026-12-01",
    );
  });

  it("القائمة الفارغة بلا تاريخ", () => {
    assert.equal(latestVerifiedAt([]), null);
  });
});

describe("passportRule", () => {
  it("دول الخليج بالهوية أو الجواز", () => {
    assert.equal(passportRule(EntryType.gcc, true), "gccId");
  });

  it("الدول العربية 3 أشهر وغيرها 6 أشهر", () => {
    assert.equal(passportRule(EntryType.visa_free, true), "threeMonths");
    assert.equal(passportRule(EntryType.visa_free, false), "sixMonths");
    assert.equal(passportRule(EntryType.visa_required, false), "sixMonths");
  });

  it("الحالة قيد التحقق تأخذ قاعدة الجواز العادية", () => {
    assert.equal(passportRule(null, true), "threeMonths");
    assert.equal(passportRule(null, false), "sixMonths");
  });
});
