/**
 * الوضع الفاتح افتراضي لكل زائر. الداكن اختيار صريح من زر الترويسة يُحفظ في المتصفح.
 * القيم في design/tokens.css: الفاتح في :root، والداكن في :root[data-theme="dark"].
 */
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";

/** أي قيمة غير "dark" (فارغة، قديمة، تالفة) تعني الفاتح. */
export function parseTheme(value: string | null | undefined): Theme {
  return value === "dark" ? "dark" : "light";
}

/**
 * يُنفَّذ في <head> قبل أول رسم: يطبّق الاختيار المحفوظ، ويعلّم الصفحة بأن JavaScript يعمل
 * فيظهر زر التبديل. إن تعذّر التخزين يبقى الفاتح.
 */
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement;d.setAttribute("data-js","");try{if(localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})==="dark")d.setAttribute("data-theme","dark")}catch(e){}})()`;
