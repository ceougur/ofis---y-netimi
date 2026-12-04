# D4a TUR 8 — İş 0: yeniden üretim, nasıl bozulur, kısa tasarım (koddan ÖNCE)

Taban: `t252-d4a8-taban` = 5eb8ca81b (D4a TUR 7 ucu). Yeniden üretim tabanın AYRI seyrek kopyasında (`/dev/shm/d4a8-eski/kod`), programın KENDİ API'siyle, sahte saat (05.01.2027),
iki saat diliminde (UTC ve Europe/Istanbul). Betikler ve ham çıktılar: `docs/kanit/2026-12-04/d4a8-is0/` (komut: `TZ=<tz> HUKUK_LICENSE_URL=http://127.0.0.1:9 node uret8.mjs <kod kökü> <senaryo>`,
`node k4a1.mjs <kod kökü>`). UTC ↔ İstanbul çıktıları rastgele kimlikler ve "Son işlem tarihinin üzerinden N gün geçti" dışında AYNI (pos-temel, pos-iade-ocak, kdv-mahsupsuz, kdv-mahsuplu, k4a1).

## (a) POS — tabanda

Senaryo (TUR 7 §12): Ziraat Vadesiz + "Ziraat POS" (oran %2,5, valör 2 iş günü, komisyon iadesi oransal); 01.12 400 TL POS (bankaya geçti), 30.12 800 TL POS (komisyon 20, valör 04.01.2027);
31.12 23:00'te "Şimdi Aktar"; saat 05.01.2027.

Ön izleme DURDURUR (AYNEN):
- başlık "Bankaya Geçmemiş POS Tahsilatı Var"
- ne oldu "Devir için son işlem tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatı var: Ziraat POS 780,00 TL."
- neden "Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor; devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor."
- ne yapmalı "Banka › POS'ta valörü 31.12.2026 ya da öncesi olan bütün POS tahsilatlarının bankaya geçişini işleyin." / "Valörü 31.12.2026 tarihinden sonra olan (bankaya yeni yılda geçecek) tahsilat varsa bu sürümde devir yapılamaz; destek ekibine başvurun." / "Bekleyen tahsilat kalmayınca Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın."
- nereye "Banka › POS"

Devirsiz dosya (hedef): 05.01 öncesi 102 390 / 108 780 / 653 30 (alt 102.01 390, 108.01 780; Banka › POS bekleyen net 780,00 brüt 800,00, 1 kalem); 05.01 aktarımından sonra
102 1.170 / 108 0 / 653 30; Ocak: 102 borç 780, 108 alacak 780, 653 Ocak hareketi YOK; bekleyen 0; Mutabakat yeşil.

