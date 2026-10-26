# 🧠 Academic Helper Mühendislik Hafızası (KNOWLEDGE.md)

Bu dosya, Academic Helper projesinin mimari karar kayıtlarını (ADR) ve istemci tarafı PDF üretimi tuzaklarını (Gotchas) belgeler.

---

## 🏛️ Mimari Karar Kayıtları (ADR)

### [ADR-01] İstemci Tarafı PDF Render
- **Karar:** Sunucu tarafında Puppeteer veya wkhtmltopdf çalıştırmak yerine tarayıcı içinde `jspdf` / `html2canvas` motorları kullanıldı.
- **Gerekçe:** Kullanıcı akademik çalışmalarının sunucuda saklanmaması (tam mahremiyet) ve anlık baskı önizlemesi.

---

## ⚠️ Kritik Teknik Tuzaklar (Gotchas)

### [GOTCHA-01] Türkçe Karakterlerin PDF'te Bozulması
- **Tuzak:** Standart Helvetica fontunun Türkçe `ğ, ı, ş, ç, ö, ü` karakterlerini render edememesi.
- **Çözüm:** Roboto / DejaVu Sans TrueType fontları Base64 formatında jsPDF VFS alanına gömülmüştür.
