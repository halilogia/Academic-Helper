# Academic Helper: Assignment Cover & Bibliography Generator

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-success?style=flat-square&logo=github)](https://halilogia.github.io/Academic-Helper/)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=flat-square)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](package.json)
[![Vite](https://img.shields.io/badge/Vite-TypeScript-646CFF?style=flat-square&logo=vite&logoColor=white)](package.json)

Academic Helper, akademik standartlara (16-14-12 punto hiyerarşisi, Times New Roman fontu vb.) tam uyumlu ödev kapakları ve APA 7, MLA 9, Chicago 17, IEEE, Harvard, Turabian ve GB/T 7714 formatında kaynakçalar oluşturmanıza olanak tanıyan pratik bir web araç setidir.

Arşivdeki eski monolitik yapısından modern **Vite + React 19 + TypeScript** mimarisine taşınmış, çok dilli destek ve gelişmiş özelliklerle güncellenmiştir.

🌟 Özellikler

- **Canlı Önizleme:** Sol panelden (mobilde üst panel) bilgileri girdiğiniz anda, sağ tarafta A4 kağıdı üzerindeki görünümü anlık olarak görebilirsiniz.
- **PDF Olarak İndir:** Hazırladığınız kapağı tek butonla, kayma veya bozulma olmadan PDF formatında indirebilirsiniz.
- **Akademik Format:** Başlıklar 16 punto, Ödev Konusu 14 punto, Öğrenci/Danışman bilgileri 12 punto olacak şekilde evrensel akademik yazım kılavuzlarına göre ayarlanmıştır.
- **Hızlı Kaynakça Oluşturucu (APA 7 / MLA 9 / Chicago 17 / IEEE / Harvard / Turabian / GB-T 7714):** DOI veya ISBN numarası girerek makale ve kitap kaynakçalarınızı saniyeler içinde seçtiğiniz akademik stilde oluşturabilirsiniz. IEEE ve GB/T 7714 numaralı listelerdir: kaynaklar `[1]`, `[2]` … şeklinde numaralandırılır.
- **Kaynakça İçe/Dışa Aktarma:** Zotero, Mendeley veya JabRef'ten aldığınız `.bib` / `.ris` dosyasını yükleyip tüm kayıtları seçtiğiniz stilde listeleyebilir, tek kaydı kopyalamak için seçebilir ve tüm kütüphaneyi tek dosya olarak `.bib` / `.ris` olarak indirebilirsiniz.
- **Üniversite Şablonları:** ODTÜ, Hacettepe, Gazi, İTÜ, Boğaziçi, Marmara, İstanbul ve Ege için hazır üniversite adı ve şehir şablonları.
- **Çoklu Sayfa Desteği:** Kapak sayfasına ek olarak isteğe bağlı **Özet** ve **İçindekiler** sayfaları ekleyin; PDF her sayfa için ayrı bir A4 yaprağına yerleşir.
- **LaTeX Dışa Aktarma:** Hazırlanan belgenin tamamını (kapak + özet + içindekiler + kaynakça) derlenebilir bir `.tex` dosyası olarak indirin veya panoya kopyalayın. Kaynakça `.tex` içine gömülü ya da `references.bib` olarak ayrı dosyaya yazılabilir; metin içine `[@anahtar]` yazarak `\cite{...}` üretin, anahtarlar panelde listelenir.
- **Zengin Metin Özeti:** Özet sayfası kalın/italik/altı çizili, madde listeleri, başlıklar ve üst-alt simge destekleyen bir düzenleyici ile yazılır; biçimlendirme basılı sayfada, LaTeX çıktısında ve paylaşım linkinde korunur.
- **Akademik Stil Denetleyicisi:** Çift boşluk, noktalama öncesi boşluk, tekrarlanan kelime, düz tırnak, tire-yerine-çizgi gibi mekanik hataları bulur ve tek tıkla düzeltir; uzun cümleyi yalnızca bildirir.
- **Akıllı Referans Tarayıcı:** PDF yükleyin veya kaynakçayı yapıştırın; APA, MLA, Chicago, Turabian, IEEE, Harvard ve GB/T 7714 kalıpları tanınır ve kayıtlar doğrudan kütüphaneye eklenir. Her şey tarayıcıda çalışır.
- **CSL / BibLaTeX Alanları:** `date`, `eventdate`, `urldate`, `langid` ve `shorttitle` alanları içe aktarımda korunur ve dışa aktarımda geri yazılır.
- **Arayüz ve Belge Dili Ayrı:** Arayüz dili ile kapak/`.tex` dosyasının dili bağımsızdır; belge dili sıfırlamadaki varsayılan değerleri ve LaTeX `babel` paketini belirler. Kalıcıdır ve kurulum anlık görüntüsünde taşınır.
- **Klavye ve Ekran Okuyucu Desteği:** Sıfırlama penceresi odak hapsi ve `Escape` ile kapanır, dosya seçiciler klavyeyle erişilebilir, durum mesajları canlı bölge olarak okunur, kaynakça listesi ok tuşlarıyla gezilir.
- **Hesapsız Senkronizasyon:** Kurulumu `.ahelper.json` dosyası olarak dışa aktarın, başka bir cihazda geri yükleyin veya tamamını linkin içinde taşıyan bir paylaşım linki kopyalayın. Sunucu yok, veri sadece sizin gönderdiğiniz yere gider.
- **Şablon Yönetimi:** Sık kullandığınız kapak bilgilerini şablon olarak kaydedebilir ve daha sonra tek tıkla tekrar yükleyebilirsiniz.
- **Çok Dilli Destek:** Arayüz dili (`academicHelperLang`) ile belge dili (`academicHelperContentLang`) birbirinden bağımsızdır; ikisi de Türkçe ve İngilizce destekler.
- **Font Garantisi:** Sistem öncelikli olarak bilgisayarınızdaki "Times New Roman" fontunu kullanır. Bulunamazsa Google Fonts üzerinden alternatifleri yükleyerek çıktının her zaman doğru görünmesini sağlar.
- **Logo Yönetimi:** Varsayılan üniversite logosu ile açılır. İsterseniz kendi logonuzu yükleyebilir veya logoyu kaldırabilirsiniz.

🚀 Nasıl Kullanılır?

### Geliştirme Ortamı
1. Projeyi klonlayın.
2. `npm install` ile bağımlılıkları yükleyin.
3. `npm run dev` komutu ile yerel sunucuyu başlatın.

### Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır. |
| `npm run build` | Üretim derlemesi üretir. |
| `npm run typecheck` | `tsc --noEmit` ile tip denetimi yapar. |
| `npm run lint` | ESLint denetimi yapar. |
| `npm test` | Vitest birim testlerini çalıştırır (kaynakça biçimlendirme + dışa aktarma). |
| `npm run test:coverage` | Birim testlerini kapsam raporuyla çalıştırır. |
| `npm run test:e2e` | Playwright testlerini çalıştırır; A4 sayfa geometrisini, görsel karşılaştırmayı, üretilen PDF'in sayfa sayısını, kaynakça içe aktarma akışını ve LaTeX/senkronizasyon panelini doğrular. İlk çalıştırmada `npx playwright install chromium` gerekir. |
| `npm run test:all` | typecheck + lint + birim testler + e2e testleri (CI ile aynı kapı). |

Görsel test taban görseli `e2e/pdf-layout.spec.ts-snapshots/` altında tutulur (yalnızca Windows); kasıtlı bir tasarım değişikliğinden sonra `npx playwright test --update-snapshots` ile yenilenir.

### Yayınlama
1. `npm run build` komutu ile projenizi derleyin.
2. `dist` klasörü içindeki dosyaları herhangi bir web sunucusuna (Netlify, Vercel, GitHub Pages vb.) yükleyin.

🛠️ Teknik Detaylar

Bu proje, modern web teknolojileri kullanılarak performanslı ve modüler bir yapıda geliştirilmiştir.

- **Framework:** React 19 & TypeScript
- **Derleyici:** Vite
- **Stil/Tasarım:** Tailwind CSS v4
- **PDF Motoru:** html2pdf.js
- **Yazı Tipleri:** Google Fonts (Times New Roman hiyerarşisi)
- **Test:** Vitest (birim) + Playwright (görsel/e2e) + `tsc --noEmit` (tip)
- **CI:** GitHub Actions — her push/PR'da `npm ci` + `npm run test:all`

> **Not:** Tailwind v4'in `oklch()` renkleri html2canvas tarafından parse edilemediği için, kullanılan palet `src/index.css` içinde sRGB hex değerlerine sabitlenmiştir. Yeni bir renk tonu eklerken aynı dosyaya hex karşılığını da ekleyin; aksi halde PDF üretimi başarısız olur.

📚 Dokümantasyon

- [ARCHITECTURE.md](ARCHITECTURE.md) — bileşen akışı, dizin yapısı, mimari ilkeler
- [DESIGN.md](DESIGN.md) — tasarım token'ları (palet, tipografi, boşluk, yarıçap) ve görsel/komponent kuralları
- [KNOWLEDGE.md](KNOWLEDGE.md) — mimari değişmezler, kritik tuzaklar ve geliştirme konvansiyonları
- [TASKS.md](TASKS.md) — açık işler, backlog ve tamamlanan kilometre taşları
- [AGENTS.md](AGENTS.md) — ajan yönetişimi, rolleri, kodlama kuralları ve doğrulama komutları
- [ROADMAP.md](ROADMAP.md) — kısa vadeli yol haritası ve sürüm hedefleri
- [CHANGELOG.md](CHANGELOG.md) — sürüm bazlı değişiklikler
- [LICENSE](LICENSE) — GNU GPL v3.0

📝 Lisans

Bu proje açık kaynaklıdır. Öğrenciler tarafından ödev teslimleri için ücretsiz olarak kullanılabilir, paylaşılabilir ve geliştirilebilir.