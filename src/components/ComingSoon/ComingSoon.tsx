import { useTranslations } from "next-intl";

import styles from "./ComingSoon.module.css";

/**
 * وسم «قريباً» للميزات غير المنفّذة بعد. الطريقة المعتمدة في كل الموقع:
 * الميزة تظهر نصاً غير قابل للنقر ولا للتركيز، ومعها هذا الوسم.
 */
export function ComingSoon({ className }: { className?: string }) {
  const t = useTranslations("comingSoon");
  return <span className={[styles.tag, className].filter(Boolean).join(" ")}>{t("label")}</span>;
}

export { styles as comingSoonStyles };
