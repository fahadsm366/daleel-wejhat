"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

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
