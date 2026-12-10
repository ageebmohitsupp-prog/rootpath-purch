/**
 * Self-hosted fonts: only two files (~80 KB total) are ever downloaded —
 * Cairo's Arabic subset and Inter's Latin subset — and they are preloaded.
 * No request goes to Google Fonts (faster, and no visitor data leaves the site).
 */
import cairoArabicFontUrl from '@fontsource-variable/cairo/files/cairo-arabic-wght-normal.woff2?url';
import interLatinFontUrl from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';

export const PRELOADED_FONT_URLS = [cairoArabicFontUrl, interLatinFontUrl];

export const FONT_FACE_CSS = `
@font-face{font-family:'Cairo Variable';font-style:normal;font-display:swap;font-weight:200 1000;src:url(${cairoArabicFontUrl}) format('woff2-variations');unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFC}
@font-face{font-family:'Inter Variable';font-style:normal;font-display:swap;font-weight:100 900;src:url(${interLatinFontUrl}) format('woff2-variations');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
`;
