"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { type FormEvent, useId } from "react";

import type { EntryType, Region } from "@/generated/prisma/enums";
import { filterCountries, FILTER_PARAMS, normalizeSearchText } from "@/lib/country-search";
import { countryPath } from "@/lib/site";
import styles from "./HeroSearch.module.css";

export type HeroSearchCountry = {
  slug: string;
  nameAr: string;
  nameEn: string;
  region: Region;
  entryType: EntryType | null;
  travelAdvisory: boolean;
};

/**
 * البحث الكبير في الرئيسية. إن طابق النص دولة واحدة (أو اسم دولة بالضبط) ينتقل لصفحتها،
 * وإلا يعرض النتائج في قائمة الدول أسفل الصفحة عبر ?q= (وكذلك دون JavaScript).
 */
export function HeroSearch({ countries }: { countries: HeroSearchCountry[] }) {
  const t = useTranslations("home");
  const router = useRouter();
  const id = useId();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const query = String(new FormData(e.currentTarget).get(FILTER_PARAMS.query) ?? "").trim();

    const normalized = normalizeSearchText(query);
    const exact = countries.find(
      (c) => normalizeSearchText(c.nameAr) === normalized || normalizeSearchText(c.nameEn) === normalized,
    );
    const matches = filterCountries(countries, { query, entryType: null, region: null });
    const target = exact ?? (matches.length === 1 ? matches[0] : undefined);

    // غير ذلك يُرسل النموذج نفسه إلى /?q= بتحميل كامل، لأن قائمة الدول تقرأ البحث من الرابط عند أول رسم.
    if (target) {
      e.preventDefault();
      router.push(countryPath(target.slug));
    }
  }

  return (
    <form role="search" action="/#countries" method="get" className={styles.form} onSubmit={onSubmit}>
      <label htmlFor={`${id}-q`} className="visually-hidden">
        {t("searchLabel")}
      </label>
      <input
        id={`${id}-q`}
        name={FILTER_PARAMS.query}
        type="search"
        className={styles.input}
        placeholder={t("searchPlaceholder")}
        autoComplete="off"
        spellCheck={false}
        required
      />
      <button type="submit" className={styles.submit}>
        {t("searchSubmit")}
      </button>
    </form>
  );
}
