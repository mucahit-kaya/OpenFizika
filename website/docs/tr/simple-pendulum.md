# Basit sarkaç {#simple-pendulum}

Başlangıç ayarı Dünya’da 1,00 m ve +30°’dir. İp uzunluğunu 0,25–2,00 m arasında 0,05 m aralıklarla, bırakma açısını −60° ile +60° arasında 1° aralıklarla seçin. Yerçekimi ivmesi [üç gök cisminin](./free-fall.md#model) her birinde sabittir.

## Doğrusal olmayan hareket {#model}

L uzunluğunda, gergin ve kütlesiz bir ipin ucundaki noktasal cisim a açısında durgun başlar. θ aşağı yönlü düşeyden sağa doğru pozitif ölçülür. Birimi radyandır. Sönüm ve dış zorlama yoktur. Noktalar zamana göre türevi gösterir.

Askı noktası sabittir. İp esnemez. Zaman saniye, uzunluk L metre, yerçekimi ivmesinin büyüklüğü g ise m/s² cinsindendir. Ekrandaki açı derece ile gösterilir. Grafikte işaretli açısal hız ω, rad/s cinsinden gösterilir. Ok ise yay üzerindeki teğetsel hızı gösterir.

```math
\ddot\theta=-\frac{g}{L}\sin\theta,\quad \omega=\dot\theta
```

Periyot T, karşı uca gidip başlangıçtaki uca dönme süresidir. Sıfırdan farklı bir a açısında durgun hâlde bırakılan sarkaç en alt noktadan ilk kez T/4 anında geçer.

```math
t_1=T/4,\quad\omega_1=-2\sqrt{g/L}\sin(a/2)
```

## İlk alt geçişi kontrol etme {#check}

Varsayılan ayarlarda **İlk alt geçiş** düğmesine basın. Periyot yaklaşık 2,041 s, ekrandaki süre **0,510 s** olur. Açı sıfırdan geçerken açısal hız **−1,6213 rad/s**’dir. Cisim sola gider. −30°’den bırakıldığında yön tersine döner, T değişmez.

![Dünya’da sola doğru ilk geçişte negatif açısal hız](/project/tr/simple-pendulum.png)

## Küçük açılar ve denge {#limits}

Yalnızca küçük salınımlarda sin θ yerine θ kullanabiliriz. 0°’den bırakılan cisim dengede kalır ve ölçülebilir bir periyot yoktur.

```math
T\approx 2\pi\sqrt{L/g}
```

60°’de bu yaklaşım T’yi olduğundan küçük verir. 0°’den bırakıldığında saat ilerlese de alt geçiş olmaz ve düğme devre dışı kalır.

İngilizce kaynaklar · [Simple pendulum](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/simple-pendulum.md) · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#simple-pendulum)
