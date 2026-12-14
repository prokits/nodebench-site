export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "nodebench-theme";

/**
 * Runs in <head> before the first paint so the page never flashes the
 * wrong theme. The site is dark unless someone has chosen light.
 */
export const themeInitScript = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")!=="light")document.documentElement.classList.add("dark")}catch(e){document.documentElement.classList.add("dark")}})()`;
