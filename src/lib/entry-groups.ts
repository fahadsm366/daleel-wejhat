import { EntryType } from "../generated/prisma/enums";

/**
 * مجموعات بطاقات الأعداد في الرئيسية. كل نوع دخول في مجموعة واحدة فقط،
 * والدولة التي انتهى إعفاؤها وحالتها قيد التحقق (entryType = null) لا تُعدّ في أي مجموعة.
 */
export type EntryGroup = "visaFree" | "gcc" | "onArrival" | "electronic" | "visaRequired";

export const ENTRY_GROUPS: readonly EntryGroup[] = ["visaFree", "gcc", "onArrival", "electronic", "visaRequired"];

const GROUP_OF: Record<EntryType, EntryGroup> = {
  [EntryType.visa_free]: "visaFree",
  [EntryType.gcc]: "gcc",
  [EntryType.visa_on_arrival]: "onArrival",
  [EntryType.evisa_or_voa]: "onArrival",
  [EntryType.eta]: "electronic",
  [EntryType.evisa]: "electronic",
  [EntryType.visa_required]: "visaRequired",
};

export function entryGroup(type: EntryType): EntryGroup {
  return GROUP_OF[type];
}

/** عدد الدول في كل مجموعة، بترتيب ENTRY_GROUPS. */
export function countEntryGroups(
  countries: readonly { entryType: EntryType | null }[],
): { group: EntryGroup; count: number }[] {
  const counts = new Map<EntryGroup, number>(ENTRY_GROUPS.map((g) => [g, 0]));
  for (const { entryType } of countries) {
    if (entryType === null) continue;
    const group = GROUP_OF[entryType];
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return ENTRY_GROUPS.map((group) => ({ group, count: counts.get(group) ?? 0 }));
}

/** أحدث تاريخ تحقق (YYYY-MM-DD) بين الدول، أو null إن كانت القائمة فارغة. */
export function latestVerifiedAt(countries: readonly { verifiedAt: string }[]): string | null {
  let latest: string | null = null;
  for (const { verifiedAt } of countries) {
    if (latest === null || verifiedAt > latest) latest = verifiedAt;
  }
  return latest;
}

/**
 * صلاحية وثيقة السفر المطلوبة، بمنطق docs/spec.md القسم 5:
 * دول الخليج بالهوية الوطنية الأصلية أو الجواز، والدول العربية 3 أشهر، وغيرها 6 أشهر، من تاريخ المغادرة.
 * الدولة التي حالتها قيد التحقق تأخذ قاعدة الجواز بحسب كونها عربية.
 */
export type PassportRule = "gccId" | "threeMonths" | "sixMonths";

export function passportRule(entryType: EntryType | null, arabCountry: boolean): PassportRule {
  if (entryType === EntryType.gcc) return "gccId";
  return arabCountry ? "threeMonths" : "sixMonths";
}
