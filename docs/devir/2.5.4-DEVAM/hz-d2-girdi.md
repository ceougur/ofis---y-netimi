# 2.5.4 HAZIRLIK — D2 — Devri Yenile düzeltme oturumunun iki durağı + oturumun küçükleri: PLAN KAPSAMI + KARAR VE BULGU KAYITLARI (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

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

- SONRAKİ SÜRÜME — 2.5.4'ÜN İLK DÜZELTMELERİ (D BM-253-DKMSUXC-R, S2; ÖNCEDEN VAR, v2.5.2'de de aynı; iki kez yeniden üretildi) — BİLİNEN SINIR: taksitli satış faturasının iadesi Devri Yenile düzeltme oturumunda girilirse Bitir '1 kart hem oturumda hem yeni yılda değiştirilmiş' diye durur (yeni yılda kimse değiştirmedi). ÇIKIŞ YOLU: Vazgeç → Devri Geri Al → iadeyi gir → yeniden devret (devirde sorun yok). KÖK NEDEN: devir yeni yılda taksit kartının fatura bağını boşaltıyor, Yenile'nin 'devrin değiştirdiği alanlar' listesi bunu saymıyor. Düzeltmede yeni yıldaki boş bağ korunmalı; komşu: fatura iptali, kart taşıma.

