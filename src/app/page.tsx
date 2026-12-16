import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { ComingSoon } from "@/components/ComingSoon";
import { CountryCard } from "@/components/CountryCard";
import { CountryExplorer } from "@/components/CountryExplorer";
import { HeroSearch } from "@/components/HeroSearch";
import { OfficialSourceLine } from "@/components/OfficialSourceLine";
import { WorldMap } from "@/components/WorldMap";
import { getCountryList } from "@/lib/countries";
import { featuredCountries } from "@/lib/country-search";
import { countEntryGroups, latestVerifiedAt } from "@/lib/entry-groups";
import { OFFICIAL_SOURCES, type OfficialRule } from "@/lib/official-rules";
import { countryPath } from "@/lib/site";
import styles from "./page.module.css";

// تُولَّد الصفحة ثابتة وتُعاد كل ساعة، فيظهر أي تعديل في بيانات الدول دون إعادة بناء،
// ويتغير عرض الإعفاء المؤقت خلال ساعة من بداية يوم انتهائه بتوقيت الرياض.
export const revalidate = 3600;

/** أشكال الأختام الزخرفية بالترتيب، وتأخذ أول ثلاث دول من «أبرز الوجهات». */
const STAMPS = ["stampBrand", "stampAccent", "stampSun"] as const;
const POPULAR_COUNT = 5;

/** بنود «قبل أن تغادر المملكة» ومصدر كل بند (docs/spec.md القسم 5). */
const BEFORE_LEAVE: readonly { key: "passport" | "gcc" | "activation"; source: OfficialRule }[] = [
  { key: "passport", source: "passportValidity" },
  { key: "gcc", source: "gccTravel" },
  { key: "activation", source: "gccTravel" },
];

export default async function HomePage() {
  const t = await getTranslations("home");
  const format = await getFormatter();
  const countries = await getCountryList();
  const featured = featuredCountries(countries);
  const groups = countEntryGroups(countries);
  const latest = latestVerifiedAt(countries);

  const searchList = countries.map(({ slug, nameAr, nameEn, region, entryType, travelAdvisory }) => ({
    slug,
    nameAr,
    nameEn,
    region,
    entryType,
    travelAdvisory,
  }));

  return (
    <main id="main">
      {/* الشاشة الأولى: خريطة العالم الناعمة خلفها زينة فقط، منفصلة عن الخريطة التفاعلية أدناه. */}
      <div className={styles.firstScreen}>
        <div className={styles.heroMap} aria-hidden="true" />
        <section className={styles.hero}>
          <div className={`container ${styles.heroInner}`}>
            <div className={styles.heroText}>
              {latest && (
                <p className={styles.dataBadge}>
                  <span className={styles.dataDot} aria-hidden="true" />
                  {t("dataBadge", {
                    count: countries.length,
                    date: format.dateTime(new Date(`${latest}T00:00:00Z`), {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                      numberingSystem: "latn",
                    }),
                  })}
                </p>
              )}
              <h1 className={styles.title}>
                {t.rich("heroTitle", { accent: (chunks) => <span className={styles.titleAccent}>{chunks}</span> })}
              </h1>
              <p className={styles.intro}>{t("heroIntro")}</p>

              {/* المقيم غير منفّذ بعد: الخيار ظاهر ومعطّل مع وسم «قريباً». */}
              <div role="group" aria-label={t("audienceLabel")} className={styles.audience}>
                <button type="button" className={`${styles.audienceOption} ${styles.audienceActive}`} aria-pressed="true">
                  {t("citizen")}
                </button>
                <button type="button" className={styles.audienceOption} disabled>
                  {t("resident")}
                  <ComingSoon />
                </button>
              </div>

              <HeroSearch countries={searchList} />

              {featured.length > 0 && (
                <div className={styles.popular}>
                  <span className={styles.popularLabel}>{t("popular")}</span>
                  <ul className={styles.chips}>
                    {featured.slice(0, POPULAR_COUNT).map((c) => (
                      <li key={c.slug}>
                        <Link href={countryPath(c.slug)} className={styles.chip}>
                          {c.nameAr}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className={styles.stamps} aria-hidden="true">
              <svg className={styles.route} viewBox="0 0 440 440" focusable="false">
                <path d="M60 380 C 90 160, 260 90, 380 120" />
              </svg>
              {featured.slice(0, STAMPS.length).map((c, i) => (
                <div key={c.slug} className={`${styles.stamp} ${styles[STAMPS[i]!]}`}>
                  <span className={styles.stampName}>{c.nameAr}</span>
                  {/* الختم زينة: لا يحمل حالة الدخول، فألوانه لا تُقرأ كلون حالة. */}
                  {c.stay && <span className={styles.stampText}>{c.stay}</span>}
                </div>
              ))}
              <span className={styles.sunDot} />
            </div>
          </div>
        </section>

        <section aria-label={t("countsLabel")} className={styles.countsSection}>
          <ul className={`container ${styles.counts}`}>
            {groups.map(({ group, count }) => (
              <li key={group} className={`${styles.countCard} ${styles[`count_${group}`]}`}>
                <span className={styles.countNumber}>{count}</span>
                <span className={styles.countLabel}>{t(`groups.${group}`)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <WorldMap countries={countries} />

      {featured.length > 0 && (
        <section className={styles.band} aria-labelledby="featured-title">
          <div className="container">
            <div className={styles.sectionHead}>
              <div>
                <h2 id="featured-title" className={styles.h2}>
                  {t("featuredTitle")}
                </h2>
                <p className={styles.sectionIntro}>{t("featuredIntro")}</p>
              </div>
              <a href="#countries" className={styles.more}>
                {t("allCountries")} <span aria-hidden="true">←</span>
              </a>
            </div>
            <div className={styles.grid}>
              {featured.map((country, i) => (
                <CountryCard key={country.slug} country={country} tint={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={styles.section} aria-labelledby="before-leave-title">
        <div className="container">
          <div className={styles.beforeLeave}>
            <div className={styles.beforeLeaveText}>
              <h2 id="before-leave-title" className={styles.beforeLeaveTitle}>
                {t("beforeLeaveTitle")}
              </h2>
              <p className={styles.sectionIntro}>{t("beforeLeaveIntro")}</p>
              <p className={styles.beforeLeaveMore}>
                {t("beforeLeaveMore")}
                <ComingSoon />
              </p>
            </div>
            <ul className={styles.checks}>
              {BEFORE_LEAVE.map(({ key, source }) => (
                <li key={key} className={styles.check}>
                  <svg className={styles.checkIcon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                    <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div className={styles.checkBody}>
                    <p>{t(`beforeLeaveItems.${key}`)}</p>
                    <OfficialSourceLine source={OFFICIAL_SOURCES[source]} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="countries" className={styles.section} aria-labelledby="countries-title">
        <div className={`container ${styles.stack}`}>
          <h2 id="countries-title" className={styles.h2}>
            {t("countriesTitle")}
          </h2>
          <CountryExplorer countries={countries} />
        </div>
      </section>
    </main>
  );
}
