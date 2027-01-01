# Eğik atış {#projectile}

Cisim en yüksek noktaya ulaştığında hızın hangi bileşeni sıfır olur?

## En yüksek noktada durun {#check}

Dünya’da 20 m/s ve 45° ayarlarını koruyun. **En yüksek nokta** düğmesine basın. **1,442 s** sonunda yükseklik **10,19 m**, düşey hız **0,000 m/s** olur. Cisim yatayda **14,14 m/s** hızla ilerlemeye devam eder.

![En yüksek noktada yükseklik grafiğinin eğimi sıfır olurken düşey hız grafiği sıfırdan geçiyor](/project/tr/projectile.png)

## İki açıyı karşılaştırın {#change}

İlk sürati ve yer çekimi ivmesini sabit tutun. Sizce cisim 30° ile mi yoksa 60° ile mi daha uzağa gider? İki atışta da menzil **35,31 m** olur. Açı büyüdüğünde cisim havada daha uzun süre kalır, ancak yatay hızı azalır. Çizimin ölçeği her atışta değiştiği için ölçümleri karşılaştırın.

## Model {#model}

Cisim başlangıç noktasından u süratiyle, yatayla θ açısı yapacak biçimde atılır. Sağa ve yukarı yönler pozitiftir. Yer çekimi ivmesi g sabittir. Hava direnci yoktur. Menzil R için atış ve iniş yükseklikleri eşittir.

```math
x=u t\cos\theta,\quad y=u t\sin\theta-\tfrac12gt^2
```

```math
v_y=u\sin\theta-gt,\quad R=\frac{u^2\sin(2\theta)}{g}
```

Konum m, süre s, hız m/s cinsindendir. Cisim yere döndüğünde deney sona erer.

[Model ve doğrulama (İngilizce)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/flight-and-spring.md)
