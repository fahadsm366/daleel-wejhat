import { useTranslations } from "next-intl";

import type { OfficialSource } from "@/lib/official-rules";
import styles from "./OfficialSourceLine.module.css";

/** سطر المصدر وتاريخ آخر تحقق لقاعدة رسمية عامة، بأسلوب سطر مصدر بيانات الدولة. */
export function OfficialSourceLine({ source, className }: { source: OfficialSource; className?: string }) {
  const t = useTranslations("officialSource");

  return (
    <p className={[styles.line, className].filter(Boolean).join(" ")}>
      <span>
        {t.rich("source", { source: source.name, data: (chunks) => <span>{chunks}</span> })}
        {" · "}
        <a href={source.url} rel="noopener noreferrer" target="_blank" className={styles.link}>
          {t("sourceLink")}
        </a>
      </span>
      <span>
        {t.rich("verifiedAt", {
          date: source.verifiedAt,
          data: (chunks) => (
            <span dir="ltr" className={styles.data}>
              {chunks}
            </span>
          ),
        })}
      </span>
    </p>
  );
}
