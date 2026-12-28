import type { Locale } from './locale'

const en = {
  experiment: 'Experiment', length: 'String length', release: 'Release angle',
  angle: 'Angle', velocity: 'Angular velocity', period: 'Period',
  equilibrium: 'At equilibrium', arc: 'Angle and path', vector: 'Tangential velocity',
  lower: 'Decrease', raise: 'Increase', zero: 'Set angle to zero', restore: 'Restore angle',
  crossing: 'First crossing', hint: 'Pause at the first passage through the lowest point',
  preview: 'The browser interpolates pendulum samples computed offline for each release angle.',
  loading: 'Loading the pendulum…', nativeError: 'The pendulum could not run in the desktop app.',
  previewError: 'The browser could not load the pendulum preview.',
  range: 'The model time limit was reached. Retry to start a new run.',
}

export const pendulumText = {
  en,
  tr: {
    experiment: 'Deney', length: 'İp uzunluğu', release: 'Bırakma açısı',
    angle: 'Açı', velocity: 'Açısal hız', period: 'Periyot',
    equilibrium: 'Dengede', arc: 'Açı ve yörünge', vector: 'Hız vektörü',
    lower: 'Azalt', raise: 'Artır', zero: 'Açıyı sıfırla', restore: 'Açıyı geri getir',
    crossing: 'İlk alt geçiş', hint: 'En alt noktadan ilk geçişte duraklat',
    preview: 'Tarayıcı, her bırakma açısı için önceden hesaplanan sarkaç verilerinden ara değerleme yapar.',
    loading: 'Sarkaç yükleniyor…', nativeError: 'Sarkaç deneyi masaüstünde çalıştırılamadı.',
    previewError: 'Sarkacın tarayıcı önizlemesi yüklenemedi.',
    range: 'Modelin süre sınırına ulaşıldı. Yeni bir deneme için “Yeniden dene” düğmesine basın.',
  },
  de: {
    experiment: 'Experiment', length: 'Fadenlänge', release: 'Startwinkel',
    angle: 'Winkel', velocity: 'Winkelgeschwindigkeit', period: 'Periodendauer',
    equilibrium: 'Im Gleichgewicht', arc: 'Winkel und Bahn', vector: 'Tangentialgeschwindigkeit',
    lower: 'Verringern', raise: 'Erhöhen', zero: 'Winkel auf null setzen', restore: 'Winkel wiederherstellen',
    crossing: 'Erster Nulldurchgang', hint: 'Beim ersten Durchgang durch den tiefsten Punkt anhalten',
    preview: 'Der Browser interpoliert zuvor berechnete Pendelwerte für jeden Startwinkel.',
    loading: 'Das Pendel wird geladen…', nativeError: 'Das Pendel konnte in der Desktop-App nicht gestartet werden.',
    previewError: 'Die Pendelvorschau konnte im Browser nicht geladen werden.',
    range: 'Die Zeitgrenze des Modells ist erreicht. Starte den Versuch erneut.',
  },
} satisfies Record<Locale, typeof en>
