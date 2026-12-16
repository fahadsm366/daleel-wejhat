"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { EntryTypeBadge } from "@/components/Badge";
import type { EntryType } from "@/generated/prisma/enums";
import { countryPath } from "@/lib/site";
import { clampView, MAP_TONES, type MapCounts, type MapView, zoomAround } from "@/lib/world-map";
import styles from "./WorldMap.module.css";

export type MapCountryInfo = { slug: string; nameAr: string; entryType: EntryType | null; stay: string | null };

type Mode = "entry" | "coverage";

/** الدولة التي تظهر بطاقتها: تتبع المؤشر بالفأرة، وتثبت مكانها باللمس حتى تُغلق. */
type Active = { iso: string; d: string; x: number; y: number; frameWidth: number; frameHeight: number; pinned: boolean };

/** أقل حركة (بالبكسل) تُعدّ سحباً لا نقرة. */
const TAP_SLOP = 6;
const ZOOM_STEP = 1.6;

type Gesture = {
  startX: number;
  startY: number;
  view: MapView;
  iso: string | null;
  d: string;
  moved: boolean;
  pinch?: { distance: number; k: number; anchorX: number; anchorY: number };
};

export function WorldMapView({
  countries,
  counts,
  width,
  height,
  label,
  children,
}: {
  countries: Record<string, MapCountryInfo>;
  counts: MapCounts;
  width: number;
  height: number;
  /** وصف الخريطة لقارئ الشاشة، بأعداد كل حالة. */
  label: string;
  /** أشكال الدول، مرسومة على الخادم. */
  children: ReactNode;
}) {
  const t = useTranslations("worldMap");
  const tCard = useTranslations("countryCard");
  const router = useRouter();
  const id = useId();

  const [mode, setMode] = useState<Mode>("entry");
  const [view, setView] = useState<MapView>({ k: 1, x: 0, y: 0 });
  const [active, setActive] = useState<Active | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);

  // Escape يغلق البطاقة المثبتة.
  useEffect(() => {
    if (!active?.pinned) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active?.pinned]);

  const zoomed = view.k > 1;

  function zoomBy(factor: number) {
    setView((v) => zoomAround(v, factor, v.x + width / v.k / 2, v.y + height / v.k / 2, width, height));
  }

  /** موضع نقطة من الشاشة داخل إطار الخريطة، ومقاس الإطار، لوضع البطاقة. */
  function framePoint(clientX: number, clientY: number) {
    const rect = frameRef.current?.getBoundingClientRect();
    return rect
      ? { x: clientX - rect.left, y: clientY - rect.top, frameWidth: rect.width, frameHeight: rect.height }
      : { x: 0, y: 0, frameWidth: 0, frameHeight: 0 };
  }

  /** الدولة تحت المؤشر، إن كانت لها صفحة. */
  function countryAt(target: EventTarget | null): { iso: string; d: string } | null {
    const path = target instanceof Element ? target.closest("path[data-iso]") : null;
    const iso = path?.getAttribute("data-iso");
    return path && iso && countries[iso] ? { iso, d: path.getAttribute("d") ?? "" } : null;
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      // إصبعان: تكبير بالقرص حول منتصفهما.
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const rect = e.currentTarget.getBoundingClientRect();
      const midX = (a.x + b.x) / 2 - rect.left;
      const midY = (a.y + b.y) / 2 - rect.top;
      gesture.current = {
        startX: e.clientX,
        startY: e.clientY,
        view,
        iso: null,
        d: "",
        moved: true,
        pinch: {
          distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          k: view.k,
          anchorX: view.x + (midX / rect.width) * (width / view.k),
          anchorY: view.y + (midY / rect.height) * (height / view.k),
        },
      };
      return;
    }

    const hit = countryAt(e.target);
    gesture.current = { startX: e.clientX, startY: e.clientY, view, iso: hit?.iso ?? null, d: hit?.d ?? "", moved: false };
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!pointers.current.has(e.pointerId) || !g) {
      // فأرة بلا ضغط: البطاقة تتبع المؤشر.
      if (e.pointerType !== "mouse" || active?.pinned) return;
      const hit = countryAt(e.target);
      setActive(hit ? { ...hit, ...framePoint(e.clientX, e.clientY), pinned: false } : null);
      return;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = e.currentTarget.getBoundingClientRect();

    if (g.pinch && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const k = g.pinch.k * (Math.hypot(a.x - b.x, a.y - b.y) / g.pinch.distance);
      const midX = (a.x + b.x) / 2 - rect.left;
      const midY = (a.y + b.y) / 2 - rect.top;
      const clamped = clampView({ k, x: 0, y: 0 }, width, height).k;
      setView(
        clampView(
          {
            k: clamped,
            x: g.pinch.anchorX - (midX / rect.width) * (width / clamped),
            y: g.pinch.anchorY - (midY / rect.height) * (height / clamped),
          },
          width,
          height,
        ),
      );
      return;
    }

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.moved && Math.hypot(dx, dy) > TAP_SLOP) g.moved = true;
    if (g.moved && g.view.k > 1) {
      setView(
        clampView(
          {
            k: g.view.k,
            x: g.view.x - (dx / rect.width) * (width / g.view.k),
            y: g.view.y - (dy / rect.height) * (height / g.view.k),
          },
          width,
          height,
        ),
      );
    }
  }

  function onPointerUp(e: ReactPointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) {
      // بقي إصبع بعد القرص: يكمل سحباً من مكانه، لا نقرة.
      const [rest] = [...pointers.current.values()] as [{ x: number; y: number }];
      gesture.current = { startX: rest.x, startY: rest.y, view, iso: null, d: "", moved: true };
      return;
    }
    gesture.current = null;
    if (!g || g.moved) return;

    const country = g.iso ? countries[g.iso] : undefined;
    if (e.pointerType === "mouse") {
      // الحاسب: النقر على الدولة يفتح صفحتها مباشرة.
      if (country) router.push(countryPath(country.slug));
      return;
    }
    // اللمس: اللمسة الأولى تفتح البطاقة، ورابطها هو الذي ينقل. اللمس خارج الدول يغلقها.
    setActive(country && g.iso ? { iso: g.iso, d: g.d, ...framePoint(e.clientX, e.clientY), pinned: true } : null);
  }

  function onPointerCancel(e: ReactPointerEvent<SVGSVGElement>) {
    pointers.current.delete(e.pointerId);
    gesture.current = null;
  }

  const card = active ? countries[active.iso] : undefined;

  return (
    <div className={styles.map} data-mode={mode}>
      <div className={styles.bar}>
        <fieldset className={styles.switch}>
          <legend className="visually-hidden">{t("modeLabel")}</legend>
          {(["entry", "coverage"] as const).map((value) => (
            <label key={value} className={styles.switchOption}>
              <input
                type="radio"
                name={`${id}-mode`}
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className={styles.switchInput}
              />
              <span>{t(`modes.${value}`)}</span>
            </label>
          ))}
        </fieldset>

        <ul className={styles.legend} aria-label={t("legendLabel")}>
          {mode === "entry" ? (
            <>
              {MAP_TONES.map((tone) => (
                <li key={tone} className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles[`swatch_${tone}`]}`} aria-hidden="true" />
                  {t(`tones.${tone}`)}
                  <span className={styles.legendCount}>{t("legendCount", { count: counts.tones[tone] })}</span>
                </li>
              ))}
              <li className={styles.legendItem}>
                <span className={`${styles.swatch} ${styles.swatch_none}`} aria-hidden="true" />
                {t("notCovered")}
                <span className={styles.legendCount}>{t("areaCount", { count: counts.notCovered })}</span>
              </li>
            </>
          ) : (
            <>
              <li className={styles.legendItem}>
                <span className={`${styles.swatch} ${styles.swatch_covered}`} aria-hidden="true" />
                {t("covered")}
                <span className={styles.legendCount}>{t("legendCount", { count: counts.covered })}</span>
              </li>
              <li className={styles.legendItem}>
                <span className={`${styles.swatch} ${styles.swatch_none}`} aria-hidden="true" />
                {t("notCovered")}
                <span className={styles.legendCount}>{t("areaCount", { count: counts.notCovered })}</span>
              </li>
            </>
          )}
        </ul>
      </div>

      <div ref={frameRef} className={styles.frame}>
        <svg
          className={styles.svg}
          viewBox={`${view.x} ${view.y} ${width / view.k} ${height / view.k}`}
          role="img"
          aria-label={label}
          data-zoomed={zoomed || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse" && !active?.pinned) setActive(null);
          }}
        >
          <defs>
            {/* قيد التحقق: خطوط مائلة بلونين محايدين من tokens.css، لا تشبه أي لون حالة. */}
            <pattern id="world-map-pending" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="4" height="4" className={styles.pendingBase} />
              <rect width="1.6" height="4" className={styles.pendingStripe} />
            </pattern>
          </defs>
          {children}
          {active && <path d={active.d} className={styles.activeOutline} />}
        </svg>

        <div className={styles.zoom} role="group" aria-label={t("controlsLabel")}>
          <button type="button" className={styles.zoomButton} onClick={() => zoomBy(ZOOM_STEP)} disabled={view.k >= 8} aria-label={t("zoomIn")} title={t("zoomIn")}>
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M10 4v12M4 10h12" />
            </svg>
          </button>
          <button type="button" className={styles.zoomButton} onClick={() => zoomBy(1 / ZOOM_STEP)} disabled={!zoomed} aria-label={t("zoomOut")} title={t("zoomOut")}>
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M4 10h12" />
            </svg>
          </button>
          <button type="button" className={styles.zoomButton} onClick={() => setView({ k: 1, x: 0, y: 0 })} disabled={!zoomed} aria-label={t("zoomReset")} title={t("zoomReset")}>
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4" />
            </svg>
          </button>
        </div>

        {active && card && (
          <div
            className={`${styles.card} ${active.pinned ? styles.cardPinned : ""}`}
            style={{
              // البطاقة في الجهة الأوسع من المؤشر أفقياً وعمودياً، فلا تخرج من الإطار.
              ...(active.x > active.frameWidth / 2 ? { right: active.frameWidth - active.x + 12 } : { left: active.x + 12 }),
              ...(active.y > active.frameHeight / 2 ? { bottom: active.frameHeight - active.y + 12 } : { top: active.y + 12 }),
            }}
            aria-hidden={active.pinned ? undefined : true}
          >
            <p className={styles.cardName}>{card.nameAr}</p>
            <div className={styles.cardBadge}>
              {card.entryType ? <EntryTypeBadge type={card.entryType} /> : <span className={styles.pendingBadge}>{t("pending")}</span>}
            </div>
            {card.stay && <p className={styles.cardStay}>{tCard("stay", { stay: card.stay })}</p>}
            <Link href={countryPath(card.slug)} className={styles.cardLink} tabIndex={active.pinned ? undefined : -1}>
              {t("openCountry")} <span aria-hidden="true">←</span>
            </Link>
            {active.pinned && (
              <button type="button" className={styles.cardClose} onClick={() => setActive(null)} aria-label={t("close")}>
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
