import type { Locale } from './locale.js'
import { messages } from './text.js'

export const activities = ['where', 'half', 'scale'] as const
export type Activity = typeof activities[number]
type Exercise = Record<'title' | 'predict' | 'try' | 'observe' | 'answer' | 'transfer', string>
type Guide = Record<Activity, Exercise> & Record<
  'title' | 'intro' | 'predict' | 'try' | 'observe' | 'show' | 'hide' | 'next' | 'back' |
  'paused' | 'clockTip' | 'symbols' | 'scaling' | 'direction' | 'formulas', string
>

// Fixed examples in seconds and m/s. They never depend on the current drop.
export const examples = {
  earthTime: 2.855686245854129,
  moonTime: 7.027283689263065,
  shortTime: 1.4278431229270645,
  shortSpeed: 14.007141035914502,
  earthSpeed: 28.014282071829005,
} as const

export function explanation(locale: Locale, activity: Activity) {
  const { format, formatTime } = messages[locale]
  const labels = {
    earthTime: formatTime(examples.earthTime) + ' s',
    moonTime: formatTime(examples.moonTime) + ' s',
    shortTime: formatTime(examples.shortTime) + ' s',
    shortSpeed: format(examples.shortSpeed) + ' m/s',
    earthSpeed: format(examples.earthSpeed) + ' m/s',
  }
  return guide[locale][activity].answer.replace(/\{(\w+)\}/g, (_, key: keyof typeof labels) => labels[key])
}

