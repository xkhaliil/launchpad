/*
 * Shared by the server (the script app/layout.tsx puts in <head>) and the
 * browser (lib/theme.ts). No "use client": the layout needs the text.
 */

export const THEME_KEY = "launchpad-theme";

/**
 * Sets the theme on <html> before anything paints, from the saved choice
 * or the device's setting. Tiny and self-contained on purpose. A student's
 * published site (/portfolio/...) always shows as they designed it: light.
 */
export const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem("${THEME_KEY}");var d=location.pathname.indexOf("/portfolio/")!==0&&(c==="dark"||(c!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches));document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})();`;
