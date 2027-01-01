# Eğik düzlem {#ramp}

Blok toplam sürenin ilk yarısında ne kadar yol alır?

## Ölçek çizgilerini izleyin {#check}

Rampa uzunluğunu 8 m, eğim açısını 30°, sürtünme katsayısını sıfır olarak ayarlayın. İvme **4,905 m/s²** olur. **Sürenin yarısı** düğmesine basın. Blok **0,903 s** içinde **2,000 m** yol alır. İki uzun çizgi arasındaki uzaklık 1 m’dir.

![Sekiz metrelik rampada bloğun göstergesi iki metre çizgisinde](/project/tr/ramp.png)

## Kayma sınırını bulun {#change}

Uzunluğu ve açıyı sabit tutun. Sürtünme katsayısını 0,5’ten 0,6’ya çıkarın. Blok hâlâ kayıyor mu? Katsayı 0,6 olduğunda statik sürtünme bloğu dört saniyelik gözlem boyunca dengede tutar. Blok rampanın sonuna ulaşmaz.

## Model {#model}

Blok Dünya’da ilk hız verilmeden bırakılır. L rampa uzunluğunu, s rampa boyunca aşağı yönde alınan yolu metre cinsinden gösterir. Statik ve kinetik sürtünme katsayıları eşit kabul edilir. sin θ ≤ μ cos θ ise blok durur. Aşağıdaki denklemler yalnızca blok kayıyorsa geçerlidir.

```math
a=g(\sin\theta-\mu\cos\theta)
```

```math
s=\tfrac12 at^2,\quad v=at,\quad T=\sqrt{2L/a}
```

Burada g = 9,81 m/s² ve T rampanın sonuna ulaşma süresidir. Alınan yol sürenin karesiyle orantılı olduğu için sürenin yarısında yolun dörtte biri alınır.

[Model ve doğrulama (İngilizce)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/ramp-and-circle.md)
