# 🗺️ Roadmap - Academic Helper

Bu dosya **yalnızca henüz yapılmamış işleri** listeler. Tamamlanan maddeler [CHANGELOG.md](CHANGELOG.md) içine taşınır ve buradan silinir.

Durum: `main` — 1.0.0 yayınlandı; v1.1.0 ve v1.2.0 tamamlandı, aşağıdaki maddeler açık.

## 🌟 Uzun Dönem Hedefleri (v2.0.0)

- [ ] **Akademik Rapor Düzenleyici:** Zengin metin editörü ve akademik stil denetleyicisi.
- [ ] **Akıllı Referans Tarayıcı:** PDF yükleyerek içindeki kaynakçayı otomatik çıkaran AI destekli ayrıştırıcı.

## 🔧 Yeni Adaylar

- [ ] **Kaynakça listesi düzenleme:** İçe aktarılan kayıtlar üzerinde arama, sıralama ve tek kaydı silme; toplu dışa aktarımda yalnızca seçili kayıtlar.
- [ ] **Kaynakça için LaTeX etiketleri:** Dışa aktarımda `\cite{...}` anahtarları üretme ve kaynak defteri (`thebibliography` yerine `.bib`) seçeneği.
- [ ] **CSL / BibLaTeX desteği:** `@article*` alanları (urldate, langid, shorttitle) ve `date`/`eventdate` gibi alanların içe aktarımda korunması.
- [ ] **Daha fazla stil:** Harvard, Turabian, GB/T 7714 (Çin kaynakça standardı) vb.
- [ ] **Yerleşim varyantları:** Farklı kenar boşluğu / hizalama seçenekleri, logo yerleşimi varyantları ve sayfa numaralandırma.
- [ ] **İçindekiler otomatik doldurma:** Başlıklardan ve eklenen bölümlerden sayfa numaralarını hesaplama.
- [ ] **Erişilebilirlik:** Modal odağını hapeste tutma, `aria-live` geri bildirimleri, tam klavye gezinmesi.
- [ ] **Çoklu içerik dili:** Arayüz dili ile belge içeriği dilini ayrı ayrı seçebilme (LaTeX `babel` paketi seçimi gibi).

## 📌 Notlar

- **Bulut senkronizasyonu bilinçli olarak hesapsız bırakıldı.** Uygulama sunucusuz çalışıyor ve mimari ilkesi veriyi tarayıcıdan çıkarmamak. Cihazlar arası taşıma JSON dosyası ve link ile çözülüyor. Gerçek bir hesap/veritabanı katmanı istenirse bu, mimari bir karar ve ayrı bir sürüm olmalı.
- **Çoklu sayfa desteği şu an elle içerikli.** Özet ve içindekiler metni kullanıcı tarafından giriliyor; zengin metin editörü v2.0.0'ın konusu.
