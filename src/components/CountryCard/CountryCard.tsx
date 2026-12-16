import Link from "next/link";
import { useTranslations } from "next-intl";

import { EntryTypeBadge, NeedsVerificationBadge, TravelAdvisoryBadge } from "@/components/Badge";
import { type Exemption, ExemptionNotice } from "@/components/ExemptionNotice";
import type { EntryType } from "@/generated/prisma/enums";
import styles from "./CountryCard.module.css";

/** ما تحتاجه البطاقة فقط، بقيم قابلة للتمرير من الخادم إلى مكون عميل. */
export type CountryCardData = {
  slug: string;
  nameAr: string;
  nameEn: string;
  /** null = انتهى إعفاء مؤقت والحالة الجديدة قيد التحقق */
  entryType: EntryType | null;
  stay: string | null;
  /** إعفاء مؤقت داخل مدة التنبيه أو منتهٍ (docs/spec.md القسم 4.2)، وإلا null */
  exemption: Exemption | null;
  travelAdvisory: boolean;
  needsVerification: boolean;
  sourceName: string;
  /** YYYY-MM-DD */
  verifiedAt: string;
};

/**
 * ألوان رأس البطاقة للزينة فقط، ولا تحمل معنى؛ حالة الدخول في الشارة بكلمتها.
 * لونان لا يشبهان ألوان الحالات، وأي ترتيب يُمرَّر يتناوب عليهما.
 */
const TINTS = ["tintBrand", "tintSun"] as const;

/** لون ثابت لكل دولة في كل الصفحات، ما لم يُمرَّر ترتيب صريح. */
function tintIndex(slug: string): number {
  let sum = 0;
  for (const ch of slug) sum += ch.charCodeAt(0);
  return sum;
}

export function CountryCard({ country, tint }: { country: CountryCardData; tint?: number }) {
  const t = useTranslations("countryCard");
  const tintClass = styles[TINTS[(tint ?? tintIndex(country.slug)) % TINTS.length]!];

  return (
    <article className={`${styles.card} ${tintClass}`}>
      <div className={styles.head}>
        <h3 className={styles.name}>
          <Link href={`/countries/${country.slug}`} className={styles.link}>
            {country.nameAr}
          </Link>
        </h3>
        <span className={styles.nameEn} dir="ltr" lang="en">
          {country.nameEn}
        </span>
      </div>

      <div className={styles.body}>
        <div className={styles.row}>
          <div className={styles.badges}>
            {country.travelAdvisory && <TravelAdvisoryBadge />}
            {country.entryType && <EntryTypeBadge type={country.entryType} />}
            {country.needsVerification && <NeedsVerificationBadge />}
          </div>
          {country.stay && <p className={styles.stay}>{t("stay", { stay: country.stay })}</p>}
        </div>

        {country.exemption && <ExemptionNotice exemption={country.exemption} entryType={country.entryType} />}

        <div className={styles.meta}>
          <span>
            {t.rich("source", {
              source: country.sourceName,
              data: (chunks) => (
                <span dir="ltr" lang="en">
                  {chunks}
                </span>
              ),
            })}
          </span>
          <span>
            {t.rich("verifiedAt", {
              date: country.verifiedAt,
              data: (chunks) => (
                <span dir="ltr" className={styles.data}>
                  {chunks}
                </span>
              ),
            })}
          </span>
        </div>
      </div>
    </article>
  );
}
