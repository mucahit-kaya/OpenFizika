import type { Locale } from './locale.js'

const en = {
  experiment: 'Free fall',
  preview: 'Preview',
  previewDescription: 'Intermediate readings are approximated by interpolating between CSV samples.',
  nativeError: 'The native experiment could not run.',
  previewError: 'The browser preview could not load.',
  retry: 'Retry',
  loading: 'Loading free fall…',
  contact: 'Ground contact',
  board: 'Board mode',
  light: 'Switch to light theme',
  dark: 'Switch to dark theme',
  conditions: 'Initial conditions',
  height: 'Height',
  release: 'Release height',
  lower: 'Decrease release height by 1 m',
  raise: 'Increase release height by 1 m',
  location: 'Location',
  earth: 'Earth',
  moon: 'Moon',
  mars: 'Mars',
  gravity: 'Gravity',
  drag: 'Air resistance',
  none: 'None',
  speed: 'Speed',
  velocity: 'Vertical velocity',
  time: 'Time',
  measurements: 'Measurements',
  elapsed: 'Elapsed',
  predicted: 'Predicted',
  settings: 'Display',
  vector: 'Velocity arrow',
  trail: 'Motion trail',
  guide: 'Height guide',
  landscape: 'Landscape',
  rate: 'Playback speed',
  play: 'Play',
  pause: 'Pause',
  replay: 'Replay',
  reset: 'Reset',
  step: 'Advance 0.1 seconds',
  halfway: 'Halfway',
  timeline: 'Simulation time',
  ground: 'Ground',
  chooseLanguage: 'Choose your language',
  changeLanguage: 'Change language',
  close: 'Close',
  aboveGround: 'Above ground',
  belowCentimetre: 'less than 0.01 metres',
  halfwayLabel: 'Halfway through the fall time',
}

type Copy = Record<keyof typeof en, string>

const tr: Copy = {
  experiment: 'Serbest düşüş',
  preview: 'Önizleme',
  previewDescription: 'Tarayıcı, CSV dosyasındaki örnekler arasında interpolasyon yapar. Ara değerler yaklaşıktır.',
  nativeError: 'Deney masaüstü uygulamasında başlatılamadı.',
  previewError: 'Tarayıcı önizlemesi yüklenemedi.',
  retry: 'Yeniden dene',
  loading: 'Serbest düşüş deneyi yükleniyor…',
  contact: 'Yere temas',
  board: 'Tahta modu',
  light: 'Açık temaya geç',
  dark: 'Koyu temaya geç',
  conditions: 'Başlangıç koşulları',
  height: 'Yükseklik',
  release: 'Bırakma yüksekliği',
  lower: 'Bırakma yüksekliğini 1 m azalt',
  raise: 'Bırakma yüksekliğini 1 m artır',
  location: 'Konum',
  earth: 'Dünya',
  moon: 'Ay',
  mars: 'Mars',
  gravity: 'Düşme ivmesi',
  drag: 'Hava direnci',
  none: 'Yok',
  speed: 'Sürat',
  velocity: 'Düşey hız',
  time: 'Zaman',
  measurements: 'Ölçümler',
  elapsed: 'Gerçekleşen',
  predicted: 'Öngörülen',
  settings: 'Görünüm',
  vector: 'Hız vektörü',
  trail: 'Hareket izi',
  guide: 'Yükseklik çizgisi',
  landscape: 'Manzara',
  rate: 'Oynatma hızı',
  play: 'Başlat',
  pause: 'Duraklat',
  replay: 'Tekrar oynat',
  reset: 'Sıfırla',
  step: '0,1 saniye ilerlet',
  halfway: 'Sürenin yarısı',
  timeline: 'Simülasyon süresi',
  ground: 'Zemin',
  chooseLanguage: 'Dilinizi seçin',
  changeLanguage: 'Dili değiştir',
  close: 'Kapat',
  aboveGround: 'Zeminin üzerinde',
  belowCentimetre: '0,01 metreden az',
  halfwayLabel: 'Sürenin yarısı, düşüş süresinin ortasına git',
}

