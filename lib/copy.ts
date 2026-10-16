/**
 * Every Amharic string the site renders, in one place.
 *
 * scripts/subset-ethiopic.mjs reads this file to build the vendored font, so
 * adding an Amharic string anywhere else without adding it here means the
 * browser downloads glyphs it never uses — or worse, renders tofu.
 */
export const am = {
  madeToOrder: 'በትዕዛዝ የተሰራ',
  fromAddisAbaba: 'ከአዲስ አበባ',
  welcome: 'እንኳን ደህና መጡ',
  clothing: 'ልብስ',
  aboutUs: 'ስለእኛ',
  contactUs: 'አግኙን',
  quality: 'ጥራት',
  yourOrder: 'የእርስዎ ትዕዛ',
  customPrint: 'በራስዎ ዲዛይን',
  shopNow: 'አሁን ይግዙ',
} as const

export type AmharicKey = keyof typeof am

export const copy = {
  hero: {
    eyebrow: { en: 'CUSTOM WARE CLOTHES', am: am.fromAddisAbaba },
    title: { en: 'MADE TO ORDER', am: am.madeToOrder },
    sub: {
      en: 'Custom apparel printed and finished in Addis Ababa.',
      am: am.welcome,
    },
  },
} as const

/** Flattened character set of every Amharic string — used by the subset script. */
export function amharicCharset(): string {
  return [...new Set(Object.values(am).join(''))].filter((c) => isEthiopic(c)).sort().join('')
}

export function isEthiopic(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0
  return (cp >= 0x1200 && cp <= 0x1399) || (cp >= 0x2d80 && cp <= 0x2dde) || (cp >= 0xab01 && cp <= 0xab2e)
}
