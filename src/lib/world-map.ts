import type { EntryType } from "../generated/prisma/enums";
import { type EntryGroup, entryGroup } from "./entry-groups";

/**
 * منطق خريطة العالم في الرئيسية، بلا أشكال الخريطة نفسها (src/data/world-map.ts)،
 * حتى يستورده مكوّن المتصفح دون أن يحمل 200 كيلوبايت من المسارات.
 */

/** لون الدولة في وضع «حسب حالة الدخول». الألوان من tokens.css، وكلمة كل لون في مفتاح الخريطة. */
export type MapTone = "free" | "eta" | "visa" | "pending";

export const MAP_TONES: readonly MapTone[] = ["free", "eta", "visa", "pending"];

/** التجميع نفسه في بطاقات الأعداد (entry-groups.ts) والشارات (entry-tone.ts). */
const TONE_OF_GROUP: Record<EntryGroup, Exclude<MapTone, "pending">> = {
  visaFree: "free",
  gcc: "free",
  onArrival: "eta",
  electronic: "eta",
  visaRequired: "visa",
};

/** null = انتهى إعفاء مؤقت والحالة الجديدة قيد التحقق: نقش محايد مستقل. */
export function mapTone(entryType: EntryType | null): MapTone {
  return entryType === null ? "pending" : TONE_OF_GROUP[entryGroup(entryType)];
}

/**
 * أقاليم لا شكل مستقلاً لها في الخريطة، لأنها مدمجة في دولتها بالموقف السعودي الرسمي
 * (Natural Earth، إصدار وجهة النظر السعودية). من لها صفحة في الدليل لا تظهر في الخريطة،
 * وتبقى في قائمة الدول: رسم حدودها داخل دولتها يناقض الدمج نفسه.
 */
export const MERGED_TERRITORIES = [
  { name: "Northern Cyprus", isoA3: "CYN", partOf: "CYP" },
  { name: "Somaliland", isoA3: "SOL", partOf: "SOM" },
  { name: "Western Sahara", isoA3: "ESH", partOf: "MAR" },
] as const;

export type MapCountry = {
  isoA3: string;
  slug: string;
  nameAr: string;
  entryType: EntryType | null;
  stay: string | null;
};

export type MapCounts = {
  /** عدد الدول المرسومة في كل لون. */
  tones: Record<MapTone, number>;
  /** الدول التي لها صفحة وشكل في الخريطة. */
  covered: number;
  /** أشكال الخريطة التي لا صفحة لها (دول وأقاليم لا نغطيها). */
  notCovered: number;
};

/** أعداد مفتاح الخريطة، من الدول التي لها شكل فقط، فتطابق ما يُرى. */
export function mapCounts(countries: readonly MapCountry[], shapeCodes: readonly string[]): MapCounts {
  const shapes = new Set(shapeCodes);
  const tones: Record<MapTone, number> = { free: 0, eta: 0, visa: 0, pending: 0 };
  const coveredCodes = new Set<string>();
  for (const country of countries) {
    if (!shapes.has(country.isoA3)) continue;
    coveredCodes.add(country.isoA3);
    tones[mapTone(country.entryType)] += 1;
  }
  return { tones, covered: coveredCodes.size, notCovered: shapes.size - coveredCodes.size };
}

/** حالة التكبير: k مقدار التكبير، و(x, y) الزاوية العليا لما يُرى، بوحدات الخريطة. */
export type MapView = { k: number; x: number; y: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 8;

/** يحصر التكبير بين الحدين، ويُبقي ما يُرى داخل الخريطة فلا يُسحب إلى فراغ. */
export function clampView(view: MapView, width: number, height: number): MapView {
  const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.k));
  const w = width / k;
  const h = height / k;
  return {
    k,
    x: Math.min(width - w, Math.max(0, view.x)),
    y: Math.min(height - h, Math.max(0, view.y)),
  };
}

/** تكبير بمقدار factor حول نقطة (cx, cy) من الخريطة، تبقى في مكانها على الشاشة. */
export function zoomAround(view: MapView, factor: number, cx: number, cy: number, width: number, height: number): MapView {
  const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.k * factor));
  const ratio = view.k / k;
  return clampView({ k, x: cx - (cx - view.x) * ratio, y: cy - (cy - view.y) * ratio }, width, height);
}
