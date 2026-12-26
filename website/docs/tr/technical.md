---
title: "Teknik belgeler"
description: "Yerel derleme ve masaüstünden fizik çekirdeğine veri akışı."
section: guide
---

## Yerel geliştirme

Depo kökünden başlayın. Node 22.x (en az 22.12) ve npm kullanın. İlk komut grubu tarayıcı önizlemesini `http://127.0.0.1:5173` adresinde açar. Tauri’yi başlatmadan önce Ctrl+C ile durdurun.

```sh
cd apps/desktop
npm ci
npm run dev
```

Yerel uygulama için `apps/desktop` dizininde kalın. Linux’ta Rust ve Cargo 1.93.1 veya uyumlusu, C++20 derleyicisi, pkg-config, GTK 3 ve WebKitGTK 4.1 geliştirme dosyaları gerekir. Tauri, Vite’ı kendisi başlatır.

```sh
npm run tauri dev
```

## Ölçümün izlediği yol

Svelte, Tauri’ye tipli komut gönderir. Rust girdileri doğrular, tek etkin deneyin saatini ve istek sırasını yönetir. CXX, SI değerlerini C++20 modeline taşır. Svelte eski yanıtları eler ve aynı durumla sahneyi, ölçümleri ve iki imleci günceller.

Zaman seçimi duraklatılmış yeni bir işlem dizisi başlatır. Düşüş ilk temasta biter. Sarkacın 20 saniyelik grafik aralığı hareketi sınırlamaz. Tarayıcı, düşüş CSV’sini veya sarkacın çeyrek salınım örneklerini kullanır. Yerel hata olursa yeniden deneme sunulur.

## Doğrulama ve paketleme

Geliştirme sunucusunu durdurduktan sonra `apps/desktop` içinde arayüzü ve Rust köprüsünü sınayın.

```sh
npm run check
npm test
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

Depo kökünde CTest ve bağımsız Python kontrollerini çalıştırın. Python yalnızca çevrimdışı referanstır. İşaretli örnekleri aynı anda karşılaştırın. Tarayıcı için ayrı interpolasyon toleransları kullanılır.

```sh
cmake -S core -B build/core -DBUILD_TESTING=ON
cmake --build build/core
ctest --test-dir build/core --output-on-failure --no-tests=error
python3 validation/validate_free_fall.py build/core/drop_probe
python3 validation/validate_pendulum.py build/core/pendulum_probe
```

`apps/desktop` içinde `npm run build:deb`, `npm run build:rpm` ya da ikisi için `npm run build:linux` kullanın. Normal derleme paket üretmez. Kalite iş akışı çekme isteklerinde ve main güncellemelerinde çalışır. Linux iş akışı ilgili isteklerde veya elle başlatıldığında x86_64 ve ARM64 paketleri üretir. Kurulum ve görüntüleme cihazda sınanmalıdır.

## Katkı ve İngilizce kaynaklar

En küçük tekrar örneğini, birimleri, gözlenen değerleri ve test komutlarını ekleyin. Model değişikliklerinde varsayımları ve bağımsız toleransları belirtin. ADR-001–006 kabul edildi. ADR-007 öneri aşamasında. Aşağıdaki İngilizce bağlantılar masaüstü sürümüne aittir.

[Desktop](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src-tauri/src/main.rs) · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/core/README.md) · [Preview](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src/data/README.md) · [Python](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/validation/pendulum_reference.py) · [CI](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/development/quality-gates.md) · [ADRs](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/decisions/README.md) · [Contributing](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/CONTRIBUTING.md)
