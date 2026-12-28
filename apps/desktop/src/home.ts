import { motionText } from './motion/text.js'
import { experiments } from './experiments.js'
import type { Locale } from './locale.js'
import { messages } from './text.js'
import { pendulumText } from './pendulumText.js'

export type EntryId = typeof experiments[number]['id']
export const modes = ['table', 'gallery'] as const
export type HomeMode = typeof modes[number]
const preference = 'openfizika.homeView.v1'
type Browser = Pick<Window, 'localStorage'>

export function readMode(browser?: Browser): HomeMode {
  try {
    if (browser?.localStorage.getItem(preference) === 'gallery') return 'gallery'
  } catch {
    // This webview may disallow persistent storage.
  }
  return 'table'
}

export function saveMode(browser: Browser, mode: HomeMode) {
  try {
    browser.localStorage.setItem(preference, mode)
  } catch {
    // The active shell retains the selection for this visit.
  }
}

type Copy = {
  title: string
  layouts: string
  modes: Record<HomeMode, string>
  titleCol: string
  graph: string
  start: string
  enter: string
  menu: string
  shortMenu: string
  question: Record<EntryId, string>
}

export const homeText = {
  tr: {
    title: 'Deneyler', layouts: 'Deney görünümü', modes: { table: 'Tablo', gallery: 'Galeri' },
    titleCol: 'Deney', graph: 'Grafikler', start: 'Aç', enter: 'Deneyi aç',
    menu: 'Ana menüye dön', shortMenu: 'Ana menü',
    question: {
      projectile: motionText.tr.launch, spring: motionText.tr.bounce,
      ramp: motionText.tr.slide, circle: motionText.tr.turn,
      'free-fall': 'Aynı yükseklikten bırakılan bir top Dünya’da mı, Ay’da mı önce yere düşer?',
      'simple-pendulum': 'İp uzadıkça bir salınımın süresi nasıl değişir?',
    },
  },
  en: {
    title: 'Experiments', layouts: 'Experiment view', modes: { table: 'Table', gallery: 'Gallery' },
    titleCol: 'Experiment', graph: 'Graphs', start: 'Open', enter: 'Open experiment',
    menu: 'Back to main menu', shortMenu: 'Main menu',
    question: {
      projectile: motionText.en.launch, spring: motionText.en.bounce,
      ramp: motionText.en.slide, circle: motionText.en.turn,
      'free-fall': 'Drop a ball from the same height on Earth and the Moon. Where does it land first?',
      'simple-pendulum': 'How does a longer string change the time for one full swing?',
    },
  },
  de: {
    title: 'Experimente', layouts: 'Experimentansicht', modes: { table: 'Tabelle', gallery: 'Galerie' },
    titleCol: 'Experiment', graph: 'Diagramme', start: 'Öffnen', enter: 'Experiment öffnen',
    menu: 'Zurück zum Hauptmenü', shortMenu: 'Hauptmenü',
    question: {
      projectile: motionText.de.launch, spring: motionText.de.bounce,
      ramp: motionText.de.slide, circle: motionText.de.turn,
      'free-fall': 'Ein Ball fällt aus gleicher Höhe. Wo kommt er zuerst an, auf der Erde oder auf dem Mond?',
      'simple-pendulum': 'Wie verändert sich die Schwingungsdauer, wenn der Faden länger wird?',
    },
  },
} satisfies Record<Locale, Copy>

// Small decorative icons. No runtime samples or player are needed on the home screen.
export function graphKeys(locale: Locale) {
  const { text } = messages[locale]
  const swing = pendulumText[locale]
  return {
    ramp: [
      { label: motionText[locale].distance, path: 'M2 21 Q30 21 58 3' },
      { label: text.speed, path: 'M2 21 L58 3' },
    ],
    circle: [
      { label: motionText[locale].x, path: 'M2 3 C9 3 9 21 16 21 S23 3 30 3 S37 21 44 21 S51 3 58 3' },
      { label: motionText[locale].y, path: 'M2 12 Q9 -6 16 12 T30 12 T44 12 T58 12' },
    ],
    projectile: [
      { label: text.height, path: 'M2 21 Q30 -15 58 21' },
      { label: motionText[locale].vertical, path: 'M2 3 L58 21' },
    ],
    spring: [
      { label: motionText[locale].position, path: 'M2 3 C9 3 9 21 16 21 S23 3 30 3 S37 21 44 21 S51 3 58 3' },
      { label: motionText[locale].velocity, path: 'M2 12 Q9 30 16 12 T30 12 T44 12 T58 12' },
    ],
    'free-fall': [
      { label: text.height, path: 'M2 3 Q30 3 58 21' },
      { label: text.speed, path: 'M2 21 L58 3' },
    ],
    'simple-pendulum': [
      { label: swing.angle, path: 'M2 3 C10 3 13 21 21 21 S32 3 40 3 S51 21 58 21' },
      { label: swing.velocity, path: 'M2 12 Q11 30 21 12 T40 12 T58 12' },
    ],
  } satisfies Record<EntryId, { label: string; path: string }[]>
}
