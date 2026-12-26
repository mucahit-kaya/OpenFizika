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

Uyumluluk modu WebKit’in DMA-BUF görüntüleyicisini devre dışı bırakır. Bu, grafik performansını düşürebilir. Modu tek oturumda kullanmak için dil seçiminden sonra **Yalnız bu kez** düğmesine basın, Escape tuşunu kullanın veya iletişim kutusunu kapatın.

**Her zaman kullan** seçeneği tercihinizi `$XDG_CONFIG_HOME/io.github.mucahit-kaya.openfizika/graphics.json` dosyasına kaydeder. `XDG_CONFIG_HOME` tanımsızsa, boşsa veya göreli bir yolsa OpenFizika bunun yerine `$HOME/.config` dizinini kullanır. Tercihi silmek için `/usr/bin/openfizika --compatibility` komutunu yeniden çalıştırın ve **Sistem ayarlarına dön** düğmesine basın. Değişiklik bir sonraki normal açılışta geçerli olur.

Aşağıdaki WebKit değişkenlerinden biri ortamda zaten tanımlıysa OpenFizika o ayarı kullanır, soru sormaz ve kayıtlı tercihinizi değiştirmez. Tek seferlik bir deneme için uygulamayı kapatın ve iki değişkenin de tanımlı olmadığı bir terminal kullanın. Bu ayarları birlikte kullanmayın. İkisini de yalnızca tek bir çalıştırma için tanımlayın, sistem genelinde etkinleştirmeyin.

```sh
WEBKIT_DISABLE_DMABUF_RENDERER=1 /usr/bin/openfizika
```

Pencere hâlâ boşsa uygulamayı kapatın. Son çare olarak ayrı bir denemede şu komutu çalıştırın.

```sh
WEBKIT_DISABLE_COMPOSITING_MODE=1 /usr/bin/openfizika
```

İngilizce kaynaklar · [Linux](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/development/quality-gates.md#linux-package-checks) · [ADR-006](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/decisions/ADR-006-distribution-and-updates.md)
