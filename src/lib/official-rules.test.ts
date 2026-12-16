import assert from "node:assert/strict";
import { describe, it } from "node:test";

import messages from "../../messages/ar.json";
import { OFFICIAL_SOURCES, passportRuleSource } from "./official-rules";

describe("OFFICIAL_SOURCES", () => {
  it("لكل مصدر اسم ورابط https وتاريخ تحقق صحيح", () => {
    for (const [key, source] of Object.entries(OFFICIAL_SOURCES)) {
      assert.ok(source.name.trim() !== "", key);
      assert.match(source.url, /^https:\/\//, key);
      assert.match(source.verifiedAt, /^\d{4}-\d{2}-\d{2}$/, key);
      assert.equal(new Date(`${source.verifiedAt}T00:00:00Z`).toISOString().slice(0, 10), source.verifiedAt, key);
    }
  });
});

describe("passportRuleSource", () => {
  it("قاعدة الهوية الخليجية من مصدر السفر بالهوية", () => {
    assert.equal(passportRuleSource("gccId"), OFFICIAL_SOURCES.gccTravel);
  });

  it("صلاحية الجواز 3 و6 أشهر من مصدر صلاحية الجواز", () => {
    assert.equal(passportRuleSource("threeMonths"), OFFICIAL_SOURCES.passportValidity);
    assert.equal(passportRuleSource("sixMonths"), OFFICIAL_SOURCES.passportValidity);
  });
});

// الصياغة كما في docs/spec.md القسم 5.
describe("نصوص قواعد الجواز", () => {
  it("الهوية الخليجية: لا تقل صلاحيتها عن 3 أشهر", () => {
    assert.match(messages.countryPage.passport.gccId, /لا تقل صلاحيتها عن 3 أشهر/);
    assert.match(messages.home.beforeLeaveItems.gcc, /لا تقل صلاحيتها عن 3 أشهر/);
  });

  it("تفعيل الجواز بعد التجديد", () => {
    assert.equal(
      messages.home.beforeLeaveItems.activation,
      "إن جدّدت جوازك، فعّله قبل السفر في إدارة الجوازات أو المنفذ الدولي، ومعك الجواز السابق.",
    );
  });
});
