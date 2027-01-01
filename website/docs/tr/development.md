# Geliştirme ve doğrulama {#development}

## Tarayıcı önizlemesi {#preview}

Depo kökünden başlayın. Node 22.x (en az 22.12) ve npm kullanın. Bu komutlar tarayıcı önizlemesini `http://127.0.0.1:5173` adresinde açar. Tauri’yi başlatmadan önce Ctrl+C ile durdurun.

```sh
cd apps/desktop
npm ci
npm run dev
```

## Yerel uygulama {#native}

Yerel uygulama için `apps/desktop` dizininde kalın. Linux’ta Rust ve Cargo 1.93.1 veya uyumlusu, C++20 derleyicisi, pkg-config, GTK 3 ve WebKitGTK 4.1 geliştirme dosyaları gerekir. Tauri, Vite’ı kendisi başlatır.

Platformunuz için [Tauri gereksinimlerine (İngilizce)](https://v2.tauri.app/start/prerequisites/) bakın. `apps/desktop` içinde geliştirme için ilk komutu, kurulum paketi olmadan derlemek için ikinci komutu çalıştırın.

```sh
npm run tauri dev
npm run tauri -- build --no-bundle
```

## Arayüz ve köprü {#tests}

Geliştirme sunucusunu durdurduktan sonra `apps/desktop` içinde arayüzü ve Rust köprüsünü sınayın.

```sh
npm run check
npm test
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

## Fizik doğrulaması {#validation}

Depo kökünde CTest ve bağımsız Python kontrollerini çalıştırın. Python yalnızca çevrimdışı referanstır. İşaretli örnekleri aynı anda karşılaştırın. Tarayıcı için ayrı interpolasyon toleransları kullanılır.

CMake 3.20 veya üzeri, C++20 derleyicisi ve `.venv` içinde Python 3.10 veya üzeri kullanın. Genel kontrol depo kurallarını, CTest modelleri sınar. Python doğrulayıcıları hareket örneklerini, ilk teması, periyodu ve fazı bağımsız hesaplarla karşılaştırır.

```sh
.venv/bin/python tools/quality_gate.py
cmake -S core -B build/core -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=ON
cmake --build build/core --parallel 2
ctest --test-dir build/core --output-on-failure --no-tests=error
.venv/bin/python -m unittest discover -s validation -p 'test_*.py' -v
.venv/bin/python validation/validate_free_fall.py build/core/drop_probe --desktop-csv apps/desktop/src/data/earth-40m.csv
.venv/bin/python validation/validate_pendulum.py build/core/pendulum_probe
.venv/bin/python validation/validate_motion.py build/core/motion_probe
```

## Sürekli entegrasyon {#ci}

Kalite denetimleri çekme isteklerinde ve main dalına gönderimlerde çalışır. Kapsama giren ve incelemeye hazır isteklerde zorunlu kontroller geçince Linux, Windows ve macOS paketleri oluşturulur. Bu çıktılar geçicidir. Ayrı bir iş akışı doğrulanmış paketlerden sürüm taslağını hazırlar. Proje sorumlusu sürümü elle yayımlar.

İngilizce kaynaklar · [CTest](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#verification) · [CI](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/development/quality-gates.md) · [GitHub Actions](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/.github/workflows/quality.yml)
