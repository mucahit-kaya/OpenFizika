import type { Locale } from '../locale'

const tr = {
  compare: 'Karşılaştır', single: 'Tekli görünüm', title: 'İki konumda serbest düşüş',
  pairs: 'Konumlar', first: 'İlk temas', fallTime: 'Düşüş süresi', gap: 'Süre farkı',
  question: 'İlk top yere değdiğinde diğer top yerden kaç metre yüksektedir?',
  incident: 'Yere değmeden hemen önceki sürat',
  approximation: 'Ara değerler yaklaşık olarak hesaplanır.',
}

type Copy = Record<keyof typeof tr, string>

export const comparisonText = {
  tr,
  en: {
    compare: 'Compare', single: 'Single drop', title: 'Free fall in two locations',
    pairs: 'Locations', first: 'First contact', fallTime: 'Fall time', gap: 'Time difference',
    question: 'When one ball lands, how high will the other one be?',
    incident: 'Speed just before contact',
    approximation: 'Intermediate readings are approximate.',
  },
  de: {
    compare: 'Vergleichen', single: 'Einzelversuch', title: 'Freier Fall an zwei Orten',
    pairs: 'Orte', first: 'Erster Kontakt', fallTime: 'Fallzeit', gap: 'Zeitdifferenz',
    question: 'Wie hoch ist der andere Ball, wenn der erste den Boden berührt?',
    incident: 'Tempo kurz vor dem Aufprall',
    approximation: 'Zwischenwerte sind Näherungen.',
  },
} satisfies Record<Locale, Copy>
