---
title: "Kullanım kılavuzu"
description: "İlk kullanım, oynatma, sınıf kontrolleri ve Linux grafik ayarları."
section: guide
---

<script setup>
import table from '@shots/table.png'
import gallery from '@shots/gallery.png'
import drop from '@shots/free-fall.png'
import swing from '@shots/simple-pendulum.png'
</script>

## Deneyi aç

İlk açılışta dilini seç. **Tablo** grafik adlarını, **Galeri** daha büyük görselleri gösterir. Bir satıra ya da karta dokun. Deney duraklatılmış olarak açılır. Yerel depolama açıksa uygulama dilini ve görünümünü hatırlar.

<img :src="table" alt="İki deneyin ve grafiklerinin listelendiği tablo">

<details>

<summary>Galeri görünümü</summary>

<img :src="gallery" alt="Top ve sarkaç için galeri kartları">

</details>

Daha büyük düğmeler için **Tahta modu**’nu aç. Dil ve temayı üst çubuktan değiştir. **Ana menüye dön** deneyi sonlandırır. Deneyi yeniden açınca varsayılan ayarlar gelir.

## Duraklat, ölç, tekrarla

**Başlat**’a bas veya 0,1 s ilerle. Zaman çubuğu seçtiğin anda duraklatır. **Sıfırla** ayarlarını korur. Fiziksel bir girdiyi değiştirince saat sıfırlanır. Hızlı oynatırken de simülasyon süresini oku.

**Serbest düşüş.** Dünya’da 40 m için **Sürenin yarısı** düğmesine bas. Yükseklik 30 m’dir. İki imleç de aynı anı gösterir. Ay veya Mars’ı seçip tekrarla.

<img :src="drop" alt="Düşüş süresinin yarısında 30 m yükseklik">

**Basit sarkaç.** Dünya’da 1 m ve +30° seç. **İlk alt geçiş** ile 0,510 s’de en alt noktaya git. Ok teğetsel hızı, grafik işaretli açısal hızı gösterir. Dengeyi görmek için 0°’den bırak, sonra önceki açıyı geri getir.

<img :src="swing" alt="İlk alt geçişte negatif açısal hız">

Kitabı açınca deney duraklar. Tahmin et, deneye dön ve dene. Aynı etkinliği yeniden açıp açıklamayı göster. Rehberi kapatınca deney duraklatılmış kalır. Devam etmek için **Başlat**’a bas.

## Çevrimdışı kullanım ve Linux

Kurulu masaüstü uygulaması hesapları cihazda yapar ve çevrimdışı çalışır. Bu sitede örnekler arasındaki değerler yaklaşık hesaplanır. Linux DEB ve RPM paketleri yerel önizlemelerdir. Güncelleme elle yapılır. Derlemeden önce [teknik belgelere](./technical.md) bak.

Linux’ta pencere siyah kalırsa uygulamayı kapat. Varsa başlatıcının uyumluluk seçeneğini kullan veya kurulu uygulamayı şu komutla aç.

`/usr/bin/openfizika --compatibility`

**Yalnız bu kez** veya Escape sonraki açılışı değiştirmez. **Her zaman kullan** tercihi kaydeder. Grafik performansı düşebilir. Geri almak için komutu yinele, **Sistem ayarlarına dön**’ü seç ve normal aç. WebKit çizim ayarları ortamdan geliyorsa bu soru gösterilmez.
