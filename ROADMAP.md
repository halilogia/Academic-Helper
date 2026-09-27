# 🗺️ Roadmap - Academic Helper

Bu dosya **yalnızca henüz yapılmamış işleri** listeler. Tamamlanan maddeler [CHANGELOG.md](CHANGELOG.md) içine taşınır ve buradan silinir.

Durum: `main` — 1.0.0 yayınlandı, aşağıdaki maddeler açık.

## 🎯 Yakın Dönem Hedefleri (v1.1.0)

### Kaynakça
- [ ] **IEEE Kaynakça Stili:** Mevcut `CitationStyle`/`CITATION_STYLES` yapısına üçüncü bir biçimleyici olarak eklenmesi. (MLA 9 ve Chicago 17 tamamlandı, IEEE kaldı.)
- [ ] **`.bib` / `.ris` İçe Aktarma:** Dışa aktarma hazır; dosyadan çoklu kayıt okunup tabloya alınması ve toplu dışa aktarma (Mendeley, Zotero, JabRef).

### İçerik
- [ ] **Özelleştirilebilir Üniversite Şablonları:** ODTÜ, İTÜ, Boğaziçi, Marmara vb. için hazır enstitü/fakülte kapak taslakları; üniversite seçimi başlık satırlarını otomatik doldursun.

### Kalite
- [ ] **CI:** GitHub Actions iş akışı — `npm ci && npm run test:all` (typecheck + lint + Vitest + Playwright). `playwright.config.ts` CI için yapılandırılmış durumda ancak henüz bir iş akışı dosyası yok.
- [ ] **oklch regresyon koruması:** Tailwind paleti `src/index.css` içinde hex'e sabitlendi; yeni bir renk tonu eklenirse PDF üretimi tekrar sessizce bozulur. Derleme çıktısında `oklch(` bulunmadığını doğrulayan bir test eklenmeli.
- [ ] **A4 yükseklik tutarlılığı:** Kapak kutusu `h-[296mm]`, jsPDF sayfası 297 mm. Fark html2pdf tarafından ~%0.3 ölçekleme ile emiliyor; kapak `297mm` yapılıp e2e beklentileri güncellenmeli.

## 🚀 Orta Dönem Hedefleri (v1.2.0)

- [ ] **Çoklu Sayfa Desteği:** İçindekiler tablosu ve özet (abstract) şablon sayfası oluşturucu.
- [ ] **Bulut Kayıt & Senkronizasyon:** Şablonların cihazlar arası senkronize edilmesi (isteğe bağlı hesap; şu an tüm veri LocalStorage'da).
- [ ] **LaTeX Export:** Hazırlanan kapak ve kaynakçanın hazır LaTeX kodu olarak kopyalanabilmesi.

## 🌟 Uzun Dönem Hedefleri (v2.0.0)

- [ ] **Akademik Rapor Düzenleyici:** Zengin metin editörü ve akademik stil denetleyicisi.
- [ ] **Akıllı Referans Tarayıcı:** PDF yükleyerek içindeki kaynakçayı otomatik çıkaran AI destekli ayrıştırıcı.
