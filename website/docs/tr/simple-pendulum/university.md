---
title: "Basit sarkaç · Üniversite"
description: "Periyot, başlangıç açısının işaretine bağlı mı?"
experiment: "simple-pendulum"
level: "university"
choices: ["Evet", "Hayır"]
correct: 1
---

<div class="workshop">

<section class="plan">

## Periyot, başlangıç açısının işaretine bağlı mı?

Sabit bir noktaya bağlı kütlesiz ve esnemez ipin ucundaki noktasal kütleyi ele alalım. Sönüm ve dış zorlama yok. Açı, aşağı yönlü düşeyden sağa doğru pozitiftir.

<Prediction />

## Dene

Dünya’da 1 m için +60° ve −60° değerlerini dene. Periyodu ve ilk alt geçişteki açısal hızı karşılaştır.

</section>

<Lab />

<section class="reading">

## Gözlemle ve açıkla

İki açısal hız eğrisini karşılaştır. Enerjiden hızın yönünü tek başına bulabilir misin?

<details>
<summary>Açıklamayı göster</summary>

θ radyan cinsindendir. Sinüs tek fonksiyondur. Başlangıç açısının işaretini ters çevirmek hareketi aynalar. Her iki durumda da T ≈ 2,153 s, ilk alt geçişte açısal hızlar ise sırasıyla −3,1321 ve +3,1321 rad/s olur.

Teğetsel ivmeyi L’ye böl. Hareket denklemini ω = dθ/dt ile çarpıp durgun bırakma açısı a’dan itibaren integre et. Enerji yalnızca büyüklüğü verir. İlk geçişte yönü başlangıçtaki ivme belirler. Sönüm varsa bu enerji eşitliği geçersizdir.

```math
\ddot\theta=-\frac{g}{L}\sin\theta
```

```math
\omega^2=\frac{2g}{L}(\cos\theta-\cos a)
```

```math
\omega_1=-2\sqrt{g/L}\sin(a/2)
```

</details>

## Bir de bunu dene

a = 0 için denklemi incele. Saat ilerlerken niçin ölçülebilir bir periyot veya ilk geçiş yok?

</section>

</div>
