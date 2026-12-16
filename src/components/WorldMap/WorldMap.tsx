import { getTranslations } from "next-intl/server";

import { WORLD_MAP_HEIGHT, WORLD_MAP_SHAPES, WORLD_MAP_WIDTH } from "@/data/world-map";
import { type MapCountry, mapCounts, mapTone } from "@/lib/world-map";
import styles from "./WorldMap.module.css";
import { WorldMapView, type MapCountryInfo } from "./WorldMapView";

/**
 * خريطة العالم في الرئيسية. الأشكال تُرسم هنا على الخادم داخل الصفحة المولّدة ثابتة،
 * ومكوّن المتصفح (WorldMapView) يضيف المبدّل والبطاقة والتكبير فقط، فلا تصل المسارات إلى حزمة JavaScript.
 *
 * لا تُصفّى الخريطة مع البحث في الرئيسية: هي صورة لكل الدول، والقائمة تحتها للبحث والتصفح.
 */
export async function WorldMap({ countries }: { countries: readonly MapCountry[] }) {
  const t = await getTranslations("worldMap");
  const byIso = new Map(countries.map((country) => [country.isoA3, country]));
  const codes = Object.keys(WORLD_MAP_SHAPES);
  const counts = mapCounts(countries, codes);

  // ما يحتاجه المتصفح للبطاقة فقط، للدول التي لها شكل.
  const info: Record<string, MapCountryInfo> = {};
  for (const code of codes) {
    const country = byIso.get(code);
    if (country) {
      info[code] = { slug: country.slug, nameAr: country.nameAr, entryType: country.entryType, stay: country.stay };
    }
  }

  return (
    <section className={styles.section} aria-labelledby="world-map-title">
      <div className="container">
        <div className={styles.head}>
          <h2 id="world-map-title" className={styles.title}>
            {t("title")}
          </h2>
          <p className={styles.intro}>{t("intro")}</p>
        </div>

        <WorldMapView
          countries={info}
          counts={counts}
          width={WORLD_MAP_WIDTH}
          height={WORLD_MAP_HEIGHT}
          label={t("ariaLabel", counts.tones)}
        >
          <g>
            {Object.entries(WORLD_MAP_SHAPES).map(([code, d]) => {
              const country = byIso.get(code);
              return (
                <path
                  key={code}
                  d={d}
                  data-iso={code}
                  data-tone={country ? mapTone(country.entryType) : undefined}
                />
              );
            })}
          </g>
        </WorldMapView>

        <div className={styles.foot}>
          <a href="#countries" className={styles.listLink}>
            {t("listLink")}
          </a>
          <p className={styles.credit}>{t("credit")}</p>
        </div>
      </div>
    </section>
  );
}
