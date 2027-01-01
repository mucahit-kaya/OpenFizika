# Linux paketleri {#linux}

Hazır bir DEB veya RPM kullanacaksanız [paketinizi seçin ve SHA-256 değerini doğrulayın](./install.md#linux).

## Kurulum ve güncelleme {#install}

Test edilen dağıtım ve işlemci mimarileri için sürüm notlarına bakın.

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

## Kaydırmada yavaşlama {#scrolling}

Bazı Linux sistemlerinde Deneyler veya Akademi ekranında kaydırma sırasında takılmalar olabilir. Bu durum, Ubuntu üzerinde X11 ve WebKitGTK 2.52.6 kullanan bir iMac’te uyumluluk modunda gözlendi. Sorun sürerse [bildiriminize](https://github.com/mucahit-kaya/OpenFizika/issues) ekran kartınızı, oturum türünü, WebKitGTK sürümünü ve kullandığınız giriş aygıtını ekleyin. Pencere boyutunun veya uyumluluk modunun etkisini de belirtin.

## Yerel paket oluşturma {#build}

[Yerel derleme gereksinimlerini](./development.md#native) karşılayın ve `apps/desktop` içinde `npm ci` çalıştırın. Aynı dizinde makineniz için **tek bir** komut seçin.

- `npm run build:deb` — DEB (amd64, arm64)
- `npm run build:rpm` — RPM (x86_64, aarch64)
- `npm run build:linux` — DEB + RPM

Paketler `src-tauri/target/release/bundle/` altında `deb/` veya `rpm/` dizinine yazılır. `CARGO_TARGET_DIR` ayarlıysa `src-tauri/target` yerine o dizin kullanılır. Fedora Asahi Remix için yerel derlemelerde `getconf PAGESIZE` çıktısını ve ELF segmentlerinin hizalamasını kontrol edin. Kurmadan önce sağlama toplamlarını güvenilir bir kayıtla karşılaştırın.

İngilizce kaynaklar · [Linux](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/development/quality-gates.md#linux-package-checks) · [ADR-006](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/decisions/ADR-006-distribution-and-updates.md)
