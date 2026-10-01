import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { EntryTypeBadge, NeedsVerificationBadge, TravelAdvisoryBadge } from "@/components/Badge";
import { ExemptionNotice } from "@/components/ExemptionNotice";
import { getCountryDetail, getCountryPages } from "@/lib/countries";
import {
  countryFaq,
  countryFaqJsonLd,
  countryMetaDescription,
  countryMetaTitle,
  serializeJsonLd,
} from "@/lib/country-page";
import { todayInRiyadh } from "@/lib/entry-validity";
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

export default async function CountryPage({ params }: PageProps<"/countries/[slug]">) {
  const { slug } = await params;
  const country = await getCountryDetail(slug);
  if (!country) notFound();

  const t = await getTranslations("countryPage");
  const tCard = await getTranslations("countryCard");
  const tFaq = await getTranslations("countryFaq");
  const tInsurance = await getTranslations("insurance");
  const jsonLd = countryFaqJsonLd(country.slug, countryFaq(country, tFaq, tInsurance));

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

  return (
    <main id="main" className="container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

      <nav aria-label={t("breadcrumb")} className={styles.breadcrumb}>
        <ol>
          <li>
            <Link href="/">{t("home")}</Link>
          </li>
          <li aria-current="page">{country.nameAr}</li>
        </ol>
      </nav>

      <header className={styles.header}>
        <div className={styles.names}>
          <h1 className={styles.title}>{country.nameAr}</h1>
          <span className={styles.nameEn} dir="ltr" lang="en">
            {country.nameEn}
          </span>
        </div>
        <p className={styles.audience}>{t("audience")}</p>

        <div className={styles.badges}>
          {country.travelAdvisory && <TravelAdvisoryBadge />}
          {country.entryType && <EntryTypeBadge type={country.entryType} />}
          {country.needsVerification && <NeedsVerificationBadge />}
        </div>
        {country.exemption && <ExemptionNotice exemption={country.exemption} entryType={country.entryType} />}
        {country.stay && <p className={styles.stay}>{tCard("stay", { stay: country.stay })}</p>}

        <p className={styles.meta}>
          <span>{t.rich("source", { source: country.sourceName, data: latin })}</span>
          <span>{t.rich("verifiedAt", { date: country.verifiedAt, data: mono })}</span>
        </p>
      </header>

      {country.travelAdvisory && (
        <section className={styles.advisory} aria-labelledby="advisory-title">
          <h2 id="advisory-title" className={styles.advisoryTitle}>
            {t("advisoryTitle")}
          </h2>
          <p>{t("advisoryText")}</p>
          <p>{t("advisoryNoRequests")}</p>
        </section>
      )}

      <section className={styles.section} aria-labelledby="conditions-title">
        <h2 id="conditions-title" className={styles.h2}>
          {t("conditionsTitle")}
        </h2>
        <dl className={styles.facts}>
          {country.notes && <Fact label={t("notes")}>{country.notes}</Fact>}
          {country.fees && <Fact label={t("fees")}>{country.fees}</Fact>}
          {country.vaccination && <Fact label={t("vaccination")}>{country.vaccination}</Fact>}
          <Fact label={t("insurance")}>{tInsurance(country.insurance)}</Fact>
          {country.schengen && <Fact label={t("schengen")}>{t("schengenYes")}</Fact>}
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="sources-title">
        <h2 id="sources-title" className={styles.h2}>
          {t("sourcesTitle")}
        </h2>
        <ul className={styles.sources}>
          <li>
            {t.rich("source", { source: country.sourceName, data: latin })}
            {country.sourceUrl && (
              <>
                {" — "}
                <a href={country.sourceUrl} rel="noopener noreferrer" target="_blank">
                  {t("sourceLink")}
                </a>
              </>
            )}
          </li>
          <li>{t.rich("verifiedAt", { date: country.verifiedAt, data: mono })}</li>
        </ul>
        <p className={styles.disclaimer}>{t("disclaimer", { country: country.nameAr })}</p>
      </section>
    </main>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt className={styles.factLabel}>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