const de: Copy = {
  experiment: 'Freier Fall',
  preview: 'Vorschau',
  previewDescription: 'Zwischenwerte werden durch Interpolation der CSV-Daten näherungsweise berechnet.',
  nativeError: 'Der Versuch konnte in der Desktop-App nicht ausgeführt werden.',
  previewError: 'Die Browservorschau konnte nicht geladen werden.',
  retry: 'Erneut versuchen',
  loading: 'Der freie Fall wird geladen…',
  contact: 'Bodenkontakt',
  board: 'Tafelmodus',
  light: 'Zum hellen Design wechseln',
  dark: 'Zum dunklen Design wechseln',
  conditions: 'Startwerte',
  height: 'Höhe',
  release: 'Fallhöhe',
  lower: 'Fallhöhe um 1 m verringern',
  raise: 'Fallhöhe um 1 m erhöhen',
  location: 'Ort',
  earth: 'Erde',
  moon: 'Mond',
  mars: 'Mars',
  gravity: 'Fallbeschleunigung',
  drag: 'Luftwiderstand',
  none: 'Keiner',
  speed: 'Tempo',
  velocity: 'Vertikalgeschwindigkeit',
  time: 'Zeit',
  measurements: 'Messwerte',
  elapsed: 'Bisheriger Verlauf',
  predicted: 'Vorhersage',
  settings: 'Anzeige',
  vector: 'Geschwindigkeitspfeil',
  trail: 'Bewegungsspur',
  guide: 'Höhenlinie',
  landscape: 'Landschaft',
  rate: 'Zeitfaktor',
  play: 'Start',
  pause: 'Pause',
  replay: 'Wiederholen',
  reset: 'Zurücksetzen',
  step: 'Um 0,1 Sekunden weiter',
  halfway: 'Halbe Fallzeit',
  timeline: 'Simulationszeit',
  ground: 'Boden',
  chooseLanguage: 'Sprache auswählen',
  changeLanguage: 'Sprache ändern',
  close: 'Schließen',
  aboveGround: 'Über dem Boden',
  belowCentimetre: 'weniger als 0,01 Meter',
  halfwayLabel: 'Halbe Fallzeit anzeigen',
}

function numbers(tag: string, minimum: number, maximum = minimum) {
  const formatter = new Intl.NumberFormat(tag, {
    minimumFractionDigits: minimum, maximumFractionDigits: maximum,
  })
  // Suppress the sign only when the displayed value rounds to zero.
  const halfUnit = 0.5 / 10 ** maximum
  return (value: number) => formatter.format(Math.abs(value) < halfUnit ? 0 : value)
}

function language(text: Copy, tag: string) {
  const format = numbers(tag, 2)
  const formatTime = numbers(tag, 3)
  const tickLabel = numbers(tag, 0, 2)
  const nearGround = (height: number) => height > 0 && height < 0.01
  const formatHeight = (height: number) => nearGround(height) ? '<' + format(0.01) : format(height)
  const spokenHeight = (height: number) => nearGround(height) ? text.belowCentimetre : format(height) + ' m'
  function timelineValue(time: number, height: number, finished: boolean) {
    const state = finished ? text.contact : nearGround(height) ? text.aboveGround : ''
    return formatTime(time) + ' s' + (state ? ' · ' + state : '')
  }
  return { text, fineTick: numbers(tag, 0, 4), angular: numbers(tag, 4), format, formatTime, formatHeight, spokenHeight, tickLabel, timelineValue }
}

export const messages = {
  en: language(en, 'en-US'),
  tr: language(tr, 'tr-TR'),
  de: language(de, 'de-DE'),
} satisfies Record<Locale, ReturnType<typeof language>>

export const ticks = (maximum: number, intervals: number) =>
  Array.from({ length: intervals + 1 }, (_, i) => maximum * (i / intervals))
