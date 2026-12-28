import type { Locale } from './locale.js'
import { messages } from './text.js'

export const activities = ['length', 'crossing', 'angle'] as const
export type PendulumActivity = typeof activities[number]

type Exercise = {
  title: string
  predict: string
  steps: [string, string, string]
  observe: string
  answer: string
  reason: string
  transfer: string
}
type Lesson = Record<PendulumActivity, Exercise> & {
  intro: string
  clock: string
  formula: string
  symbols: string
  equilibrium: string
}

// Fixed examples from the independent energy integral, in seconds and rad/s.
// A lesson never reads or changes the live experiment.
export const examples = {
  short: 1.4431977912121596,
  long: 2.8863955824243193,
  earth: 2.0409898895191305,
  moon: 5.022475764412547,
  earthVelocity: -1.6212900967283164,
  small: 2.009892627298601,
  large: 2.1528746668805154,
} as const

export function exerciseFor(locale: Locale, id: PendulumActivity): Exercise {
  const { format, formatTime, angular } = messages[locale]
  const time = (seconds: number) => formatTime(seconds) + ' s'
  const length = (metres: number) => format(metres) + ' m'
  const values = {
    quarter: length(.25), half: length(.5), one: length(1), two: length(2),
    short: time(examples.short), long: time(examples.long),
    earth: time(examples.earth), moon: time(examples.moon),
    earthFirst: time(examples.earth / 4), moonFirst: time(examples.moon / 4),
    velocity: angular(examples.earthVelocity) + ' rad/s',
    small: time(examples.small), large: time(examples.large),
  }
  const fill = (line: string) => line.replace(/\{(\w+)\}/g, (_, key: keyof typeof values) => values[key])
  const item = lessons[locale][id]
  const [setup, first, second] = item.steps
  return {
    ...item, steps: [fill(setup), fill(first), fill(second)],
    answer: fill(item.answer), reason: fill(item.reason), transfer: fill(item.transfer),
  }
}

