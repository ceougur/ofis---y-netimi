DestekOfis 2.5.5 — Gider Ödemesi, Gelir Tablosu ve Bilanço

(25.12.2026: istek kullanıcı onayıyla açıldı, S-255-45 = A. İlk satır başlıktır.)

## Özet

- 2.5.5 gider, mali tablo ve düzeltme sürümüdür. Veri dosyası ilk açılışta bir adım ilerler (68 → 69, önce tam yedek); tutar, bakiye ve taksit değişmez.
- **Gider Ödemesi:** kira ve maaş gibi faturasız gider − Ödeme formundan tek kayıtla yazılır; açık borç varsa önce o kapanır, kişiden alınmış para borç sayılmaz. Kutusu unutulmuş ödemeler Karşılığını Yaz ile tamamlanır.
- **Mali tablolar:** Gelir Tablosu, Bilanço, Büyük Defter; Yevmiye Defteri'nde hesap süzgeci; satırdan kayda iniş.
- **Fatura iptali:** iptal gününe ters kayıt yazılır, KDV'si mahsup edilmiş ay değişmez; KDV mahsubu yapılmış ayın faturası silinmez, nedeni kartta yazar.
- **Alacak ve gider:** Alacak Yaz'da İndirim / İskonto nedeni; Değersiz Alacak'ta isteğe bağlı KDV payı (KDVK 29/4); Finansman Gideri türü.
- **Fatura düzenleme:** iki kişi aynı faturayı düzenlerken kimsenin yazdığı kaybolmaz; taksitli faturanın elle verilen vade ve notları kalır; faturadan POS ile taksitli tahsilat.
- **Taksit kartı:** üstteki Kalan, Alacak Yaz, alış ve Mahsup Et ile kapanan tutarı da düşer (kendi kutularında yazar); borcu bir kartta olan müşteriye aynı borç için ikinci kart açılmaz.
- **Yıl Sonu Devri:** Gecikmiş Borç, taksitler ve Alacak Yaşlandırma devredilmemiş dosyadaki gibi; ikinci yıl devrinde yılların kârı ayrı; yedek alınamazsa nedeni yazar.
- Ayrıntı ve teslim notu: `docs/2.5.5-DEGISIKLIKLER.md`. Sonraki sürüme kalanlar: `docs/devir/2.5.6-IS-LISTESI.md`.

## Aday kodu ve kapı

- Aday: `24701bb56`. Program kodu `9eb39f78c` ile birebir (yerel kapının koştuğu ağaç); arada yalnız test düzeltmeleri (test modeli; bir denetim testinin Windows satır sonu) ve belge var.
- Yerel kapı (ana oturum koştu):
  - tam `npm test`: UTC 9.383 / 9.383, İstanbul saati 9.383 / 9.383;
  - programı görmeden yazılmış hesap modelleri ↔ program: cari 43.055 denetim, muhasebe 335 senaryoda 22.300 satır aynı (program hatası 0; ölçülemeyen ve nedeni yazılı satırlar iş listesinde), maliyet 41.306, tutar 3.559, defter 187, e-Belge 141, mobil yazma 56 (Ekim'den beri yazılı iki bilinen fark dışında);
  - rastgele işlem dizileri, bağımsız cari modeli hakem: 2.376 karşılaştırma (yarısına yakını devredilmiş ↔ devredilmemiş ikiz dosya), önceki koda göre bozulan 0;
  - GitHub'daki 172 ekran adımının tamamı (11.081 denetim) ve GitHub dışındaki 24 senaryo; ilk koşuda düşen yedi adımın nedeni okundu: biri görünüm hatasıydı (düzeltildi), öbürleri yeni kuralı bilmeyen testlerdi; yeniden koşuldu, yeşil;
  - dokunmadan kaydet: fatura 523, para 1.257, genel 366 denetim;
  - 2.5.4, 2.5.3 ve 2.5.1'in kendi programıyla üretilmiş 14 aylık veri: her birinde 3.684 bakiye karşılaştırması, açıklanamayan fark 0;
  - gerçekten dolu disk ve kilitli dosya: tahsilat, yedek, devir ve Devri Yenile veriyi bozmadan duruyor, yer açılınca geçiyor;
  - hız (100.000 hareketli dosya, 2.5.4 ile yan yana, iki tur): günlük ekranlarda ve raporlarda fark edilir yavaşlama yok; yıl sonu devri yaklaşık 15 saniye uzun (55 → 70 sn).
- Bağımsız inceleme: her paketin farkına ayrı göz; son adayda mali müşavir, ekran ve günlük işin tamamı; bulgular kapatıldı, son farkların kontrolünde programı ilgilendiren yüksek / orta bulgu yok (test modelindeki üç orta eksik 2.5.6 listesinde, B26).
- GitHub (hepsi `24701bb56`, 25.12.2026'da bitti): CI #1211 ve bu isteğin kendi CI'si #1212 YEŞİL — Linux ve Windows, Node 22 ve 24, her birinde 9.389 / 9.389 test, atlanan 0; ekran adımlarının ve hesap modellerinin tamamı; Uzun Doğrulama #7696'nın 27 işi yeşil; Windows kurulum paketi #106 ve #107 yeşil. `24701bb56` ile yerel kapının koştuğu `9eb39f78c` arasında program kodu farkı yok, yalnız test modeli ve belge. Önceki uzun doğrulamalarda üç rastgele dizi kırmızıydı; neden test modelindeydi (birden çok taksit kartında iptal ve iadenin ölçüsü), model düzeltildi, bütün testler baştan koşuldu.

## DENENEN / DENENMEYEN / BİLİNEN SINIRLAR

- **DENENEN:** yukarıdaki kapı; devredilmiş dosya ile devredilmemiş ikizinin karşılaştırması; iki kullanıcının aynı kaydı düzenlemesi.
- **DENENMEYEN:** 30 eşzamanlı kullanıcı ve 1.000.000 satır (GitHub'da ayrıca koşulacak, hazırlığı sürüyor); üçüncü ve sonraki devir; canlı e-Belge iptali ve canlı WhatsApp gönderimi; gerçek Windows ekran ölçeği (%125 / %150), Firefox ve Safari.
- **BİLİNEN SINIRLAR:** `docs/2.5.5-DEGISIKLIKLER.md` → Teslim notu. Gelir Tablosu ve Bilanço yasal mali tablo değildir.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
