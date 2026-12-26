# Linux paketleri {#linux}

DEB ve RPM, 0.1.0 sürümünün yerel önizleme paketleridir. Derlemenin başarılı olması, belirli bir dağıtımda kurulum ve görüntüleme desteğini garanti etmez.

## Yerel paket oluşturma {#build}

[Yerel derleme gereksinimlerini](./development.md#native) karşılayın ve `apps/desktop` içinde `npm ci` çalıştırın. Aynı dizinde makineniz için **tek bir** komut seçin.

- `npm run build:deb` — DEB (amd64, arm64)
- `npm run build:rpm` — RPM (x86_64, aarch64)
- `npm run build:linux` — DEB + RPM

Paketler `src-tauri/target/release/bundle/` altında `deb/` veya `rpm/` dizinine yazılır. `CARGO_TARGET_DIR` ayarlıysa `src-tauri/target` yerine o dizin kullanılır. Kurmadan önce sağlama toplamlarını güvenilir bir kayıtla karşılaştırın.

## Kurulum ve güncelleme {#install}

`uname -m` çıktısını kontrol edin. `x86_64` için amd64 DEB veya x86_64 RPM, `aarch64` için arm64 DEB veya aarch64 RPM seçin. Fedora Asahi’de kurulumdan önce `getconf PAGESIZE` çıktısını ve ELF hizalamasını da kontrol edin.

Uygun dosyayı sistemin paket yöneticisiyle açın (Ubuntu’da APT, Fedora’da DNF). Onaylamadan önce bağımlılıkları gözden geçirin. Menüden **OpenFizika**’yı açın veya `/usr/bin/openfizika` çalıştırın. Güncelleme için yeni paketi elle kurun. Paket güncelleme deposu eklemez.

## Siyah veya boş pencere {#graphics}

Linux’ta pencere siyah kalırsa uygulamayı kapatın. Varsa başlatıcının uyumluluk seçeneğini kullanın veya kurulu uygulamayı şu komutla açın.

```sh
/usr/bin/openfizika --compatibility
```

**Yalnız bu kez** veya Escape sonraki açılışı değiştirmez. **Her zaman kullan** tercihi kaydeder. Grafik performansı düşebilir. Geri almak için komutu yineleyin, **Sistem ayarlarına dön**’ü seçin ve uygulamayı normal açın. WebKit çizim ayarları ortamdan geliyorsa bu soru gösterilmez.

İngilizce kaynaklar · [Linux](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/development/quality-gates.md#linux-package-checks) · [ADR-006](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/decisions/ADR-006-distribution-and-updates.md)