export const lessons = {
  tr: {
    intro: 'Sarkacı durgun hâlde bırakıyoruz. Sürtünmeyi ve hava direncini yok sayıyoruz. Ekrandaki değerler bu modelden gelir.',
    clock: 'Sarkaç karşı uca gidip başladığı uca dönünce bir salınım tamamlar. Bunun süresi periyottur. Geçen süreyi simülasyon saatinden okuyun.',
    length: {
      title: 'İp uzunluğu',
      predict: 'Kısa ipli sarkaç mı, uzun ipli sarkaç mı bir salınımı önce tamamlar?',
      steps: [
        'Dünya’yı seçin. Bırakma açısını +30°, oynatma hızını 1× olarak ayarlayın.',
        'İp uzunluğunu {half} olarak ayarlayın. “Başlat” düğmesine basın. Sarkacın başladığı uca dönüşünü izleyin ve “Periyot” değerini okuyun.',
        'İp uzunluğunu {two} olarak ayarlayın. Deneyi tekrarlamak için önce “Sıfırla”, sonra “Başlat” düğmesine basın.',
      ],
      observe: 'Ne değişti, neleri sabit tuttunuz? İpin tamamı görünsün diye çizimin ölçeği değişir. İp uzunluğunu ve ölçek çubuğunu inceleyin.',
      answer: 'Kısa ipli sarkaç önce döner. Periyot kısa iple yaklaşık {short}, uzun iple {long} olur. Aynı açıda uzun ipli sarkacın açısal sürati daha yavaş artar.',
      reason: 'Diğer koşullar aynıyken periyot, ip uzunluğunun kareköküyle orantılıdır. Uzunluk dört katına çıkınca periyot iki katına çıkar.',
      transfer: 'İp uzunluğunu {quarter} yerine {one} olarak ayarlarsanız periyot kaç katına çıkar? Önce bir tahminde bulunun.',
    },
    crossing: {
      title: 'İlk alt geçiş',
      predict: 'Sarkaç en alttayken açısı sıfır. O anda duruyor mu? En alta Dünya’da mı, Ay’da mı daha erken gelir?',
      steps: [
        'Dünya’yı seçin. İp uzunluğunu {one}, bırakma açısını +30° olarak ayarlayın.',
        '“İlk alt geçiş” düğmesine basın. Geçen süreyi ve “Periyot” değerini okuyun. Grafiklerde o andaki açıyı ve açısal hızı inceleyin.',
        'Diğer ayarları değiştirmeden Ay’ı seçin. “İlk alt geçiş” düğmesine tekrar basın. Grafikler görünmüyorsa sayfayı aşağı kaydırın.',
      ],
      observe: 'Sarkaç hangi yöne gidiyor? Ok hareket yönünü, Açısal hız grafiği işaretli değeri gösterir. Ay’da geçiş süresi neden değişti?',
      answer: 'Sarkaç uçlarda bir an durur. En altta açısal sürati en büyüktür. +30°’den sola doğru gelir, yani açısal hızı negatiftir. Dünya’da ilk geçiş yaklaşık {earthFirst} sonra gerçekleşir. O anda açısal hız {velocity}, periyot yaklaşık {earth} olur.',
      reason: 'Ay’da yer çekimi daha zayıftır. Aynı açıda ve ip uzunluğunda sarkaç dengeye doğru daha az ivmelenir. İlk geçiş {moonFirst}, periyot yaklaşık {moon} sürer. Sıfırdan farklı bir açıdan durgun bırakılınca ilk geçiş periyodun dörtte birinde olur. Düğme hep o ana döner.',
      transfer: 'Mars’ta ilk geçiş süresi Dünya ve Ay’daki sürelerin neresinde olur?',
    },
    angle: {
      title: 'Bırakma açısı',
      predict: 'İpi ve gök cismini değiştirmeden bırakma açısını büyütürseniz periyot aynı kalır mı?',
      steps: [
        'Dünya’yı seçin. İp uzunluğunu {one} olarak ayarlayın.',
        'Bırakma açısını +10° olarak ayarlayın. “Periyot” değerini okuyun.',
        'Açıyı +60° olarak ayarlayın. Periyodu tekrar okuyun. İki denemede açı grafiğindeki ardışık tepeler arasında geçen süreleri karşılaştırın.',
      ],
      observe: 'Tepelerin arası nasıl değişti? Grafik ölçeği değişebileceği için zaman eksenindeki sayılara bakın.',
      answer: 'Periyot +10° için yaklaşık {small}, +60° için {large} olur. Açı büyüdükçe sarkacı dengeye döndüren etki açıdan daha yavaş artar.',
      reason: 'Bu yüzden aşağıdaki bağıntı yalnızca küçük açılarda iyi bir yaklaşımdır.',
      transfer: 'Deneyi −60° ile tekrarlayın. Periyot ve ilk geçişin yönü nasıl değişir?',
    },
    formula: 'T yaklaşık olarak iki pi çarpı L bölü g’nin kareköküdür.',
    symbols: 'T periyot, L ip uzunluğu, g ise düşme ivmesinin büyüklüğüdür.',
    equilibrium: 'Sarkacı 0°’den bırakırsanız ne olur? Bu kez sarkaç en alta hareket ederek gelmez, orada durgun başlar. Saat ilerlese de dengede kalır. Periyot ölçülmez ve “İlk alt geçiş” kullanılamaz. Önceki açıya dönmek için “Açıyı geri getir” düğmesine basın.',
  },
  en: {
    intro: 'We release the bob from rest and ignore friction and air resistance. The readings come from this model.',
    clock: 'One trip to the opposite extreme and back completes an oscillation. Its duration is the period. Use the simulation clock for elapsed time. Leave your stopwatch aside.',
    length: {
      title: 'String length',
      predict: 'Which pendulum completes one oscillation first, the one on the shorter string or the longer one?',
      steps: [
        'Choose Earth. Set the release angle to +30° and playback speed to 1×.',
        'Set the string length to {half}. Select Play. Watch the bob return to its starting side and read Period.',
        'Repeat with {two}. To run either trial again, select Reset and then Play.',
      ],
      observe: 'What changed and what stayed fixed? The scene scales to fit. Check the length reading and scale bar even if the strings look equally long.',
      answer: 'The shorter pendulum returns first. The periods are about {short} and {long}, respectively. At the same angle the longer pendulum gains angular speed more slowly.',
      reason: 'With gravity and release angle fixed, the period scales with the square root of length. Four times the length gives twice the period.',
      transfer: 'Change only the length from {quarter} to {one}. By what factor will the period change? Predict before trying it.',
    },
    crossing: {
      title: 'First crossing',
      predict: 'The angle is zero at the bottom. Is the bob at rest there? Will it get there sooner on Earth or on the Moon?',
      steps: [
        'Choose Earth. Set the string length to {one} and the release angle to +30°.',
        'Select First crossing. Read Time and Period. Read Angle and Angular velocity at the same cursor time.',
        'Change only the location to the Moon. Select First crossing again. On a narrow screen, scroll down to the graphs.',
      ],
      observe: 'Which way is the bob moving? The arrow shows its direction along the arc. The Angular velocity graph gives the signed value. Why did the crossing time change?',
      answer: 'The bob stops briefly at each turn. Its angular speed is greatest at the bottom. From +30° it moves left, so its angular velocity is negative. On Earth it crosses at about {earthFirst} with {velocity}. The period is about {earth}.',
      reason: 'Weaker gravity on the Moon gives less restoring acceleration at the same angle and length. The bob crosses at {moonFirst} with a period of about {moon}. From rest at any nonzero angle the first crossing takes a quarter period. The button always returns to that first passage.',
      transfer: 'Where would the crossing time on Mars fall between the other two?',
    },
    angle: {
      title: 'Release angle',
      predict: 'If you keep the string and location fixed, does a larger release angle give the same period?',
      steps: [
        'Choose Earth. Set the string length to {one}.',
        'Release from +10°. Read Period.',
        'Repeat at +60°. Compare the time between successive peaks on the same side of the Angle graph.',
      ],
      observe: 'How does the spacing change? Read the time axis because the graphs can rescale.',
      answer: 'The period increases from about {small} at +10° to {large} at +60°. At larger angles the restoring effect grows more slowly than the angle.',
      reason: 'This approximation works well only for small angles.',
      transfer: 'Try −60°. What happens to the period and the direction of the first crossing?',
    },
    formula: 'T is approximately two pi times the square root of the ratio L over g.',
    symbols: 'T is the period, L the string length and g the magnitude of gravitational acceleration.',
    equilibrium: 'Now select Play at 0°. The clock advances but the bob stays at equilibrium. It starts at rest instead of crossing zero in motion. There is no measured period and First crossing is disabled. Choose Restore angle to go back.',
  },
  de: {
    intro: 'Wir lassen die Kugel aus der Ruhe los. Reibung und Luftwiderstand vernachlässigen wir. Die Werte stammen aus diesem Modell.',
    clock: 'Einmal zum anderen Umkehrpunkt und zurück ergibt eine volle Schwingung. Die Zeit dafür heißt Periodendauer. Lies die verstrichene Zeit an der Simulationsuhr ab. Du brauchst keine Stoppuhr.',
    length: {
      title: 'Fadenlänge',
      predict: 'Welches Pendel schafft zuerst eine volle Schwingung, das mit dem kurzen oder das mit dem langen Faden?',
      steps: [
        'Wähle die Erde. Stelle den Startwinkel auf +30° und das Wiedergabetempo auf 1×.',
        'Stelle die Fadenlänge auf {half}. Wähle „Start“. Beobachte die Rückkehr zum Ausgangspunkt und lies die Periodendauer ab.',
        'Wiederhole den Versuch mit {two}. Für einen neuen Durchlauf wähle „Zurücksetzen“ und dann „Start“.',
      ],
      observe: 'Was hast du verändert, was blieb gleich? Die Ansicht passt sich an. Prüfe Fadenlänge und Maßstab, auch wenn der Faden gleich lang aussieht.',
      answer: 'Das kurze Pendel kehrt zuerst zurück. Die Periodendauern betragen etwa {short} und {long}. Bei gleichem Winkel nimmt der Betrag der Winkelgeschwindigkeit beim längeren Pendel langsamer zu.',
      reason: 'Bei gleichem Startwinkel und gleicher Fallbeschleunigung wächst die Periodendauer mit der Quadratwurzel der Länge. Die vierfache Länge ergibt die doppelte Periodendauer.',
      transfer: 'Ändere nur die Fadenlänge von {quarter} auf {one}. Um welchen Faktor ändert sich die Periodendauer? Vermute zuerst.',
    },
    crossing: {
      title: 'Erster Nulldurchgang',
      predict: 'Am tiefsten Punkt ist der Winkel null. Steht die Kugel dort still? Erreicht sie diesen Punkt auf der Erde oder auf dem Mond früher?',
      steps: [
        'Wähle die Erde. Stelle die Fadenlänge auf {one} und den Startwinkel auf +30°.',
        'Wähle „Erster Nulldurchgang“. Lies Zeit und Periodendauer ab. Lies Winkel und Winkelgeschwindigkeit zur selben Zeitmarke ab.',
        'Wechsle nur zum Mond. Wähle erneut „Erster Nulldurchgang“. Auf schmalen Bildschirmen findest du die Diagramme weiter unten.',
      ],
      observe: 'In welche Richtung bewegt sich die Kugel? Der Pfeil zeigt die Bewegung entlang des Bogens. Das Diagramm zeigt die Winkelgeschwindigkeit mit Vorzeichen. Warum ändert sich die Zeit?',
      answer: 'An den Umkehrpunkten steht die Kugel kurz still. Unten ist der Betrag der Winkelgeschwindigkeit am größten. Von +30° aus schwingt sie nach links. Die Winkelgeschwindigkeit ist also negativ. Auf der Erde erreicht sie nach etwa {earthFirst} den tiefsten Punkt mit {velocity}. Die Periodendauer beträgt etwa {earth}.',
      reason: 'Auf dem Mond ist die rücktreibende Beschleunigung bei gleichem Winkel und gleicher Länge kleiner. Der erste Durchgang erfolgt nach {moonFirst}, die Periodendauer beträgt etwa {moon}. Aus der Ruhe bei einem Startwinkel ungleich null dauert es bis dahin eine Viertelperiode. Die Taste führt stets zum ersten Durchgang zurück.',
      transfer: 'Wo liegt die Zeit für den Mars im Vergleich zu den beiden anderen Zeiten?',
    },
    angle: {
      title: 'Startwinkel',
      predict: 'Bleibt die Periodendauer gleich, wenn du bei gleicher Fadenlänge und am selben Ort den Startwinkel vergrößerst?',
      steps: [
        'Wähle die Erde. Stelle die Fadenlänge auf {one}.',
        'Stelle den Startwinkel auf +10°. Lies die Periodendauer ab.',
        'Wiederhole den Versuch mit +60°. Vergleiche im Winkeldiagramm den Zeitabstand aufeinanderfolgender Spitzen auf derselben Seite.',
      ],
      observe: 'Wie verändert sich der Abstand? Lies die Zeitachse ab, denn die Diagramme können ihre Skala ändern.',
      answer: 'Die Periodendauer steigt von etwa {small} bei +10° auf {large} bei +60°. Bei größeren Winkeln nimmt die rücktreibende Wirkung langsamer zu als der Winkel.',
      reason: 'Diese Näherung gilt nur für kleine Winkel.',
      transfer: 'Probiere −60° aus. Was passiert mit der Periodendauer und der Richtung beim ersten Durchgang?',
    },
    formula: 'T ist ungefähr zwei Pi mal die Quadratwurzel aus dem Quotienten von L und g.',
    symbols: 'T ist die Periodendauer, L die Fadenlänge und g der Betrag der Fallbeschleunigung.',
    equilibrium: 'Wähle jetzt bei 0° „Start“. Die Uhr läuft, aber die Kugel bleibt im Gleichgewicht. Sie ruht bei null und schwingt nicht durch die Nulllage. Es gibt keine gemessene Periodendauer. „Erster Nulldurchgang“ ist deaktiviert. Mit „Winkel wiederherstellen“ kehrst du zurück.',
  },
} satisfies Record<Locale, Lesson>
