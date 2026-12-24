DestekOfis 2.5.4 — Müşteri İstekleri, Ödeme Hatırlatma ve Devir Düzeltmeleri

(TASLAK, 23.12.2026. İlk satır PR başlığıdır; köşeli ayraçlar doldurulmadan PR açılmaz. PR'ı yalnız kullanıcı isteyince ana oturum açar.)

## Özet

- 2.5.4 müşteri istekleri ve düzeltme sürümüdür; yeni modül yoktur, veri tabanı sürüm numarası değişmez.
- **Kayıt kartı ve tablo:** seçilen resimler ve kart bilgileri tek görselde WhatsApp'a hazırlanır; kayda Kayıt Adı yazılır; tablonun sütun sırası bozulmaz, yönetici Sütunları Sırala ile dizer; + ile yazılmış
  yurt dışı numara kendi numarasına açılır.
- **Ana ekran:** iki büyük kart kalktı; Görev Ata, Görevler penceresinde.
- **Ödeme Hatırlatma:** cari kartındaki Gecikmiş Borç'u yazar; tedarikçiye, şüpheli alacağı olana ve ödeme sözü verene kendiliğinden gitmez.
- **Yıl Sonu Devri ve Devri Yenile:** şüpheliye alınmış faturalar ve iki taksit kartlı müşteriler devredilmemiş dosyadaki gibi görünür; kasa 31 Aralık'ta eksiyken devir durmaz; Devri Yenile taksitli faturanın
  iadesinde durmaz.
- **Raporlar ve yetki:** Cari Listesi ve Bakiyeler'deki gecikmiş tutar cari kartıyla aynı; Birleşik Rapor, Finans Raporları yetkisi ister; şirket yetkisi her istekte aynı kuralla denetlenir.
- Ayrıntı ve teslim notu: `docs/2.5.4-DEGISIKLIKLER.md`. Sonraki sürüme kalanlar: `docs/devir/2.5.4-IS-LISTESI.md` B.2.

## Aday kodu ve kapı

- Aday: [commit]; yerel kapının koştuğu ağaçla birebir.
- Yerel kapı (ana oturum koştu):
  - tam `npm test` (UTC): [sayı];
  - programı görmeden yazılmış hesap modelleri ↔ program (GitHub'daki sekiz adım): [sayı];
  - GitHub'daki 159 ekran adımının tamamı ve GitHub dışındaki 24 senaryo: [sayı];
  - ekrandan günlük iş akışı (13 adım): [sayı], ekran görüntülerine bakıldı;
  - uzun doğrulamanın rastgele koşularından seçilenler GitHub'dan önce yerelde: [sonuç];
  - hız (100.000 hareketli dosya, 2.5.3 ile yan yana): fark edilir yavaşlama bulgusu 0; devrin uygulanması 53 → 51 sn, Devri Yenile Bitir 76 → 76 sn, Dönem Kilidi 41 → 40 sn.
- Bağımsız inceleme: her paketin farkına ayrı göz; son adayda mali müşavir ve ekran incelemesi: [sonuç].
- GitHub: [CI koşusu, işler, en uzun iş]; Windows kurulum paketi iki koşu: [numaralar]; Uzun Doğrulama: [numara, sonuç]. "Kâhin cari/evrak" işinin 2.5.0'dan beri kabul edilmiş 17 kaydı dışında kırmızı yok.

## DENENEN / DENENMEYEN / BİLİNEN SINIRLAR

- **DENENEN:** yukarıdaki kapı; 2.5.3'ün gerçek koduyla devredilmiş dosyalar; devredilmiş dosya ile devredilmemiş ikizinin gün gün karşılaştırması (19 rastgele seri, 4.380 müşteri-gün).
- **DENENMEYEN:** 30 eşzamanlı kullanıcı ve 1.000.000 satır (planlı ayrı test); üçüncü ve sonraki devir; canlı e-Belge iptali ve canlı WhatsApp gönderimi.
- **BİLİNEN SINIRLAR:** `docs/2.5.4-DEGISIKLIKLER.md` → Teslim notu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
