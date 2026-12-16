import type { PassportRule } from "./entry-groups";

/**
 * مصادر القواعد الرسمية العامة التي لا تخص دولة بعينها (docs/spec.md القسم 5).
 * تُعرض مع تاريخ التحقق أينما ظهرت القاعدة (CLAUDE.md القاعدة 2).
 * عند إعادة التحقق من المصدر يُحدَّث verifiedAt هنا.
 */
export type OfficialSource = {
  name: string;
  url: string;
  /** YYYY-MM-DD */
  verifiedAt: string;
};

export type OfficialRule = "passportValidity" | "gccTravel";

export const OFFICIAL_SOURCES: Record<OfficialRule, OfficialSource> = {
  /** صلاحية الجواز: 3 أشهر للدول العربية و6 لغيرها. */
  passportValidity: {
    name: "المديرية العامة للجوازات (واس)",
    url: "https://www.spa.gov.sa/N2096509",
    verifiedAt: "2026-12-16",
  },
  /** الهوية لدول الخليج لا تقل صلاحيتها عن 3 أشهر، والهوية الرقمية لا تصلح للسفر، وتفعيل الجواز بعد التجديد. */
  gccTravel: {
    name: "المديرية العامة للجوازات (واس)",
    url: "https://www.spa.gov.sa/N2460408",
    verifiedAt: "2026-12-16",
  },
};

const PASSPORT_RULE_SOURCE: Record<PassportRule, OfficialRule> = {
  gccId: "gccTravel",
  threeMonths: "passportValidity",
  sixMonths: "passportValidity",
};

/** مصدر قاعدة وثيقة السفر المعروضة في بطاقة «صلاحية الجواز». */
export function passportRuleSource(rule: PassportRule): OfficialSource {
  return OFFICIAL_SOURCES[PASSPORT_RULE_SOURCE[rule]];
}
