# OpenFizika kurulumu {#install}

Bu kılavuz v0.2.0 sürümünü anlatır. İndirmeden önce sürüm sayfasındaki numarayı kontrol edin. v0.2.0’da kurulu sürümü **Ayarlar → Hakkında** bölümünde görebilirsiniz.

[GitHub Releases](https://github.com/mucahit-kaya/OpenFizika/releases) sayfasında sürüm notlarından test edilen sistemleri ve bilinen sorunları kontrol edin. **Assets** altında **bir kurulum dosyası** ve sonuna `.sha256` eklenmiş aynı adlı dosyayı indirin. **Source code** arşivleri geliştiriciler içindir.

Sisteminize uygun paket listede yoksa uyumlu bir sürüm yayımlanana kadar bekleyin.

## Paket seçimi {#choose}

Dosya adının sonuna bakın. Örneğin 64 bit Intel işlemcili bir Ubuntu bilgisayar için `_amd64.deb` ve `_amd64.deb.sha256` ile biten iki dosyayı seçin.

| Sistem | Dosya adının sonu |
| --- | --- |
| Windows · 64 bit Intel veya AMD | `_x64-setup.exe` |
| Windows · ARM64 | `_arm64-setup.exe` |
| macOS · Apple Silicon veya Intel | `_universal.dmg` |
| Debian veya Ubuntu · x86_64 | `_amd64.deb` |
| Debian veya Ubuntu · aarch64 | `_arm64.deb` |
| Fedora · x86_64 | `.x86_64.rpm` |
| Fedora Asahi Remix dâhil ARM64 tabanlı Fedora | `.aarch64.rpm` |

## İndirmeyi doğrulama {#verify}

İki dosyayı adlarını değiştirmeden boş bir klasöre kaydedin. Bu klasörde bir terminal açın. Aşağıdaki [Windows](#windows), [macOS](#macos) veya [Linux](#linux) bölümünde verilen komutu çalıştırın.

**Yalnızca `OK` sonucunu görürseniz devam edin.** Hata veya uyuşmazlık durumunda kurulumu durdurun ve iki dosyayı da aynı sürümden yeniden indirin. SHA-256 sağlama toplamının eşleşmesi dosyanın yayımlanan özetle uyumlu olduğunu gösterir. Yayıncının kimliğini doğrulamaz.

## Windows {#windows}

İşlemci mimarisini **Ayarlar → Sistem → Hakkında → Sistem türü** alanından kontrol edin. Aşağıdaki kodun tamamını PowerShell’e yapıştırın.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $files = @(Get-ChildItem -File -Filter 'OpenFizika_*-setup.exe')
    if ($files.Count -ne 1) { throw 'Expected one installer' }
    $file = $files[0].FullName
    $sum = Get-Content -LiteralPath "$file.sha256" -Raw
    $hash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
    if ($hash -ne ($sum -split '\s+')[0]) { throw 'SHA-256 mismatch' }
    'OK'
}
```

Doğruladığınız `.exe` dosyasını açıp yönergeleri izleyin. Uygulama kendi kullanıcı hesabınıza kurulur. WebView2 eksikse indirmek için internet bağlantısı gerekebilir. Kurulum dosyası imzasızdır. SmartScreen veya okulun güvenlik ilkeleri kurulumu engellerse BT sorumlusuna başvurun.

## macOS {#macos}

Her iki işlemci ailesi için de aynı Universal disk görüntüsünü kullanın. Terminal’de şu komutu çalıştırın.

```sh
shasum -a 256 -c OpenFizika*.dmg.sha256
```

Doğruladığınız `.dmg` dosyasını açın. OpenFizika’yı **Uygulamalar** klasörüne sürükleyip oradan başlatın. Uygulamanın ad hoc imzası vardır. Apple’ın uygulama doğrulama (notarization) sürecinden geçmemiştir.

macOS geliştiriciyi doğrulayamıyorsa [Apple’ın açıklamasını](https://support.apple.com/tr-tr/102445) okuyun. Yalnızca kaynağa güveniyorsanız ve cihazın güvenlik ilkeleri izin veriyorsa ilk açma denemesinden sonra **Sistem Ayarları → Gizlilik ve Güvenlik → Yine de Aç** seçeneğini OpenFizika için kullanın. Zararlı yazılım veya hasarlı uygulama uyarısı alırsanız işlemi durdurun.

## Linux {#linux}

İşlemci mimarisini öğrenmek için `uname -m` komutunu çalıştırın. Debian veya Ubuntu için DEB, Fedora için RPM seçin. Fedora Asahi Remix’te `.aarch64.rpm` ile biten dosyayı kullanın.

```sh
sha256sum --check OpenFizika*.sha256
```

Doğruladığınız dosyayı sistemin paket yöneticisiyle açıp bağımlılıkları gözden geçirin. Ayrıntılar için [kurulum ve güncelleme rehberine](./linux.md#install) bakın. Pencere siyah kalırsa OpenFizika’yı kapatıp [uyumluluk modunu](./linux.md#graphics) deneyin.
