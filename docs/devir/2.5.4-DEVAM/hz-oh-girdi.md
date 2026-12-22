# 2.5.4 HAZIRLIK — Ödeme Hatırlatma (WhatsApp) — vadesi geçmiş FATURA da sayılsın ("hazırsa biner"; ikinci hat): PLAN KAPSAMI + KARAR VE BULGU KAYITLARI (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

Kod ağacı: 2.5.3 son adayı 1b62dd023.

## B. KAPSAM (önerilen)

| Paket | İş | Kullanıcı ne görecek | Kök neden | Risk | Süre |
|---|---|---|---|---|---|
| **D1** | Şüpheliye alınmış faturalar devirli dosyada görünür (S-MSUX-1 = A) | Açık Faturalar ve + Tahsilat'taki 'Kapatılacak Fatura' devirli dosyada da tam (örnek: Açık Alacak 13.400; bugün 7.400) | OKUNDU: devir şüpheli payı fatura kimliği taşımayan ayrı satır yazıyor | YÜKSEK (para çekirdeği) | 1–2 gün |
| **D1b** | Devirden önce yazılmış Ocak iadesi (S-DKKS413-1 = A, kullanıcı 22.12.2026; 2.5.2'den beri) | Önceki yılın taksitli satışına devirden önce girilen kısmi iadede devirli dosya devirsizle aynı: kart Kalan 0, Gecikmiş 1.000 (bugün 300 / 700; bakiye doğru) | YERİ BULUNDU: faturanın kapanış günündeki açığı fatura kalemi + net satır diye bölünüyor, iadenin artanı en eski borca gidiyor; kesin adımı OKUNMADI | YÜKSEK (para çekirdeği) | D1 ile birlikte; +yarım gün |
| **D2** | Devri Yenile'nin iki durağı + oturum küçükleri | Taksitli faturanın iadesi düzeltme oturumunda girilip Bitir'le tamamlanır; yanlış Ocak kaydı silinince Bitir geçer | OKUNDU: (a) devrin boşalttığı fatura bağı 'devrin değiştirdiği alanlar' listesinde yok; (b) silinen kaydın 'iptal' durumlu hareket izi yeni yıl kaydı sayılıyor | ORTA | yarım gün |
| **D3** | Devir ekranı ve raporu metinleri | KDV iletisi doğru düğmeyi söyler; rapor PDF'inde metin kesilmez; Devri Geri Al'ın sonucu görünür; 'Fark' sütunu doğru adla; 'Nereye' her yerde çalışır | OKUNDU (MS / UX 5, 7–10; dk-msux 1, 3, 5) | DÜŞÜK | yarım gün |
| **D4** | Taksit kartı tahsilat formu | Kapsama notu iadeye 'avans' demez (S-G1C-NOT-1 = B); 'Hangi Taksite' listesi formla aynı taksiti gösterir; form sınırı kendi alanında (S-G1-TAM-FREN = A) | kısmen okundu | ORTA | 1 gün |
| **D5** | Kapsayan kartta iadenin son taksite kayması — ÖNCE YALNIZ OKUMA | Karar okumadan sonra: hata ise D4 ile düzelir, kural ise sorulur (ders 43) | OKUNMADI (tabloda DOĞRULANMADI) | — | 1–2 saat |
| **D6** | Dönem Kilidi'nde bekleme (kullanıcı 12.12: "diğer sürümde daha fazla iyileştirme olabilirmi bakarız") | Büyük dosyada kilidi kaldırma / yeniden koyma sürerken pencere ne yaptığını gösterir; süre kısalabiliyorsa kısalır (100 bin satırda bugün 23,5 / 34,9 sn, program bu sürede yanıt vermiyor) | ölçüldü (D BM-253-KAPI-SON-4) | ORTA | 1 gün; kesme çizgisinde ilk çıkan |
| **D7** | İç iş (ana oturumda, ajan yok) | — | muhasebe kâhininin eski s121 beklentisi, sürücünün önbellek yarışı, 'kilit değişmediyse yazmaz' kalıcı testi, kanıt aracının CI iş sürelerini kendisi okuyup 240 dk'yı aşanı uyarması | DÜŞÜK | birkaç saat |

### B.1 D1'in içeriği (para çekirdeği — en dikkatli iş)
- Kural DEĞİŞMEZ: 'devirli = devirsiz' (S-KD3-3 = a). Yeni kapama kuralı gerekirse kullanıcıya sorulur (ders 43).
- AYNI TASARIMDA değerlendirilir: devir açılışının tahsilat türünü tutması (S-P345F-1 / -2, S-P345E-1 sınıfları, YÜKSEK-C, ORTA-D, iki ardışık devirde özgün belge). **DURAK:** tasarım notu bu
  'tam çözüm'ün dar olmadığını gösterirse yalnız fatura kimliği yapılır, öbürleri BİLİNEN SINIR kalır; karar kullanıcıya tek cümleyle gösterilir.
- 2.5.3 ile devredilmiş dosya: kimlik arşivden okunabiliyor mu, tasarımda koddan denetlenir (DOĞRULANMADI); okunamıyorsa eski görünüm + açık Türkçe cümle.
- SIRA: tasarım notu ve hücre listesi → kâhin girdisi → kalıcı devirli ↔ devirsiz matrisine şüpheli fatura hücreleri (ÖNCE kırmızı) → kod → tam test → dar kontrol.

- D1b AYNI TASARIMDA: kabul hücreleri hazır (ana yedek d3/dk-ks413-yk/s4.mjs — dokuz hücre; ikisi bugün kırmızı). Düzeltme mümkünse OKUMA tarafında yapılır (2.5.3 ile devredilmiş dosyalar
  da kendiliğinden düzelsin); yazma tarafı gerekiyorsa devredilmiş dosya için ayrı yol yazılır. Kural DEĞİŞMEZ, yeni kapama sırası gerekirse sorulur.

### B.2 D2'nin içeriği
- Taksitli iade: listeye alan eklenir, yeni yıldaki boş bağ KORUNUR (yalnız ekleme yapılırsa bağ yeni yılda dirilir — ayrı kabul testi). Komşular: fatura iptali, kart taşıma, kapsayan kart.
- Silinmiş Ocak kaydı: oturumda doğup oturumda silinen kaydın izi sayılmaz ve yeni yıla taşınmaz; oturumda DEĞİŞTİRİLEN yeni yıl kaydı bugünkü gibi durdurur.
- Bitir oturumun kilidini devir gününe kendisi alsın (dk-msux 2); valörü Ocak'a düşen 30.12 POS'u (dk-msux 4) önce yeniden üretilir; başka pencereden gelen kilit isteğine Türkçe ileti (D-1);
  program kapanırken açık oturumun şirket örneği de kapanır.

### B.3 Öneri — kararı YOK (kullanıcı isterse D4'e girer)
- Kart notu: iadeyle küçülen taksit kartında 'İadeden önce ödenen: 300 TL' bilgi satırı. Yalnız yazı; Toplam, Kalan, Gecikmiş ve sınırlar DEĞİŞMEZ. Nedeni: KS41-3'ün geri alınmasıyla (S-KS413-1 = A) kartta
  0 / 0 / 0 görünür, ödenen para yalnız cari ekstresinde durur.
- Aynı kartın durumu: tamamı iade edilmiş taksitli satışın kartı bugün 'Devam Ediyor · Taksit girilmemiş' görünüyor (2.5.2'de de). Öneri: 'İade Edildi'; sayılar DEĞİŞMEZ.

---

---

## KAYITLAR (2.5.3 iş listesinden AYNEN)

- 2.5.4 ÖNERİ (D BM-253-KAPI-SON-1; ÖNCEDEN VAR, v2.5.2'de de aynı): WhatsApp / Ödeme Hatırlatma vadesi geçmiş FATURAYI saymaz, yalnız taksit kartlarını sayar — yalnız faturası gecikmiş müşteri hatırlatma listesine girmez, cari kartındaki Gecikmiş Borç ise 1.500 gösterir. Öneri: hatırlatma tutarı cari kartındaki Gecikmiş Borç ile aynı olsun (kâhin de bunu bekliyor — Ç5-C kalanı); ileti metni 'taksit' yerine 'borç' der. Kural değişikliği → kullanıcı kararı (ders 43 / 45).

- 2.5.4 DEĞERLENDİRME (dk-p1f DÜŞÜK 3 — ana oturum yeniden üretti 12:45 UTC, İstanbul; betik ve çıktılar ana yedek d3/p1f/kok/supheli-wa.mjs, sw-*.json): WhatsApp / Ödeme Hatırlatma'nın 'Vadesi geçen' tutarı şüpheli alacağa alınmış payı İÇERİR, ekrandaki Gecikmiş Borç İÇERMEZ — 900'lük kart, üç taksiti vadesi geçmiş, 300'ü şüpheliye alınmış: ekran Gecikmiş Borç 600; WhatsApp 'Vadesi geçen: 3 taksit, 900,00 TL', hatırlatma 900. c030d1351 = P1e = P1f AYNI → P1 ailesinden önce de var, P1f gerilemesi DEĞİL; v2.5.2'nin gerçek kodunda da AYNI (13:40 UTC 21.12, İstanbul; ana yedek d3/p1f/kok/sw-v252.json — cari, WhatsApp satırları ve gönderilen hatırlatma birebir) → yayındaki sürümden beri var. Müşteri hâlâ borçlu olduğu için tutarın iletide kalması savunulabilir; karar 2.5.4'te.

- BM-253-SORU-BIRLESTIR (05:51 UTC 22.12.2026; KULLANICI SORUSU VE YETKİSİ, AYNEN: "2.5.4 VE 2.5.5 İ BİRLEŞTİRİP TEK SÜRÜM YAPABİLİRMİYİZ, LİMİT SORUNUMUZ YOK, İŞ ÇOK BÜYÜYÜP ZORLAŞIRSA ÖNERMİYORU AMA, KARAR BAŞ MİMAR OLARAK SENİN"): KARAR (BAŞ MİMAR, kullanıcının yetkisiyle; kullanıcıya gösterilir, değiştirebilir): 2.5.4 ve 2.5.5 BİRLEŞTİRİLMEZ (plan taslağı F-1 = A). GEREKÇE: (1) toplam iş aynı kalır; birleştirme yalnız bir son kapı + paket turu (~1 gün) kazandırır, devir düzeltmelerini ise ~1 haftadan 2–3 haftaya geciktirir (müşteriler Ocak'ta devredecek, son gün 1 Şubat; devirden sonra gelen düzeltme devredilmiş dosyaya ayrıca göç ister). (2) Gider Ödemesi ve yeni kart sınırı tek borç sırasına giriyor; 2.5.3'te bu çekirdekte iki aile altı ve yedi tur sürdü → takılırsa devir düzeltmeleri de beklerdi. UZLAŞMA ('hazırsa biner'): Ödeme Hatırlatma sırayı yalnız OKUR (tasarım belgesi + 22.12 koddan teyit) → 2.5.4 sürerken ikinci hatta yapılır; kendi dar kontrolü ve tam testi 2.5.4'ün MS / UX incelemesinden önce bitmişse 2.5.4'e girer, bitmemişse beklenmez. KENDİ HATAM: plan taslağının ilk hâli Ödeme Hatırlatma'nın da çekirdeğe dokunduğunu yazıyordu; düzeltildi. KÖR NOKTA: limit sorunu kalksa da darboğaz bu makinenin 4 çekirdeği → aynı anda en çok iki ajan önerildi (S-254-1). Yeni kör nokta plana yazıldı: Aralık faturasının Ocak'ta iptali (S-MMI-1 = A'nın yıl sınırı).
