"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useSyncExternalStore } from "react";

import { parseTheme, type Theme, THEME_STORAGE_KEY } from "@/lib/theme";

/** «الوجهات» نشط في الرئيسية وصفحات الدول. */
function isDestinations(pathname: string) {
  return pathname === "/" || pathname.startsWith("/countries/");
}

export function NavLink({
  href,
  className,
  activeClassName,
  children,
}: {
  href: "/";
  className?: string;
  activeClassName?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const active = isDestinations(pathname);

  return (
    <Link
      href={href}
      className={[className, active && activeClassName].filter(Boolean).join(" ")}
      aria-current={pathname === href ? "page" : active ? "true" : undefined}
    >
      {children}
    </Link>
  );
}

/**
 * قائمة الجوال عبر <details>: تعمل دون JavaScript، وتُغلق عند الانتقال لصفحة أخرى
 * لأن المفتاح يتغير مع المسار فيُعاد رسمها مغلقة.
 */
export function MobileMenu({
  label,
  className,
  buttonClassName,
  panelClassName,
  children,
}: {
  label: string;
  className?: string;
  buttonClassName?: string;
  panelClassName?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <details key={pathname} className={className}>
      <summary className={buttonClassName}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
        <span className="visually-hidden">{label}</span>
      </summary>
      <div className={panelClassName}>{children}</div>
    </details>
  );
}

function readTheme(): Theme {
  return parseTheme(document.documentElement.getAttribute("data-theme"));
}

/** يتابع data-theme على <html>، فتبقى نسختا الزر (الشاشة الكبيرة وقائمة الجوال) متطابقتين. */
function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/**
 * زر الوضع الداكن: اسم ثابت مع aria-pressed. الاختيار يُحفظ في localStorage،
 * ويطبّقه THEME_INIT_SCRIPT قبل أول رسم في الزيارات التالية. دون JavaScript لا يظهر (انظر CSS).
 */
export function ThemeToggle({ label, className }: { label: string; className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  const dark = theme === "dark";

  function toggle() {
    const next: Theme = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // التخزين غير متاح: يبقى الاختيار لهذه الصفحة فقط، والزيارة التالية بالفاتح.
    }
  }

  return (
    <button type="button" className={className} aria-pressed={dark} onClick={toggle}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
          fill={dark ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      {label}
    </button>
  );
}
