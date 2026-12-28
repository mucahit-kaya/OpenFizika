import type { Locale } from '../locale'
import type { HomeMode } from '../home'

export type Preferences = { locale: Locale; mode: HomeMode; rows: boolean; dark: boolean; board: boolean }
type Browser = Pick<Window, 'localStorage'>
const appearance = 'openfizika.appearance.v1'
const language = 'openfizika.locale.v1'
const view = 'openfizika.homeView.v1'

// Honor saved v0.1 language and view choices without writing on startup.
export function readAppearance(browser?: Browser) {
  const fresh = { remember: false, rows: false, dark: false, board: false }
  if (!browser) return fresh
  try {
    const store = browser.localStorage
    const saved = store.getItem(appearance)
    const legacy = ['tr', 'en', 'de'].includes(store.getItem(language) ?? '') ||
      ['gallery', 'table'].includes(store.getItem(view) ?? '')
    if (!saved) return { ...fresh, remember: legacy }
    const value = JSON.parse(saved)
    return { remember: true, rows: value?.rows === true, dark: value?.dark === true, board: value?.board === true }
  } catch { return fresh }
}

// Null is an explicit opt-out. Linux graphics and unrelated storage are separate.
export function persist(browser: Browser, state: Preferences | null): boolean {
  try {
    const store = browser.localStorage
    if (state) {
      const { locale, mode, rows, dark, board } = state
      store.setItem(appearance, JSON.stringify({ rows, dark, board }))
      store.setItem(language, locale)
      store.setItem(view, mode)
    } else {
      for (const key of [appearance, language, view]) store.removeItem(key)
    }
    return true
  } catch { return false }
}
