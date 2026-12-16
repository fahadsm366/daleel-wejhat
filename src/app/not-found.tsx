import Link from "next/link";
import { useTranslations } from "next-intl";

import styles from "./not-found.module.css";

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <main id="main" className="container">
      <section className={styles.hero}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.intro}>{t("text")}</p>
        <Link href="/">{t("home")}</Link>
      </section>
    </main>
  );
}
