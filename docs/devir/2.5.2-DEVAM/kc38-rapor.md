# KC-38 — Cari kâhini bakımı 38 + Muhasebe kâhini bakımı 18 / K-D 6 — RAPOR

## Sonuç (5–6 cümle)

İki kâhin de kodu görmeden, yalnız `kc38-kararlar.md` ve önceki kendi kararlarıyla güncellendi. Değişen tek para kuralı S-KC37-1 = B: kilitli ya da devredilmiş dönemde faturaya bağlı POS tahsilatının kilitten sonraki iadesi faturayı açmaz; iade tutarında, vadesi iade günü olan ayrı borç kalemi doğar. Bu kural iki kâhinde de kodlandı ve SUS'tan çıktı (muhasebe İ18-1, cari Y38-1). Kayıt ve stok kaynaklı POS tahsilatı muhasebe diline eklendi (dil eki §4 (e)), böylece dört POS türünden üçünde devir sınanıyor (İ18-5). Mahsuptan sonra o aya yazılan alış iadesi (azaltan eş) SUS'a döndü (İ18-6). Öbür kararlar (1.2, 1.3, 1.4 / 2.2, 2.1'in kalanı) iki kâhinde de zaten vardı ve yeni elle senaryolarla tutuluyor. 1.5 ve devirli 1.6 kapsam dışı (DENENMEYEN). Öz testler iki TZ'de yeşil. Muhasebe tam mutasyonunda UTC'de 453 mutantın 453'ü öldü. İstanbul'da da 453'ün 453'ü öldü. Son parça arka plan sınırında kesildi; yalnız o parça yeniden koşuldu. Cari 250 mutant iki TZ'de yakalandı. G3'te BEKLENMEYEN 0. İki yeni soru var (KS38-1, KS38-2), ikisinde de öneri yazılı.

## Durum (kesintiye karşı)
- Taban: `t252-kc38-taban` (be4da99a3). Yedek dalı: `claude/ajan-252-kc38`.
- SÜREN KOŞU: YOK. Bütün koşular bitti; arka plan işim yok.

## Kural başına yorum (madde madde; tam tablo muhasebe README "Kâhin bakımı 18 / K-D 6", cari KARARLAR §50)

**Muhasebe (İ18-1 … İ18-8)**
- **İ18-1 (1.1 (ii) / (iii) S-KC37-1 = B + 2.4) — DEĞİŞTİ:** fatura bağlı tahsilat kilitli ya da devredilmiş dönemdeyse (iadenin YAZILDIĞI andaki kilitle ≤ L < iade, ya da devirli dosyada arşivde), tahsilatın cari kalemi azalmaz. İade satırı kuyruğa ayrı borç kalemi olarak girer: `odeme:<iade id>`, adı 'POS İadesi <gün>', vadesi iade günü. Açık Faturalar'da yalnız gerçekten açık faturalar görünür. Bunlarla birlikte:
  - (b) Valörü K'de ya da öncesinde geçmiş tahsilatın devirli iadesi bugünkü modelde KeyError ile ÇÖKÜYORDU. Artık banka satırı arşivdeki tahsilattan kurulur.
  - (c) POS_IADE_ASIMI devirli dosyada arşivdeki tahsilatı ve iadelerini de sayar.
  - (d) Defter (102 / 108 / 653, KG-6) değişmedi.
  - SUS'tan çıkan: bağlı tahsilatın KD3-1 (a) kalem susması (s179a / s179b).
  - SUS'ta kalan: bağsız ya da taksit kartlı tahsilat (KS38-1).
- **İ18-2 (1.2 S-KTAH-1 = A) — zaten var** (karar (5), KD3-17 (iv), İ16-13). Yeni s184a / s184b tutuyor.
- **İ18-3 (1.3 BAŞ MİMAR S-LIMIT-3 = A) — zaten var** (KD2-1 (iii), İ16-13). Yeni s184 (tam) ve s185a / s185b (kısmi, büyük) tutuyor.
- **İ18-4 (1.4 / 2.2 S-DKD2-3 = A) — zaten var** (F-09, G13.1, İ17-2, İ17-7). Planın '610 / 191 ↔ cari' düzeniyle aynı. Yeni s186a / s186b tutuyor.
- **İ18-5 (1.7 / 2.3 S-KTAX-1 = A + S-D4A11-2 = A) — DİL EKİ §4 (e):** POS tahsilatına `kaynak: "kayit" | "stok"` alanı eklendi (carisiz). Devir üç türde yapılır: fatura, kayıt ve stok POS'u. Taksitli POS kapsam dışı. Yeni s187a / s187b tutuyor.
- **İ18-6 (2.1 S-DKD2-2 = A) — kural zaten var** (İ16-1 / İ16-2). Değişen tek yer azaltan eş: mahsuptan SONRA o aya alış iadesi yazılmışsa kâhin artık SUSAR (önceden RET veriyordu). Bu, kararın "SUS (DENENMEYEN)" sözü. Yeni s188 ve s189 tutuyor.
- **İ18-7 (1.5)** ve **İ18-8 (1.6):** muhasebe modelinde kapsam dışı (cari silme yok, kart göstergesi yok). DENENMEYEN.
- **§3 girmeyenler:** S-DKD2-1 zaten var (KD2-1 / N-14 / G7). 'Sırayla Mahsup Et' zaten var (İ16-3). Kalanı kapsam dışı.

**Cari (Y38-1 … Y38-7)**
- **Y38-1 (1.1 (i)) — DEĞİŞTİ:** kuralın alanı, faturaya bağlı, taksit kartına bağlı olmayan, S168 dışı POS tahsilatıdır; tahsilat ≤ L < iade olmalı. Böyle bir tahsilatın tutarı iadede azalmaz. İade tutarında elle Borç Yaz gibi ayrı kalem doğar: tarih = vade = iade günü. Bakiye iade kadar artar.
  - (b) Kilit sonradan kaldırılır ya da tahsilattan önceki bir güne alınırsa ayrı kalemin akıbeti kararda yazmıyor. Bu durumda iki dünyalı SUS uygulanır (KS38-2).
  - SUS'tan çıkan: Y35-10 (c)'nin kilitli bağlı kolu (d77 i4).
  - SUS'ta kalan: bağsız, "sonraki bağsız" ve S168 kolları.
- **Y38-2 (1.1 (ii) / (iii), 1.2, 1.3, 1.4, 1.7)** — cari dilinde devir yok, kapsam dışı.
- **Y38-3 (1.5)** — devirsiz kural zaten var (§12 C1); devirli kısım kapsam dışı.
- **Y38-4 (1.6)** — TEK OKUMA, model değişmedi (elle hesap aşağıda).
- **Y38-5 / Y38-6 (2.x)** — kapsam dışı.
- **Y38-7 (§3)** — dokunulmadı. KS35-1 aynen SUS'ta.

## 1.6 elle hesap (cari KARARLAR §50 "Y38-4")
Veri (d81):
- SKF 01.12.2026: 900 TL.
- 02.12: Mevcut Borç kartı 600 TL, 3 × 200 TL taksit, vadeler 01.02 / 01.03 / 01.04.2027.
- 10.12: bağsız tahsilat 300 TL.
- 05.01.2027: SKF2 300 TL.
- 10.01: SKF'ye bağlı iade 300 TL (kilit yok).
- Sonra: kilit 31.12.2026.

| | Okuma 1 "bağlar önce" | Okuma 2 iadenin yazıldığı an (kâhin, Y25-3) |
|---|---|---|
| Kart toplamı | 600 | 300 |
| Tahsil edilen | 300 | 0 |
| Kalan | 300 | 300 |
| Taksitler (01.02 / 01.03 / 01.04) | 0 / 100 / 200 | 0 / 100 / 200 |
| Bakiye | 600 | 600 |
| Gecikmiş 15.01 / 15.03 / 15.04 | 300 / 400 / 600 | 300 / 400 / 600 |

İki okuma yalnız kart toplamında ve tahsil edilende ayrılıyor. Kâhin Okuma 2'de kalıyor: Y25-3'ün ölçüsü "YAZILDIĞI anda … D > 0" ve S-K4B3-2 B'nin "kartı küçültür" metni bunu söylüyor. Okuma 1'de kart küçülmez, yani seçilen metinle çelişir. d81 aynen kaldı. Yeni d86 (15.03) ve d87 (15.04) bakış günleri ekledi; bunlar iki okumayı AYIRMIYOR, yalnız kapsam ekidir.

## Yeni dil adımları / SÜRÜCÜ İÇİN
- **Muhasebe:**
  - Yeni alan: `tahsilat {kaynak: "kayit" | "stok", yol: "pos", pos, tutar, komisyon?, valor?, urun?, miktar?}`, cari YOK.
  - Kaynaklı tahsilatta cari ya da POS dışı bir yol senaryo hatasıdır (AssertionError "İ18-5"). Kaynaklı POS iadesi dilde yok.
  - Bağlı kilitli POS iadesi `odeme:<iade id>` kalemi olarak görünür (borç yönlü, vadesi iade günü). Fatura kapalı kalır.
  - POS_IADE_ASIMI devirli dosyada arşivi de sayar.
  - İ18-6 bileşimi (mahsuptan sonra o aya alış iadesi) senaryo hatasıdır (AssertionError "İ18-6"). Sürücü bu bileşimi üretmemeli.
- **Cari:** yeni alan yok, dil adımı aynı (`tahsilat_iade`). Programda iade faturayı açmamalı. Carinin açık kalemlerinde ve gecikmişinde, iade gününde ayrı borç kalemi ("POS İadesi <gün>") görünmeli. Tahsilat kaydının tutarı değişmemeli. Bu adımdan sonra `mizanBilinir` false olur (elle borcun karşı hesabı planda yok).

## SUS'a dönen / çıkan — TAM liste
- **SUS'tan ÇIKAN (muhasebe):**
  - KD3-1 (a) PosIadeSus, faturaya bağlı tahsilat için: s179a / s179b'nin cari kalem raporları, yani af8 / g8 / af20 / ak20 / g20 / g26 ve A ile KG6=B dalları.
  - BakimKD3.test_SSUR1: bağlı POS artık değerle ölçülüyor.
- **SUS'tan ÇIKAN (cari):** Y35-10 (c), kilitli dönemdeki faturaya bağlı tahsilatın iadesi: d77 i4 (F4 açık 0, C4 bakiye 100, C4 gecikmiş 100).
- **SUS'a DÖNEN (muhasebe):** İ18-6 azaltan eş. Mahsuptan sonra K yılı ayına yazılmış alış iadesi önceden RET DEVIR_KDV_MAHSUBU veriyordu, şimdi senaryo hatası / SUS. Birim test BakimB18; elle senaryoda yok, çünkü kâhin bu durumda susar.
- **SUS'a DÖNEN (cari):** Y38-1 (b), ayrı kalemden sonra kilidin kaldırılması ya da tahsilattan önceye alınması. Yalnız yeni d85 C2'de; eski senaryolarda yok.
- **SUS'ta KALAN, yeni anlamla:** bağsız ya da taksit kartlı kilitli POS iadesi (KS38-1). Muhasebede KD3-1a, cari Y35-10 (c); yeni d85 C1 bu durumu tutuyor.

## Senaryo tablosu + ders 59
| Senaryo | Kural | Veri / ana beklenti (elle) | Hangi yanlış kod geçerdi? |
|---|---|---|---|
| s179a / s179b (güncel) | İ18-1 | F0 100 TL (vade 25.01), F1 800 TL 30.12 POS, K/kilit 31.12, iade 200 TL 08.01. Açık Faturalar yalnız F0; gecikmiş 08.01: 0, 20.01: 200, 26.01: 300 | A okuması (fatura açılır) F1 200 + 08.01 gecikmiş 200 verir; "kalem tahsilat gününde" 08.01 gecikmiş 200 verir; ikisi de kırmızı |
| s184a / b | İ18-2, İ18-3 | Karşı yönlü belgeler F 1.200 / A −600, Mahsup Et'ten sonra F 600; devirli = devirsiz | Net görünüm F 600 tek satır; Mahsup Et'i devir kalemine uygulamayan kod |
| s185a / b | İ18-3 | Kısmi 250 TL, alıştan büyük 1.500 / 1.000 TL | Devirli dosyada Mahsup Et'i atlayan kod F 1.000 / A −400 verir |
| s186a / b | İ18-4 | Taksitli satış; devirden önce ve sonra iki iade; kartı aşan iade; alış iadesi; Ocak KDV mahsubu; ayırıcı C2 (F5 100 / F4 600 / I4 300) → af4 [F5 100, F4 300] | İadeyi arşive bağlamayan (F0 / F5 kapanır), RET eden, KDV'yi asıl faturanın ayına yazan kod |
| s187a / b | İ18-5 | Fatura / kayıt / stok POS, brüt 800 TL, komisyon 20 TL, valör 05.01.2027; fatura türünde 08.01 kısmi iade 200 TL | Bir türde devri reddeden kod; kayıt / stok POS'unu cariye yazan kod |
| s188 | İ18-6 | RET → mahsubu geri al → yeniden mahsup → devir; yeni yılda 191 / 391 / 190 yok, 360 −26.000 TL | Mahsuptan sonra değişen ayı durdurmayan kod ilk devri geçirir |
| s189 | İ16-2 / İ18-6 | Önceki yılın mahsuptan sonra değişmiş ayı: devir geçer, yalnız bilgi satırı | Önceki yılın ayını da durduran kod |
| s190a / b | İ18-1 (b) / (c) | Valörü K'den önce geçmiş tahsilatın devirli iadesi; aşım arşivi sayar | Eski kod çöker; arşivi saymayan kod aşımı kaçırır |
| d77 (güncel) | Y38-1 | i4: F4 0, C4 bakiye 100, gecikmiş 100 (bakış 02.12; iade vadesi 05.11) | A okuması F4 100 verir (mutant 452) |
| d83 / d84 | Y38-1 | Kararın örneği; bakış 08.01: bakiye 300, gecikmiş 0. Bakış 20.01: gecikmiş 200 | d83: kalemi tahsilat gününe koyan kod (453) gecikmiş 200 verir; A okuması F1 200 verir (452) |
| d85 | Y38-1 / (b) | C1 bağsız → SUS; C2 bağlı + kilit 03.10'a geri alındı → SUS; C3 kilitli kalır, değer yazılır | SUS'suz kod (454) C2'yi değerle yazar |
| d86 / d87 | Y38-4 | d81 verisi, bakış 15.03 / 15.04: gecikmiş 400 / 600; kart 300 / 300 / 0; bakiye 600 | Kapsam eki; iki okumayı ayıran d81'in kendisi (mutant 451) |

İlk koşuda elle hesap ile model karşılaştırıldı: muhasebe 10/12, cari 7/7. Muhasebedeki fark s186a / s186b'deydi: elle hesap İ15-6'yı unutmuştu. Kural yeniden okundu, beklenen kuraldan yeniden yazıldı ve ayırıcı C2 eklendi. Model, beklenti uydurulsun diye değiştirilmedi. Ayrıntı README "Kod sırasında netleşen (bakım 18)" madde 1'de.

## Öz test + mutasyon (iki TZ)
| Koşu | UTC | İstanbul |
|---|---|---|
| Muhasebe `test_model.py` | 365 / 365 · çıkış 0 · 117 sn | 365 / 365 · çıkış 0 · 163 sn |
| `uret_beklenen.py` / `--denetle` | çıkış 0 / "güncel" çıkış 0 | — |
| Muhasebe yeni mutantlar 441:453 (tam takım, failfast yok) | 12 / 12 öldü · çıkış 0 · 630 sn | 12 / 12 öldü · çıkış 0 · 445 sn |
| Cari `oz-test.py` (250 mutant dahil) | 17868 / 17868 · çıkış 0 · 339 sn | 17868 / 17868 · çıkış 0 · 318 sn |
| Muhasebe TAM mutasyon 453 | 453 / 453 öldü (parça tablosu aşağıda) | 453 / 453 öldü (parça tablosu aşağıda) |

Tam mutasyon parçaları: `MUTASYON_HIZLI=1`, `MUTASYON_PARALEL=3`, her parça 1800 sn sınırla.

| Parça | UTC | İstanbul |
|---|---|---|
| UTC 0:30 / 30:60 / 60:90 / 90:120 | 192 / 147 / 155 / 174 sn · çıkış 0 · her biri 30 / 30 öldü | — |
| UTC 120:210 / 210:300 / 300:390 / 390:453 | 306 / 314 / 304 / 433 sn · çıkış 0 · 90 / 90 / 90 / 63 öldü | — |
| İst 0:120 | — | 518 sn · 0 · 120 / 120 öldü |
| İst 120:240 | — | 819 sn · 0 · 120 / 120 öldü |
| İst 240:360 | — | 445 sn · 0 · 120 / 120 öldü |
| İst 360:453 | — | 606 sn · 0 · 93 / 93 öldü. İlk deneme arka plan işinin 2 saat sınırında kesildi (yük < 4 ve ölçüm kilidi beklendi); BELİRSİZ sayıldı, yalnız bu parça yeniden koşuldu |

Model ve testler bütün parçalarda aynıydı; 2ceb099'dan sonra yalnız belge ve kanıt commit'leri var.

Yeni mutantların kırmızı nedenleri (ders 38): her biri kendi kuralının testinde kırmızıya döndü.
- **B158:** SSUR1.
- **B160** (A okuması): s179a, s187a, s187b ….
- **B163** (S-KTAH-1 = B): s184a, s185a.
- **B164:** ST21, KD3_AF, B16 rastgele.
- **B165:** s174a, s186a, tohum 7.
- **B166** (S-DKD2-3 = B): KD3 tohum, s186a, s34.
- **B167:** s186b, KD5_KD6, KD2 tohum.
- **B168** (S-KTAX-1 = B): s187a.
- **B169:** B18 alış iadesi, s188.
- **B170:** ret kümesi, B16 önceki yıl, s164.
- **B171:** B18 alış iadesi.
- **B172:** s190a.

Cari tarafında 452, 453 ve 454 DEĞERLE yakalandı (ilk yakalayan: d77 `k1:fatura:F4:acik`, d83 `k1:cari:K:gecikmis`, d85 `adim:i2:durum`). Eski 438, 447 ve 451 hâlâ yakalanıyor.

**Yaşayan mutant:** UTC'de 0, İstanbul'da 0, cari'de 0 (iki TZ).

## Eski kâhin kırmızısı (taban be4da99a3 modeli + yeni test / senaryolar, UTC)
- **Muhasebe** (`-k b18 -k B18 -k SSUR1_kilit -k s179`): çıkış 1; 19 testin 9'u kırmızı. Nedenler:
  - kaynaklı testler ve s187a / s187b `KeyError 'cari'` (dil eki yok);
  - SSUR1 `TypeError None` (eski SUS);
  - s190a `KeyError 'P1'` (eski çöküş);
  - s190b `TypeError None` (SUS);
  - B18 alış iadesi "AssertionError not raised" (eski RET);
  - s179a af8 None (SUS).

  Yeşil kalanlar ve nedenleri:
  - s184a / b, s185a / b, s186a / b, s188, s189: kural eski kâhinde zaten vardı.
  - s179b: kilitsiz ikiz.
  - s110_s179: ilgisiz `-k` eşleşmesi.
- **Cari** (d7* / d8*): çıkış 1; 8 senaryonun 4'ü kırmızı: d77, d83, d84, d85. Neden: eski Y35-10 (c) SUS, yani yeni anahtarlar yok; d85'te Y38-1 (b) belirsizi yok. Yeşil kalanlar:
  - d76 ve d81: eski senaryolar.
  - d86 / d87: kapsam eki.

## G3 (tabana göre)
- **Cari:** 117 senaryo (rastgele dahil). DEĞİŞEN 1: d77. i4'ün anahtarları YOK'tan değere geçti; projeksiyon, takvim ve vade takibinde i4 kalemi var; belirsiz listesinden Y35-10 i4 çıktı. YENİ: d83–d87 (anahtar 34 / 35 / 40 / 49 / 49; belirsiz 0 / 0 / 2 / 1 / 1; d86 / d87'nin belirsizi mevcut §36 Y24-9 (iv) görünüm notu). KALKAN 0. **BEKLENMEYEN 0.**
- **Muhasebe:** DEĞİŞEN yalnız s179a / s179b, o da yalnız EKLEME (80 / 100 yeni yaprak, kökler af8 / g8 / af20 / ak20 / g20 / g26 × A, KG6=B). KALKAN 0, değeri değişen 0. 24 yeni dosya (s184–s190 senaryo + beklenen). **BEKLENMEYEN 0.**

## KULLANICIYA SORULMALI (tek liste; iki kâhin ortak)
**KS38-1 — kilitli / devredilmiş dönemde BAĞSIZ ya da taksit kartlı POS tahsilatının kilitten sonraki iadesi.** S-KC37-1 = B'nin alanı "o tahsilatla kapanmış satış faturası". Bağsız tahsilat ise birden çok kalemi kapatmış olabilir. İki kâhin bugün bu durumda susuyor.

Örnek:
- F1 300 TL, vade 01.12.
- F2 200 TL, vade 10.12.
- 05.12: bağsız POS tahsilatı 500 TL.
- Kilit / K: 31.12.
- 08.01: iade 200 TL.

Seçenekler:
- **A (öneri):** aynı ilke uygulanır. Kapanışlar değişmez; iade ayrı borç kalemi olur (vade 08.01). Açık Faturalar boş kalır; 20.01'de gecikmiş 200 TL, yaşlandırmada 0–30 gün dilimi.
- **B:** en son kapanan kalem geri açılır. F2 200 TL kendi vadesiyle (10.12) açık görünür; 20.01'de gecikmiş 200 TL, yaşlandırmada 31–60 gün dilimi. Kilitli dönemin kapanışı değişir.
- **C — Uç durum böyle kalsın** (BİLİNEN SINIR olarak yazılır).

Yaygın programlarda nasıl: okunmadı.

**KS38-2 — ayrı kalemden SONRA kilit kaldırılır ya da tahsilattan önceki bir güne alınır (UÇ).** Cari kâhini susar; muhasebe kâhini kalemi yazıldığı andaki kilitle tutar. KS35-1 ile aynı aileden.

Örnek:
- F2 500 TL, 20.09.
- 05.10: bağlı POS tahsilatı 500 TL.
- Kilit 31.10.
- 05.11: iade 100 TL.
- Sonra kilit 03.10'a alınır.

Seçenekler:
- **A (öneri):** yazılış anının ölçüsü geçer, kalem kalır. F2 0, gecikmiş 100 TL (vade 05.11).
- **B:** kalem kalkar. F2 100 TL kendi vadesiyle (20.09) açık görünür; gecikmiş 100 TL, yaşlandırma dilimi değişir.
- **C — Uç durum böyle kalsın.**

Yaygın programlarda nasıl: okunmadı.

## BAŞ MİMAR KARARI GEREKİYOR
1. **İ18-5'in hesap seçimi:** kitapta POS'lu kayıt tahsilatı ve POS'lu stok satışı yok. Kâhin alacak tarafını nakit eşinden (T-14 / S-03, KG-2 dalı), para tarafını satış faturasının POS'undan (T-03, KG-6) aldı. Programla hesap farkı çıkarsa önce bu yorum değerlendirilmeli.
2. **Cari Y38-4 (1.6) tek okuma teyidi:** kâhin Okuma 2'de. Okumalar yalnız kart toplamında ve tahsil edilende ayrılıyor.

## SONRAKİ SÜRÜME (20.11 kuralı)
- Rastgele üreticilere bakım 18 adımları eklenmedi.
- Mutant B161 (ayrı kalemin vadesi asıl tahsilat günü) muhasebe modelinde tek parçalı yazılamıyor. Aynı kuralı cari kâhininde 453 tutuyor.

## DENENMEYEN
- Taksitli POS tahsilatı: dilde yok.
- Devirli taksit listesinde kartın küçülmesi (İ17-4).
- Muhasebede cari silme (İ18-7) ve Mevcut Borç kartı göstergeleri (İ18-8).
- Cari dilinde devir, KDV ve mahsup.
- İ18-6 azaltan eş (SUS).
- KS38-1 ve KS38-2 alanları (SUS).
- Muhasebe tarafında, kilit kaldırıldıktan sonra ayrı kalem (elle senaryo yok).
- İleti metinleri; Banka Fişi / Onarım uç durumları.
- "Açık Faturalar yalnız F0" ölçümü cari dilinde yapılmıyor; muhasebe s179 / s190 ölçüyor.
- Eski kâhin kırmızısı yalnız UTC'de koşuldu.
- G3 cari ve muhasebe tek koşu (çıktı TZ'den bağımsız).

## Süreç notları (ders 2, 55)
- İlk `uret_beklenen` arka plan işi ölçüm kilidini beklerken 30 dk sınırında öldü; hiç koşmamıştı.
- Zincir 1 iki kez kilit beklemesinde ya da 2 saat sınırında kesildi; yalnız eksik adımlar zincir1b ile yeniden koşuldu.
- Zincir 2'yi ilk kez yük 13,5 iken başlattım (kural ihlali). Kendi süreçlerimi pid'le durdurdum: çıkış 143, kanıt üretilmedi. Yük < 4 beklemesi eklenip yeniden başlatıldı.
- OOM / Killed görülmedi.
- Kanıtlardaki "+1 izlenmeyen" = çalışma ağacındaki `node_modules` bağlantısı (`kanit.mjs` için); commit'e girmedi. İSTİSNA: `kc38-muh-oz-utc` (commit c8707b0) "kirli 4, izlenmeyen 25" — `uret_beklenen`'in henüz commit'lenmemiş çıktısıyla koşuldu; içeriği sonraki commit 2ceb099 ile aynı, İstanbul koşusu (kc38-muh-oz-ist) temiz 2ceb099'da.

## OKUNAN DOSYALARIN TAM LİSTESİ
- `docs/devir/2.5.2-DEVAM/kc38-istem.txt` (tamamı), `kc38-kararlar.md` (tamamı; sonra 78–90 ve 1.4 bölümü yeniden).
- `CLAUDE.md` (oturumla yüklendi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` 1–120.
- `test/bagimsiz/muhasebe/README.md`: 1–250, 2441–2669, 2669–2868, 2489–2492, 2588–2603, 2752–2766, 2800–2826, 2878–2960; ayrıca İ17-2 / S234 / D > 0 / Y25-3 / KS35-1 grep satırları.
- `test/bagimsiz/muhasebe/model.py`:
  - 81–100, 268–300, 359–385, 640–872, 955–962, 1040–1140, 1435–1460, 2535–2592, 2640–2760, 2895–3020, 3255–3330, 3340–3352, 3383–3422, 3825–3900, 3985–4000, 4040–4250, 4318–4380, 4565–4720, 4815–4830, 5087–5100;
  - grep ile işlev başları (`mahsupsuz_kdv_aylari`, `kdv_etiketleri`, `_pos_iade`, `_devir_pos`, `_kayit_tahsilati`, `_stok_cikis_satis`, `_kdv_ic`, `karsi`, `oy`, `fis_ekle`, `Fis` / `Kaynak`, `_o_kdv_mahsup*`, `_alis_iade_faturasi`, `_pos_valorleri`, `Kurallar`).
- `test/bagimsiz/muhasebe/senaryolar_elle.py`: 1–140, 863–898, 5520–5907; ayrıca TANIM ve olay grep satırları.
- `test/bagimsiz/muhasebe/test_model.py`: 1660–1744, 1844–1870, 2116–2160, ElleSenaryolar sınıfı (grep -A40), sınıf / test başlıkları.
- `test/bagimsiz/muhasebe/mutasyon.py`: 1–80, 860–1010.
- `test/bagimsiz/muhasebe/uret_beklenen.py`: 1–73.
- `test/bagimsiz/cari/KARARLAR.md`:
  - 7218–7564, 7398–7406, 7559–7623;
  - §37 S239 / Y25-3 satırları: 5459–5462, 5491–5500, 5970–5985;
  - başlıklar.
- `test/bagimsiz/cari/model.py`: 1–60, 528–561, 2045–2070, 3857–3880, 4126–4200, 4318–4375, 4457–4505, 7918–7965, sonu (40 satır); ayrıca `borc` / `kontrol` / `mizanBilinir` / `posIade` / `sus_dkm` / `fatura` grep satırları.
- `test/bagimsiz/cari/oz-test.py`: 1–110, 425–540; ayrıca 438 / 447 / 451 grep satırları.
- `test/bagimsiz/cari/senaryolar/`: d77, d81 (tamamı), adım türleri sayımı (grep), `vade` grep satırları.
- `/root/destek-ortam/yuk-kilit.sh` 1–30.
- Kendi araçlarım ve kanıt çıktılarım (`/root/destek-ortam/kc38-a/**`).
- **OKUNMADI:** `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `kanit.mjs` çalıştırıldı), programın testleri, `muhasebe-surucu/`, öbür kâhinler, cari `YAPIM-ASAMASI.json` / `BILINEN.json` / `kos.mjs` (koşulmadı, değişmedi), iş listeleri, `docs/devir/**` (izinli dördü dışında), başka ajanların kanıtları, git geçmişinin içeriği.

## Değişen yollar
- `test/bagimsiz/muhasebe/`: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `README.md`; `senaryolar/` altında s179a / s179b güncel, s184a / b–s190a / b ve s188 / s189 yeni (senaryo + `beklenen/`).
- `test/bagimsiz/cari/`: `model.py`, `oz-test.py`, `KARARLAR.md`; `senaryolar/` altında d77 güncel, d83–d87 yeni.
- `docs/kanit/2026-12-10/kc38-*`.
- `docs/devir/2.5.2-DEVAM/kc38-rapor.md`.

## Commit listesi (eskiden yeniye)
- c65bcbf4a adım 0 (kural başına yorum, koddan önce)
- 8ce96f354 adım 1–2 muhasebe model + senaryolar
- 72dbcd37e adım 2–3 muhasebe BakimB18 + mutantlar
- 6f9c6b6f0 adım 1–3 cari
- 2243fcbbb netleşen / SÜRÜCÜ / SORULAR
- c8707b068 taslak
- 2ceb0994c uret_beklenen çıktıları
- 8e75104bc, d1b02457b, 609c339f0 kanıt (öz test, eski kırmızı, G3)
- 29f490f61 taslak
- 5a203d7f8, 1e957ee99, 1c7283e7b, 828588655 kanıt (cari öz test, yeni mutantlar)
- 4224108c3 taslak
- caf9ebd83, 79499101d, a5bac44a3, 425a48199 kanıt (UTC tam mutasyon 0–120)
- 456385df5, 979d98e67 cari KARARLAR kanıt bölümü
- 69f94ad64, ca3b9ae6d, aac1687ca, bf0c05b44 kanıt (UTC 120–453)
- d348d903d README kanıt bölümü
- 9a9ec7db0 taslak
- 5e52d5881, 15e869d96, f11a078b3, 8d844b3a9 kanıt (İstanbul tam mutasyon)
- Son commit: README İstanbul tablosu + bu raporun son hâli (hash son iletide).

## Dal ucu / yedek dalı
Dal ucu ve `git ls-remote origin claude/ajan-252-kc38` çıktısı son iletide yazılıdır (rapor kendi commit hash'ini taşıyamaz). Çalışma dalına, master'a ve etiketlere gönderim yapılmadı.

## Ana oturumun yeniden koşacağı komutlar (tek satır, süre)
- Muhasebe öz test (~2–3 dk): `TZ=UTC python3 -I -B test/bagimsiz/muhasebe/test_model.py` (Europe/Istanbul ile de).
- Beklenen güncel mi (~1 dk): `python3 -I -B test/bagimsiz/muhasebe/uret_beklenen.py --denetle`.
- Cari öz test (~5–6 dk): `TZ=UTC python3 -I -B test/bagimsiz/cari/oz-test.py` (Europe/Istanbul ile de).
- Yeni mutantlar (~8–11 dk): `MUTASYON_ARALIK=441:453 MUTASYON_PARALEL=3 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py`.
- Tam mutasyon (~35 dk / TZ, parçalı): `MUTASYON_ARALIK=0:120 MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py`, sonra 120:240, 240:360, 360:453.
- Program karşılaştırması: `npm run test:kahin-cari` ve `npm run test:kahin-defter` (ana oturumun; ajan koşmadı).
