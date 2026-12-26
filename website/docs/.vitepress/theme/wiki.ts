import { computed, type InjectionKey, type Ref } from 'vue'
import { useData, withBase } from 'vitepress'

export const levels = ['primary', 'middle', 'high-school', 'university'] as const
export const languages = { en: 'English', tr: 'Türkçe', de: 'Deutsch' }
export type Locale = keyof typeof languages
export type Level = typeof levels[number]
export const experiments = ['free-fall', 'simple-pendulum'] as const
export const resources = ['formulas', 'glossary', 'teachers'] as const
export const guides = ['app', 'technical'] as const
export const activeLevel: InjectionKey<Ref<Level>> = Symbol('level')

const en = {
  home: 'Home', experiments: 'Experiments', guides: 'Documentation', resources: 'Resources',
  app: 'User guide', technical: 'Technical guide', formulas: 'Formula sheet', glossary: 'Glossary',
  teachers: 'Teacher notes', licenses: 'Licenses', level: 'Learning level', skip: 'Skip to content',
  'free-fall': 'Free fall', 'simple-pendulum': 'Simple pendulum',
  primary: 'Primary', middle: 'Middle school', 'high-school': 'High school', university: 'University',
  title: 'Physics in motion', intro: 'Observe motion, test a prediction and explore the physics behind the equations.',
  featured: 'Featured experiments', topics: ['Kinematics', 'Oscillations'],
  questions: ['How does a ball gain speed?', 'How long is one swing?'],
  menu: 'Guide menu', search: 'Search', searchHint: 'Search lessons and guides', empty: 'No results. Try another term.',
  close: 'Close', language: 'Language', dark: 'Dark theme', light: 'Light theme', play: 'Play', pause: 'Pause',
  predict: 'Your prediction', check: 'Check answer', retry: 'Try again', yes: 'Correct. Can you explain why?',
  no: 'Not quite. Compare the readings and try again.', lab: 'Experiment workshop', world: 'Location',
  earth: 'Earth', moon: 'Moon', mars: 'Mars', height: 'Height', length: 'Length', release: 'Release angle',
  start: 'Release height', time: 'Time', period: 'Period', speed: 'Speed', velocity: 'Vertical velocity',
  angle: 'Angle', omega: 'Angular velocity', reset: 'Reset', half: 'Halfway', first: 'First crossing',
  equilibrium: 'At equilibrium', interpolation: 'Preview · Intermediate readings are approximated by interpolation.',
  elapsed: 'Elapsed', future: 'Predicted', loading: 'Loading samples…', error: 'Could not load the sample data.',
  choice: 'Choose a graph', next: 'Next level', previous: 'Previous level', missing: 'Page not found',
}
const labels = {
  en,
  tr: {
    home: 'Ana sayfa', experiments: 'Deneyler', guides: 'Belgeler', resources: 'Kaynaklar',
    app: 'Kullanım kılavuzu', technical: 'Teknik belgeler', formulas: 'Formüller', glossary: 'Sözlük',
    teachers: 'Öğretmen notları', licenses: 'Lisanslar', level: 'Öğrenme düzeyi', skip: 'İçeriğe geç',
    'free-fall': 'Serbest düşüş', 'simple-pendulum': 'Basit sarkaç',
    primary: 'İlkokul', middle: 'Ortaokul', 'high-school': 'Lise', university: 'Üniversite',
    title: 'Hareketin fiziği', intro: 'Hareketi gözlemle, tahminini sına ve denklemlerin ardındaki fiziği keşfet.',
    featured: 'Deney seçkisi', topics: ['Kinematik', 'Salınımlar'],
    questions: ['Bir top nasıl hızlanır?', 'Bir salınım ne kadar sürer?'],
    menu: 'Kılavuz menüsü', search: 'Ara', searchHint: 'Derslerde ve kılavuzlarda ara', empty: 'Sonuç bulunamadı. Başka bir sözcük dene.',
    close: 'Kapat', language: 'Dil', dark: 'Koyu tema', light: 'Açık tema', play: 'Başlat', pause: 'Duraklat',
    predict: 'Tahminin', check: 'Yanıtı kontrol et', retry: 'Yeniden dene', yes: 'Doğru. Nedenini açıklayabilir misin?',
    no: 'Henüz doğru değil. Değerleri karşılaştırıp yeniden dene.', lab: 'Deney atölyesi', world: 'Konum',
    earth: 'Dünya', moon: 'Ay', mars: 'Mars', height: 'Yükseklik', length: 'İp uzunluğu', release: 'Bırakma açısı',
    start: 'Bırakma yüksekliği', time: 'Zaman', period: 'Periyot', speed: 'Sürat', velocity: 'Düşey hız',
    angle: 'Açı', omega: 'Açısal hız', reset: 'Sıfırla', half: 'Sürenin yarısı', first: 'İlk alt geçiş',
    equilibrium: 'Dengede', interpolation: 'Önizleme · Ara değerler örneklerden interpolasyonla yaklaşık olarak hesaplanır.',
    elapsed: 'Geçen süre', future: 'Öngörü', loading: 'Örnekler yükleniyor…', error: 'Örnek veriler yüklenemedi.',
    choice: 'Grafik seç', next: 'Sonraki düzey', previous: 'Önceki düzey', missing: 'Sayfa bulunamadı',
  },
  de: {
    home: 'Startseite', experiments: 'Experimente', guides: 'Dokumentation', resources: 'Materialien',
    app: 'Benutzerhandbuch', technical: 'Technische Doku', formulas: 'Formelsammlung', glossary: 'Glossar',
    teachers: 'Für Lehrkräfte', licenses: 'Lizenzen', level: 'Lernstufe', skip: 'Zum Inhalt',
    'free-fall': 'Freier Fall', 'simple-pendulum': 'Fadenpendel',
    primary: 'Grundschule', middle: 'Mittelstufe', 'high-school': 'Oberstufe', university: 'Hochschule',
    title: 'Physik in Bewegung', intro: 'Beobachte Bewegungen, prüfe deine Vermutung und entdecke die Physik hinter den Gleichungen.',
    featured: 'Ausgewählte Experimente', topics: ['Kinematik', 'Schwingungen'],
    questions: ['Wie wird ein Ball schneller?', 'Wie lange dauert eine Schwingung?'],
    menu: 'Navigation', search: 'Suche', searchHint: 'Lektionen und Anleitungen durchsuchen', empty: 'Keine Treffer. Versuche ein anderes Wort.',
    close: 'Schließen', language: 'Sprache', dark: 'Dunkles Design', light: 'Helles Design', play: 'Start', pause: 'Pause',
    predict: 'Deine Vermutung', check: 'Antwort prüfen', retry: 'Erneut versuchen', yes: 'Richtig. Kannst du erklären, warum?',
    no: 'Noch nicht ganz. Vergleiche die Messwerte und versuche es erneut.', lab: 'Experimentierwerkstatt', world: 'Ort',
    earth: 'Erde', moon: 'Mond', mars: 'Mars', height: 'Höhe', length: 'Fadenlänge', release: 'Startwinkel',
    start: 'Fallhöhe', time: 'Zeit', period: 'Periodendauer', speed: 'Tempo', velocity: 'Vertikalgeschwindigkeit',
    angle: 'Winkel', omega: 'Winkelgeschwindigkeit', reset: 'Zurücksetzen', half: 'Halbe Fallzeit', first: 'Erster Nulldurchgang',
    equilibrium: 'Im Gleichgewicht', interpolation: 'Vorschau · Zwischenwerte werden durch Interpolation angenähert.',
    elapsed: 'Vergangen', future: 'Vorhersage', loading: 'Daten werden geladen…', error: 'Die Beispieldaten konnten nicht geladen werden.',
    choice: 'Diagramm wählen', next: 'Nächste Stufe', previous: 'Vorige Stufe', missing: 'Seite nicht gefunden',
  },
} satisfies Record<Locale, typeof en>

export function url(locale: Locale, page = '') {
  return withBase('/' + (locale === 'en' ? '' : locale + '/') + (page ? page + '.html' : ''))
}

export function useWiki() {
  const { lang, page } = useData()
  const locale = computed(() => lang.value as Locale)
  const t = computed(() => labels[locale.value])
  const path = computed(() => page.value.relativePath.replace(/^(tr|de)\//, '').replace(/(index)?\.md$/, ''))
  const link = (slug = '') => url(locale.value, slug)
  return { locale, t, path, link }
}
