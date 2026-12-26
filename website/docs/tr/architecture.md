# Mimari {#architecture}

**Svelte → Tauri / Rust → CXX → C++20**

## Yerel masaüstü uygulaması {#native}

Svelte, Tauri’ye tipli komut gönderir. Rust girdileri doğrular, tek etkin deneyin saatini ve istek sırasını yönetir. CXX, SI değerlerini C++20 modeline taşır. Svelte eski yanıtları eler ve aynı durumla sahneyi, ölçümleri ve iki imleci günceller.

Rust tek bir etkin oturum tutar. Her açılış yeni bir deney kimliği alır. Zaman seçimi veya sıfırlama yeni bir nesli duraklatılmış olarak başlatır. Kimlik, nesil ve sıra numarası eski yanıtların güncel ölçümlerin yerini almasını önler.

CXX, birimleri açıkça belirtilmiş değerleri aktarır. C++ sarkaç modeli ayarlar değişene kadar korunur. Grafiklerin 20 saniyelik penceresi kayarken süre sıfırlanmaz. Yerel bir hata oluşursa uygulama önizlemeye geçmeden yeniden deneme olanağı sunar.

## Tarayıcı önizlemesi {#preview}

Önizleme etiketli tarayıcı sürümü Dünya’daki 40 m düşüş tablosunu ölçekler ve ara değerleri hesaplar. Sarkaç için ayrı çeyrek salınım örnekleri ve simetri kullanılır. Ara değerler yaklaşıktır. Python, referans verilerini çevrimdışı doğrular. İki sürüm de çalışırken Python gerektirmez.

## Statik belgeler {#docs}

VitePress bu belgeleri Markdown kaynaklarından üretir. Denklemler, ekran görüntüleri ve yerel arama masaüstü uygulamasından bağımsızdır. Önizleme tabloları yüklenmez.

İngilizce kaynaklar · [ADR-002](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/decisions/ADR-002-desktop-architecture.md) · [CXX](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src-tauri/src/bridge.rs) · [Preview](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src/data/README.md)
