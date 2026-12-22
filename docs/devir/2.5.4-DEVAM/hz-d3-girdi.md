# 2.5.4 HAZIRLIK — D3 — Devir ekranı ve Devir Raporu metinleri: PLAN KAPSAMI + KARAR VE BULGU KAYITLARI (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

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

- SONRAKİ SÜRÜME (D BM-253-MSUX-R, 2 / 4: DEVİR EKRANLARI): (5) devir ön denetiminin KDV iletisinin 4. adımı 'Ön İzleme'yi yeniden başlatın' diyor, düğmenin adı 'Yeniden Denetle'; (6) Onay adımında 'Onaylamak İçin Şirket Kodu' kutusu kodla dolu geliyor (öneri: boş gelsin — davranış kararı, kullanıcıya sorulur); (7) Devir Raporu PDF'inin üst bilgi kutularında metin kesiliyor ('Borç ve Alacaklar…', '590 / 591 vergi ön…'); (8) Devri Geri Al'dan sonraki açılışta sonuç bildirimi yok (kart 'sonucu kontrol edin' diyor); (9) rapordaki Kapanış bölümünün 'Fark' sütunu kapanış tutarını gösteriyor (öneri: 'Kapanış Tutarı'); (10) devirli çalışma yılında Cari Mizanı'nın geçen yıl süzgeci tek sıfır satır (Epsilon 0) gösteriyor; (11) 390 px'te Durum tablosu kart içinde yana kayıyor, 'İşlemler' sütunu ilk bakışta görünmüyor, Devir Raporu ~7.000 px uzun; (12) düzeltme oturumunda etkin Kural Farkı fişi kilidin geri alınmasını reddederse ileti Yönetim'i gösteriyor (oturumda pratikte erişilmiyor).

- SONRAKİ SÜRÜME (D BM-253-DKMSUX-R — dk-msux'un DÜŞÜK'leri; sayılar doğru): (1) Yönetim'deki Bitir onayında 'kilit geri konmadı' hatırlatması yok (şerittekinde var); (2) kilit geri konmadan bitirilen yenilemeden sonraki oturum geriye alınmış kilitle açılır ve pencere o günü gösterir (açılış ve arşiv kilidi doğru) — öneri: Bitir oturumun kilidini devirdeki güne kendisi alsın; (3) fatura kartındaki 'Silmek / Düzenlemek için dönem kilidi açılmalı.' sözü oturumda yer söylemiyor; (4) oturumda girilen 30.12 POS tahsilatının valörü Ocak'taysa bankaya geçişi hemen yazılıyor, Bitir 'Düzeltme Yeni Yıla Dokunuyor' ile duruyor (kilitten bağımsız, önceden var olduğu eski kopyada koşulmadı); (5) ana ekrandaki ileti pencerelerinde (ör. bakım kartı) 'Nereye' düğmesi bağlı değil — Yönetim'dekiler çalışıyor; (6) etkin düzeltme fişi olan dosyada Ters Kaydet ve yeni düzeltme fişinin düzeltme oturumunda açılması (B seçeneği; kâhin + dar kontrol ister).

- DAR KONTROL C (D BM-253-DKC-R; 20.11 kuralı / KARAR REVİZYONU): (a) DÜŞÜK-1 — saf teste 'ad tanınıyor, alan dolu, başlık yok' durumu (beklenen '… · <alan>'; kişiyi başlıktan ayrıştıran kodu yakalar); (b) DÜŞÜK-2 — Devir Raporu 'Listeler' bağ satırlarında iç kimlik yerine belge no + tarih + cari adı (2.5.2'den beri; BİLİNEN SINIR adayı, teslim notuna); (c) DOĞRULANMADI — tazeleme beklenirken ön izleme yeniden başlatılırsa eski yanıtın yenisinin üstüne yazılması (sunucu 409 ile korur); (d) DENENMEYEN — iki sekme / iki kullanıcı aynı devir ekranında, Denetle sürerken adım değiştirip dönme, 2.5.2 arşivinin üstüne yeni kodla Devri Yenile, Muhasebe rolüyle ve geri yüklenmiş şirkette saklı 2.5.2 raporu, iki şirket, birden çok durma nedeni.

- DZ1 (D BM-253-DZ1-YK; 20.11 kuralı / BİLİNEN SINIR adayı): (a) Devir Raporu 'Modüller' stok satırlarının sırası ürünün iç kimliğine göre (kullanıcıya rastgele sıra görünür; önceden de böyle, sayı aynı) — Stok Kodu / ad sırası önerisi; (b) 2.5.2 saklı raporlarında 'Hareketler' satırları iç ada göre sıralı, çeviriden sonra Türkçe adlar alfabetik görünmez (K1: satır sırası aynen — BİLİNEN SINIR adayı, teslim notuna); (c) dar kontrol B'nin Geri Al betiği pencere ifadesini kendi içinde kurduğundan DZ1'den sonra yanıltıcı 'false' der (test aracı); (d) e2e ekran görüntüsünde 'Denetim Tamam' kutusu üst çubuğun altında kalıyor (test düzeni).

- P3a (D BM-253-D0-R; ÖZ ELEŞTİRİ (4) — ajanın önerdiği yeni görünüm kararı sürüm ortasında alınmaz): (a) arşiv ana sayfasında Tahsilat Takvimi şeridi ('2 gecikmiş') ve Anlık Durum'daki gecikmiş taksit yazısı arşivde de çıkıyor (B 233 yalnız hatırlatma bandını istedi); (b) Devir Yedekleri listesinde başlık sunucu saatiyle yazılıyor — UTC sunucuda aynı yedek iki saatle görünebilir (gerçek kurulumda yerel saat; BİLİNEN SINIR adayı); (c) yedek adının saati sahte saatli testte gerçek saat (yalnız test); (d) Devir Raporu tablosu 600 px'te yana kayar (kart düzeni ayrı tasarım).
