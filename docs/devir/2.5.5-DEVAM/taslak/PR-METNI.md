DestekOfis 2.5.5 — Gider Ödemesi, Gelir Tablosu ve Bilanço

(TASLAK, 24.12.2026. İlk satır PR başlığıdır; köşeli ayraçlar doldurulmadan PR açılmaz. PR'ı yalnız kullanıcı isteyince ana oturum açar.)

## Özet

- 2.5.5 gider, mali tablo ve düzeltme sürümüdür. Veri dosyası ilk açılışta bir adım ilerler (68 → 69, önce tam yedek); tutar, bakiye ve taksit değişmez.
- **Gider Ödemesi:** kira ve maaş gibi faturasız gider − Ödeme formundan tek kayıtla yazılır; açık borç varsa önce o kapanır, kişiden alınmış para borç sayılmaz. Kutusu unutulmuş ödemeler Karşılığını Yaz ile tamamlanır.
- **Mali tablolar:** Gelir Tablosu, Bilanço, Büyük Defter; Yevmiye Defteri'nde hesap süzgeci; satırdan kayda iniş.
- **Fatura iptali:** iptal gününe ters kayıt yazılır, KDV'si mahsup edilmiş ay değişmez; KDV mahsubu yapılmış ayın faturası silinmez, nedeni kartta yazar.
- **Alacak ve gider:** Alacak Yaz'da İndirim / İskonto nedeni; Değersiz Alacak'ta isteğe bağlı KDV payı (KDVK 29/4); Finansman Gideri türü.
- **Fatura düzenleme:** iki kişi aynı faturayı düzenlerken kimsenin yazdığı kaybolmaz; taksitli faturanın elle verilen vade ve notları kalır; faturadan POS ile taksitli tahsilat.
- **Taksit kartı:** üstteki Kalan, Alacak Yaz, alış ve Mahsup Et ile kapanan tutarı da düşer (kendi kutularında yazar); borcu bir kartta olan müşteriye aynı borç için ikinci kart açılmaz.
- **Yıl Sonu Devri:** Gecikmiş Borç, taksitler ve Alacak Yaşlandırma devredilmemiş dosyadaki gibi; ikinci yıl devrinde yılların kârı ayrı; yedek alınamazsa nedeni yazar.
- Ayrıntı ve teslim notu: `docs/2.5.5-DEGISIKLIKLER.md`. Sonraki sürüme kalanlar: `docs/devir/2.5.5-IS-LISTESI.md` B.

## Aday kodu ve kapı

- Aday: [commit]; yerel kapının koştuğu ağaçla birebir.
- Yerel kapı (ana oturum koştu):
  - tam `npm test`: UTC [sayı], İstanbul saati [sayı];
  - programı görmeden yazılmış hesap modelleri ↔ program: cari 38.446 denetim ve 4.609 rastgele, muhasebe 335 senaryoda 22.300 satır aynı (program hatası 0; ölçülemeyen ve nedeni yazılı satırlar iş listesinde), maliyet 41.306, tutar 3.559, defter 187, e-Belge 141, mobil yazma 56;
  - rastgele işlem dizileri, bağımsız cari modeli hakem: 2.376 karşılaştırma (yarısına yakını devredilmiş ↔ devredilmemiş ikiz dosya), önceki koda göre bozulan 0;
  - GitHub'daki [n] ekran adımının tamamı ve GitHub dışındaki 24 senaryo: [sayı];
  - dokunmadan kaydet (fatura, para, genel): [sayı];
  - 2.5.4 ile yazılmış ve 2.5.4 ile devredilmiş dosyalar: [sonuç];
  - hız (100.000 hareketli dosya, 2.5.4 ile yan yana, iki tur): günlük ekranlarda ve raporlarda fark edilir yavaşlama yok; yıl sonu devri yaklaşık 15 saniye uzun (55 → 70 sn).
- Bağımsız inceleme: her paketin farkına ayrı göz; son adayda mali müşavir, ekran ve günlük işin tamamı (dört göz): [sonuç].
- GitHub: [CI koşusu, işler, en uzun iş]; Windows kurulum paketi iki koşu: [numaralar]; Uzun Doğrulama: [numara, sonuç].

## DENENEN / DENENMEYEN / BİLİNEN SINIRLAR

- **DENENEN:** yukarıdaki kapı; devredilmiş dosya ile devredilmemiş ikizinin karşılaştırması; iki kullanıcının aynı kaydı düzenlemesi.
- **DENENMEYEN:** 30 eşzamanlı kullanıcı ve 1.000.000 satır (planlı ayrı test); üçüncü ve sonraki devir; canlı e-Belge iptali ve canlı WhatsApp gönderimi; [son incelemeden eklenenler].
- **BİLİNEN SINIRLAR:** `docs/2.5.5-DEGISIKLIKLER.md` → Teslim notu. Gelir Tablosu ve Bilanço yasal mali tablo değildir.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
