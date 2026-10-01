import { useTranslations } from "next-intl";

import type { EntryType } from "@/generated/prisma/enums";
import styles from "./ExemptionNotice.module.css";

/** إعفاء مؤقت داخل مدة التنبيه أو منتهٍ (docs/spec.md القسم 4.2). */
export type Exemption = {
  expired: boolean;
  /** YYYY-MM-DD */
  validUntil: string;
};

/**
 * «هذا الإعفاء ينتهي في [التاريخ]» قبل الانتهاء، و«انتهى الإعفاء في [التاريخ]» بعده،
 * ويضاف «والحالة الحالية قيد التحقق» إن لم تكن الحالة الجديدة معروفة (entryType = null).
 */
export function ExemptionNotice({
  exemption,
  entryType,
}: {
  exemption: Exemption;
  entryType: EntryType | null;
}) {
  const t = useTranslations("exemption");
  const key = !exemption.expired ? "ends" : entryType ? "ended" : "endedUnknown";

  return (
    <p className={styles.notice}>
      {t.rich(key, {
        date: exemption.validUntil,
        data: (chunks) => (
          <span dir="ltr" className={styles.data}>
            {chunks}
          </span>
        ),
      })}
    </p>
  );
}