- SONRAKİ SÜRÜME (D BM-253-DKMSUXC-R, S3; ÖNCEDEN VAR, v2.5.2'de de aynı) — BİLİNEN SINIR: düzeltme oturumunda yanlışlıkla devir gününden SONRAKİ tarihle kayıt girilirse Bitir doğru durur; ama iletinin 1. adımı (kaydı sil) yetmez, Bitir yine aynı nedenle durur. ÇIKIŞ YOLU: iletinin son adımı (Vazgeç). Neden (silmenin izi yeni tarihli sayılıyor) 2.5.4'te okunacak.

- SONRAKİ SÜRÜME (D BM-253-DKMSUXC-R, D-1 ve D-2; DÜŞÜK): başka pencereden gelen kilit isteği süren dondurmanın durmasını beklerken Bitir'e basılırsa istek genel hata iletisi alıyor (kilit uygulanmıyor, Bitir doğru; yalnız kancayla uzatılmış dondurmada görüldü) → açık Türkçe ileti; 'kilit değişmediyse oturum yazmaz' koşulu yeni iki kabul testinde tutulmuyor → kalıcı test.

- SONRAKİ SÜRÜME (D BM-253-DKMSUX-R — dk-msux'un DÜŞÜK'leri; sayılar doğru): (1) Yönetim'deki Bitir onayında 'kilit geri konmadı' hatırlatması yok (şerittekinde var); (2) kilit geri konmadan bitirilen yenilemeden sonraki oturum geriye alınmış kilitle açılır ve pencere o günü gösterir (açılış ve arşiv kilidi doğru) — öneri: Bitir oturumun kilidini devirdeki güne kendisi alsın; (3) fatura kartındaki 'Silmek / Düzenlemek için dönem kilidi açılmalı.' sözü oturumda yer söylemiyor; (4) oturumda girilen 30.12 POS tahsilatının valörü Ocak'taysa bankaya geçişi hemen yazılıyor, Bitir 'Düzeltme Yeni Yıla Dokunuyor' ile duruyor (kilitten bağımsız, önceden var olduğu eski kopyada koşulmadı); (5) ana ekrandaki ileti pencerelerinde (ör. bakım kartı) 'Nereye' düğmesi bağlı değil — Yönetim'dekiler çalışıyor; (6) etkin düzeltme fişi olan dosyada Ters Kaydet ve yeni düzeltme fişinin düzeltme oturumunda açılması (B seçeneği; kâhin + dar kontrol ister).

- NOT (D BM-253-DKMSUXB-R — dk-msuxb'nin sonraki sürüme yazdıkları): (1) oturumda kilidi devir gününden İLERİ almak yeni yılın kilidine taşınmaz (çalışma yılının kendi kilidi kalır — pencerenin metni de bunu söyler; tasarım gereği, değişmez); (2) kilit penceresindeki ret kartı 1366 px'te uzuyor, 'Kilitle' için kaydırmak gerekebiliyor; reddedilen gün yerine alana şimdiki kilit yazılıyor (görünüm).

- SONRAKİ SÜRÜME (D BM-253-MSUX-DUZ3; ana oturumun kod okuması — ÖNCEDEN VAR, 2.5.2'den): program kapanırken açık Devri Yenile düzeltme oturumunun şirket örneği ayrıca kapatılmıyor (arşiv örnekleri kapatılıyor); süreç bitince işletim sistemi bırakıyor, veri etkisi yok — kapanışa bir satır eklenmesi önerisi.

- BM-253-DKMSUXC-R (23:39 UTC 21.12.2026; ANA OTURUM): MS / UX düzeltme ailesinin SON dar kontrolü dk-msuxc BİTTİ (yedek dalı claude/ajan-253-dk-msuxc, ucu 74f7c3a8b): KARARA AYKIRI / GERİLEME YOK — YÜKSEK / ORTA YOK. 5 elle + 28 tohumlu rastgele kilit × fiyat × alış × iade × satış dizisi: oturum ekranları kâhinle 0 fark, tamamlanan her Bitir'de arşiv ve yeni yıl 0 fark; dondurma sürerken Bitir / Vazgeç / süre aşımı / kapanış doğru, açık dosya yok; devirsiz kilit ve kilitsiz oturum önceki sürümle bayt bayt aynı. ANA OTURUMUN DENETİMİ (ders 6, 14, 16; betikler kök ana-yk/dkmsuxc-betik): S1 'devir kilitli yılın stok değerini değiştiriyor' → PROGRAM HATASI DEĞİL: ürün fiyat geçmişi kartın değişiklik saati değişince yazılır; inceleme betiğinde saat donuktu (kart açılışı ile fiyat değişikliği aynı saniyede). Akan saatle (kart Haziran'da / Ocak'ta / aynı gün birer dakika arayla) iki TZ'de arşiv 700,00 = devirden önceki değer = yeni yılın açılışı. S2 (taksitli faturanın iadesi düzeltme oturumunda girilince Bitir 'iki yerde değişmiş' diye duruyor) ve S3 ('devir gününden sonraki kayıt' durağında kayıt silinse de Bitir yine duruyor) YENİDEN ÜRETİLDİ — yayındaki v2.5.2'de de AYNEN var (gerileme değil; veri / arşiv / yeni yıl değişmiyor, program duruyor) → B (2.5.4'ün ilk düzeltmeleri) ve BİLİNEN SINIR; yeni kod turu açılmadı (DÖNGÜ FRENİ (2); kullanıcıya gösterildi, 2.5.3'e alınmasını isteyebilir). D-1, D-2 DÜŞÜK → B. AİLE KAPANDI: kod t253-msux-aday3 (4e22e27ad); birleşik aday t253-son-aday2 (fd221fd96) tam testi bitince çalışma dalına (ders 35).

- BM-253-DKMSUX-R (21:24 UTC 21.12.2026; ANA OTURUM): dk-msux BİTTİ (yedek dalı claude/ajan-253-dk-msux ucu 3c6b391f3; rapor orada docs/devir/2.5.3-DEVAM/dk-msux-rapor.md; model ve efor ajanın kaydından denetlendi; ~19 dk). HÜKÜM: YÜKSEK 0, GERİLEME 0, KARARA AYKIRI ORTA 2 — ikisi ana oturumca aynı betiklerle YENİDEN ÜRETİLDİ (ana yedek yedek-ana/d3/msux/dk). Para sonucu sağlam: dört kilit biçimi ve KDV mahsuplu akışta yeni yıl kâhinle 0 fark (bütün raporlar), 'Kapatılacak Fatura' Kalan'ı 22 cari biçiminde devirsizle aynı (eski kodda 18 satır farklı). BULGU 1: büyük şirkette (dondurma > 5 sn) kilit yeniden konur konmaz Yönetim'deki ikinci Bitir'e basılınca yenileme 'Dondurması Sürüyor' diye duruyor, yeniden açılan oturumda dondurma hiç sürmüyor; kartın 'bekleyin' adımı çıkmaz, 'Nereye' çalışma yılının kilidini açıyor. BULGU 2: etkin Kural Farkı Düzeltme Fişi'nin düzelttiği dönemde kilit oturumda geriye alınamıyor (kural doğru) ama iletinin adımı (Ters Kaydet) oturumda yapılamıyor. İKİSİ DE GERÇEK HATA → ailenin İKİNCİ ve SON düzeltme turu ana oturumda (DÖNGÜ FRENİ (2)): (1) kilidin açtığı dondurma Bitir'in iş parçacığında tamamlanır (oturumda arka plan yazıcısı yok — G7; bekletme ve dondurma notları kalkar, koşu kendi numarasıyla biter — değerleme kartları kilit anındaki hâlinde), Yenile bağlamında 'Nereye' oturumu gösterir; (2) ret iletisi oturumun yolunu yazar (fişin düzelttiği günden sonrası oturumda, öncesi Devri Geri Al ile) — ajanın 'KULLANICIYA SORULMALI' A seçeneği: kural değişmez, yalnız ileti; para kuralı değil → 14.11 'ÖNERİYİ UYGULA' ve 5 dk yetkisiyle uygulandı, BİLİNEN SINIRLAR'a yazılır (B seçeneği — Ters Kaydet'i oturumda açmak — 2.5.4 listesinde değerlendirilir). DÜŞÜK'ler B'ye.
