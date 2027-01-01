# Yaylı sarkaç {#spring}

Cisim denge konumundan geçerken bir an için durur mu?

## İlk denge geçişini inceleyin {#check}

Kütleyi 1 kg, yay sabitini 10 N/m, genliği 0,20 m olarak ayarlayın. **İlk denge geçişi** düğmesine basın. **0,497 s** sonunda uzanım **0,000 m**, hız **−0,632 m/s** olur. Cisim sola doğru hareket ederken sürati en büyük değerine ulaşır.

![Cisim denge konumundan geçerken hız grafiği ilk kez en küçük değerine ulaşıyor](/project/tr/spring.png)

## Genliği iki katına çıkarın {#change}

Genlik 0,40 m olduğunda periyot nasıl değişir? Aynı kütle ve yayla periyot **1,987 s** olarak kalır. En büyük sürat iki katına çıkar. Denge konumunda yayın uyguladığı kuvvet sıfırdır ve kinetik enerji en büyük değerindedir.

## Model {#model}

Cisim yatay bir yüzeyde +A konumundan ilk hız verilmeden bırakılır. Sağ yön pozitiftir. İdeal yay Hooke yasasına uyar. Sürtünme, sönüm ve dışarıdan uygulanan periyodik bir kuvvet yoktur.

```math
T=2\pi\sqrt{m/k},\quad \omega=2\pi/T
```

```math
x=A\cos(\omega t),\quad v_x=-A\omega\sin(\omega t)
```

Kütle kilogram, yay sabiti N/m, uzanım metre ve periyot saniye cinsindendir. Oynatma on tam salınımdan sonra durur. İdeal sistem salınmayı sürdürür.

[Model ve doğrulama (İngilizce)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/flight-and-spring.md)
