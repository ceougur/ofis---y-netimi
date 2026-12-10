# KC-39 — Cari kâhini bakımı 39 + Muhasebe kâhini bakımı 19 (K-D 7) — RAPOR

Girdi: `docs/devir/2.5.2-DEVAM/kc39-kararlar.md`. Taban `t252-s7-d` (c319431b4). Yedek dalı `claude/ajan-252-kc39`. Kodu GÖRMEYEN el (ders 5 / 40); efor high.

## Durum
- Adım 0 (kural başına yorum, KODDAN ÖNCE): 2f2613766. Adım 1–2: e939d3358 (cari), 56b9d8e24 (muhasebe + cari Y39-2 (c) iki okuma dünyası), a12577185 (mutasyon parçaları N25 / B118g), f0246529e (B158).
- Öz test iki saat diliminde GEÇTİ; eski modelde kırmızılar ve cari G3 commit edildi.
- SÜREN KOŞU: yok (tam muhasebe mutasyonu iki TZ'de bitti — §7). Ölçüm dışı her koşu yük sarıcısıyla; kopyalanabilir araçlar `docs/kanit/2026-12-10/kc39-arac-*`.

## 1. Sonuç

Kullanıcının üç yanıtı (KS38-1 = A, KS38-2 = B, KS38-3 = A) iki kâhine kodlandı; bakım 38'in iki SUS'u (bağsız / kartlı kilitli POS tahsilatının iadesi; kilit geri alınınca ayrı kalem) KALKTI ve değerle yazılıyor. 1.3'te bakım 38'in Y38-4 okuması ("kart 300 / ödenen 0") geri alındı; yeni sonuç (kart 600 / ödenen 300 / kalan 300, taksit kalanları 0 / 100 / 200) kâhinin kendi C13.4 (3) "bağlar önce" kuralından çıkıyor ve kararın "İKİ SEÇENEKTE AYNI" sayılarıyla birebir. Kod sırasında YENİ bir iki okumalı sınıf çıktı: ayrı kaleme dönmüş POS iadesinin kilidi önce tahsilattan önceye alınıp SONRA yeniden tahsilatı kapsayan güne getirilince cari kâhini "kalem dönmez", muhasebe kâhini "kalem döner" okuyor → iki kâhin de SUSUYOR ve **KULLANICIYA SORULMALI KS39-1**. Muhasebe tarafında var olan 226 senaryonun tam model çıktısı (beklenen dosyaları) HİÇ değişmedi; cari tarafında değişen beklentiler yalnız bu bakımın senaryoları (d81 / d85 / d86 / d87 / d94 + yeni d88–d95). Öz test iki saat diliminde yeşil (cari 18047/18047, muhasebe 380/380); yeni / değişen senaryolar eski modelde beklenen nedenle kırmızı (kapsam ekleri eski modelde de yeşil, adıyla yazıldı); tam muhasebe mutasyonu iki saat diliminde 460 / 460 öldü (yolda eşdeğer olmuş B158 kalan canlı SUS'a taşındı), cari mutantları iki TZ'de yakalandı.

## 2. Madde madde

| Madde | Cari (bakım 39) | Muhasebe (bakım 19) |
|---|---|---|
| 1.1 / 2.1 KS38-1 = A | Y39-1: kilitli dönemdeki (tahsilat ≤ L < iade; L iadenin yazıldığı andaki kilit) BAĞSIZ ve taksit kartına bağlı POS tahsilatının iadesi bağlı tahsilat gibi — kapanışlar değişmez, iade tutarında ayrı borç kalemi (vade = iade günü). §4 dil eki: `kart_tahsilat {yol: "pos"}`. S168 kolu SUS aynen. KODLANDI (d85 C1, d88–d91) | İ19-1: `PosIadeSus` (KD3-1a) bağsız / `taksit_karti` kolunda KALKTI — iade satırı kuyrukta ayrı kalem `odeme:<iade>`; defter (102 / 108 / 653) değişmedi. Devirli = devirsiz. KODLANDI (s191a/b, s192a/b) |
| 1.2 / 2.2 KS38-2 = B | Y39-2: kilit kalkınca ya da tahsilattan önceye alınınca kalem kalkar, tahsilat iade kadar azalır, fatura kendi vadesiyle açılır; kilit tahsilatla iade arasına alınırsa kalem KALIR; (c) geri-sonra-ileri: KS39-1 SUS (iki okuma dünyası). KODLANDI (d85 C2, d92–d94) | İ19-2: `etkin_kilit = min(yazılış, güncel)` B'yi ZATEN veriyordu (zaten var — S19 A + EK-2B 28); yeni: `kilit_izi` ile geri-sonra-ileri sınıfı KS39-1 SUS. KODLANDI (s193a–d) |
| 1.3 / 2.6 KS38-3 = A | Y39-3: bakım 38 Okuma 2 GERİ ALINDI → Okuma 1 (§3'te dayanak). KODLANDI (d81, d86, d87, d95) | İ19-6: `Kuyruk.bagla`'da iade bağında "hedefin bağsız kapanmış kısmını geri al" kart küçülmesinden ÖNCE (`ayir_once`). KODLANDI (s197) |
| 1.4 / 2.6 S-KTA2-1 = B | Y39-4: kural belgeye yazıldı (2.5.1 ve öncesinin yazdığı iade 2.5.1'deki gibi; kilit kuralları yalnız 2.5.2'nin yazdığı iadeye); dil "eski sürümün yazdığı" iadeyi kuramaz → DENENMEYEN | İ19-7: aynı; DENENMEYEN |
| 1.5 / 2.3 S-KTAPOS-1 = B | Y39-5: devirsiz üst sınır zaten var (§47 Y35-10 (b) `posIlk`); devir / bankaya geçiş dilde yok → kapsam dışı (devirli DENENMEYEN) | İ19-3: zaten var — İ18-1 (c) / s190; yeni kapsam eki s194a/b (1.200 / 300 / 500 kabul, 450 RET) |
| 1.6 / 2.4 S-KTAPOS-2 = A | Y39-6: kayıt tahsilatı dilde geçersiz işlem, stok POS ve devir yok → kapsam dışı | İ19-4: zaten var — İ18-5 / s187; yeni kapsam eki s195a/b (yakınsama: iki kayıt POS'u + stok POS) |
| 1.7 BAŞ MİMAR | Y39-7: devir yok → kapsam dışı | İ19-7: zaten var — İ17-7; yeni kapsam eki s196a/b ((a) / (b) / (c), iki bakış günü) |
| 1.8 / 2.5 S7B1-B = C | Y39-8: Excel kartı dilde yok → kapsam dışı; "S7B1-B = C — BİLİNEN SINIF" notu | İ19-5: kural (S-SUR7-1 = A) DEĞİŞMEDİ; BİLİNEN SINIF "S7B1-B = C" yazıldı; ters sıra dilde yok → senaryo DENENMEYEN |
| §3 | Y39-9: girmeyenler aynen (d82 / d83 / d84 beklentileri değişmedi) | İ19-8: aynen |

§3 (girmeyenler): S-DKA611-1 alt sınıfı zaten var (muhasebe İ17-8 / İ16-10; cari dilinde Excel kartı yok), ayrı POS iadesi kaleminin Kalan'ı ve ileti / Mutabakat iç denetimleri / Sırayla Mahsup Et / Gider Ödemesi / Gelir Tablosu / Bilanço / Ödeme Hatırlatma — dokunulmadı.

## 3. 1.3'te geri alınan okuma ve yeni sonucun dayanağı

- **Geri alınan:** bakım 38 §50 Y38-4 "Okuma 2" — Y25-3'ün "önce kartın dışındaki açık" ölçüsü iade HARİÇ, bağsız para DAHİL kuyrukta okunmuştu: 10.12 bağsız 300 SKF'nin dış 300'ünü kapatmış → D = 0 → iadenin tamamı kartı küçültür (kart 300 / ödenen 0). Dayanak gösterilen S-K4B3-2 B'nin "kartı küçültür" sözü, kullanıcının KS38-3 = A yanıtıyla "kilitsizken yazılan iade ESKİSİ GİBİ" diye netleşti.
- **Yeni sonuç (Okuma 1):** cari C13.4 (3) "bağlar önce … satış iadesinin asıl faturası — hedefini zamandan bağımsız kapatır" + C13.4 (4) "bağsız alacak KENDİ TARİHİNDE açık olan kalemlere dağılır" + C13.4 (5) "kart seçilmeden alınan tahsilat taksitleri de kapatır". İade bir BAĞ olduğu için SKF'nin kart dışındaki 300'ünü bağsız 10.12 tahsilatından ÖNCE kapatır; 10.12 tahsilatı sıradaki borca (kartın 01.02 taksiti 200 + 01.03 taksitinden 100) kayar. §40 Y28-1 (S255) bağın zamandan bağımsızlığını aynı sözle okumuştu. Muhasebede aynı kural karar (2) "bağ hedefini her durumda kapatır" + EK-1 §1.
- **Sayılar (elle; kararın sayılarıyla aynı):** kart Toplam 600 / Ödenen 300 / Kalan 300; taksit kalanları 0 / 100 / 200; bakiye 600; SKF2 300 açık; gecikmiş 15.01 300, 02.03 400, 15.03 400, 15.04 600.
- **Kapsam:** yalnız iade yazıldığı anda kilit kuralına girmeyen (kilitsiz yazılan) iade; kilit VARKEN yazılan iade (S-KLDK-2 = A / S-K4B3-2 = B) DEĞİŞMEDİ. Kod sırasında netleşen sınır: ölçü yalnız faturanın kart dışındaki kısmı iadeden az açıkken hesaplanır (d56 N2'de kart faturanın tamamını içine aldığında bakım 25'in yolu aynen); kart bu ölçüde başka kalem de tüketiyorsa SUS (Y39-3; bugünkü senaryolarda yok).

## 4. SÜRÜCÜ İÇİN

- **Cari:** `kart_tahsilat {yol: "pos"}` (girdi §4'ün tek istisnası) — kartın Taksit Tahsilatı POS'la (programda kart seçilerek alınan POS tahsilatı); Kasa'ya yazılmaz; kimliği `tahsilat_iade.tahsilat` alanında kullanılır; komisyon / valör sürücünün varsayılanı.
- **Cari:** `tahsilat_iade` kilitli dönemdeki bağsız / kartlı tahsilatta da KABUL (ayrı kalem); S168 (şüpheliden düşmüş) SUS aynen.
- **Cari:** `donem_kilitle` sırası (Kilidi Aç / Kilitle) — d94 (KS39-1) dünyasında F2 açığı ve `hareket:i2:var` YAZILMAZ (karşılaştırılmaz); bakiye ve gecikmiş yazılır.
- **Cari:** kartlı ve faturalı caride elle hareket Kalan'ı yazılmıyor (bakım 4'ten beri) — d90 / d91'de `hareket:i1:kalan` yok.
- **Muhasebe:** yeni dil adımı / alanı yok. s193d'de o carinin kalem raporları (`g`, `af`) `None` + `susmalar` KD3-1a — karşılaştırılmaz; mizan karşılaştırılır.
- **Muhasebe:** s194 taksitli POS'un taksit taksit valörü dilde yok (tek valör 16.10.2026); s195 kayıt POS'unun taksitli biçimi ve kayıt / stok POS iadesi dilde yok (yakınsama) — programda "iki taksit bankaya geçmiş" verisi DENENMEYEN.
- **Her iki kâhin:** S7B1-B = C BİLİNEN SINIF — ters sıralı Excel kartında o carinin [yükleme günü, Kayıt Tarihi) aralığındaki cari alanları ve kilitteki Mutabakat denetimi adıyla ayrılır (kâhinde senaryo yok).

## 5. SUS'a dönen ve SUS'tan çıkan anahtarlar

- **SUS'tan ÇIKAN (cari):** Y35-10 (c) "kilitli dönemdeki tahsilat" kolu (bağsız + kartlı): d85 `adim:i1:durum`, `k1:cari:C1:bakiye`, `k1:cari:C1:gecikmis`, `k1:fatura:F1:acik` (+ `gosterilen`, `liste:gosterilen`), `k1:hareket:i1:var`, takvim / projeksiyon `i1`; d88 / d89 `adim:i1:durum`, `k1:cari:B:*`, `k1:fatura:F2:*`, `k1:hareket:i1:*`, takvim / projeksiyon / vadeTakip `i1`. Y38-1 (b): d85 `adim:i2:durum`, `k1:cari:C2:*`, `k1:fatura:F2:*`, `k1:hareket:i2:var`; d92 `adim:i2:durum`, `k1:cari:E:*`, `k1:fatura:F2:*`, `k1:hareket:i2:var`. Y36-x görünüm SUS'u "küçülmeyle 0'a inen taksit satırı" (d81 / d86 / d87 / d95) — kart küçülmediği için çıktı.
- **SUS'a DÖNEN (cari, yeni Y39-2 (c) — KS39-1):** d94 `k1:fatura:F2:acik`, `k1:hareket:i2:var` (+ `k1:projeksiyon:cari`, `k1:takvim:cariKalemSayisi` iki okumada farklı → yazılmaz).
- **SUS'tan ÇIKAN (muhasebe):** KD3-1a'nın bağsız / kartlı kolu: s191a/b ve s192a/b'de `g8`, `g20`, `af20`, `kt` (eski modelde `susmalar` KD3-1a). BakimKD3 SSUR1 birim testinin bağsız kolu SUS → değer (`odeme:PI0` 10 TL, vade 02.01).
- **SUS'a DÖNEN (muhasebe, KS39-1):** s193d `g`, `af` (`PosIadeSus`); mizan yazılır.

## 6. Senaryolar (elle; ders 59 yanıtları senaryo yorumlarında AYNEN)

| Senaryo | Ne | Beklenen (elle) | Hangi yanlış kod geçerdi? (ders 59) |
|---|---|---|---|
| cari d81 / d86 / d87 / d95 (değişti / yeni) | KS38-3 = A, bakış 15.01 / 15.03 / 15.04 / 02.03 | kart 600 / 300 / 300, taksit ödenen 200 / 100 / 0; gecikmiş 300 / 400 / 600 / 400 | kartı küçülten kod (mutant 457) kart anahtarlarında kırmızı; bağsız parayı SON taksitten düşen kod d86'da 600 → kırmızı; kilitsiz iadeye kilit kuralı (mutant 451) SKF2 0 → kırmızı |
| cari d85 (değişti) | C1 bağsız POS + kilit 03.10; C2 bağlı POS + kilit 03.10 | C1 F1 100 açık, bakiye / gecikmiş 100, kalem yok; C2 F2 100, bakiye / gecikmiş 100, kalem yok; C3 kalem kalır | kalemi bırakan kod (456) F2 0 → kırmızı; kilidin yeni tarihine bakmayan kod F3 100 → kırmızı |
| cari d88 / d89 (yeni) | kararın örneği (bağsız POS 500, iade 200), bakış 08.01 / 20.01 | bakiye 200; F1 / F2 kapalı; kalem 200 (vade 08.01); gecikmiş 0 / 200 | SUS'u süren (455) değer yazmaz; F2'yi açan kod 08.01'de 200; kalemi 05.12'ye yazan kod 08.01'de 200 → kırmızı |
| cari d90 / d91 (yeni) | KF 600, kart 3 × 200, POS'la taksit tahsilatı 400, iade 150 | kart ödenen 400 / kalan 200; bakiye 350; gecikmiş 200 / 350; kalem var | taksiti yeniden açan kod 08.01'de 350, kart ödenen 250 → kırmızı; SUS'u süren (455) değer yazmaz |
| cari d92 (yeni) | d85 C2 verisi, kilit kaldırılır | F2 100, gecikmiş 100, kalem yok | yalnız geri almada kaldıran kod F2 0 / kalem var → kırmızı |
| cari d93 (yeni) | kilit 20.10 (tahsilatla iade arası) | F2 0, kalem 100 var | her geri almada kaldıran kod F2 100 → kırmızı |
| cari d94 (yeni, değişti) | kilit 03.10 sonra 31.10 | bakiye 100, gecikmiş 100; F2 / kalem YAZILMAZ; belirsiz KS39-1 | iki okumadan birini sessizce seçen kod (458) değer yazar → `elleYok` kırmızı |
| muhasebe s191a/b | KS38-1 bağsız, devirli / devirsiz | g8 0, g20 200, af20 [], 120 200, 102 300 | SUS'u süren (bakım 18) None; kapanışı açan B173 g8 200; kalemi 05.12'ye yazan g8 200 |
| muhasebe s192a/b | KS38-1 kartlı, devirli / devirsiz | g8 200, g20 350, 120 350, 102 250; kart 0 / 0 / 200 | taksiti açan B173 g8 350; SUS'u süren None |
| muhasebe s193a/b/c/d | KS38-2: kilit 03.10 / kaldırılır / 20.10 / 03.10 → 31.10 | (a)(b) af [F2 100], g 100; (c) af [], g 100; (ç) g / af None (KS39-1), 120 100 | kalemi tutan B174 (a)(b) af boş; her geri almada kaldıran kod (c) af [F2]; sessiz seçen B175 (ç) değer |
| muhasebe s194a/b | S-KTAPOS-1 = B: 1.200; iade 300, 500, 450 | 450 RET; g12 300, g25 800, 120 800, 102 400 | sınırı taşınan kısımdan alan B176 üç iadeyi RET eder (kapsam eki — eski modelde de yeşil) |
| muhasebe s195a/b | S-KTAPOS-2 = A: kayıt POS 300 (bankada) + 600 (2027) + stok 500 | 04.01 108 1.100 / 102 300; 31.01 108 0 / 102 1.400 | bankaya geçmişi de açan B177 108 1.400; devri reddeden B168 redler (kapsam eki) |
| muhasebe s196a/b | 1.7 açık iade belgesi (a)(b)(c), iki bakış | ak1 iade:I1 −120, ak3 iade:I3 −70, akt iade:R1 +100; 120 −120 / −70, 320 +100 | net satıra katan B179 ak = devir_net; belgeyi düşüren kod ak [] (kapsam eki) |
| muhasebe s197 | KS38-3 = A bağlar önce | kart taksit tutarları 200 / 200 / 200, kalan 0 / 100 / 200; gecikmiş 300 / 400 / 400 / 600 | önce küçülten B178 `kt` kırmızı; SON taksitten düşen g0302 600 |

## 7. Öz test ve mutasyon

| Koşu | TZ | Çıkış | Sonuç | Kanıt |
|---|---|---|---|---|
| cari oz-test.py (öz test + cari mutasyon bölümü) | UTC | 0 | 18047/18047; listelenen 253 mutantın hepsi YAKALANDI | kc39-cari-oz-utc |
| cari oz-test.py | Europe/Istanbul | 0 | 18047/18047; aynı | kc39-cari-oz-ist |
| (ilk deneme, e939d33) cari oz-test.py | UTC | 1 | 18046/18048 — rastgele m28-2 / m28-5 "k3 (kilit yeniden) = k1" kırmızı → Y39-2 (c) iki okuma dünyasına çevrildi | kc39-cari-oz-utc-e939d33 |
| muhasebe test_model.py | UTC | 0 | 380/380 | kc39-muh-test-utc |
| muhasebe test_model.py | Europe/Istanbul | 0 | 380/380 | kc39-muh-test-ist |
| muhasebe uret_beklenen.py --denetle | UTC | 0 | "güncel" (kanıt aracı özet satırı tanımıyor → BELİRSİZ yazdı; çıkış 0) | kc39-muh-uret-denetle |

Cari yeni mutantlar (oz-test, iki TZ): 455 (KS38-1 B) d85 / d88–d91, 456 (KS38-2 A) d85 / d92, 457 (KS38-3 B) d81 / d86 / d87 / d95, 458 (Y39-2 (c) SUS yok — SUSMA mutantı) d94 — hepsi DEĞERLE YAKALANDI. 454 kalktı (kural oldu).

Muhasebe tam mutasyon (460 mutant; `MUTASYON_HIZLI=1`, `MUTASYON_PARALEL=3`; her parça kendi kanıt commit'iyle):

| Parça | Aralık | TZ | Başladı (UTC) | Süre | Çıkış | Sonuç | Kanıt |
|---|---|---|---|---|---|---|---|
| (deneme) | 0:58 | UTC | 18:58 | 65 sn | 1 | parça denetiminde durdu — N25'in parçası kaynakta 0 kez (İ19-6 satırı değiştirmişti); N25 + B118g uyarlandı (a12577185) | kc39-muh-mut-utc-p1-parca-hatasi |
| p1 | 0:58 | UTC | 19:03 | 560 sn | 0 | 58/58 ÖLDÜ | kc39-muh-mut-utc-p1 |
| p2 | 58:174 | UTC | 19:23 | 924 sn | 0 | 116/116 ÖLDÜ | kc39-muh-mut-utc-p2 |
| p3 | 174:290 | UTC | 19:40 | 422 sn | 0 | 116/116 ÖLDÜ | kc39-muh-mut-utc-p3 |
| (deneme) | 290:460 | UTC | 19:47 | 3600 sn bekleme | 75 | ölçüm kilidi (ana oturumun ölçümleri) 3600 sn boşalmadı; bir kez yeniden koşuldu | kc39-muh-mut-utc-p4-ilk-yuk-kilidi-75.txt |
| (deneme) | 290:460 | UTC | 20:47 | ~10 dk | 143 | yük 14'e çıkınca 30 dk'yı aşacağı görüldü, KENDİ sürecimle kesildi (BELİRSİZ — sayılmadı), 290:375 + 375:460 diye bölündü | kc39-muh-mut-utc-p4-ikinci-kesildi.txt |
| p4 | 290:375 | UTC | 20:59 | 356 sn | 0 | 85/85 ÖLDÜ | kc39-muh-mut-utc-p4 |
| (ilk p5) | 375:460 | UTC | 21:05 | 1006 sn | 1 | 84/85 — **B158 SAĞ KALDI** (§9) | kc39-muh-mut-utc-p5-b158-sag |
| p5 | 375:460 | UTC | 21:23 | 633 sn | 0 | 85/85 ÖLDÜ (B158 → test_s193d) | kc39-muh-mut-utc-p5 |
| p1 | 0:58 | Europe/Istanbul | 21:34 | 249 sn | 0 | 58/58 ÖLDÜ | kc39-muh-mut-ist-p1 |
| p2 | 58:174 | Europe/Istanbul | 21:38 | 450 sn | 0 | 116/116 ÖLDÜ | kc39-muh-mut-ist-p2 |
| p3 | 174:290 | Europe/Istanbul | 21:46 | 396 sn | 0 | 116/116 ÖLDÜ | kc39-muh-mut-ist-p3 |
| p4 | 290:375 | Europe/Istanbul | 21:53 | 301 sn | 0 | 85/85 ÖLDÜ | kc39-muh-mut-ist-p4 |
| p5 | 375:460 | Europe/Istanbul | 21:58 | 654 sn | 0 | 85/85 ÖLDÜ | kc39-muh-mut-ist-p5 |

Toplam: UTC 460 / 460, Europe/Istanbul 460 / 460 ÖLDÜ; her parçanın temel koşusu 374 test, 0 kırmızı. UTC p1–p4 B158 düzeltmesinden önceki `mutasyon.py` ile koştu — o dosyada değişen tek giriş B158 ve B158 p5 aralığında; p1–p4'ün mutantları aynı. Sarıcı (`mutparca.sh`) yük 4'ün altına inene kadar 15 sn arayla bekler (en çok 3600 sn), sonra `yuk-kilit.sh` + `timeout -k 5 1800` + `kanit.mjs kos` ile koşar.

Muhasebe yeni mutantlar B173–B179 (keşif koşusu `mm.py`, ayrıca tam koşuda): B173 → s191b / s192b; B174 → s193a / s193b; B175 → s193d; B176 → s190a, s191a, s192a, s194a; B177 → s195a (neden okundu: açılışa bankaya geçmiş P1 de girmiş, 102 çift sayılmış); B178 → s197 `kt`; B179 → s196a `ak1` devir_net. Not: B173 devirli eşlerde kurulamıyor (devirli dosyada tahsilat arşivde, "kapanışı geri aç" yolu yok) — devirsiz eşler yakalıyor.

## 8. Eski modelde kırmızılar (t252-s7-d kopyası, iki saat dilimi — çıktılar AYNI)

- **Cari** (`kc39-eski-cari-utc/ist.txt`): d81 / d86 / d87 / d95 kart toplam 30000 ↔ 60000, ödenen 0 ↔ 30000 (Y38-4 Okuma 2 — beklenen neden); d85 / d88 / d89 / d92 / d94 anahtarlar YOK — eski belirsiz iletileri "Y35-10 (c) … kapanışın açılması iki okumalı" ve "Y38-1 (b) … ayrı borç kalemine döndükten sonra kilit" (beklenen neden: bakım 38 SUS'u); d94 ayrıca "belirsiz yok KS39-1"; d90 / d91 eski modelde `SystemExit` "tahsilat pk etkin bir POS tahsilatı değil (§47 Y35-10 (b) — senaryo hatası)" (beklenen neden: `kart_tahsilat {yol: "pos"}` dil eki eski modelde yok). d93: eski modelde de YEŞİL → **kapsam eki — eski modelde de yeşil** (kilit tahsilatla iade arasına alınınca kalem kalır; bakım 38 bunu zaten veriyordu).
- **Muhasebe** (`kc39-eski-muh-utc/ist.txt`): s191a/b, s192a/b KIRMIZI — eski `susmalar` KD3-1a (g8 / g20 / af20 / kt None) — beklenen neden; s193d KIRMIZI — eski model değer yazıyor (g 100, af []) — KS39-1 SUS'u yok; s197 KIRMIZI — eski kart taksitleri 100 / 200 (küçülmüş; bakım 18 sırası). **Kapsam eki — eski modelde de yeşil:** s193a, s193b, s193c (etkin_kilit B'yi zaten veriyordu — İ19-2 "zaten var"), s194a/b (İ18-1 (c)), s195a/b (İ18-5), s196a/b (İ17-7).

## 9. Yaşayan mutantlar

- **Son durum: YOK** — cari (öz testin mutasyon bölümü, iki TZ) ve muhasebe (tam mutasyon, iki TZ, 460 / 460).
- **B158** (İ17-13 "kilitli dönemdeki POS iadesinin susması bütün senaryoyu susturur") ilk UTC p5 koşusunda SAĞ KALDI (0/374 test kırmızı). Neden okundu: İ19-1 bağsız / kartlı kolu SUS'tan çıkarınca B158'in parçası (S-SUR-1 `PosIadeSus`) yalnız "tahsilat hiçbir dosyada yok" (senaryo hatası) yoluna kaldı — mutant EŞDEĞER oldu, eksik test değil. Mutantın anlamı ("susma o carinin raporu yerine bütün senaryoyu düşürür") kalan canlı SUS'a (KS39-1 — İ19-2) taşındı; `mm.py` ile s193d beklenen nedenle (`AssertionError` KS39-1) kırmızı, tam koşuda iki TZ'de `test_s193d_b19_kilit_geri_sonra_ileri_sus` öldürdü (f0246529e; README bakım 19 "Kod sırasında netleşen"e yazıldı).
- N25 ve B118g: yaşamadı — parçaları kaynakta bulunamadığı için koşu başlamadan durdu; koda uyarlandı (N25 iki yeri birlikte kapatır), tam koşuda N25 `test_TYK_bag_hedefin_bagsiz_kapanisini_geri_alir`, B118g `test_s114_a2_kural_gecis_gunu` ile öldü.
- Yeni mutantlar tam koşuda: B173 `test_SSUR1_…`, B174 `test_s193a_…`, B175 `test_s193d_…`, B176 `test_s190a_…`, B177 `test_s195a_…`, B178 `test_s197_…`, B179 `test_s176a_…` (failfast — ilk kırmızı; s196a da öldürür, keşif koşusu).

## 10. G3 (değişen / yeni / kalkan beklenenler; taban cari bakım 38, muhasebe bakım 18)

- **Muhasebe:** `uret_beklenen.py` (beklenen = modelin TAM çıktısı) 241 senaryo yazdı; var olan 226 senaryonun beklenen dosyalarının HİÇBİRİ değişmedi (`git diff c319431b4 HEAD -- test/bagimsiz/muhasebe/senaryolar` yalnız 15 yeni senaryo + 15 yeni beklenen). Değişen birim testi: BakimKD3 `test_SSUR1_kilit_ya_da_devir_capraz_iade_susar` bağsız kolu (SUS → `odeme:PI0` 1000, vade 02.01). Mutasyon listesi: N25 ve B118g parçaları koda uyarlandı (anlam aynı), B158 kalan canlı SUS'a (KS39-1) taşındı (eşdeğer olmuştu — §9), B173–B179 eklendi.
- **Cari** (eski ve yeni model, aynı 152 senaryo klasörü, mutant 0 — `kc39-g3-cari.txt`; TOPLAM değişen 12 / yeni 73 / kalkan 10, hepsi bu bakımın senaryolarında):
  - d81 / d86 / d87 / d95: değişen `k1:kart:KS:toplam` 30000 → 60000, `k1:kart:KS:odenen` 0 → 30000; yeni `taksit1/2/3:odenen` 20000 / 10000 / 0; KALKAN `k1:takvim:fatura:SKF` (eski "yok") ve `k1:takvim:fatura:SKF2` (eski 30000 in) — neden okundu: kart artık faturayı küçülmeden içine aldığı için cari S110 alanında değil (`s110` False) ve modelin var olan kuralı kartlı, S110 dışı caride fatura takvim kalemini YAZMIYOR (SUS değil, denetim yok) → kapsam kaybı, sürücüde karşılaştırılmaz; SONRAKİ SÜRÜME'ye yazıldı.
  - d85: 20 yeni beklenen (C1 / C2 değerleri, takvim / projeksiyon `yok`), iki SUS'tan çıkan.
  - d88 / d89: 14 yeni beklenen; değişen `k1:projeksiyon:cari` 0 → 1, `k1:takvim:cariKalemSayisi` 0 → 1 (ayrı kalem).
  - d90 / d91: eski modelde senaryo hatası (dil eki), yeni modelde değer.
  - d92: 10 yeni beklenen. d94: 3 yeni (`adim:i2:durum`, bakiye, gecikmiş), kalkan `k1:projeksiyon:cari` / `k1:takvim:cariKalemSayisi` (iki okumada farklı), SUS'a dönen Y39-2 (c).
  - Öteki 140 senaryoda fark YOK (d82 / d83 / d84 dahil).
  - Rastgele senaryolar (oz-test içinde üretilen) G3'e girmedi; değişmezleri iki TZ'de yeşil.

## 11. KULLANICIYA SORULMALI

**KS39-1 — Ayrı kaleme dönmüş POS iadesinde kilit önce geri alınıp sonra yeniden ileri alınırsa kalem geri döner mi?** Örnek (cari d94 = muhasebe s193d): F2 500 (vade 20.09), 05.10 bağlı POS tahsilatı 500, Dönem Kilidi 31.10, 05.11 iade 100 → KS38-1 / KS38-2'ye göre ayrı borç kalemi 100 (vade 05.11), F2 kapalı. Sonra kilit 03.10'a geri alınır (KS38-2 = B: kalem kalkar, F2 100 açılır, kendi vadesi 20.09) ve ardından yeniden 31.10'a getirilir. İki seçenekte AYNI: bakiye 100, 02.12'de gecikmiş 100, defter (120 100). AYIRAN: Açık Faturalar ve kalem — A'da F2 kapalı + ayrı kalem 100 (vade 05.11); B'de F2 100 açık (vade 20.09), kalem yok.
- **A (ÖNERİ):** kilit yeniden tahsilatı kapsayınca kalem GERİ DÖNER — kural "kalem, iade yazıldığında ve BUGÜN tahsilat kilitli dönemdeyse" (muhasebe kâhininin `min(yazılış, güncel)` okuması, S19 A + EK-2B 28 "kilit kaldırılınca kural o dönem için kalkar" sözünün simetriği); durum yalnız bugünkü kilide bakar, geçmişe değil.
- **B:** bir kez kalkan kalem kalıcı kalkar (cari kâhininin "çevirme kalıcı" okuması) — iade artık asıl faturayı açmış sayılır.
- **C (uç durum):** böyle kalsın, BİLİNEN SINIR — iki kâhin bu sınıfta susar; program hangisini veriyorsa kalır.
- Yaygın programlarda: okunmadı. Yanıta kadar iki kâhin SUS (cari Y39-2 (c), muhasebe `PosIadeSus` KS39-1).

## 12. BAŞ MİMAR KARARI GEREKİYOR

- Yok (dil eki yalnız §4'ün izin verdiği `kart_tahsilat {yol: "pos"}`).

## 13. SONRAKİ SÜRÜME

- Kartlı, S110 dışı caride fatura takvim kalemi cari kâhininde yazılmıyor (d81 / d86 / d87 / d95'te `takvim:fatura:SKF2` bu bakımda kalktı) — kapsam eki (programı değiştirmez).
- Taksit kartlı POS'un kilitsiz iadesi (S-SUR-1 = B genel kuralı) için cari senaryo yok.
- Kâhinlerde taksitli POS (taksit taksit valör / kısmi aktarım), kayıt / stok POS iadesi, devirli cari (cari kâhini) dil adımları yok (§4 gereği açılmadı).

## 14. DENENMEYEN

- S-KTA2-1 = B (2.5.1'in yazdığı iade) — dil kuramaz; bağımsız beklentisi 2.5.1'in gerçek kodu (ana oturumun eski sürüm fark testi).
- S7B1-B = C ters sıralı Excel kartı — iki kâhinde de dilde yok (BİLİNEN SINIF yalnız belgede).
- S-KTAPOS-1'in taksitli hâli (iki taksit eski yılda bankaya geçmiş, 400 taşınmış) — muhasebe s194 tek valörle kuruldu; cari kâhininde devir yok.
- S-KTAPOS-2'nin (i) taksitli kayıt POS'u, (ii) kayıt POS'unun kısmi iadesi — muhasebe s195 yakınsama.
- KS39-1'in devirli eşi (devirde kilit geri alınamaz — taban altına inmez).
- 1.5 / 1.6 / 1.7'nin cari tarafı (devir yok).

## 15. OKUNAN DOSYALAR (satır aralıklarıyla)

- `docs/devir/2.5.2-DEVAM/kc39-istem.txt` (tamamı), `docs/devir/2.5.2-DEVAM/kc39-kararlar.md` (1–123), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (1–400), `CLAUDE.md` (oturumla yüklü).
- `test/bagimsiz/cari/KARARLAR.md`: 929–960, 5990–6012, 7489–7632 (+ kendi §51); `cari/model.py`: 548–558, 760–770, 2040–2109, 2370–2392, 4125–4145, 4320–4380, 4470–4540, 5429–5482, 5694–5918, 6470–6500, 6620–6710, 8005–8050 (+ grep ile tek satırlar); `cari/oz-test.py`: 1–20, 425–520, 770–800, "kilit yeniden" çevresi (~50 satır); `cari/kos.mjs` okunmadı; senaryolar d30 (grep), d81, d83, d85 (tamamı).
- `test/bagimsiz/muhasebe/README.md`: 1–125, 2808–3060; `muhasebe/model.py`: 1515–1610, 1735–1830, 2066–2075, 2225–2300, 2630–2760, 3336–3430, 3960–4060, 4405–4450, 4885–4905, `Kuyruk.bagla` (+75), `kopya` (+20), `rapor` (+14), `cari_devir_kalemleri` (+40), `devir_pos` / `etkin_kilit` / `Kaynak` çevresi; `senaryolar_elle.py`: 1–70, 5205–5260, 5850–6170 (kendi eklemelerim dahil); `mutasyon.py`: 1–40, 150–158, 630–640, 880–1040; `test_model.py`: 1685–1700, SSUR1 testi, `ElleSenaryolar`; `uret_beklenen.py`: 1–30.
- `/root/destek-ortam/yuk-kilit.sh` (tamamı). Eski kopya `/root/destek-ortam/kc39/eski/test/bagimsiz/{cari,muhasebe}` yalnız ÇALIŞTIRILDI (okunmadı).
- Okunmayanlar (yasak listesi AYNEN): server/, client/, bulut/, packaging/, tools/ (yalnız `tools/kanit.mjs` çalıştırıldı), programın testleri, muhasebe-surucu, öbür kâhinler, iş listeleri, docs/devir'in öbür dosyaları, YAPIM-ASAMASI.json / BILINEN.json.

## 16. Değişen yollar

- `test/bagimsiz/cari/KARARLAR.md`, `cari/model.py`, `cari/oz-test.py`, `cari/senaryolar/d81, d85, d86, d87` (değişti), `d88–d95` (yeni).
- `test/bagimsiz/muhasebe/README.md`, `muhasebe/model.py`, `muhasebe/mutasyon.py`, `muhasebe/senaryolar_elle.py`, `muhasebe/test_model.py`, `muhasebe/senaryolar/s191a … s197.json` + `senaryolar/beklenen/` (15 + 15 yeni).
- `docs/kanit/2026-12-10/kc39-*`, `docs/devir/2.5.2-DEVAM/kc39-rapor.md`.

## 17. Commit listesi

(taban `t252-s7-d` c319431b4'ten; hepsi `claude/ajan-252-kc39`'a gönderildi)

- 2f2613766 KC-39: kural başına yorum (koddan önce — ders 40): cari §51 Y39-1 … Y39-9, muhasebe bakım 19 / K-D 7 İ19-1 … İ19-8
- e939d3358 KC-39 cari kâhini bakım 39 (§51): KS38-1 A / KS38-2 B / KS38-3 A kodu + elle senaryolar d85, d81/d86/d87, d88–d95; mutantlar 455–458 (454 kalktı)
- 56b9d8e24 KC-39 muhasebe kâhini bakım 19 / K-D 7 + cari Y39-2 (c) iki okuma dünyası
- 88dd58e0e KC-39 rapor taslağı: SÜREN KOŞU (öz test iki saat dilimi)
- 3b68b9c90 Kanıt: KC-39 öz test (cari 18047/18047, muhasebe 380/380) iki saat dilimi, eski modelde kırmızılar, cari G3
- edcaf9479 KC-39 rapor taslağı: SÜREN KOŞU (tam muhasebe mutasyonu, parçalı)
- a12577185 KC-39 muhasebe mutasyon: N25 ve B118g parçaları bakım 19 koduna uyarlandı
- efe650703 Kanıt: … UTC parça 1 (0:58) — 58/58 öldü
- 6380864c4 KC-39 rapor gövdesi
- e6058e3c5 Kanıt: … UTC parça 2 (58:174) — 116/116 öldü
- 37d0b3f4f Kanıt: … UTC parça 3 (174:290) — 116/116 öldü
- 032e8c5e0 Kanıt: … UTC parça 4 (290:375) — 85/85 öldü
- f0246529e KC-39 muhasebe mutasyon: B158 kalan canlı SUS'a (KS39-1) taşındı + kanıt UTC parça 5 ilk koşusu
- 7e81810a5 Kanıt: … UTC parça 5 (375:460) — 85/85 öldü (B158 s193d ile)
- 3688fa0b2 Kanıt: … Europe/Istanbul parça 1 (0:58) — 58/58 öldü
- 2aa66c75d Kanıt: … Europe/Istanbul parça 2 (58:174) ve 3 (174:290) — 116/116 + 116/116 öldü
- 8d6f2b99f Kanıt: … Europe/Istanbul parça 4 (290:375) — 85/85 öldü
- a06e047a1 Kanıt: … Europe/Istanbul parça 5 (375:460) — 85/85 öldü; Europe/Istanbul tamam 460 / 460
- (son) KC-39 rapor + README bakım 19 B158 notu + kc39-arac-* — bu raporun commit'i (karması teslim iletisinde)

## 18. Dal ucu

Bu raporun commit'i; `git ls-remote origin claude/ajan-252-kc39` çıktısı teslim iletisinde (commit kendi karmasını içeremez).

## 19. Ana oturumun yeniden koşacağı komutlar

(sınama ağacında, depo kökünden; araçlar `docs/kanit/2026-12-10/kc39-arac-*`)
- Cari öz test (+ cari mutasyon bölümü), ~6 dk her TZ: `TZ=UTC python3 -I -B test/bagimsiz/cari/oz-test.py` ve `TZ=Europe/Istanbul python3 -I -B test/bagimsiz/cari/oz-test.py` — beklenen 18047/18047.
- Muhasebe, ~1,5 dk her TZ: `TZ=UTC python3 -I -B test/bagimsiz/muhasebe/test_model.py` (ve Europe/Istanbul) — 380/380; `python3 -I -B test/bagimsiz/muhasebe/uret_beklenen.py --denetle` — "güncel".
- Muhasebe mutasyonunun yeni / değişen mutantlarını taşıyan parça, ~10 dk: `TZ=UTC MUTASYON_ARALIK=375:460 MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py` — 85/85 (B158, B173–B179 dahil).
- Eski modelde kırmızı, < 1 dk: `python3 -I -B docs/kanit/2026-12-10/kc39-arac-eski-cari.py <eski>/test/bagimsiz/cari test/bagimsiz/cari/senaryolar` (11 ayrışan dosya) ve `python3 -I -B docs/kanit/2026-12-10/kc39-arac-eski-muh.py <eski>/test/bagimsiz/muhasebe test/bagimsiz/muhasebe s191 s192 s193 s194 s195 s196 s197` (6 KIRMIZI, 9 YEŞİL kapsam eki) — `<eski>` = `t252-s7-d`'nin `git archive` kopyası.
