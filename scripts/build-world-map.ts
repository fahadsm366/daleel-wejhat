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
// خريطة الخلفية الزخرفية في الشاشة الأولى (public/hero-world-map.svg) تُبنى من الناتج نفسه، بلا مصدر آخر:
//   npx tsx scripts/build-world-map.ts --background
// تقرأ مسارات src/data/world-map.ts (لا تغيّرها)، وتبسّطها أكثر لأن التفاصيل غير مطلوبة، وتحذف الجزر الصغيرة جداً،
// وترسم كل حد مرة واحدة خطاً بلا تعبئة. ملف SVG ثابت يُستعمل قناعاً في CSS فيأخذ لون --ink من الصفحة.
//
// الإسقاط Equal Earth، والتبسيط بـ mapshaper إلى 3% من النقاط مع إبقاء كل شكل مهما صغر (keep-shapes).
// الناتج نحو 125 كيلوبايت، والحد المطلوب نحو 200: المسارات تظهر في HTML الرئيسية مرتين
// (العرض وبيانات React)، فكل كيلوبايت هنا كيلوبايتان في الصفحة.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { geoArea, geoEqualEarth, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, LineString, MultiLineString, MultiPolygon, Position } from "geojson";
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

/** خريطة الخلفية: نسبة النقاط التي تبقى من مسارات world-map.ts، وأصغر مساحة جزيرة تبقى (بوحدات SVG المربعة). */
const BACKGROUND_SIMPLIFY = process.env.HERO_MAP_SIMPLIFY ?? "35%";
const BACKGROUND_MIN_ISLAND = Number(process.env.HERO_MAP_MIN_ISLAND ?? "2");
const BACKGROUND_INPUT = "src/data/world-map.ts";
const BACKGROUND_OUTPUT = "public/hero-world-map.svg";

