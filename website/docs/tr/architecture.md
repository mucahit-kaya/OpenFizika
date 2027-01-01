# Mimari {#architecture}

**Svelte → Tauri / Rust → CXX → C++20**

## Yerel masaüstü uygulaması {#native}

Svelte, Tauri’ye tipli komut gönderir. Rust girdileri doğrular, tek etkin deneyin saatini ve istek sırasını yönetir. CXX, SI değerlerini C++20 modeline taşır. Svelte eski yanıtları eler ve aynı durumla sahneyi, ölçümleri ve iki imleci günceller.

Rust tek bir etkin oturum tutar. Her açılış yeni bir deney kimliği alır. Zaman seçimi veya sıfırlama yeni bir nesli duraklatılmış olarak başlatır. Kimlik, nesil ve sıra numarası eski yanıtların güncel ölçümlerin yerini almasını önler.

CXX, birimleri açıkça belirtilmiş değerleri aktarır. C++ sarkaç modeli ayarlar değişene kadar korunur. Grafiklerin 20 saniyelik penceresi kayarken süre sıfırlanmaz. Yerel bir hata oluşursa uygulama önizlemeye geçmeden yeniden deneme olanağı sunar.

Serbest düşüşte [karşılaştırma görünümü](./free-fall.md#compare) iki top için tek saat kullanır. Oturumu daha uzun süren düşüş yönetir. Diğer topun ara değerleri en fazla 0,01 s aralıklarla alınan ve doğrulanan C++ örneklerinden hesaplanır. Her eğri kendi temas anında biter. Masaüstü sürümünde dört yeni deney için analitik çözümler kullanılır.

## Tarayıcı önizlemesi {#preview}

Önizleme etiketli tarayıcı sürümü Dünya’daki 40 m düşüş tablosunu ölçekler ve ara değerleri hesaplar. Sarkaç için ayrı çeyrek salınım örnekleri ve simetri kullanılır. Ara değerler yaklaşıktır. Python, referans verilerini çevrimdışı doğrular. İki sürüm de çalışırken Python gerektirmez.

Tarayıcı diğer dört deney için normalleştirilmiş referans eğrilerini ölçekler ve örneklerden ara değerleri hesaplar. [Akademi](./academy.md) uygulamanın içindedir. Aynı oturumda bölümler arasında geçiş yaptığınızda dersin ayarları ve süresi geri yüklenebilir. Derse döndüğünüzde deney duraklatılmış olarak açılır.

## Statik belgeler {#docs}

VitePress bu belgeleri Markdown kaynaklarından üretir. Denklemler, ekran görüntüleri ve yerel arama masaüstü uygulamasından bağımsızdır. Önizleme tabloları yüklenmez.

İngilizce kaynaklar · [ADR-002](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/decisions/ADR-002-desktop-architecture.md) · [CXX](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src-tauri/src/bridge.rs) · [Preview](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src/data/README.md)
