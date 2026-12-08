import {
  Bricolage_Grotesque,
  Fraunces,
  IBM_Plex_Sans,
  IBM_Plex_Serif,
  Instrument_Serif,
  Inter_Tight,
  JetBrains_Mono,
  Manrope,
  Plus_Jakarta_Sans,
  Sora,
  Space_Grotesk,
} from "next/font/google";

/*
 * One typeface family per website template: the type is most of what makes
 * each design its own. Served from this site by next/font; not preloaded,
 * so a font only downloads when a template that uses it is on screen.
 * (next/font reads these options at build time: they must be written out
 * as literals, not shared through a variable.)
 */

export const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-site-instrument",
});
export const interTight = Inter_Tight({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-inter-tight",
});
export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-jetbrains",
});
export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-space",
});
export const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-site-fraunces",
});
export const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-manrope",
});
export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-jakarta",
});
export const sora = Sora({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-sora",
});
export const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500", "600"],
  variable: "--font-site-plex-sans",
});
export const plexSerif = IBM_Plex_Serif({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["500", "600"],
  variable: "--font-site-plex-serif",
});
export const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-bricolage",
});
