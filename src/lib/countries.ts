import "server-only";

import { cache } from "react";

import type { CountryCardData } from "@/components/CountryCard";
import type { ExplorerCountry } from "@/components/CountryExplorer";
import { Audience, type EntryType, type InsuranceRequirement, type Region } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { resolveEntryRule, todayInRiyadh } from "@/lib/entry-validity";
import { SAUDI_NATIONALITY } from "../../prisma/countries";

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** قاعدة دخول المواطن السعودي فقط. قيد التفرد (countryId, audience, nationality) يضمن قاعدة واحدة على الأكثر. */
const SAUDI_RULE = { audience: Audience.saudi_citizen, nationality: SAUDI_NATIONALITY };

type StoredRule = {
  entryType: EntryType;
  entryTypeAfter: EntryType | null;
  validUntil: Date | null;
  stay: string | null;
  needsVerification: boolean;
  sourceName: string;
  verifiedAt: Date;
};

const STORED_RULE_SELECT = {
  entryType: true,
  entryTypeAfter: true,
  validUntil: true,
  stay: true,
  needsVerification: true,
  sourceName: true,
  verifiedAt: true,
} as const;

type CardFields = Omit<CountryCardData, "slug" | "nameAr" | "nameEn" | "travelAdvisory">;

/**
 * يحسم الإعفاء المؤقت بتاريخ اليوم في الرياض (docs/spec.md القسم 4.2)،
 * فما يصل للواجهة هو الحالة الصحيحة الآن، لا المخزنة.
 */
function resolveStoredRule(rule: StoredRule, today: string): CardFields {
  const { entryType, needsVerification, exemption } = resolveEntryRule(
    {
      entryType: rule.entryType,
      entryTypeAfter: rule.entryTypeAfter,
      validUntil: rule.validUntil && isoDate(rule.validUntil),
      needsVerification: rule.needsVerification,
    },
    today,
  );
  const expired = exemption?.phase === "expired";
  return {
    entryType,
    needsVerification,
    // مدة الإقامة المخزنة تخص الحالة السابقة، فلا تُعرض بعد انتهاء الإعفاء.
    stay: expired ? null : rule.stay,
    exemption:
      exemption && exemption.phase !== "active" ? { expired, validUntil: exemption.validUntil } : null,
    sourceName: rule.sourceName,
    verifiedAt: isoDate(rule.verifiedAt),
  };
}

/** دولة في قائمة الرئيسية، مع رمزها الذي يربطها بشكلها في خريطة العالم. */
export type ListedCountry = ExplorerCountry & { isoA3: string };

/** كل الدول مع قاعدة دخول المواطن السعودي، مرتبة بالاسم العربي. */
export async function getCountryList(): Promise<ListedCountry[]> {
  const today = todayInRiyadh();
  const countries = await db.country.findMany({
    select: {
      slug: true,
      isoA3: true,
      nameAr: true,
      nameEn: true,
      region: true,
      travelAdvisory: true,
      featuredOrder: true,
      entryRules: { where: SAUDI_RULE, select: STORED_RULE_SELECT },
    },
  });

  return countries
    .flatMap(({ entryRules, ...country }) => {
      const rule = entryRules[0];
      return rule ? [{ ...country, ...resolveStoredRule(rule, today) }] : [];
    })
    .sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar"));
}

export type CountryDetail = CountryCardData & {
  region: Region;
  schengen: boolean;
  arabCountry: boolean;
  notes: string | null;
  fees: string | null;
  vaccination: string | null;
  insurance: InsuranceRequirement;
  sourceUrl: string | null;
};

/**
 * دولة واحدة لصفحتها، أو null إن لم توجد أو لم تكن لها قاعدة دخول للمواطن السعودي.
 * cache يجعل generateMetadata والصفحة يشتركان في استعلام واحد لكل طلب.
 */
export const getCountryDetail = cache(async (slug: string): Promise<CountryDetail | null> => {
  const country = await db.country.findUnique({
    where: { slug },
    select: {
      slug: true,
      nameAr: true,
      nameEn: true,
      region: true,
      schengen: true,
      arabCountry: true,
      travelAdvisory: true,
      entryRules: {
        where: SAUDI_RULE,
        select: {
          ...STORED_RULE_SELECT,
          notes: true,
          fees: true,
          vaccination: true,
          insurance: true,
          sourceUrl: true,
        },
      },
    },
  });
  if (!country) return null;
  const { entryRules, ...rest } = country;
  const rule = entryRules[0];
  if (!rule) return null;

  return {
    ...rest,
    ...resolveStoredRule(rule, todayInRiyadh()),
    notes: rule.notes,
    fees: rule.fees,
    vaccination: rule.vaccination,
    insurance: rule.insurance,
    sourceUrl: rule.sourceUrl,
  };
});

/**
 * دول أخرى من منطقة الدولة نفسها للشريط الجانبي في صفحتها: أبرز الوجهات أولاً ثم بالاسم العربي.
 * الدول التي عليها تحذير سفر لا تُقترح، كما في القائمة الافتراضية (docs/spec.md القسم 4.1).
 */
export async function getRegionCountries(
  region: Region,
  excludeSlug: string,
  limit: number,
): Promise<CountryCardData[]> {
  const today = todayInRiyadh();
  const countries = await db.country.findMany({
    where: { region, travelAdvisory: false, slug: { not: excludeSlug } },
    select: {
      slug: true,
      nameAr: true,
      nameEn: true,
      travelAdvisory: true,
      featuredOrder: true,
      entryRules: { where: SAUDI_RULE, select: STORED_RULE_SELECT },
    },
  });

  return countries
    .flatMap(({ entryRules, featuredOrder, ...country }) => {
      const rule = entryRules[0];
      return rule ? [{ ...country, featuredOrder, ...resolveStoredRule(rule, today) }] : [];
    })
    .sort(
      (a, b) =>
        (a.featuredOrder ?? Infinity) - (b.featuredOrder ?? Infinity) || a.nameAr.localeCompare(b.nameAr, "ar"),
    )
    .slice(0, limit);
}

/** روابط كل الدول التي لها صفحة، مع آخر تعديل على الدولة أو قاعدة دخولها، لخريطة الموقع وللتوليد الثابت. */
export async function getCountryPages(): Promise<{ slug: string; lastModified: Date }[]> {
  const countries = await db.country.findMany({
    select: {
      slug: true,
      updatedAt: true,
      entryRules: { where: SAUDI_RULE, select: { updatedAt: true } },
    },
    orderBy: { slug: "asc" },
  });
  return countries.flatMap(({ slug, updatedAt, entryRules }) => {
    const rule = entryRules[0];
    if (!rule) return [];
    return [{ slug, lastModified: rule.updatedAt > updatedAt ? rule.updatedAt : updatedAt }];
  });
}