async function main() {
  if (process.argv[2] === "--background") return buildBackground();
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
 * يبني public/hero-world-map.svg من مسارات src/data/world-map.ts: حدود الدول خطوطاً فقط، أخف وأقل تفصيلاً.
 * المسارات مسقطة مسبقاً، فالتبسيط هنا مستوٍ (planar) ولا إسقاط جديد.
 */
async function buildBackground() {
  const text = readFileSync(BACKGROUND_INPUT, "utf8");
  const width = Number(/WORLD_MAP_WIDTH = (\d+)/.exec(text)?.[1]);
  const height = Number(/WORLD_MAP_HEIGHT = (\d+)/.exec(text)?.[1]);
  const entries = [...text.matchAll(/^ {2}([A-Z]{3}): "([^"]+)",$/gm)].map((m) => [m[1]!, m[2]!] as const);
  if (!width || !height || entries.length === 0) throw new Error(`تعذرت قراءة ${BACKGROUND_INPUT}`);
  console.log(`قراءة ${entries.length} شكلاً من ${BACKGROUND_INPUT} (${width}×${height})`);

  const world: FeatureCollection<MultiPolygon, { key: string }> = {
    type: "FeatureCollection",
    features: entries.map(([key, d]) => ({
      type: "Feature",
      properties: { key },
      geometry: { type: "MultiPolygon", coordinates: toPolygons(parseRings(d)) },
    })),
  };

  // -lines يرسم الحد المشترك بين دولتين مرة واحدة، والساحل مرة واحدة.
  const commands = [
    "-i world.json",
    `-filter-islands min-area=${BACKGROUND_MIN_ISLAND}`,
    `-simplify ${BACKGROUND_SIMPLIFY} planar`,
    "-lines",
    "-o lines.json format=geojson",
  ].join(" ");
  console.log(`تبسيط إلى ${BACKGROUND_SIMPLIFY} وحذف الجزر الأصغر من ${BACKGROUND_MIN_ISLAND} (mapshaper)`);
  const output = (await mapshaper.applyCommands(commands, { "world.json": JSON.stringify(world) })) as Record<
    string,
    string | Buffer
  >;
  const linesText = output["lines.json"];
  if (linesText === undefined) throw new Error("mapshaper لم يُخرج lines.json");
  const lines = JSON.parse(linesText.toString()) as FeatureCollection<LineString | MultiLineString | null>;

  const scale = 10 ** DIGITS;
  const parts: string[] = [];
  for (const feature of lines.features) {
    const geometry = feature.geometry;
    if (!geometry) continue;
    const strings = geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates;
    for (const line of strings) {
      const points: [number, number][] = [];
      for (const [x, y] of line) {
        const point: [number, number] = [Math.round(x! * scale), Math.round(y! * scale)];
        const last = points[points.length - 1];
        if (!last || last[0] !== point[0] || last[1] !== point[1]) points.push(point);
      }
      if (points.length >= 2) parts.push(relativeLine(points, scale));
    }
  }

  // currentColor ولا لون ثابت: الملف قناع، واللون الظاهر هو --ink من tokens.css.
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<path d="${parts.join("")}" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` +
    `</svg>\n`;
  writeFileSync(BACKGROUND_OUTPUT, svg);
  const kb = (Buffer.byteLength(svg) / 1024).toFixed(1);
  console.log(`تم: ${BACKGROUND_OUTPUT}، ${parts.length} خطاً، ${kb} كيلوبايت.`);
}

/** حلقات مسار SVG من world-map.ts (أوامر M و l و z فقط، كما يكتبها compactPath) بإحداثيات مطلقة. */
function parseRings(d: string): Position[][] {
  const rings: Position[][] = [];
  for (const sub of d.split("z")) {
    if (!sub) continue;
    const match = /^M([^l]+)l(.*)$/.exec(sub);
    if (!match) throw new Error(`مسار غير متوقع: ${sub.slice(0, 40)}`);
    const numbers = (s: string) => (s.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const [x0, y0] = numbers(match[1]!);
    let [x, y] = [x0!, y0!];
    const ring: Position[] = [[x, y]];
    const deltas = numbers(match[2]!);
    for (let i = 0; i + 1 < deltas.length; i += 2) {
      x += deltas[i]!;
      y += deltas[i + 1]!;
      ring.push([x, y]);
    }
    ring.push([x0!, y0!]);
    rings.push(ring);
  }
  return rings;
}

/** مساحة الحلقة بإشارتها (shoelace): الإشارة تحدد اتجاه الدوران. */
function signedArea(ring: Position[]): number {
  let sum = 0;
  for (let i = 0; i + 1 < ring.length; i++) sum += ring[i]![0]! * ring[i + 1]![1]! - ring[i + 1]![0]! * ring[i]![1]!;
  return sum / 2;
}

function contains(ring: Position[], [px, py]: Position): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi! > py! !== yj! > py! && px! < ((xj! - xi!) * (py! - yi!)) / (yj! - yi!) + xi!) inside = !inside;
  }
  return inside;
}

/**
 * يجمع الحلقات في مضلعات GeoJSON: d3-geo يرسم الحلقات الخارجية باتجاه واحد والثقوب (ليسوتو داخل جنوب أفريقيا مثلاً)
 * بعكسه. الاتجاه الخارجي هو اتجاه أكبر حلقة، وكل ثقب يذهب إلى أصغر حلقة خارجية تحتويه.
 */
function toPolygons(rings: Position[][]): Position[][][] {
  const areas = rings.map(signedArea);
  const largest = areas.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
  const polygons: { area: number; rings: Position[][] }[] = [];
  const holes: Position[][] = [];
  rings.forEach((ring, i) => {
    if (Math.sign(areas[i]!) === Math.sign(largest)) polygons.push({ area: Math.abs(areas[i]!), rings: [ring] });
    else holes.push(ring);
  });
  for (const hole of holes) {
    const owner = polygons
      .filter((p) => contains(p.rings[0]!, hole[0]!))
      .sort((a, b) => a.area - b.area)[0];
    if (owner) owner.rings.push(hole);
    else polygons.push({ area: Math.abs(signedArea(hole)), rings: [[...hole].reverse()] });
  }
  return polygons.map((p) => p.rings);
}

/** خط مفتوح بنقطة بداية مطلقة ثم فروق نسبية، بالأسلوب المختصر نفسه لـ compactPath. */
function relativeLine(points: [number, number][], scale: number): string {
  const [first, ...rest] = points;
  let [px, py] = first!;
  let deltas = "";
  for (const [x, y] of rest) {
    deltas += `${sep(deltas, x - px, scale)}${sep("x", y - py, scale)}`;
    [px, py] = [x, y];
  }
  return `M${num(first![0], scale)},${num(first![1], scale)}l${deltas}`;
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
