// يبني src/data/world-map.ts: مسارات SVG مسقطة مسبقاً لكل دولة، بمفتاح رمز ISO 3166-1 alpha-3.
// يُشغَّل يدوياً عند تحديث بيانات الخريطة فقط، والناتج محفوظ في المستودع، فلا يحتاجه البناء ولا الموقع.
//
// المصدر: Natural Earth، حدود الدول بمقياس 1:10m، إصدار وجهة النظر السعودية
// (Admin 0 – Countries, point-of-view Saudi Arabia)، الإصدار 5.1.1. ملكية عامة (public domain).
//   https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_0_countries_sau.zip
// إصدار 1:50m من وجهة النظر السعودية غير منشور (الرابط يعيد 403)، فيُبسَّط إصدار 1:10m هنا.
//
// الأمر:
//   1. نزّل الملف أعلاه وفكّه في مجلد خارج المستودع.
//   2. npx tsx scripts/build-world-map.ts <المجلد>/ne_10m_admin_0_countries_sau.shp
//
// ما يغيّره السكربت على المصدر (الموقف السعودي الرسمي):
//   - المصدر السعودي يدمج الصحراء الغربية في المغرب، وشمال قبرص في قبرص، وأرض الصومال في الصومال، بلا حدود داخلية.
//   - لكنه يُبقي شكلاً باسم إسرائيل (ISR)، فيُدمج هنا مع فلسطين (PSE) في شكل واحد اسمه «فلسطين» بلا حدود داخلية.
//   - تُحذف القارة القطبية الجنوبية.
//   - حدود المملكة كما في المصدر السعودي دون تعديل.
//
// الإسقاط Equal Earth، والتبسيط بـ mapshaper إلى 3% من النقاط مع إبقاء كل شكل مهما صغر (keep-shapes).
// الناتج نحو 125 كيلوبايت، والحد المطلوب نحو 200: المسارات تظهر في HTML الرئيسية مرتين
// (العرض وبيانات React)، فكل كيلوبايت هنا كيلوبايتان في الصفحة.

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { geoArea, geoEqualEarth, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import mapshaper from "mapshaper";

/** عرض الخريطة بوحدات SVG، والارتفاع يُحسب من الإسقاط. */
const WIDTH = 1000;
/** نسبة النقاط التي تبقى بعد التبسيط (Visvalingam). */
const SIMPLIFY = process.env.WORLD_MAP_SIMPLIFY ?? "3%";
/** منازل عشرية في إحداثيات المسار: منزلة واحدة تكفي لعرض 1000 وحدة. */
const DIGITS = 1;
const OUTPUT = "src/data/world-map.ts";

const started = Date.now();
const steps = 6;
let step = 0;
function progress(text: string) {
  step += 1;
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`[${step}/${steps}] ${text} (${seconds} ث)`);
}

async function main() {
  const source = process.argv[2];
  if (!source) {
    console.error("الاستخدام: npx tsx scripts/build-world-map.ts <مسار ne_10m_admin_0_countries_sau.shp>");
    process.exit(1);
  }

  progress(`قراءة المصدر ${source}`);
  // مفتاح الدولة: رمز ISO إن وُجد، وإلا الرمز البديل في ISO_A3_EH (فرنسا والنرويج)، وكوسوفو XKX.
  // إسرائيل تأخذ مفتاح فلسطين فتُدمج معها.
  const key = [
    "key = ISO_A3 !== '-99' ? ISO_A3 : ISO_A3_EH !== '-99' ? ISO_A3_EH : ADM0_A3 === 'KOS' ? 'XKX' : ADM0_A3",
    "if (ADM0_A3 === 'ISR') key = 'PSE'",
  ].join("; ");
  const commands = [
    `-i "${resolve(source)}"`,
    "-filter \"ADM0_A3 !== 'ATA'\"",
    `-each "${key}"`,
    "-dissolve key",
    `-simplify ${SIMPLIFY} keep-shapes`,
    "-o world.json format=geojson",
  ].join(" ");

  progress(`دمج الأشكال وتبسيطها إلى ${SIMPLIFY} (mapshaper)`);
  const output = (await mapshaper.applyCommands(commands)) as Record<string, string | Buffer>;
  const text = output["world.json"];
  if (text === undefined) throw new Error("mapshaper لم يُخرج world.json");
  const world = JSON.parse(text.toString()) as FeatureCollection<Geometry, { key: string }>;

  progress("تصحيح اتجاه الحلقات للإسقاط الكروي");
  const rewound = world.features.reduce((sum, feature) => sum + rewind(feature.geometry), 0);
  console.log(`      صُحّح اتجاه ${rewound} مضلعاً`);

  progress(`إسقاط ${world.features.length} شكلاً بـ Equal Earth`);
  const projection = geoEqualEarth().fitWidth(WIDTH, world);
  const [[, top], [, bottom]] = geoPath(projection).bounds(world);
  const height = Math.ceil(bottom - top);
  projection.translate([projection.translate()[0], projection.translate()[1] - top]);

  progress("تحويل الأشكال إلى مسارات SVG");
  const shapes = world.features
    // شكل يختفي بالتقريب (الفاتيكان، توفالو) يُرسم بدقة أعلى، فيبقى لكل دولة مسار ولو صغر عن الرؤية.
    .map((feature: Feature<Geometry, { key: string }>) => {
      const d = compactPath(projection, feature, DIGITS) || compactPath(projection, feature, DIGITS + 2);
      return [feature.properties.key, d] as const;
    })
    .filter(([, d]) => d !== "")
    .sort(([a], [b]) => a.localeCompare(b));

  const body = shapes.map(([code, d]) => `  ${code}: "${d}",`).join("\n");
  const generated = `// مولَّد بالسكربت scripts/build-world-map.ts، لا تعدّله يدوياً.
// المصدر: Natural Earth، Admin 0 – Countries بمقياس 1:10m، إصدار وجهة النظر السعودية، الإصدار 5.1.1.
// الترخيص: ملكية عامة (public domain). https://www.naturalearthdata.com/about/terms-of-use/
// إسرائيل مدمجة في فلسطين، والقارة القطبية الجنوبية محذوفة. الإسقاط Equal Earth، والتبسيط ${SIMPLIFY}.

export const WORLD_MAP_SOURCE = {
  name: "Natural Earth",
  edition: "ne_10m_admin_0_countries_sau",
  version: "5.1.1",
  license: "public domain",
  url: "https://www.naturalearthdata.com/",
} as const;

export const WORLD_MAP_WIDTH = ${WIDTH};
export const WORLD_MAP_HEIGHT = ${height};

/** مسار SVG لكل دولة، بمفتاح رمز ISO 3166-1 alpha-3. */
export const WORLD_MAP_SHAPES: Readonly<Record<string, string>> = {
${body}
};
`;

  progress(`كتابة ${OUTPUT}`);
  writeFileSync(OUTPUT, generated);
  const kb = (Buffer.byteLength(generated) / 1024).toFixed(1);
  console.log(`تم: ${shapes.length} شكلاً، ${WIDTH}×${height}، ${kb} كيلوبايت.`);
}

