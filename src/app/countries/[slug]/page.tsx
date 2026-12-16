import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { EntryTypeBadge, NeedsVerificationBadge, TravelAdvisoryBadge } from "@/components/Badge";
import { ComingSoon } from "@/components/ComingSoon";
import { ExemptionNotice } from "@/components/ExemptionNotice";
import { OfficialSourceLine } from "@/components/OfficialSourceLine";
import { getCountryDetail, getCountryPages, getRegionCountries } from "@/lib/countries";
import {
  countryFaq,
  countryFaqJsonLd,
  countryMetaDescription,
  countryMetaTitle,
  serializeJsonLd,
} from "@/lib/country-page";
import { passportRule } from "@/lib/entry-groups";
import { todayInRiyadh } from "@/lib/entry-validity";
import { passportRuleSource } from "@/lib/official-rules";
import { countryPath } from "@/lib/site";
import styles from "./page.module.css";

// تُعاد كل ساعة: يظهر تعديل البيانات دون إعادة بناء، ويتغير عرض الإعفاء المؤقت
// خلال ساعة من بداية يوم انتهائه بتوقيت الرياض (docs/spec.md القسم 4.2 يشترط يومياً على الأقل).
export const revalidate = 3600;

/** كل الدول تُولَّد وقت البناء. الدولة المضافة بعده تُولَّد عند أول زيارة ثم تُحفظ. */
export async function generateStaticParams() {
  return (await getCountryPages()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/countries/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const country = await getCountryDetail(slug);
  if (!country) return {};

  const t = await getTranslations("countryPage");
  const tEntry = await getTranslations("entryType");
  const title = countryMetaTitle(country, todayInRiyadh().slice(0, 4), t);
  const description = countryMetaDescription(country, t, tEntry);
  const url = countryPath(country.slug);

  return {
    // العنوان كاملاً بالصيغة المعتمدة في المواصفات، دون لاحقة اسم الموقع.
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", locale: "ar_SA", url, title, description },
  };
}

const REGION_SUGGESTIONS = 4;

export default async function CountryPage({ params }: PageProps<"/countries/[slug]">) {
  const { slug } = await params;
  const country = await getCountryDetail(slug);
  if (!country) notFound();

  const t = await getTranslations("countryPage");
  const tEntry = await getTranslations("entryType");
  const tAnswer = await getTranslations("countryAnswer");
  const tRegion = await getTranslations("region");
  const tFaq = await getTranslations("countryFaq");
  const tInsurance = await getTranslations("insurance");
  const jsonLd = countryFaqJsonLd(country.slug, countryFaq(country, tFaq, tInsurance));
  const nearby = await getRegionCountries(country.region, country.slug, REGION_SUGGESTIONS);

  const mono = (chunks: ReactNode) => (
    <span dir="ltr" className={styles.data}>
      {chunks}
    </span>
  );
  const latin = (chunks: ReactNode) => (
    <span dir="ltr" lang="en">
      {chunks}
    </span>
  );
  const strong = (chunks: ReactNode) => <strong>{chunks}</strong>;
  const passport = passportRule(country.entryType, country.arabCountry);
  const hasConditions = Boolean(country.notes || country.fees || country.vaccination || country.schengen);

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

      <div className="container">
        <nav aria-label={t("breadcrumb")} className={styles.breadcrumb}>
          <ol>
            <li>
              <Link href="/">{t("home")}</Link>
            </li>
            <li aria-current="page">{country.nameAr}</li>
          </ol>
        </nav>

        <header className={styles.hero}>
          <div className={styles.heroText}>
            <div className={styles.badges}>
              {country.travelAdvisory && <TravelAdvisoryBadge />}
              {country.entryType && <EntryTypeBadge type={country.entryType} />}
              {country.needsVerification && <NeedsVerificationBadge />}
              <span className={styles.nameEn} dir="ltr" lang="en">
                {country.nameEn}
              </span>
            </div>
            <h1 className={styles.title}>{country.nameAr}</h1>
            <p className={styles.audience}>{t("audience")}</p>
            {country.entryType && (
              <p className={styles.answer}>
                {tAnswer.rich(country.entryType, { b: strong })}
                {country.stay ? tAnswer.rich("stay", { stay: country.stay, b: strong }) : tAnswer("end")}
              </p>
            )}
            {country.exemption && (
              <ExemptionNotice exemption={country.exemption} entryType={country.entryType} />
            )}
          </div>
          {country.stay && (
            <div className={styles.stamp} aria-hidden="true">
              <span>{country.stay}</span>
            </div>
          )}
        </header>

        <dl className={styles.facts}>
          <Fact label={t("factEntry")}>
            {country.entryType ? tEntry(country.entryType) : t("entryPending")}
          </Fact>
          <Fact label={t("factStay")}>
            {country.stay ?? (country.exemption?.expired ? t("entryPending") : t("stayUnknown"))}
          </Fact>
          {/* قاعدة عامة بمصدرها الرسمي، لا بمصدر بيانات الدولة. */}
          <Fact
            label={t("factPassport")}
            source={<OfficialSourceLine source={passportRuleSource(passport)} className={styles.factSource} />}
          >
            {t(`passport.${passport}`)}
          </Fact>
          <Fact label={t("insurance")}>{tInsurance(country.insurance)}</Fact>
        </dl>

        <p className={styles.meta}>
          <span>
            {t.rich("source", { source: country.sourceName, data: latin })}
            {country.sourceUrl && (
              <>
                {" · "}
                <a href={country.sourceUrl} rel="noopener noreferrer" target="_blank">
                  {t("sourceLink")}
                </a>
              </>
            )}
          </span>
          <span>{t.rich("verifiedAt", { date: country.verifiedAt, data: mono })}</span>
        </p>
      </div>

      <div className={`container ${styles.layout}`}>
        <div className={styles.mainCol}>
          {country.travelAdvisory && (
            <section className={styles.advisory} aria-labelledby="advisory-title">
              <h2 id="advisory-title" className={styles.advisoryTitle}>
                {t("advisoryTitle")}
              </h2>
              <p>{t("advisoryText")}</p>
              <p>{t("advisoryNoRequests")}</p>
            </section>
          )}

          {hasConditions && (
            <section className={styles.panel} aria-labelledby="conditions-title">
              <h2 id="conditions-title" className={styles.h2}>
                {t("conditionsTitle")}
              </h2>
              <dl className={styles.conditions}>
                {country.notes && <Condition label={t("notes")}>{country.notes}</Condition>}
                {country.fees && <Condition label={t("fees")}>{country.fees}</Condition>}
                {country.vaccination && <Condition label={t("vaccination")}>{country.vaccination}</Condition>}
                {country.schengen && <Condition label={t("schengen")}>{t("schengenYes")}</Condition>}
              </dl>
            </section>
          )}

          {(["checklist", "carry", "conduct"] as const).map((key) => (
            <section key={key} className={styles.panel} aria-labelledby={`${key}-title`}>
              <div className={styles.panelHead}>
                <h2 id={`${key}-title`} className={styles.h2}>
                  {t(`${key}Title`)}
                </h2>
                <ComingSoon />
              </div>
              <p className={styles.muted}>{t(`${key}Text`)}</p>
            </section>
          ))}
        </div>

        <aside className={styles.aside}>
          <section className={styles.resident} aria-labelledby="resident-title">
            <h2 id="resident-title" className={styles.asideTitle}>
              {t("residentTitle")}
            </h2>
            <p className={styles.residentText}>{t("residentText")}</p>
            <span className={styles.residentAction}>
              {t("residentAction")}
              <ComingSoon className={styles.residentSoon} />
            </span>
          </section>

          {nearby.length > 0 && (
            <section className={styles.panel} aria-labelledby="nearby-title">
              <h2 id="nearby-title" className={styles.asideTitle}>
                {t("regionTitle", { region: tRegion(country.region) })}
              </h2>
              <ul className={styles.nearby}>
                {nearby.map((c) => (
                  <li key={c.slug}>
                    <Link href={countryPath(c.slug)} className={styles.nearbyLink}>
                      <span className={styles.nearbyName}>{c.nameAr}</span>
                      {c.entryType && <EntryTypeBadge type={c.entryType} />}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={styles.disclaimer} aria-labelledby="disclaimer-title">
            <h2 id="disclaimer-title" className={styles.disclaimerTitle}>
              {t("disclaimerTitle")}
            </h2>
            <p>{t("disclaimer", { country: country.nameAr })}</p>
          </section>
        </aside>
      </div>
    </main>
  );
}

function Fact({ label, source, children }: { label: string; source?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt className={styles.factLabel}>{label}</dt>
      <dd className={styles.factValue}>{children}</dd>
      {source && <dd className={styles.factSourceWrap}>{source}</dd>}
    </div>
  );
}

function Condition({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.condition}>
      <dt className={styles.conditionLabel}>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
