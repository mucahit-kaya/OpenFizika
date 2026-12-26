export const locales = ['tr', 'en', 'de'] as const
export type Locale = typeof locales[number]
export const names = { tr: 'Türkçe', en: 'English', de: 'Deutsch' } as const
const preference = 'openfizika.locale.v1'

function supported(value: unknown): value is Locale {
  return locales.some(locale => locale === value)
}

type Browser = Pick<Window, 'navigator' | 'localStorage'>

export function initialLanguage(browser?: Browser): { locale: Locale; prompt: boolean } {
  if (!browser) return { locale: 'en', prompt: false }
  try {
    const saved = browser.localStorage.getItem(preference)
    if (supported(saved)) return { locale: saved, prompt: false }
  } catch {
    // A restricted browser can still suggest a language.
  }
  const { languages, language } = browser.navigator
  for (const tag of [...(languages ?? []), language]) {
    const primary = tag?.split('-')[0].toLowerCase()
    if (supported(primary)) return { locale: primary, prompt: true }
  }
  return { locale: 'en', prompt: true }
}

export function saveLanguage(browser: Pick<Browser, 'localStorage'>, locale: Locale) {
  try {
    browser.localStorage.setItem(preference, locale)
  } catch {
    // The selection remains active in this window.
  }
}
