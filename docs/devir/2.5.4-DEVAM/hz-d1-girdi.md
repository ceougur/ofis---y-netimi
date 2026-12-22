# 2.5.4 HAZIRLIK — D1 + D1b — devirli dosyada şüpheliye alınmış faturalar; devirden önce yazılmış Ocak iadesi: PLAN KAPSAMI + KARAR VE BULGU KAYITLARI (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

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

- 2.5.4'E (KULLANICI KARARI S-MSUX-1 = A, 21.12.2026, AYNEN: "Önerini uygula, 2.5.4'te düzeltilsin"; D BM-253-SORU-MSUX1; planın ilk işlerinden; PARA ÇEKİRDEĞİ, ders 60): devirden önce Şüpheli Alacaklar'a alınmış faturalar devirli dosyada Açık Faturalar'da ve + Tahsilat'ın 'Kapatılacak Fatura' seçiminde görünmüyor (üretim yedek-ana/d3/msux/repro1.mjs: 3.600 + 2.400 → Açık Alacak 13.400 ↔ devirli 7.400; seçenek listesi boş; bakiye, mizan, yaşlandırma, şüpheli kaydı doğru). S-KD3-3 = a ('Açık Faturalar devirli = devirsiz') ile çelişir. Kök: devir şüpheli payı fatura kimliği taşımayan ayrı satır yazar → devir satırına kimlik; borç sırası, bağ hedefi, Devri Yenile, ikinci devir ve S-P345 ailesinin 'tam çözüm'ü (devir açılışının tahsilat türünü tutması) AYNI tasarımda ele alınır; kâhin + devirli ↔ devirsiz işlem matrisi + tam test + dar kontrol.

- BM-253-SORU-MSUX1 (21:03 UTC 21.12.2026; KULLANICI KARARI, AYNEN: "Önerini uygula, 2.5.4'te düzeltilsin"): S-MSUX-1 = A — devirden önce Şüpheli Alacaklar'a alınmış faturaların devirli dosyada Açık Faturalar'da ve + Tahsilat'ın 'Kapatılacak Fatura' seçiminde görünmesi 2.5.4'te düzeltilir (planın ilk işlerinden); 2.5.3'te BİLİNEN SINIR (DEĞİŞİKLİKLER'de yazılı; teslim notuna da). 2.5.3 kapsamı değişmez: dar kontrol temizse son kapı başlar. ORTA-2 baş mimar kararı (düzeltme oturumunda Dönem Kilidi) aynı iletide kullanıcıya gösterildi, itiraz yok.

- 2.5.4 (D BM-253-DKKS413-YK, S4; KULLANICININ GÖRDÜĞÜ SAYI; v2.5.2'de de aynı, 2.5.3 farkı DEĞİL; bu sürümde BİLİNEN SINIR): önceki yılın taksitli satışına DEVİRDEN ÖNCE yeni yıl tarihiyle yazılmış kısmi iade + kart seçilmeden alınmış ödeme + carinin daha eski başka borcu → devirli dosyada ödenmiş taksit kartta açık, Gecikmiş o kadar düşük (Kalan 300 / Gecikmiş 700; devirsiz 0 / 1.000; bakiye ikisinde 1.000). Kural belli (devirli = devirsiz). 2.5.4 plan taslağı D1b.

- BM-253-DKKS413-YK (05:23 UTC 22.12.2026; ANA OTURUM; rapor docs/devir/2.5.3-DEVAM/dk-ks413-rapor.md, kanıt claude/ajan-253-dk-ks413 c9e643209): DAR KONTROL dk-ks413 (yeni ajan, high; model kayıttan okundu; programa ve testlere commit yok — aday ile docs dışı fark 0 satır; commit satırları doğru): HÜKÜM karara aykırı / yarım geri alma / gerileme YOK. Kilitsiz kipte denenen bütün yollarda bakiye, gecikmiş ve kart sayıları v2.5.2 ile aynı; kalan farklar kararla açıklı (KS41-1 = B, S-P1-FREN = A hatırlatması, S-DKP1-B2 = B, göçün açılış onarımı). BAŞ MİMAR YORUMU 1–3 'uyuyor'; 4 'kısmen' (model sınıfı geniş, başka kalıcı test tutuyor); 5 'dişi iki yolda eksik' (iki mutant yaşıyor). ANA OTURUMUN KENDİ ÜRETİMİ (kendi betiği, dokuz hücre × devirsiz / kilitli / devirli × aday ve v2.5.2; kanıt ana yedek d3/dk-ks413-yk): S4 ÜRETİLDİ — 900'lük taksitli satış (01.12), kart seçilmeden 300 (10.12), borç 1.000 (11.12), devirden önce 03.01'de 2 adet iade: devirli Kalan 300 / Gecikmiş 700, devirsiz 0 / 1.000, bakiye ikisinde 1.000; ikinci hücre (ödeme 600, 1 adet iade) aynı biçimde ayrılıyor. AYRILMAYAN: başka borç yoksa, ödeme karttansa, ödeme yoksa, borcun vadesi taksitlerden sonraysa, iade eski yıldaysa, iade devirden SONRAysa. v2.5.2 aynı sayıları veriyor → 2.5.3 farkı değil. Devir önizlemesi ve raporu bu cariyi anmıyor. GEÇİCİ YOL ÖLÇÜLDÜ: devirden önce o ödeme silinip karttan yeniden girilince iki hücrede de devirli = devirsiz. KÖK NEDEN: YERİ BULUNDU (devir, faturanın kapanış günündeki açığını fatura kalemi ile carinin net satırına bölüyor; önceden yazılmış iadenin artanı kendi faturasına değil en eski borca gidiyor), kesin adımı 2.5.4'te okunacak.

- BİLİNEN SINIR (S-P345E-1 = A + D; kullanıcı 17.12.2026 "Önerini uygula"): iki devir kartı + ikisinde şüpheli pay + devirden sonra kart B'nin vadesi kart A'nın önüne alınınca devirli dosyada kart A Ödenen 500 (devirsiz 0) ve Nakit Akış'ta pay iki güne bölünür (20.10 200 + 20.11 300; devirsiz 20.11 500). Bakiye, Gecikmiş, Şüpheli, Mizan, rapor toplamları ve ikinci devir devirsizle aynı. Kartlar arası kayma (C) müşteri bildirirse 2.5.4'te; teslim notunun BİLİNEN SINIRLAR'ına.

- BİLİNEN SINIR (S-DKP345E-FREN = A; kullanıcı 17.12.2026 "Önerini uygula"): (1) YÜKSEK-C (ÖNCEDEN VAR): yıl sonunda bağlı tahsilatı olan şüpheli kartta yeni yılda Taksit İadesi K'deki paraya inince devirli dosyada 'Faturasız Alacak' 200 ve Gecikmiş farkı (devirsiz 0; 2.5.2 / t253-p345d'de 300). (2) ORTA-D (ÖNCEDEN VAR): ikinci devirde kalem payının şüphesiz kalanı 2027 ekranlarının izlemediği taksite / vadeye yazılır → 2028 Alacak Yaşlandırma diliminde fark (bakiye aynı). (3) S-P345E-1 sınıfının öbür biçimleri (üç kart, parçasız kart öne, vade K sonrasına, taksit silme): kart Ödenen / Nakit Akış günü / dilim farkı; N42 biçiminde Alacak Yaşlandırma raporunun Toplam Gecikmiş'i +500 (cari kartı Gecikmiş aynı). Kartlar arası yeniden dağıtım (C) müşteri bildirirse 2.5.4'te. Teslim notunun BİLİNEN SINIRLAR'ına.

