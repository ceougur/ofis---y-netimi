# 2.5.4 HAZIRLIK — D6 — Dönem Kilidi kaldırma / yeniden koymada bekleme (yalnız fark edilir yavaşlık): PLAN KAPSAMI + KARAR VE BULGU KAYITLARI (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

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

- 2.5.4'E (KULLANICI KARARI 09:32 UTC — D BM-253-SORU-3, AYNEN: "diğer sürümde daha fazla iyileştirme olabilirmi bakarız"): Dönem Kilidi kaldırma / yeniden koyma (100 binlik veride ~24 / ~23 sn; sunucu bu sürede öbür isteklere yanıt vermiyor) ve kilit değişmeden açılış (~20 sn) için ek hız iyileştirmesi — yöntem 2.5.4 planında, hacim bütçesiyle (ders 47; atomik yazmada olay döngüsüne sıra verilmez — yöntem buna göre seçilir). 2.5.3 teslim notunun BİLİNEN SINIRLAR'ına ölçülen sayılarla girer. — 21.12 ölçümü (P1 ailesiyle; temiz 100 bin, 2.532 işaretli iade): kaldırma 22,8 sn, yeniden koyma 35,4 sn, kilit değişmeden açılış 25,0 sn (D BM-253-P1F-HIZ-SON; S-P1F-HIZ-1 = A — D BM-253-SORU-DKP1G).

- P1F-HIZ-KILIT (BİLİNEN SINIR — KULLANICI KARARI 13:45 UTC 21.12: S-P1F-HIZ-1 = A, D BM-253-SORU-DKP1G; 2.5.4 Dönem Kilidi hız işine (A, 2.5.4'E satırı); D BM-253-P1F-HIZ-SON): temiz 100 bin (sentetik), 2.532 işaretli iade: Dönem Kilidi'ni yeniden koyma 26,9 → 35,4 sn (çalışma dalı → P1 ailesi), kilidi kaldırma 29,3 → 22,8 sn (ikisi birlikte ~56 → ~58 sn), kilit değişmeden açılış 20,7 → 25,0 sn (tek örnek), ilk açılış 70,6 → 59,5 sn; 2.5.2'ye göre hepsi hızlı (yeniden koyma 43,0, kaldırma 45,0, açılış 55,4 sn — BM-253-SORU-3). Sunucu bu sürelerde öbür isteklere yanıt vermiyor. Ölçülen sayılarla teslim notunun BİLİNEN SINIRLAR'ına.

- BM-253-KAPI-SON-4 (02:47 UTC 22.12.2026; ANA OTURUM; kanıt yedek-ana d3/son): HIZ TEK GEÇİŞ (100 bin temiz veri; v2.5.2'nin programı → son aday; özel kilitle tek başına, sekiz ölçümün hepsi geçerli) — BULGU 0 (ölçüt: ≥ 1 sn VE ≥ %20 yavaşlama). HIZLANAN: Dönem Kilidi ileri 39,5 → 5,0 sn, kilidi kaldır 50,9 → 23,5 sn, yeniden koy 46,7 → 34,9 sn, kilitli iadeli dosyada açılış 65,8 → 24,1 sn, ilk açılış ~72 → ~61 sn. YAVAŞLAYAN (ölçütün altında): devrin takası 45,4 → 51,0 sn (+%12), ikinci ön izleme 14,3 → 15,8 sn (+%11); raporlar +0,1 – 0,4 sn. Yanıt özeti farkları yalnız 2.5.3 kararlarının değiştirdiği yanıtlarda (aile kapılarında okundu). SON ADAYIN YEREL KAPISI BÜTÜNÜYLE TAMAM: tam test 8.163, kâhin, komşu 6.137, gerçek veri 4 / 4, ekran senaryoları 1.607, ekran yürüyüşü, hız.

- BM-253-SORU-3 (KULLANICI KARARI 12.12.2026 09:32 UTC; AYNEN: "şuana kadar ki hız bütçeleri uygun, diğer sürümde daha fazla iyileştirme olabilirmi bakarız" — 09:32 UTC ara raporunda bildirilen Dalga 0 hız sonuçlarının yanıtı; S-HIZ-D0-1 seçenekleri yazılmadan geldi): Dalga 0 hız sonuçları KABUL, hız turu AÇILMAZ. ÖLÇÜLEN (ABBA, temiz 100 bin, TZ=UTC; TABAN = t253-taban (v2.5.2 kodu), YENİ = t253-d3e; iki taban + iki yeni koşunun medyan ortalaması; dört koşu GEÇERLİ, başta yük ≤ 1,0): K8 / P0 (200 işaretli iade yazımı; işaretli iade belgesi 2.532) — kilit ileri 38.441 → 5.005 ms (bütçe ≤ 5.511 İÇİNDE; olay döngüsü en çok 36 ms); kilit kaldır 45.010 → 24.442 ms (bütçe ≤ 5.000 AŞTI; olay döngüsü en çok 24.931 ms — sunucu bu sürede yanıtsız; tabanda 42.983–48.050 ms); kilit yeniden koy 43.016 → 22.816 ms (bütçe ≤ 5.000 AŞTI; olay döngüsü en çok 22.985 ms; tabanın bu ölçümdeki döngü değeri 0 — okunamadı, ders 4); kilit değişmeden açılış 55.392 → 20.326 ms (bütçe ≤ 17.800 AŞTI); ilk açılış (bir kerelik tam kurma) 57.355 → 56.696 ms (bütçe yok); iade yazımı, kart görünümü, kart listesi, cari kartı, kilitli taksit tahsilatı ±%10 içinde; açılış sonrası kart görünümü 72,5 → 83,0 ms (+10,5 ms, iki sırada aynı yön — kullanıcıya ayrıca gösterilir). P4b / P3a okumaları (devirsiz + programın kendi yoluyla devredilmiş 100 bin): kabul anında 4 koşunun 3'ü bitmişti — sonucu dört koşu bitince ayrı satırda (beklenen / bütçe aynı betik başlığında). SONUÇ: kilit kaldır / yeniden koy ve kilit değişmeden açılış için ek iyileştirme 2.5.4'te (B); 2.5.3 teslim notu BİLİNEN SINIRLAR'a bu sayılar. Kanıt: claude/ajan-253-ana yedek-ana/d3/hiz (hiz.txt, k8-*.json, ozet-hiz.py).