/**
 * d3-geo يرسم على الكرة: الحلقة الخارجية باتجاه عقارب الساعة، والمعكوسة تعني «الكرة كلها إلا هذا الشكل»
 * فتغطي الدولة العالم كله. مخرج mapshaper يعكس بعض الحلقات بعد التبسيط، فيُقلب كل مضلع تزيد مساحته عن نصف الكرة.
 * يعيد عدد المضلعات التي قُلبت.
 */
function rewind(geometry: Geometry): number {
  const fix = (rings: Position[][]) => {
    if (geoArea({ type: "Polygon", coordinates: rings }) <= 2 * Math.PI) return 0;
    for (const ring of rings) ring.reverse();
    return 1;
  };
  if (geometry.type === "Polygon") return fix(geometry.coordinates);
  if (geometry.type === "MultiPolygon") return geometry.coordinates.reduce((sum, polygon) => sum + fix(polygon), 0);
  return 0;
}

/**
 * مسار SVG مختصر: نقطة البداية مطلقة ثم فروق نسبية (l)، والنقاط مقرّبة إلى DIGITS منازل قبل الطرح
 * فلا يتراكم خطأ التقريب، والنقطة المكررة بعد التقريب تُحذف. أصغر بنحو النصف من مخرج geoPath المطلق.
 */
function compactPath(projection: ReturnType<typeof geoEqualEarth>, feature: Feature<Geometry>, digits: number): string {
  const scale = 10 ** digits;
  const parts: string[] = [];
  let ring: [number, number][] = [];

  const flush = () => {
    if (ring.length >= 3) {
      const [first, ...rest] = ring;
      let [px, py] = first!;
      let out = `M${num(px, scale)},${num(py, scale)}`;
      let deltas = "";
      for (const [x, y] of rest) {
        deltas += `${sep(deltas, x - px, scale)}${sep("x", y - py, scale)}`;
        [px, py] = [x, y];
      }
      out += `l${deltas}z`;
      parts.push(out);
    }
    ring = [];
  };

  const context = {
    moveTo(x: number, y: number) {
      flush();
      ring.push([Math.round(x * scale), Math.round(y * scale)]);
    },
    lineTo(x: number, y: number) {
      const point: [number, number] = [Math.round(x * scale), Math.round(y * scale)];
      const last = ring[ring.length - 1];
      if (!last || last[0] !== point[0] || last[1] !== point[1]) ring.push(point);
    },
    closePath() {
      flush();
    },
    arc() {},
    rect() {},
  };
  geoPath(projection, context as unknown as CanvasRenderingContext2D)(feature);
  flush();
  return parts.join("");
}

/** رقم مقرّب بلا أصفار زائدة: 12.0 → 12، 0.5 → .5، -0.5 → -.5. */
function num(scaled: number, scale: number): string {
  return String(scaled / scale).replace(/^(-?)0\./, "$1.");
}

/** فاصل بين رقمين: لا حاجة لمسافة قبل السالب، ولا في أول القائمة. */
function sep(before: string, scaled: number, scale: number): string {
  const text = num(scaled, scale);
  if (before === "" || text.startsWith("-")) return text;
  return ` ${text}`;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
