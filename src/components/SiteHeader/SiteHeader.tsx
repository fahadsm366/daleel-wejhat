import Link from "next/link";
import { useTranslations } from "next-intl";

import { ComingSoon } from "@/components/ComingSoon";
import { Logo } from "@/components/Logo";
import { MobileMenu, NavLink, ThemeToggle } from "./SiteHeaderClient";
import styles from "./SiteHeader.module.css";

/**
 * الأقسام غير المنفّذة بعد تظهر نصاً غير قابل للنقر مع وسم «قريباً»، ولا تُربط بصفحة.
 * تتحول إلى روابط حين تُنفّذ صفحاتها (قبل أن تسافر: المهمة 8، المكاتب وطلب التأشيرة: المرحلة د).
 */
export function SiteHeader() {
  const t = useTranslations("site");
  const tNav = useTranslations("nav");

  const items = (
    <ul className={styles.navList}>
      <li>
        <NavLink href="/" className={styles.navItem} activeClassName={styles.navActive}>
          {tNav("destinations")}
        </NavLink>
      </li>
      {(["beforeTravel", "offices", "residentGuide"] as const).map((key) => (
        <li key={key}>
          <span className={`${styles.navItem} ${styles.navSoon}`}>
            {tNav(key)}
            <ComingSoon />
          </span>
        </li>
      ))}
    </ul>
  );

  const cta = (
    <span className={styles.cta}>
      {tNav("requestVisa")}
      <ComingSoon className={styles.ctaSoon} />
    </span>
  );

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.home}>
          <Logo size={40} />
          <span className={styles.names}>
            <span className={styles.name}>{t("name")}</span>
            <span className={styles.nameEn} lang="en" dir="ltr">
              {t("nameEn")}
            </span>
          </span>
        </Link>

        <nav aria-label={tNav("label")} className={styles.desktopNav}>
          {items}
        </nav>
        <div className={styles.desktopCta}>
          <ThemeToggle label={tNav("darkMode")} className={styles.themeToggle} />
          {cta}
        </div>

        <MobileMenu
          label={tNav("menu")}
          className={styles.menu}
          buttonClassName={styles.menuButton}
          panelClassName={styles.menuPanel}
        >
          <nav aria-label={tNav("label")}>{items}</nav>
          <ThemeToggle label={tNav("darkMode")} className={`${styles.themeToggle} ${styles.menuToggle}`} />
          {cta}
        </MobileMenu>
      </div>
    </header>
  );
}