- BİLİNEN SINIR (S-P345F-1 = A; kullanıcı 17.12.2026): şüpheli alacağı olmayan devir kartında yıl sonunda TAKSİTE BAĞLI tahsilat (P01) ya da cari tahsilatıyla kapanmış taksit (M45) varsa, yeni yılda bağlı tahsilat + Taksit İadesi / karşılıksız çekte devirli dosyada Gecikmiş ve dilim devirsizden farklı (P01 1.000 ↔ 800; M45 800 ↔ 400; bakiye, Mizan, rapor Toplam aynı) — t253-p345d'deki hâl. S-P345F-2: bu kartlarda ikinci devirden (2028) sonra Taksit Kartları / takvim / Nakit Akış devredilmemiş eşten farklı (ÖNCEDEN VAR). Tam çözüm (devir açılışını tahsilat türüyle yazmak) 2.5.4. Teslim notunun BİLİNEN SINIRLAR'ına.

- BİLİNEN SINIR (dk-p345f DÜŞÜK-1, BM-253-SORU-P345F ölçütüyle — ÖNCEDEN VAR, v2.5.2'de de): S-P345F-1 sınırı yeni yılda İŞLEM OLMADAN da görünür — yıl içinde karta bağsız + taksite bağlı tahsilat + Taksit İadesi olan şüphesiz kartta ilk devirden sonra devirli Gecikmiş 800 ↔ devirsiz 1.000, dilim / taksit dağılımı ters (bakiye, rapor Toplam, Mizan aynı); aynı kök (devir açılışı paranın türünü tutmuyor) — tam çözüm 2.5.4. S-P345F-2 kapsamına (dk-p345f yorum 3) Geciken Taksitler ve WhatsApp sıradaki taksit ekranları da girer (ÖNCEDEN VAR, üç kodda).

- BİLİNEN SINIR ADAYI (P4b; teslim notuna, aday kapısında yeniden okunur): (a) iki ardışık devirde (K₁, K₂) K₁'den gelip K₂'de yeniden devredilen kalem Açık Faturalar'da özgün belgeye bağlanmaz — Fatura Tutarı devredilen tutar; (b) devirli dosyada Stok Hareket Özeti'nin dönem başı K+1'den önce seçilirse devir açılışı Giriş'te kalır (devredilen yılın hareketleri arşivde) — devirli ≠ devirsiz. (c) DENENMEYEN — hız kabulünde devirli hareketsiz cari kartı okuması ÖLÇÜLMEDİ (veride hareketsiz devirli cari yok; D BM-253-HIZ-D0-SON).
