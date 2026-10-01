import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createTranslator } from "next-intl";

import messages from "../../messages/ar.json" with { type: "json" };
import { EntryType, InsuranceRequirement } from "../generated/prisma/enums";
import {
  type CountryPageText,
  countryFaq,
  countryFaqJsonLd,
  countryMetaDescription,
  countryMetaTitle,
  serializeJsonLd,
} from "./country-page";

// النصوص الحقيقية من messages/ar.json، فالاختبار يغطي الصياغة أيضاً.
const translator = <N extends "countryPage" | "countryFaq" | "entryType" | "insurance">(namespace: N) =>
  createTranslator({ locale: "ar", messages, namespace });
const tPage = translator("countryPage");
const tFaq = translator("countryFaq");
const tEntry = translator("entryType");
const tInsurance = translator("insurance");

const georgia: CountryPageText = {
  slug: "georgia",
  nameAr: "جورجيا",
  entryType: EntryType.visa_free,
  stay: "سنة",
  exemption: null,
  notes: null,
  fees: null,
  vaccination: null,
  insurance: InsuranceRequirement.recommended,
};

const questions = (country: CountryPageText) => countryFaq(country, tFaq, tInsurance).map((f) => f.question);

describe("عنوان صفحة الدولة ووصفها", () => {
  it("العنوان بالصيغة المعتمدة في المواصفات", () => {
    assert.equal(
      countryMetaTitle(georgia, "2026", tPage),
      "تأشيرة جورجيا للسعوديين 2026: نوع الدخول والشروط",
    );
  });

  it("الوصف يذكر نوع الدخول ومدة الإقامة إن وُجدت", () => {
    const withStay = countryMetaDescription(georgia, tPage, tEntry);
    assert.ok(withStay.includes("بدون تأشيرة"));
    assert.ok(withStay.includes("ومدة الإقامة سنة"));

    const withoutStay = countryMetaDescription({ ...georgia, stay: null }, tPage, tEntry);
    assert.ok(withoutStay.includes("بدون تأشيرة"));
    assert.ok(!withoutStay.includes("مدة الإقامة"));
  });

  it("الوصف بعد انتهاء إعفاء بلا حالة معروفة يقول إنها قيد التحقق", () => {
    const pending = { ...georgia, entryType: null, stay: null, exemption: { expired: true, validUntil: "2026-10-31" } };
    assert.ok(countryMetaDescription(pending, tPage, tEntry).includes("قيد التحقق"));
  });
});

describe("countryFaq", () => {
  it("سؤال الدخول وسؤال التأمين دائماً، وبقية الأسئلة حسب البيانات", () => {
    assert.deepEqual(questions({ ...georgia, stay: null }), [
      "هل يحتاج المواطن السعودي إلى تأشيرة لدخول جورجيا؟",
      "هل تأمين السفر مطلوب لدخول جورجيا؟",
    ]);
    const full = { ...georgia, fees: "50 دولاراً", vaccination: "الحمى الصفراء", notes: "للسياحة فقط" };
    assert.equal(questions(full).length, 6);
  });

  it("جواب الدخول يطابق نوع الدخول", () => {
    const answer = (entryType: EntryType) => countryFaq({ ...georgia, entryType }, tFaq, tInsurance)[0]!.answer;
    assert.ok(answer(EntryType.visa_free).startsWith("لا."));
    assert.ok(answer(EntryType.gcc).includes("بالهوية الوطنية"));
    assert.ok(answer(EntryType.eta).includes("ETA"));
    assert.ok(answer(EntryType.visa_required).startsWith("نعم"));
    for (const type of Object.values(EntryType)) {
      assert.ok(answer(type).length > 0, type);
    }
  });

  it("الجبل الأسود قبل الانتهاء: بدون تأشيرة مع تاريخ انتهاء الإعفاء", () => {
    const montenegro = { ...georgia, nameAr: "الجبل الأسود", exemption: { expired: false, validUntil: "2026-10-31" } };
    const [entry] = countryFaq(montenegro, tFaq, tInsurance);
    assert.ok(entry!.answer.startsWith("لا."));
    assert.ok(entry!.answer.includes("هذا الإعفاء ينتهي في 2026-10-31"));
  });

  it("الجبل الأسود بعد الانتهاء: تأشيرة مسبقة دون تنبيه الانتهاء القادم", () => {
    const montenegro = {
      ...georgia,
      nameAr: "الجبل الأسود",
      entryType: EntryType.visa_required,
      stay: null,
      exemption: { expired: true, validUntil: "2026-10-31" },
    };
    const [entry] = countryFaq(montenegro, tFaq, tInsurance);
    assert.ok(entry!.answer.startsWith("نعم"));
    assert.ok(!entry!.answer.includes("ينتهي"));
  });

  it("بعد انتهاء إعفاء بلا حالة معروفة: الجواب قيد التحقق", () => {
    const pending = { ...georgia, entryType: null, stay: null, exemption: { expired: true, validUntil: "2026-10-31" } };
    const [entry] = countryFaq(pending, tFaq, tInsurance);
    assert.equal(entry!.answer, "انتهى الإعفاء في 2026-10-31، والحالة الحالية قيد التحقق. تأكد من الجهة الرسمية قبل السفر.");
  });

  it("جواب التأمين من نص نوع التأمين", () => {
    const faq = countryFaq({ ...georgia, insurance: InsuranceRequirement.mandatory_for_visa }, tFaq, tInsurance);
    assert.equal(faq.at(-1)!.answer, "إلزامي للحصول على التأشيرة");
  });
});

describe("JSON-LD", () => {
  it("بنية FAQPage صحيحة", () => {
    const faq = countryFaq(georgia, tFaq, tInsurance);
    const ld = countryFaqJsonLd("georgia", faq);
    assert.equal(ld["@type"], "FAQPage");
    assert.equal(ld.url, "https://daleelwejhat.com/countries/georgia");
    assert.equal(ld.mainEntity.length, faq.length);
    assert.deepEqual(ld.mainEntity[0], {
      "@type": "Question",
      name: faq[0]!.question,
      acceptedAnswer: { "@type": "Answer", text: faq[0]!.answer },
    });
  });

  it("لا يمكن لنص من البيانات أن يغلق وسم script", () => {
    const json = serializeJsonLd({ text: "</script><script>alert(1)</script>" });
    assert.ok(!json.includes("<"));
    assert.deepEqual(JSON.parse(json), { text: "</script><script>alert(1)</script>" });
  });
});
