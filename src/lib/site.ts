/** الرابط الأساسي للموقع، لعناوين metadata وخريطة الموقع والبيانات المنظمة. */
export const SITE_URL = "https://daleelwejhat.com";

export function countryPath(slug: string): string {
  return `/countries/${slug}`;
}
