# Serbest düşüş {#free-fall}

Noktasal bir cisim sabit yer çekimi altında durgun hâlden düşer. Hava direnci yoktur. Masaüstünde 1–50 m arasında 1 m aralıklarla yükseklik seçilir. Başlangıç ayarı Dünya’da 40 m’dir.

## Yükseklik ve hız {#model}

Zaman t saniye, uzunluk metre cinsindendir. g değerleri Dünya’da 9,81, Ay’da 1,62 ve Mars’ta 3,71 m/s²’dir.

Yukarı yön pozitiftir. H başlangıç yüksekliği, h yerden yükseklik, d ise düşülen yoldur. Denklemler ilk temas anı T’ye kadar geçerlidir.

```math
h=H-\tfrac12gt^2,\quad d=H-h
```

```math
v_y=-gt,\quad T=\sqrt{2H/g}
```

İşaretli düşey hızın birimi m/s’dir. Büyüklüğü sürattir. Son değer çarpmadan hemen önceki hareketi gösterir.

Tekli görünümde ilk temasta saat durur. Model temas öncesi hızı korur ve sekmeyi hesaplamaz. Yalnızca ilerleyerek yere ulaşınca temas bildirimi verilir. Zaman çubuğunu sona taşımak bildirim üretmez.

## Yarı sürede kontrol {#check}

Sürenin yarısında ne kadar yükseklik kalır? Dünya’da 40 m seçip **Sürenin yarısı** düğmesine basın. t = T/2 anında düşülen yol H/4 = 10 m’dir. Yaklaşık **1,428 s** sonra yükseklik **30,00 m** olur. Sürat arttığı için ikinci yarıda daha çok yol alınır.

Düşey hız **−14,01 m/s**, sürat ise **14,01 m/s** olur.

![Dünya’da yarı sürede iki grafik imleci de 1,428 s anını gösteriyor](/project/tr/free-fall.png)

## İki konumu karşılaştırın {#compare}

Dünya’daki top yere değdiğinde Ay’daki top kaç metre yüksekte olur? **Karşılaştır** düğmesine basın. **Dünya – Ay** çiftini ve 40 m yüksekliği seçin. **İlk temas** düğmesine basın. **2,856 s** sonunda Dünya’daki yükseklik sıfır, Ay’daki yükseklik **33,39 m** olur.

![Dünya’daki top yere değdiği anda Ay’daki top yerden 33,39 m yüksekte](/project/tr/comparison.png)

Toplar aynı anda bırakılır. İkinci top **7,027 s** sonunda yere ulaşana kadar deneyi sürdürün. Her eğri, ilgili top yere değdiğinde sona erer. Temastan sonra ekranda görülen sürat, temastan hemen önceki değerdir. Modelde top sekmez.

Yüksekliği sabit tutarak önce Dünya ile Mars’ı, sonra Mars ile Ay’ı karşılaştırın. İlk yere ulaşan topun bulunduğu yerde yer çekimi ivmesi g₁, diğerinde g₂ ise ilk temas anında diğer topun yüksekliği H(1 − g₂/g₁) olur.

İngilizce kaynaklar · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#free-fall-from-rest) · [Free fall](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/education/free-fall.md) · [Karşılaştırma](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src/data/README.md#two-location-comparison)
