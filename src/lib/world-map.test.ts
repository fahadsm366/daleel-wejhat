import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { WORLD_MAP_HEIGHT, WORLD_MAP_SHAPES, WORLD_MAP_WIDTH } from "../data/world-map";
import { EntryType } from "../generated/prisma/enums";
import { EXPECTED_COUNTRY_COUNT, ISO_A3_PATTERN } from "../../prisma/countries";
import { clampView, MAP_TONES, mapCounts, mapTone, MERGED_TERRITORIES, zoomAround } from "./world-map";

const countries = (JSON.parse(readFileSync("data/countries.json", "utf8")) as {
  countries: { slug: string; nameEn: string; isoA3?: unknown; entryType: EntryType }[];
}).countries;
const shapeCodes = Object.keys(WORLD_MAP_SHAPES);

describe("رموز الدول في data/countries.json", () => {
  it(`كل الدول (${EXPECTED_COUNTRY_COUNT}) لها isoA3 صالح`, () => {
    assert.equal(countries.length, EXPECTED_COUNTRY_COUNT);
    const invalid = countries.filter((c) => typeof c.isoA3 !== "string" || !ISO_A3_PATTERN.test(c.isoA3));
    assert.deepEqual(invalid.map((c) => c.slug), []);
  });

  it("لا يتكرر isoA3", () => {
    const codes = countries.map((c) => c.isoA3);
    assert.equal(new Set(codes).size, codes.length);
  });

  it("كل isoA3 له شكل في الخريطة، إلا الأقاليم المدمجة في دولها: شمال قبرص وأرض الصومال", () => {
    const withoutShape = countries.filter((c) => !(String(c.isoA3) in WORLD_MAP_SHAPES)).map((c) => c.nameEn).sort();
    assert.deepEqual(withoutShape, ["Northern Cyprus", "Somaliland"]);
    const merged = new Set<string>(MERGED_TERRITORIES.map((t) => t.isoA3));
    for (const c of countries.filter((c) => !(String(c.isoA3) in WORLD_MAP_SHAPES))) {
      assert.ok(merged.has(String(c.isoA3)), `${c.nameEn} بلا شكل وليس في MERGED_TERRITORIES`);
    }
  });
});

describe("خريطة العالم (src/data/world-map.ts)", () => {
  it("الأقاليم المدمجة لا أشكال لها، ودولها موجودة: قبرص، الصومال، المغرب", () => {
    for (const { name, isoA3, partOf } of MERGED_TERRITORIES) {
      assert.ok(!(isoA3 in WORLD_MAP_SHAPES), `${name} يجب ألا يكون شكلاً مستقلاً`);
      assert.ok(partOf in WORLD_MAP_SHAPES, `${partOf} مفقود`);
    }
  });

  it("فلسطين شكل واحد، ولا شكل باسم إسرائيل، ولا القارة القطبية الجنوبية", () => {
    assert.ok("PSE" in WORLD_MAP_SHAPES);
    assert.ok(!("ISR" in WORLD_MAP_SHAPES));
    assert.ok(!("ATA" in WORLD_MAP_SHAPES));
  });

  it("المملكة موجودة، وكل الرموز ثلاثة أحرف، وكل مسار يبدأ بنقطة مطلقة", () => {
    assert.ok("SAU" in WORLD_MAP_SHAPES);
    for (const [code, d] of Object.entries(WORLD_MAP_SHAPES)) {
      assert.match(code, ISO_A3_PATTERN);
      assert.match(d, /^M-?[\d.]+,-?[\d.]+l/, code);
    }
  });
});

describe("ألوان الخريطة", () => {
  it("تجميع بطاقات الأعداد نفسه: خليجي وبدون تأشيرة، عند الوصول وإلكترونية، ومسبقة", () => {
    assert.equal(mapTone(EntryType.gcc), "free");
    assert.equal(mapTone(EntryType.visa_free), "free");
    assert.equal(mapTone(EntryType.visa_on_arrival), "eta");
    assert.equal(mapTone(EntryType.evisa_or_voa), "eta");
    assert.equal(mapTone(EntryType.eta), "eta");
    assert.equal(mapTone(EntryType.evisa), "eta");
    assert.equal(mapTone(EntryType.visa_required), "visa");
  });

  it("الحالة قيد التحقق (entryType = null) لون مستقل", () => {
    assert.equal(mapTone(null), "pending");
    assert.deepEqual(MAP_TONES, ["free", "eta", "visa", "pending"]);
  });

  it("الأعداد من الدول المرسومة فقط، وما لا صفحة له يُعدّ خارج التغطية", () => {
    const counts = mapCounts(
      [
        { isoA3: "GEO", slug: "georgia", nameAr: "جورجيا", entryType: EntryType.visa_free, stay: null },
        { isoA3: "JPN", slug: "japan", nameAr: "اليابان", entryType: EntryType.evisa, stay: null },
        { isoA3: "THA", slug: "thailand", nameAr: "تايلاند", entryType: null, stay: null },
        { isoA3: "SOL", slug: "somaliland", nameAr: "أرض الصومال", entryType: EntryType.visa_on_arrival, stay: null },
      ],
      ["GEO", "JPN", "THA", "SAU", "SOM"],
    );
    assert.deepEqual(counts, { tones: { free: 1, eta: 1, visa: 0, pending: 1 }, covered: 3, notCovered: 2 });
  });

  it("على البيانات الحقيقية: 197 دولة مرسومة من 199", () => {
    const real = countries.map((c) => ({ isoA3: String(c.isoA3), slug: c.slug, nameAr: "", entryType: c.entryType, stay: null }));
    const counts = mapCounts(real, shapeCodes);
    assert.equal(counts.covered, EXPECTED_COUNTRY_COUNT - 2);
    assert.equal(Object.values(counts.tones).reduce((a, b) => a + b, 0), counts.covered);
  });
});

describe("التكبير والسحب", () => {
  const W = WORLD_MAP_WIDTH;
  const H = WORLD_MAP_HEIGHT;

  it("لا يصغر عن الخريطة كاملة ولا يكبر عن 8 أضعاف", () => {
    assert.deepEqual(clampView({ k: 0.5, x: -10, y: -10 }, W, H), { k: 1, x: 0, y: 0 });
    assert.equal(clampView({ k: 20, x: 0, y: 0 }, W, H).k, 8);
  });

  it("لا يُسحب ما يُرى خارج الخريطة", () => {
    const view = clampView({ k: 2, x: W, y: H }, W, H);
    assert.deepEqual(view, { k: 2, x: W / 2, y: H / 2 });
  });

  it("التكبير حول نقطة يُبقيها في مكانها", () => {
    const cx = 600;
    const cy = 200;
    const before = { k: 1, x: 0, y: 0 };
    const after = zoomAround(before, 2, cx, cy, W, H);
    // موضع النقطة نسبةً إلى ما يُرى لا يتغير.
    assert.equal((cx - before.x) * before.k, (cx - after.x) * after.k);
    assert.equal((cy - before.y) * before.k, (cy - after.y) * after.k);
  });
});