export const guide = {
  tr: {
    title: 'Deney rehberi',
    intro: 'Top serbest bırakıldığında ilk hızı sıfırdır. Hava direnci yoktur. Her gök cisminde düşme ivmesini sabit kabul ediyoruz. Ekrandaki değerler modelden gelir.',
    predict: 'Tahmin et',
    try: 'Dene',
    observe: 'Gözlemle ve açıkla',
    show: 'Açıklamayı göster',
    hide: 'Açıklamayı gizle',
    next: 'Bir de bunu deneyin',
    back: 'Deneye dön',
    where: {
      title: 'Dünya ve Ay',
      predict: 'Aynı yükseklikten bırakılan top Dünya’da mı, Ay’da mı önce yere değer?',
      try: '“Karşılaştır” düğmesine basın. Dünya ve Ay’ı seçip yüksekliği 40 m olarak ayarlayın. “İlk temas” düğmesine basın. Diğer topun yüksekliğini okuyun. Deneyi tamamlayıp düşüş sürelerini karşılaştırın.',
      observe: 'İki topu da aynı yükseklikten bıraktınız. Sizce neden farklı zamanlarda yere ulaştılar?',
      answer: 'Düşüş Dünya’da yaklaşık {earthTime}, Ay’da {moonTime} sürer. Ay’da düşme ivmesi daha küçük olduğu için topun sürati daha yavaş artar.',
      transfer: 'Aynı deneyi Mars’ta tekrarlarsanız düşüş süresi bu iki değerin arasında mı kalır?',
    },
    half: {
      title: 'Süre ve alınan yol',
      predict: 'Top 40 m’den bırakılıyor. Düşüş süresinin yarısında 20 m’den daha mı yüksekte, daha mı alçakta, yoksa tam 20 m’de mi?',
      try: 'Dünya’yı seçip yüksekliği 40 m olarak ayarlayın. “Sürenin yarısı” düğmesine basın. Yüksekliği okuyun ve iki grafikteki zaman çizgilerini inceleyin.',
      observe: 'Top ilk yarıda kaç metre düştü? İkinci yarıda neden farklı bir yol alıyor?',
      answer: 'Top ilk yarıda 10 m düşer ve yerden 30 m yüksekte kalır. Sürati gittikçe arttığı için sürenin ikinci yarısında kalan 30 m’yi kat eder.',
      transfer: 'Topu 20 m’den bırakırsanızız sürenin yarısında yerden ne kadar yüksekte olur?',
    },
    scale: {
      title: 'Dört kat yükseklik',
      predict: 'Bırakma yüksekliği dört katına çıkarsa düşüş süresi ve yere değmeden hemen önceki sürat kaç katına çıkar?',
      try: 'Dünya’da topu önce 10 m’den, sonra 40 m’den bırakın. Her denemenin sonunda süreyi ve sürati not edin.',
      observe: 'İki denemeyi karşılaştırın. Sürat ve yükseklik grafiklerinin eğimleri hareket hakkında ne söylüyor?',
      answer: '10 m’den bırakınca {shortTime} ve {shortSpeed}, 40 m’den bırakınca {earthTime} ve {earthSpeed} okursunuz. Süre ve son sürat iki katına çıkar. Sürat grafiğinin eğimi sabittir. Yükseklik grafiğinin eğimi ise düşey hızdır ve gittikçe daha negatif olur.',
      transfer: 'Aynı yerde 5 m’den 45 m’ye geçerseniz süre ve son sürat kaç katına çıkar?',
    },
    paused: 'Deney duraklatıldı. Devam etmek için deneye dönüp “Başlat” düğmesine basın.',
    clockTip: 'Oynatma hızı yalnızca ekrandaki hareketin hızını değiştirir. Süreleri karşılaştırırken simülasyon saatini kullanın.',
    symbols: 'H bırakma yüksekliği, g düşme ivmesinin büyüklüğü, T ise toplam düşüş süresidir.',
    direction: 'Yukarı yön pozitiftir. Düşey hız düşüş sırasında negatiftir. Sürat bu hızın büyüklüğüdür. Sürat grafiğinin eğimi g’dir.',
    scaling: 'Aynı yerde süre ve son sürat yüksekliğin kareköküyle orantılıdır. Dördün karekökü iki olduğu için ikisi de iki katına çıkar.',
    formulas: 'T, iki H bölü g’nin kareköküdür. Temas anındaki düşey hızın büyüklüğü, iki g H çarpımının kareköküdür.',
  },
  en: {
    title: 'Experiment guide',
    intro: 'The ball starts from rest. We ignore air resistance and assume constant gravitational acceleration at each location. The readings come from the model.',
    predict: 'Predict',
    try: 'Try it',
    observe: 'Observe and explain',
    show: 'Show explanation',
    hide: 'Hide explanation',
    next: 'Try another case',
    back: 'Back to experiment',
    where: {
      title: 'Earth and the Moon',
      predict: 'If you drop the ball from the same height on Earth and on the Moon, where will it land first?',
      try: 'Choose “Compare”, select Earth and Moon and set the height to 40 m. Choose “First contact” and read the other ball’s height. Finish the run and compare the fall times.',
      observe: 'Both balls started at the same height. Why did they reach the ground at different times?',
      answer: 'The ball lands after about {earthTime} on Earth and {moonTime} on the Moon. Its speed increases more slowly on the Moon because gravitational acceleration is smaller there.',
      transfer: 'Where would the fall time on Mars fit between those two times?',
    },
    half: {
      title: 'Time and distance',
      predict: 'The ball starts at 40 m. Halfway through the fall time, will it be above, below or exactly at 20 m?',
      try: 'Select Earth and 40 m. Choose “Halfway”. Read the height and find the time cursor on each graph.',
      observe: 'How far did the ball fall in the first half of the time? Why does it travel a different distance in the second half?',
      answer: 'The ball falls 10 m in the first half and is still 30 m above the ground. As it speeds up, it covers the remaining 30 m in the same amount of time.',
      transfer: 'If you release the ball from 20 m, how high will it be halfway through the fall time?',
    },
    scale: {
      title: 'Four times the height',
      predict: 'If you quadruple the release height, what happens to the fall time and the speed just before contact?',
      try: 'On Earth, run a drop from 10 m, then from 40 m. Record the time and speed at the end of each run.',
      observe: 'Compare the two runs. What do the slopes of the speed and height graphs tell you?',
      answer: 'At 10 m the readings are {shortTime} and {shortSpeed}. At 40 m they are {earthTime} and {earthSpeed}. Fall time and final speed both double. The speed graph has a constant slope. The slope of the height graph is vertical velocity, which becomes more negative.',
      transfer: 'At the same location, by what factor do fall time and final speed change from 5 m to 45 m?',
    },
    paused: 'The experiment is paused. Return to the experiment and select Play to continue.',
    clockTip: 'Playback speed changes how fast the motion appears. Compare the times on the simulation clock.',
    symbols: 'H is the release height, g is the magnitude of gravitational acceleration and T is the total fall time.',
    direction: 'Upward is positive. Vertical velocity is negative during the fall. The speed graph shows its magnitude and has slope g.',
    scaling: 'At the same location both time and final speed scale with the square root of height. The square root of four is two, so both double.',
    formulas: 'T equals the square root of two H divided by g. The magnitude of vertical velocity at contact equals the square root of two times g times H.',
  },
  de: {
    title: 'Versuchsanleitung',
    intro: 'Der Ball wird aus der Ruhe losgelassen. Wir vernachlässigen den Luftwiderstand und nehmen an jedem Ort eine konstante Fallbeschleunigung an. Die angezeigten Werte stammen aus dem Modell.',
    predict: 'Vermute',
    try: 'Probiere es aus',
    observe: 'Beobachte und erkläre',
    show: 'Erklärung anzeigen',
    hide: 'Erklärung ausblenden',
    next: 'Denke weiter',
    back: 'Zurück zum Versuch',
    where: {
      title: 'Erde und Mond',
      predict: 'Du lässt den Ball auf der Erde und auf dem Mond aus derselben Höhe los. Wo kommt er zuerst am Boden an?',
      try: 'Wähle „Vergleichen“, dann Erde und Mond. Stelle 40 m ein. Wähle „Erster Kontakt“ und lies die Höhe des anderen Balls ab. Lass den Versuch zu Ende laufen und vergleiche die Fallzeiten.',
      observe: 'Beide Bälle starten auf derselben Höhe. Warum erreichen sie den Boden zu unterschiedlichen Zeiten?',
      answer: 'Auf der Erde erreicht der Ball den Boden nach etwa {earthTime}, auf dem Mond nach {moonTime}. Auf dem Mond ist die Fallbeschleunigung kleiner. Deshalb nimmt das Tempo langsamer zu.',
      transfer: 'Wo würdest du die Fallzeit auf dem Mars im Vergleich zu diesen beiden Zeiten einordnen?',
    },
    half: {
      title: 'Zeit und Strecke',
      predict: 'Der Ball startet in 40 m Höhe. Ist er nach der halben Fallzeit über, unter oder genau auf 20 m Höhe?',
      try: 'Wähle die Erde und 40 m. Tippe auf „Halbe Fallzeit“. Lies die Höhe ab und suche die Zeitmarkierung in beiden Diagrammen.',
      observe: 'Wie weit fällt der Ball in der ersten Hälfte der Fallzeit? Warum legt er in der zweiten Hälfte eine andere Strecke zurück?',
      answer: 'In der ersten Hälfte fällt der Ball 10 m und ist noch 30 m über dem Boden. Sein Tempo nimmt zu. So legt er in der zweiten Hälfte der Fallzeit die restlichen 30 m zurück.',
      transfer: 'Wie hoch ist der Ball nach der halben Fallzeit, wenn du ihn aus 20 m Höhe loslässt?',
    },
    scale: {
      title: 'Vierfache Fallhöhe',
      predict: 'Wie verändern sich die Fallzeit und das Tempo unmittelbar vor dem Aufprall, wenn du die Fallhöhe vervierfachst?',
      try: 'Lass den Ball auf der Erde zuerst aus 10 m und dann aus 40 m Höhe fallen. Notiere am Ende jedes Versuchs Zeit und Tempo.',
      observe: 'Vergleiche die beiden Versuche. Was sagen die Steigungen im Tempo-Zeit-Diagramm und im Höhe-Zeit-Diagramm aus?',
      answer: 'Bei 10 m liest du {shortTime} und {shortSpeed} ab, bei 40 m {earthTime} und {earthSpeed}. Fallzeit und Endtempo verdoppeln sich. Die Steigung im Tempo-Zeit-Diagramm ist konstant. Die Steigung im Höhe-Zeit-Diagramm ist die Vertikalgeschwindigkeit. Sie wird immer negativer.',
      transfer: 'Um welchen Faktor ändern sich Fallzeit und Endtempo am selben Ort, wenn du die Höhe von 5 m auf 45 m erhöhst?',
    },
    paused: 'Der Versuch ist angehalten. Kehre zum Versuch zurück und wähle „Start“, um fortzufahren.',
    clockTip: 'Das Wiedergabetempo ändert nur, wie schnell die Bewegung angezeigt wird. Vergleiche die Simulationszeiten.',
    symbols: 'H ist die Fallhöhe, g der Betrag der Fallbeschleunigung und T die gesamte Fallzeit.',
    direction: 'Nach oben ist positiv. Beim Fallen ist die Vertikalgeschwindigkeit negativ. Das Tempo ist ihr Betrag. Die Steigung im Tempo-Zeit-Diagramm ist g.',
    scaling: 'Am selben Ort sind Fallzeit und Endtempo proportional zur Quadratwurzel der Fallhöhe. Die Quadratwurzel aus vier ist zwei, also verdoppeln sich beide.',
    formulas: 'T ist die Quadratwurzel aus dem Quotienten von zwei H und g. Der Betrag der Vertikalgeschwindigkeit beim Aufprall ist die Quadratwurzel aus zwei mal g mal H.',
  },
} satisfies Record<Locale, Guide>