| alt durum | tabanda ön izleme | devirsiz sonra (102 / 108 / 653 toplam; Ocak 108) |
|---|---|---|
| temel (30.12 800, valör 04.01) | DURUR "Ziraat POS 780,00 TL" | 1.170 / 0 / 30; Ocak 108 A 780 |
| valör K'den önce (24.12, valör 28.12) | durmaz; devir 'done'; devirli = devirsiz (102 1.170, 108 0) | — |
| valör tam K (29.12, valör 31.12) | durmaz; devir 'done'; devirli = devirsiz | — |
| K'de satılıp Ocak'ta iade (03.01 400 TL, oransal komisyon iadesi) | DURUR 780,00 | 780 / 0 / 20; Ocak 108 B 10 / A 790; 653 Ocak A 10 |
| iki POS / iki banka (Ziraat 800 + Garanti 500, 30.12) | DURUR "Ziraat POS 780,00 TL ve Garanti POS 487,50 TL" | 102.01 1.170, 102.02 487,50; 108 0; 653 42,50; Ocak 108 A 1.267,50 |
| komisyon sıfır | DURUR "Ziraat POS 800,00 TL" | 1.200 / 0 / yok |
| taksitli (15.12 1.200 TL, 3 taksit, ilk valör Ocak sonrası) | DURUR "1.158,00 TL" | 05.01'de aktarılacak kalem yok; 108 1.158 sabit, 653 52 (Aralık 10 + 42) |
| KDV kipi (sağlayıcı ödeme kuruluşu, vergi hariç) | DURUR "Ziraat POS 800,00 TL" (brüt — kesinti 320'ye valörde) | 102 1.164 / 108 0 / 653 0; Ocak 102 B 776, 108 A 800 |

Komisyon kaleminin yeni yılda yeniden türetildiği yer (kök neden): `server/lib/devir/apply.mjs` pruneNewYear (pos_sales / pos_items budaması, satır ~398–401) yalnız
"tarihi ≤K VE bütün kalemleri ≤K'de bankaya geçmiş" kaydı siler — açık (bekleyen ya da K'den sonra geçen kalemli) ≤K satış yeni yıl dosyasında KALIR (tablo sınıfı "acik-kalir").
Yeni yılda `server/lib/bank/pos-commission.mjs` `salesSql` (satış günü maddesi; `routes/ledger.mjs:307` `out.posCommission` → `general-ledger.mjs` ~761–790 `pos-commission:<kayıt>` maddesi)
bu kaydın 30.12 tarihli B 653 / A 108.01 = Σσ maddesini YENİDEN türetir; aynı kümeyi `commissionByPos` (defter beklenenleri, money-lines groups) ve `commissionTrial` (Alt Hesap Mizanı)
da okur. Arşivde de aynı madde var → komisyon iki kez sayılır (bu yüzden TUR 7 durdurdu).

## (b) S-D4A2-1 KDV — tabanda

Senaryo (ana oturumun ölçümü): Kasım satış KDV 200 / alış 100 + Kasım mahsubu; Aralık satış KDV 400 (S-12 2.000), alış KDV 800 (A-12b 4.000), Aralık tarihli Ocak dönemli alış KDV 60
(A-12 300, KDV İndirim Dönemi 2027-01); Ocak satış KDV 140 (S-01 700).

| | Aralık mahsubu YOK | Aralık mahsubu VAR |
|---|---|---|
| ön izleme | DURDURMAZ; yalnız UYARIR "Önce Aralık Mahsubunu Yapın" ("Aralık 2026 KDV Mahsup Fişi yapılmamış.") | DURDURMAZ |
| kuru koşu / takas | 'done' / 'done' | 'done' / 'done' |
| plan vergi satırları | 191 2026-12 800,00 (önceki yıl), 191 2027-01 60,00, 360 −100,00, 391 2026-12 −400,00 (önceki yıl) | 190 400,00, 191 2027-01 60,00, 360 −100,00 |
| devirsiz Ocak (KDV Özeti) | önceki dönemden devreden 400,00; sonraki döneme devreden 320,00 | aynı |
| devirli Ocak (KDV Özeti) | "Ödenecek KDV 80,00" — devreden YOK (YANLIŞ: devirli ≠ devirsiz) | devreden 400,00; sonraki 320,00 (= devirsiz) |
| devirli Aralık mahsup ön izlemesi | engel "Aralık 2026 kapanmış dönemde (31.12.2026 ve öncesi); mahsup fişi yazılamaz." — mahsup artık yapılamaz | — |

Nerede tutuluyor: mahsup kaydı `vat_offsets` (ay, ay sonu tarihi, durum active / reversed, Hesaplanan / İndirilecek / devreden / ödenecek); ayların 391 / 191 hareketi Ana Defter yevmiyesinden
(`server/routes/tax.mjs` figureTable: 391 belgenin ayı, 191 "KDV İndirim Dönemi" (`invoices.vat_period`, belge ayından farklıysa) ayı, mahsup maddeleri hariç; devrin vergi açılışı
`voucher-open:devir-vat:<devir>:<dönem>` kendi dönemine). Devir planı vergi hücreleri `server/lib/devir/plan.mjs` vatCells (191 / 391 dönem boyutlu).

## (c) BM-K4A-1 (1) — tabanda yeniden üretim (KOD YOK)

| alt durum | tabanda (iki TZ aynı) |
|---|---|
| (A) etkin fiş K−1'den önceyi düzeltiyor (kilit 30.06 → fiş 01.07.2026 → kilit K); yeni fark yokken | DURDURUR boş — gereksiz durma YOK |
| (A) aynı, yeni fark 2.000,00 | DURDURUR yalnız 'Kural Farkı Eski Yılda Düzeltilmeli'; adımlarda Ters Kaydet YOK; adımlar sırayla yürür (kilit 30.12 200, fiş 31.12, kilit K 200, ön izleme boş) — TUR 7 BM-K2-1 ile KAPANMIŞ |
| (B) etkin fiş YENİ YILDA (kilit K → fiş 01.01.2027) ve kilit fişin tarihinden ileride (31.01.2027); yeni fark | iletinin ilk adımı "Önce Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2027-000001 (01.01.2027) fişini Ters Kaydet ile geri alın; fiş etkinken kilit 30.12.2026 gününe alınamaz." → Ters Kaydet 409 "Ters Kayıt Fişi 01.01.2027 tarihli; 31.01.2027 ve öncesi kapatılmış (kilitli) dönemdir." — İLETİ ÇIKIŞSIZ (bulgu SÜRÜYOR). İkinci madde 'Kural Farkı Fişi Yeni Yılda' da ilk adımı aynı Ters Kaydet ("Yönetim › Sistem › Kural Farkı Düzeltme'de bu fişi Ters Kaydet ile geri alın."). Gerçek çıkış (sunucunun kendi kilit iletisinin adımları): kilit 31.12 (200) → Ters Kaydet (200) → kilit 30.12 (200) → fiş 31.12 → kilit 31.01.2027 → ön izleme boş |

Karar gereği bu turda KOD YOK (S-DKK4A-1 = A: ileti / ipucu kilit ailesinde tek yerden; devir ön denetimi o işlevi KİLİT 4b-2'den sonra kullanır).

## (d) Nasıl bozulur (testler bu listeden)

1. Sıra: POS satışı → devir → Ocak aktarımı; aktarım devirden ÖNCE (05.01'de devirsiz aktarım, sonra devir) — açılış yalnız K bakiyesi; iade aktarımdan önce / sonra.
2. Ad / kod değiştir: POS adı ya da banka adı devirden sonra değişir — açılış POS kimliğine bağlı (alt hesap 108.NN), ada değil.
3. Sil + aynı adla yeniden aç: devirli dosyada POS tanımını silip aynı adla yeni POS — eski bekleyen kalemler eski POS'a bağlı; yeni POS yeni alt hesap.
4. Eski sürümden gelen veri (v2.5.1 gerçek koduyla üretilmiş; İş 3).
5. Yarıda kesilen devir (takas işi) — açılış tek işlemde; kesilince yazılmaz (D4b'nin aynı düzeni).
6. Yedekten geri yükleme / Devri Geri Al → yeniden devir: açılış fişi devir izli (fin_events.devir_run) — Geri Al / Yenile bulur.
7. Devirli ↔ devirsiz: devirsiz dosyada POS komisyon sorgusu, Ana Defter, Mutabakat, Banka › POS, Alt Hesap Mizanı bayt bayt aynı (devir tabanı yokken koşul hiç çalışmaz).
8. İki şirket: devir tabanı şirket dosyasının kendi ayarı — öbür şirketin sorgusu değişmez.
9. Gece yarısı İstanbul ↔ UTC: 31.12 23:00 İstanbul (UTC 20:00) aktarım; satış tarihi gün metni (karşılaştırma ISO gün).
10. K günü / K+1 günü kayıt: K günü satış (≤K, dışlanır), K+1 satış (dışlanmaz).
11. Ocak'ta K öncesi POS satışının iadesi (iade yeni kayıt, tarihi Ocak — dışlanmaz; komisyon iadesi Ocak'ta).
12. Taksitli: bir taksit ≤K'de bankaya geçmiş, öbürleri bekliyor — kayıt yeni yılda kalır; ≤K'de geçmiş kalemin kesintisi beklenene İKİNCİ KEZ düşülmemeli (gün fişi arşivde).
13. KDV kipi POS (vergi türü KDV): komisyon kümenin DIŞINDA — açılış brüt; valörde 320.
14. İkinci devir (2027 → 2028): taban en büyük kesim; 2026 satışı 2027 dosyasında zaten yok.
15. KDV: mahsupsuz ay K'den önce ama KİLİTLİ (Dönem Kilidi ay sonundan ileride) — mahsup yazılamaz; sonraki ay mahsup edilmiş (sıra kuralı) — önce sonrakini geri almak gerekir; Aralık tarihli Ocak dönemli belge (durdurmaz); yalnız Ocak dönemli belgesi olan Aralık; hareketi sıfır olan ay; önceki devirli yıl (taban öncesi aylar sayılmaz).

## Kısa tasarım

### İş 1 — POS açılışı (BM-D4A7-1 = A)
1. `server/lib/bank/pos-commission.mjs`: devir tabanı alt sorgusu `DEVIR_BASE_SQL` (devir.years ayarının en büyük geçerli kesim tarihi; `devirBaseOf` ile aynı süzgeç — yıl 2000–2999, kesim YYYY-AA-GG;
   ayar yoksa NULL). Satış günü kümesi (salesSql, commissionByPos'un satış kısmı, commissionTrial'ın satış kısmı) `AND NOT COALESCE(s.date <= (taban), 0)`; commissionByPos'un gün fişi kısmı
   `AND NOT COALESCE(i.settled_on <= (taban), 0)` (≤K'de geçmiş kalemin gün fişi arşivde — beklenenden düşülmemeli; commissionTrial ve settledSql zaten fin_events'e bağlı / gün fişi
   kimliğiyle eşleşir). Devirsiz dosyada taban NULL → koşul her satırda doğru → SONUÇ AYNEN (eşdeğerlik testi). Defter rotası / büyük defter türetmesi / açılış dosyası DEĞİŞMEZ.
2. `server/lib/devir/apply.mjs` writeOpenings: planın `posTerminali` dolu 108.NN satırı (bankaHesabi boş) → K+1 tek Banka Fişi (açılış türü), satırlar: B (ya da A) role 'pos' 108 / POS'un alt hesabı,
   ref = POS; karşı role 'opening' (500 → defterde 519; 108.00 açılışının eşi). Başlık counterRef = POS (gün fişiyle aynı düzen), origin 'devir', devir izli (devir_run). 'yazılmadı' listesinden
   POS kalkar; POS tanımı yazım anında bulunamazsa 'yazılmadı' (takas şartı tutar — devir durur).
3. `server/lib/devir/preflight.mjs` 'pos-bekleyen' DURDURUR ve `server/routes/devir.mjs` takas başlatma reddi KALKAR (alt durum tablosunun hepsi devirli = devirsiz çıkarsa). `iletiler.mjs`
   'pos-bekleyen' şablonu kaldırılır.

### İş 2 — KDV mahsubu ön denetimi (S-D4A2-1 = A)
1. `plan-reader.mjs` preflightFacts: Ana Defter yevmiyesinden (live) ≤K ve devir tabanından sonraki aylar için Hesaplanan (391, belgenin ayı) / İndirilecek (191, KDV İndirim Dönemi ayı) —
   routes/tax.mjs figureTable kuralıyla (mahsup maddeleri hariç); dönemi K'den sonra olan tutar sayılmaz. Etkin (status active) mahsubu OLMAYAN ve tutarı sıfırdan farklı her ay →
   `facts.kdvMahsupsuz` = [{ ay, hesaplananMinor, indirilecekMinor, kilitli, sonrakiMahsup }]. İndirilecek, KDV Mahsubu ekranının ön izlemesiyle aynı (önceki mahsuplardan sonra girilen
   azaltan kayıt — S4 — düşülür).
2. `preflight.mjs`: liste doluysa DURDURUR 'kdv-mahsup-yapilmamis' — kararın (2) cümlesi; ayların hepsi tek maddede; Devir Raporu durdurur listesinden okur (ön izlemenin sonucu).
3. Eski UYARIR 'aralik-mahsubu': Aralık mahsupsuz ve hareketliyse yeni DURDURUR aynı şeyi söyler → yalnız durdurma yokken (hareketsiz Aralık) kalır.

### İş 3 — v2.5.1 zinciri hacmi (zaman kalırsa; değilse sonraki tura).
