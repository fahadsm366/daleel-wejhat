import type { MetadataRoute } from "next";

import { getCountryPages } from "@/lib/countries";
import { countryPath, SITE_URL } from "@/lib/site";

// تُعاد مع صفحات الدول، فتظهر الدولة المضافة أو المعدّلة خلال ساعة.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const countries = await getCountryPages();
  const latest = countries.reduce<Date | undefined>(
    (max, c) => (max && max > c.lastModified ? max : c.lastModified),
    undefined,
  );

  return [
    { url: SITE_URL, lastModified: latest, changeFrequency: "daily", priority: 1 },
    ...countries.map(({ slug, lastModified }) => ({
      url: `${SITE_URL}${countryPath(slug)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
