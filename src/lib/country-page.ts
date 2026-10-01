// نصوص صفحة الدولة لمحركات البحث: العنوان والوصف وأسئلة FAQPage (docs/spec.md القسم 3).
// دوال خالصة تأخذ المترجم، فتُختبر بالنصوص الحقيقية من messages/ar.json.

import type { createTranslator, Messages } from "next-intl";

import type { CountryDetail } from "./countries";
import { countryPath, SITE_URL } from "./site";

/** مترجم next-intl محصور في قسم واحد من messages/ar.json. */
type Translator<N extends "countryPage" | "countryFaq" | "entryType" | "insurance"> = ReturnType<
  typeof createTranslator<Messages, N>
>;

export type CountryPageText = Pick<
  CountryDetail,
  "slug" | "nameAr" | "entryType" | "stay" | "exemption" | "notes" | "fees" | "vaccination" | "insurance"
>;

/** «تأشيرة جورجيا للسعوديين 2026: نوع الدخول والشروط». السنة من تاريخ اليوم في الرياض. */
export function countryMetaTitle(country: CountryPageText, year: string, t: Translator<"countryPage">) {
  return t("metaTitle", { country: country.nameAr, year });
}

export function countryMetaDescription(
  country: CountryPageText,
  t: Translator<"countryPage">,
  tEntry: Translator<"entryType">,
) {
  if (country.entryType === null) return t("metaDescriptionPending", { country: country.nameAr });
  const values = { country: country.nameAr, entry: tEntry(country.entryType) };
  return country.stay
    ? t("metaDescriptionWithStay", { ...values, stay: country.stay })
    : t("metaDescription", values);
}

export type FaqItem = { question: string; answer: string };

/**
 * أسئلة وأجوبة من بيانات الدولة نفسها المعروضة في الصفحة، فلا يقول JSON-LD ما لا تقوله الصفحة.
 * السؤال الذي لا بيانات له لا يظهر.
 */
export function countryFaq(
  country: CountryPageText,
  t: Translator<"countryFaq">,
  tInsurance: Translator<"insurance">,
): FaqItem[] {
  const name = { country: country.nameAr };
  const { entryType, exemption } = country;

  let entryAnswer =
    entryType === null
      ? t("entryPending", { date: exemption?.validUntil ?? "" })
      : t(`entry.${entryType}`, name);
  if (entryType !== null && exemption && !exemption.expired) {
    entryAnswer += ` ${t("exemptionEnds", { date: exemption.validUntil })}`;
  }

  const items: (FaqItem | null)[] = [
    { question: t("entryQuestion", name), answer: entryAnswer },
    country.stay ? { question: t("stayQuestion", name), answer: country.stay } : null,
    country.fees ? { question: t("feesQuestion", name), answer: country.fees } : null,
    { question: t("insuranceQuestion", name), answer: tInsurance(country.insurance) },
    country.vaccination ? { question: t("vaccinationQuestion", name), answer: country.vaccination } : null,
    country.notes ? { question: t("notesQuestion", name), answer: country.notes } : null,
  ];
  return items.filter((item) => item !== null);
}

/** بيانات FAQPage المنظمة (schema.org) لصفحة الدولة. */
export function countryFaqJsonLd(slug: string, faq: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url: `${SITE_URL}${countryPath(slug)}`,
    inLanguage: "ar",
    mainEntity: faq.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/** JSON داخل <script> آمن من إغلاق الوسم أو حقن HTML عبر نص من قاعدة البيانات. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
