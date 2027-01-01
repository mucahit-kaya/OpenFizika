# Düzgün çembersel hareket {#circle}

Sürati değişmeyen bir cismin ivmesi nasıl sıfırdan farklı olabilir?

## Çeyrek turda durun {#check}

Yarıçapı 2 m, periyodu 4 s olarak ayarlayın. **Saat yönünün tersi** seçeneğini işaretleyin ve **Çeyrek tur** düğmesine basın. **1,000 s** sonunda x konumu **0,000 m**, y konumu **2,000 m** olur. Sürat **3,142 m/s**, merkezcil ivmenin büyüklüğü **4,935 m/s²** olur.

![Çemberin en üst noktasında hız sola, ivme merkeze doğru yöneliyor](/project/tr/circle.png)

## Dönüş yönünü değiştirin {#change}

**Saat yönü** seçeneğini işaretleyip yeniden **Çeyrek tur** düğmesine basın. Bu kez y konumu **−2,000 m** olur. Sürat değişmez. Peki periyodu yarıya indirirseniz ne olur? Yarıçap sabitken sürat iki katına, merkezcil ivmenin büyüklüğü dört katına çıkar.

## Model {#model}

Çembere yukarıdan bakıyoruz. Cisim (R, 0) konumundan başlar. Sağa ve yukarı yönler pozitiftir. Saat yönünün tersine dönüşte açısal hız pozitiftir. Hız çembere teğettir. İvme merkeze yönelir.

```math
\omega=\pm\frac{2\pi}{T},\quad (x,y)=R(\cos\omega t,\sin\omega t)
```

```math
v=R|\omega|,\quad a_\mathrm{c}=v^2/R
```

Yarıçap R metre, periyot T saniye, açısal hız ω rad/s cinsindendir. İki okun ölçekleri farklıdır. Oynatma iki tur sonunda durur.

[Model ve doğrulama (İngilizce)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/ramp-and-circle.md)
