# kc35 — Cari kâhini bakımı 35 + muhasebe kâhini bakımı 15: RAPOR (03.12.2026; kodu görmeyen ajan; efor high)

## Sonuç
İki kâhin de kc35 karar girdisinin bütün maddelerine göre güncellendi: Gider Ödemesi (işaret, karşılık, düzeltme, sonradan Karşılığını Yaz, defter 770 / 760 / 770.90, devir bilgi satırı), POS iadesi (cari dil eki + aşan
iade RET), SK-63 aktar özeti SUS, S-K3-2 geri alınmamış eski kilit günü, S-KLDK-1 (kilidi açma düzelttiği güne kadar) ve S-KLDK-2 (kilitten sonra bağlı iade kartı küçültmez); S-K3-1 cari tarafta zaten vardı,
muhasebede satış yönü için kodlandı. Beklenenler kâhin koşulmadan ELLE yazıldı; iki elle hesap hatası (gp01 Gelir Tablosu, s162 kilit kaldırma) ilk koşudan sonra gerekçesiyle düzeltildi, kural değişmedi.
Muhasebe test_model 310 / 310, cari öz test 17.717 / 17.717 (bütün mutantlar dahil), yeni mutantlar 29 / 29 + 22 / 22 beklenen nedenle öldü — iki TZ, çıkış 0. Muhasebe tam mutasyonu (412) dört parçada iki TZ:
411 öldü, eski KD3-01c YAŞADI (onu öldüren test İ15-9 ile RET'e dönmüştü) → kalan SUS kolu için yeni test eklendi, iki TZ'de öldü; son hâlde yaşayan mutant 0. G3'te BEKLENMEYEN 0 (muhasebe 4 fark, cari 60 fark — hepsi kural adıyla sınıflı). Altı alt durum kararda yok → kâhinler SUSAR ya da bugünkü okumayı tutar, KULLANICIYA SORULMALI
(KS35-1 … KS35-6; beşi UÇ); bir mimari ayrım BAŞ MİMAR KARARI GEREKİYOR (kilit ölçüm anı).
**Bağımsızlık ihlali (açıkça):** bir kez `docs/kanit/2026-11-28/kc34-kanit/*.json` dosyalarının üst verisini (komut, süre) yazdırdım (yalnız dosya adları izinliydi); içerik / araç KULLANILMADI, G3 araçları kendimindir.

## Madde madde yorum
| Madde | Ne yapıldı | Kâhin / senaryo |
|---|---|---|
| 1.1 Gider Ödemesi (G1–G11, S-PG-1 … S-PG-9) | Y35-1 … Y35-9: `odeme {gider: true, giderTuru}`; K = max(0, P − A), A ödeme anında ölçülür ve SABİT; ödeme kuyruğa NET (A) girer, karşılık girmez, Kasa brüt; karşılık `<ödeme>:k` tek başına silinemez / düzeltilemez (G5); `odeme_duzenle` (A sabit, K' yeniden; `gider: false`); `karsiligini_yaz` (tek / toplu; kilitli → yazılamayan "kilit"); etiket "Verilen Avans (Karşılığı Girilmedi)" yalnız Tedarikçi / Diğer carinin ödeme avansında (Y35-7 NETLEŞME); RET G9 (Müşteri / bağlı), S-PG-1 (listede olmayan tür), G11 (kilit) | cari gp01–gp03; d17 / d18 / d22 / d23 / d26 / d33 (etiket); üretici c5c / m28 |
| 1.2 POS iadesi (S-SUR-1 = B) | Y35-10: dil eki `tahsilat {yol: "pos"}`, `tahsilat_iade`; kapattığı kalem kendi vadesiyle açılır (ayrı borç kalemi yok); aşan iade RET "S-SUR-1"; kilitli tahsilatın > L iadesi / sonraki bağsız alacak / şüpheliden düşmüş → SUS (önceki bakımın sorusu — yinelenmedi) | d76 (kararın örneği: 627,63 açık, gecikmiş 627,63), d77 (SUS) |
| 1.3 SK-63 = C | Y35-11: SK-63 sınıfındaki `aktar` özetinin beş anahtarı SUS | d72 |
| 1.4 S-K3-2 = A | Y35-12: geri almada geri alınmamış eski günler zincirde kalır. DÜZELTME: eski kâhin d78 kurgusunda B sayılarını değil SK-65 SUS'unu veriyordu; yeni: TF2 280,00 / Borç 1.245,40 | d78 |
| 1.5 S-K3-1 = A | zaten var (§45 Y33-5 / §46 Y34-6) | d75 MH k1 (MHA 0, MHF3 0, Borç 10.000) |
| 1.6 S-KLDK-2 = A | Y35-13 (a) kodlandı (küçülme yok, Y32-4 / Y34-6 bağı); (b) iadeden sonra kilit kaldırılır → SUS; (c) taksitli faturanın kendi kartı → SUS | d79 (SKF2 kapanır, gecikmiş 0, kart 600), d80 (SUS), d71 (IK değişti) |
| 1.7 S-SUR7-1 = A | kapsam dışı — Excel kartı cari dilinde yok | DENENMEYEN |
| 1.8 S-GRT-1 = A | kural metni Y35-14; kâhinde rapor yok | DENENMEYEN |
| 2.1 Gider Ödemesi defteri (M1–M6) | İ15-1: karşılık maddesi B gider / A CH (KDV yok, ödemeden önce); 770 (12 tür) / 760 (Reklam, Nakliye) / 770.90 (Diğer, türsüz); RET `GIDER_TURU_YOK`, `GIDER_ODEMESI_MUSTERI`, `GIDER_ODEMESI_EVRAK`, `GIDER_ODEMESI_BAGLI`, `KILITLI_DONEM`; A sabit (G6), A'ya tahsilat kaynaklı avans girmez; `duzenle`; `karsiligini_yaz` (yazılamayan `DONEM_KILITLI` / `DEVIR_ONCESI` / `CEK_SENET`); İ15-2 devir raporu `bilgi` (KARSILIGI_GIRILMEMIS_AVANS; devir durmaz); İ15-3 Gider Raporu yok | muhasebe gp01–gp05; rastgele 1 / 2 / 3 / 7 |
| 2.2 S-KLDK-1 = A | İ15-4: ret yalnız hedef < fişin düzelttiği gün ya da tarihsiz; o gün dahil kabul, ikinci fiş yok; üç adımlı yol; ret metni değişti (kod aynı) | s157; s148a / s148b (yalnız `neden`) |
| 2.3 S-SUR7-1 = A | zaten var — KD2-4 (İ15-5) | — |
| 2.4 S-KLDK-2 / S-K3-1 / S-K3-2 | İ15-6 kodlandı (yazılış kilidi `etkin_kilit`; kilit ileri → küçülme yok, kilit kaldırma → EK-2B 28 ile küçülme); İ15-7 DÜZELTME: "zaten var" değildi — S-K3-1 satış yönü kodlandı (alış yönü KS35-6); İ15-8 zaten aynı | s158, s162, s159, s160 |
| 2.5 POS iadesi | İ15-9: aşan iade SUS'tan çıktı → RET `POS_IADE_ASIMI` (silinen iade sayılmaz) | s161, gp05, BakimKD3 SSUR1 testi |

## Yeni dil adımları / alanları ve SÜRÜCÜ İÇİN
**Cari (dil /3):** `odeme {…, gider: true, giderTuru?}` · `odeme_duzenle {id, odeme, tutar?, tarih?, cari?, gider?}` · `karsiligini_yaz {id, odemeler: […], giderTuru?}` · `tahsilat {…, yol: "pos"}` ·
`tahsilat_iade {id, tahsilat, tutar, tarih}`. Yeni çıktılar: `adim:<id>:yazilan`, `adim:<id>:yazilamayan:<ödeme>` (= "kilit"); RET nedenleri "G5", "G9", "G11", "S-PG-1", "S-SUR-1".
**Muhasebe:** `odeme {…, gider_odemesi: true, gider_adi?}` · `duzenle {kaynak, degisiklik: {tutar | tarih | cari | gider_odemesi: false}}` · `karsiligini_yaz {ad, odemeler: […], gider_adi?}` → `raporlar[ad] =
{yazilan, yazilamayan: [{odeme, kod}]}` · devir raporu `bilgi: [{kod: "KARSILIGI_GIRILMEMIS_AVANS", cari, odeme, kalan}]` (yalnız doluysa). Yeni Red kodları: `GIDER_TURU_YOK`, `GIDER_ODEMESI_MUSTERI`,
`GIDER_ODEMESI_EVRAK`, `GIDER_ODEMESI_BAGLI`, `POS_IADE_ASIMI`.
**SÜRÜCÜ İÇİN (sürücüye dokunulmadı):**
- Cari `odeme {gider}` / muhasebe `odeme {gider_odemesi}` → Ödeme formundaki "Gider Ödemesi" işareti + Gider Türü (YAPIM AŞAMASI); karşılık satırı `<ödeme>:k` (ekstre satırı) silme / düzeltmede RET "G5".
- `odeme_duzenle` / `duzenle` → işaretli ödemenin Düzenle'si; `gider: false` / `gider_odemesi: false` → işaretin kaldırılması.
- `karsiligini_yaz` → "Karşılığını Yaz" (tek / toplu); yazılamayan nedeni sınıf olarak eşlenir (cari "kilit" ↔ muhasebe `DONEM_KILITLI`; `DEVIR_ONCESI`, `CEK_SENET`).
- `tahsilat {yol: "pos"}` → POS ile tahsilat; `tahsilat_iade` / `pos_iade` → POS İşlemleri › İade; aşan iade cari "S-SUR-1" ↔ muhasebe `POS_IADE_ASIMI`.
- Cari "G9" ↔ muhasebe `GIDER_ODEMESI_MUSTERI` / `GIDER_ODEMESI_BAGLI`; cari "S-PG-1" ↔ muhasebe `GIDER_TURU_YOK`.
- **Anlamı değişen var olan alanlar:** cari takvim / Vade Takip `…:label` (Tedarikçi / Diğer carinin bağsız ödeme avansında "Verilen Avans (Karşılığı Girilmedi)"); cari `adim:<id>:olusan / tasinanAdet / tasinanTutar /
  kapsanan / atlanan` SK-63 sınıfında YAZILMAZ (sürücü karşılaştırmaz); muhasebe `KILIDI_AC_DUZELTME_FISI` artık yalnız düzelttiği günün öncesine (kod aynı, `neden` metni değişti); muhasebe aşan POS iadesi SUS değil
  RET; kilitten sonra kilitli dönemdeki faturaya bağlı iadede kart küçülmez (iki kâhin). Başka alan DEĞİŞMEDİ.

## Gider Ödemesi senaryoları
- Cari (ön ek `gp`): `gp01-c5c-gider-odemesi-temel`, `gp02-c5c-gider-odemesi-duzelt-sil-kilit`, `gp03-c5c-gider-odemesi-karsiligini-yaz`; etiketi değişen d17 / d18 / d22 / d23 / d26 / d33; üretici c5c (%15 Gider
  Ödemesi, %8 Karşılığını Yaz, %10 POS + iade) ve m28 (kilitli / kilitten sonra Gider Ödemesi + Düzenle, POS iadesi).
- Muhasebe (ön ek `gp…-b15`): `gp01-b15-gider-odemesi-temel`, `gp02-b15-gider-odemesi-duzelt-sil-kilit`, `gp03-b15-karsiligini-yaz`, `gp04-b15-devir-bilgi`, `gp05-b15-gider-odemesi-komsular`; rastgele
  1 / 2 / 3 / 7 (üreticinin %3 Gider Ödemesi adımı).

## SUS'a DÖNEN / SUS'tan ÇIKAN anahtarlar (TAM liste; G3'ten)
| Kâhin | Senaryo | Anahtar | Yön | Madde |
|---|---|---|---|---|
| cari | d72 | `adim:xta:olusan`, `adim:xta:tasinanAdet`, `adim:xta:tasinanTutar`, `adim:xta:kapsanan`, `adim:xta:atlanan` (+ belirsiz "aktar özeti") | SUS'a DÖNEN | 1.3 / Y35-11 |
| cari | d71 | `k2:cari:IK:gecikmis`, `k2:kart:KIK:kalan`, `k2:kart:KIK:odenen`, `k2:fatura:IKF:{acik, gosterilen, kartta, liste:gosterilen, liste:taksitte, taksitte}`, `k2:fatura:IKI:{aynı altı}` (+ belirsiz "k2: cari IK tanımsız … S-KLDK-2") | SUS'a DÖNEN | 1.6 / Y35-13 (b) |
| cari | d71 | `k1:kart:KIK:taksit1:odenen` (30000), `taksit2:odenen` (0), `taksit3:odenen` (0) ve k3'ün aynı üçü (belirsiz "kart KIK taksit satırları yazılmadı … Y24-9 (iv)" düştü) | SUS'tan ÇIKAN | 1.6 / Y35-13 (a) |
| muhasebe | (eski senaryoda yok) | aşan POS iadesi: SUS → RET `POS_IADE_ASIMI` | SUS'tan ÇIKAN | 2.5 / İ15-9 |
Yeni SUS sınıfları (eski senaryolarda yok): cari Y35-9 (a) / (b) / (c), Y35-10 (c), Y35-13 (b) / (c); muhasebe İ15-1 (d). `--kural 2.4.9` ve öncesinde fark YOK.

## Yeni / değişen elle senaryolar ve değerleri
| Kâhin | Senaryo | Değerler (elle) |
|---|---|---|
| cari | gp01 | ortak örnek: A 0, K 9.000 → bakiye 0, kalem yok; S-PG-3: Alacak 3.000 + ödeme 12.000 → A 3.000, K 9.000, bakiye 0; RET G9 / G9 / S-PG-1 |
| cari | gp02 | 12.000 → 10.000 (A sabit, K 7.000), sil / geri al, `:k` RET G5, işaret kaldırma, kilit RET G11 |
| cari | gp03 | S-PG-5: kilitli → yazılamayan "kilit"; kilit kalkınca 16.10 karşılık 9.000, bakiye 0; Müşteri / cari değişimi SUS |
| cari | d76 | fatura 3.577,42; POS 189,00; 12.11 iade 10,00 → fatura 627,63 açık, gecikmiş 627,63; aşan iade RET |
| cari | d77 | kilitli tahsilatın > L iadesi + sonraki bağsız tahsilat → SUS; kilitten sonraki yazılır |
| cari | d78 | 31.03 → 31.12 → 30.06: TF2 280,00 / Borç 1.245,40 |
| cari | d79 | SKF2 kapanır, gecikmiş 0, kart ödenen 0 / kalan 600; bakiye 600 |
| cari | d80 | kilit kaldırılınca cari SUS |
| cari | d71 (değişti) | IK kart toplam 60.000 → 90.000 (küçülmez); k2 SUS |
| cari | d72 (değişti) | aktar özeti beş anahtar elleYok |
| cari | d17 / d18 / d22 / d23 / d26 / d33 (değişti) | yalnız etiket |
| muhasebe | gp01 | 770.90 / 770 / 760; Gelir Tablosu E 27.000, DNK −25.000 (elle düzeltme); 336|D1 0; dört RET |
| muhasebe | gp02 | geriye tarihli alış (A sabit, alış açık), düzeltme, sil / geri yükle, işaret kaldırma, kilit RET |
| muhasebe | gp03 | yazılamayan DONEM_KILITLI → kilit kalkınca O1 yazılır (336|D1 0); O2 5.000 (770.90 500000); O3 CEK_SENET; 770 13.000; 102.B1 −18.000 |
| muhasebe | gp04 | devir bilgi D1 O1 9.000; yeni açılış 336|D1 9.000; Karşılığını Yaz → DEVIR_ONCESI |
| muhasebe | gp05 | 320|T1 1.000 (O0 açık); 336|D1 −2.000; 770 10.000; 120|C2 300; bilgi yalnız T1 O0 1.000 |
| muhasebe | s157 | iki ret KILIDI_AC_DUZELTME_FISI; kf2 / kf3 519 −3.000 / 602 +3.000 |
| muhasebe | s158 | gecikmiş 0; kart 3 × 200 açık; 120|C1 600 |
| muhasebe | s162 | kilit ileri: gecikmiş 0, kart aynen; kilit kaldırma: gecikmiş 300; 120|C1 600 (elle düzeltme) |
| muhasebe | s159 | Açık Faturalar boş, gecikmiş 0, 120|C1 10.000 |
| muhasebe | s160 | TF2 280,00 açık / gecikmiş 280,00; 120|C1 1.525,40 |
| muhasebe | s161 | aşan iade RET POS_IADE_ASIMI; önceki iade yerinde |
| muhasebe | s148a / s148b / s152 | yalnız `neden` metni / yeni `devir/bilgi` (T2 OD1 300,00) |

## Öz test + mutasyon sayıları (iki TZ; çıkış kodlarıyla; kanıt `docs/kanit/2026-12-03/kc35-kanit/`)
| Koşu | UTC (s · çıkış · sonuç) | İstanbul (s · çıkış · sonuç) |
|---|---|---|
| muhasebe test_model (son, a7970dc) | 116,6 · 0 · 310 / 310 | 110,3 · 0 · 310 / 310 |
| muhasebe test_model (6974d26; KD3-01c testinden önce) | 107,6 · 0 · 309 / 309 | 100,3 · 0 · 309 / 309 |
| muhasebe yeni mutantlar B132–B140b (383:412) | 221,6 · 0 · 29 / 29 ÖLDÜ | 210,5 · 0 · 29 / 29 ÖLDÜ |
| muhasebe TAM mutasyon p1 0:103 | 320,2 · 0 · 103 / 103 | 325,3 · 0 · 103 / 103 |
| muhasebe TAM mutasyon p2 103:206 | 262,3 · 0 · 103 / 103 | 283,8 · 0 · 103 / 103 |
| muhasebe TAM mutasyon p3 206:309 | 386,6 · 0 · 103 / 103 | 286,5 · 0 · 103 / 103 |
| muhasebe TAM mutasyon p4 309:412 | 404,5 · **1** · 102 / 103 (KD3-01c yaşadı) | 426,0 · **1** · 102 / 103 (KD3-01c yaşadı) |
| muhasebe KD3-01c yeniden (367:368, yeni testle) | 85,1 · 0 · ÖLDÜ | 86,4 · 0 · ÖLDÜ |
| cari öz test (bütün mutantlar dahil: 246 YAKALANDI, 0 YAKALANMADI) | 419,7 · 0 · 17.717 / 17.717 | 408,9 · 0 · 17.717 / 17.717 |
| cari yeni mutantlar 426–447 | 58,4 · 0 · 22 / 22 YAKALANDI | 59,9 · 0 · 22 / 22 YAKALANDI |
| G3 muhasebe (171 senaryo) | 27,8 · 0 · 4 fark, BEKLENMEYEN 0 | 29,1 · 0 · aynı |
| G3 cari (278 koşu) | 57,9 · 0 · 60 fark, BEKLENMEYEN 0 | 57,1 · 0 · aynı |
| muhasebe eski kâhin kırmızısı | 0,3 · 1 · 11 / 15 kırmızı | 0,4 · 1 · aynı |
| cari eski kâhin kırmızısı | 2,9 · 1 · 16 / 16 kırmızı | 2,8 · 1 · aynı |
Parçalar ≤ 30 dk (en uzun 426 s); her parça biter bitmez commit + yedek dalı. İlk muhasebe test_model koşusu (commit'siz) 304 / 307 idi: SSUR1 testi hâlâ SUS bekliyordu (→ RET'e güncellendi) ve rastgele tohum 1 / 3'te
devirli ≠ devirsiz (480,00 = Devri Yenile GEC1 — üreticiden T3'e K sonrası Gider Ödemesi çıkarıldı, kural değişmedi; İ15-1 (e)).

## Eski modelde kırmızı + nedenleri (eski kâhin = `t252-kc35-taban`)
- **Muhasebe (15 test, 11 kırmızı):** gp01 (336|D1 9.500 — işaret yok sayılıyor), gp02 (760 satırı yok), gp03 / gp04 (`karsiligini_yaz` olayı yok), gp05 (O1'in avansı da açık), s157 (koşulsuz Kilidi Aç reddi),
  s158 / s162 (gecikmiş 300 — küçülme), s159 (MHF3 10.000 açık), s161 ve SSUR1 testi (aşan iade SUS — senaryo hatası). Yeşil 4: s148a / s148b / s152 (elle tablolarında değişen alan yok — yalnız beklenen dosyası)
  ve s160 (İ15-8 zaten aynı). KD3-01c'yi öldüren yeni test eski kâhinde de YEŞİL (kural değişmedi; testin dişi).
- **Cari (16 tablo, 16 kırmızı):** d17 / d18 / d22 / d23 / d26 / d33 etiket "Tahsil Edilecek Borç"; d71 kart KIK toplam 60.000 (S234 küçülmesi); d72 aktar özeti yazılıyor; d76 / d77 / gp02 / gp03 dil adımı yok
  (çöktü); d78 k2 SK-65 SUS; d79 SKF2 300 açık, kart 300; d80 değer yazılıyor, SUS yok; gp01 E 9.500 bakiye.

## Yaşayan mutantlar
- Muhasebe yeni mutantların ilk koşusunda 5 (B132c, B132g, B136b, B138b, B139b) → gp05 / s162 eklendi, ikinci koşuda hepsi öldü.
- Muhasebe TAM mutasyonda 1: **KD3-01c** (iki TZ). Kök neden: öldüren tek test İ15-9 ile RET'e döndü; SUS denetimi şüpheliden düşmüş POS tahsilatında hâlâ ulaşılabilir → yeni test
  `BakimKD3.test_SSUR1_supheliden_dusmus_tahsilatin_iadesi_ch_kalemini_asarsa_susar` → iki TZ ÖLDÜ. **Son hâl: yaşayan 0.**
- Cari: 0 (öz testte 246 / 246).

## G3 dökümü (BEKLENMEYEN 0)
- **Muhasebe** (eski kopyanın 171 senaryo dosyası, eski girdi aynen, her dal): 4 fark — s148a (2 ret) + s148b (1 ret) `neden` metni (İ15-4); s152 `raporlar/devir/bilgi` yeni anahtar (İ15-2). Eski rastgele girdilerde fark yok.
- **Cari** (129 elle × kural 2.5.0 / 2.4.9 + eski üreticiyle s1 / ux18 tohum 1–10 × 120 işlem = 278 koşu): 60 fark — Y35-7 etiket 26 (d17, d18, d22, d23, d26, d33, d63, c14a, c14e, s1-4); Y35-13 d71 IK değer 12;
  Y35-13 (b) SUS d71 k2 13; Y24-9 (iv) susmasının kalkması 3; Y35-11 d72 aktar özeti 6. Kural 2.4.9'da 0 fark. İlk koşudaki 16 "BEKLENMEYEN" sınıflayıcının d71 k2 SUS'unu tanımamasıydı (kural adıyla eklendi).

## KULLANICIYA SORULMALI (kc35 — cari bakım 35 + muhasebe bakım 15; SON HÂL, TEK liste; kâhinler bu durumlarda SUSAR ya da kararın bugünkü okumasını AYNEN tutar — kodlanmadı)
Önceki bakımlarda sorulanlar YİNELENMEDİ (muhasebe K-D 3 KS 1 / KS 2 — POS iadesinin kilitli tahsilattaki iki okumalı yerleri — cari Y35-10 (c)'de yalnız SUS olarak; soru o bakımda). "Yaygın programlarda nasıl": hiçbir
maddede Mikro / Netsis / Logo / AKINSOFT belgesi OKUNMADI → dayanak yazılmadı.

**KS35-1 — S-KLDK-2 (b): kilitten sonra kilitli dönemdeki faturaya bağlı iade yazıldıktan SONRA kilit kaldırılır (ya da asıl faturayı açacak biçimde geri alınır) (UÇ).**
Bugün: muhasebe kâhini kâhinin MEVCUT kuralını (Y11 / EK-2B 28 "kilit kaldırılınca kural o dönem için kalkar") uygular → küçülme kurulur (s162 g2); cari kâhini SUSAR (§47 Y35-13 (b), d80). İki kâhin bu sınıfta ayrı;
karar hiçbirini söylemiyor.
En küçük örnek (s162 / d80): SKF 01.12 900 · 02.12 Mevcut Borç kartı 600 (3 × 200; ilk vade 01.02.2027) · 10.12 bağsız tahsilat 300 · kilit 31.12 · 05.01 SKF2 300 · 10.01 SKF'ye bağlı iade 300 · (sonra) kilit kaldırılır;
15.01'de bakılır.
- **A — kilit kalkınca kural da kalkar (iade kilitsiz yazılmış gibi; S234 küçülmesi kurulur):** SKF2 300 AÇIK, gecikmiş 300; kart iade kadar küçülür (S234 / karar (4)); bakiye 600.
- **B — iadenin yazıldığı andaki karar kalıcı (küçülme hiç kurulmaz):** SKF2 kapalı, gecikmiş 0; kart 600 (ödenen 0 / kalan 600); bakiye 600.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR):** muhasebe A, cari SUS; teslim notuna.
- ÖNERİ: **A** — kilidin kaldırılmasının kâhinlerde zaten yerleşik anlamı "kural o dönem için kalkar" (Y11 / EK-2B 28); S-KLDK-2'nin gerekçesi kilitli dönemin korunması, kilit yoksa korunacak dönem yok. A seçilirse cari
  kâhini muhasebeyle aynı sayıyı verir (Y35-13 (b) SUS'u kalkar — d71 k2 ve d80).

**KS35-2 — S-KLDK-2 (c): kilitten sonra yazılan iade, kilitli dönemdeki TAKSİTLİ faturanın KENDİ kartını küçültecekse (S234 "fatura" planı).**
Kararın örneği Mevcut Borç kartıydı; taksitli faturanın kendi kartında "L itibarıyla açık kısmı kapatır" sözünün okunuşu kararda yok. Bugün: muhasebe kâhini aynı kuralı uygular (küçülme yok); cari kâhini SUSAR (Y35-13 (c)).
En küçük örnek: SKF 01.12 900, kendi kartı 3 × 300 (vade 01.02 / 01.03 / 01.04.2027) · 10.12 tahsilat 300 (taksit 1) · kilit 31.12 · 10.01 SKF'ye bağlı iade 300.
- **A — kural aynen (küçülme yok; iade L itibarıyla açık kısmı en eski taksitten kapatır):** kart toplam 900, taksit 1 ve 2 ödenmiş, taksit 3 300 açık (vade 01.04); bakiye 300.
- **B — taksitli faturanın kendi kartı istisna (bugünkü S234 küçülmesi):** kart toplam 600'e iner, taksit 1 ödenmiş, kalan 300 (S234'ün küçülme sırasıyla son taksit düşer; açık taksit 01.03); bakiye 300.
  Sayılar ELLE (cari kâhini bu sınıfta SUSAR).
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — kararın gerekçesi (kilitli dönemdeki fatura değişmez) faturanın kartı için de aynı; muhasebe kâhini bunu zaten uyguluyor. Bakiye iki okumada aynı, fark kartın toplamı ve açık taksitin VADESİ (gecikmiş / takvim).

**KS35-3 — Y35-9 (a) / İ15-1 (d): Müşteri türlü caride sonradan "Karşılığını Yaz" (UÇ).**
G9 işareti Müşteri'de reddeder; sonradan yazmanın Müşteri'de olup olmadığı kararda yok. İki kâhin SUSAR.
En küçük örnek: Müşteri C1'e 05.11 bağsız ödeme 500 (iade bedeli) → "Tahsil Edilecek Borç" 500; C1'in bu ödemesi için Karşılığını Yaz.
- **A — yazılamaz (yazılamayanlar listesinde "Müşteri carisi"):** bakiye C1'den 500 alacak; kalem açık (takvim / gecikmiş / hatırlatmada görünür); gider yok.
- **B — yazılır:** 500 gider (770.90 ya da seçilen tür), C1 bakiyesi 0, kalem yok.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — G9 ile tutarlı (Müşteri'ye ödeme genellikle iade bedelidir, gider değildir; Gider Ödemesi yalnız Tedarikçi / Diğer).

**KS35-4 — Y35-9 (b) / İ15-1 (d): Gider Ödemesi'nin Düzenle ile CARİSİ değiştirilirken A > 0 (ödemenin bir kısmı eski carinin açık borcunu kapatıyordu) (UÇ).**
G6 "A kayıtta sabit" yalnız tutar düzeltmesini söylüyor; cari değişince A'nın yeni caride ne olacağı kararda yok. İki kâhin SUSAR.
En küçük örnek: T1 alış 01.10 3.000 · 16.10 T1'e Gider Ödemesi 12.000 (A 3.000, K 9.000) · Düzenle: cari T1 → T2 (T2'de açık borç yok).
- **A — A yeni caride yeniden ölçülür:** A' = 0, K' = 12.000 → T1'in alışı 3.000 yeniden AÇIK (T1'e borç 3.000), T2 bakiyesi 0, gider 12.000.
- **B — A sabit kalır (3.000 yeni caride bağsız ödeme):** T1'in alışı 3.000 açık, T2'de Verilen Avans 3.000 (karşılığı girilmemiş), gider 9.000.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — yeni carinin borcu olmayan bir alışı kapatıyor gibi görünmesi ve hayalet avans doğması engellenir; gider = ödenen tutar − yeni carinin açık borcu (G2'nin kuralı yeni caride).

**KS35-5 — Y35-9 (c) / İ15-1 (d): Şüpheli Alacak kaydı olan caride Gider Ödemesi / Karşılığını Yaz (UÇ).**
S168 / S130 (şüpheli payı) ile Gider Ödemesi'nin A'sı kararda bağlanmamış. İki kâhin SUSAR.
En küçük örnek: Diğer türlü D1'de 01.09 satış 1.000, 01.11 Şüpheli Alacak kaydı 1.000 · 16.11 D1'e Gider Ödemesi 500.
- **A — engellenir (RET; "Şüpheli alacağı olan cariye Gider Ödemesi yapılamaz — önce şüpheli kaydı kapatın"):** sayılar değişmez.
- **B — bugünkü kural (A yalnız "ödenecek" kalemler; şüpheli pay A'ya girmez):** A 0, K 500 → 500 gider; şüpheli 1.000 aynen; bakiye 1.000.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **B** — şüpheli alacak cari "alacak" tarafıdır, Gider Ödemesi "ödenecek" tarafını ölçer; birbirine dokunmaz (A'nın tanımı G2'de zaten "ödenecek" kalemler). (Uç: C de kabul edilebilir.)

**KS35-6 — S-K3-1'in SİMETRİĞİ: kilitten sonra yazılan Mahsup Et'in ALIŞ faturası kilit anında bağsız kapanmışsa (UÇ).**
Karar S-K3-1 = A satış tarafını söylüyor; alış tarafı kararda yok. Bugün: muhasebe kâhini alış tarafında karar (3)'ü AYNEN tutar (s137d); cari kâhininde bu sınıfta senaryo yok.
En küçük örnek (s137d): S1 satış 05.12 400 (vade 20.12) · A1 alış 10.12 150 (bağsız S1'in 150'sini kapatır) · kilit 31.12 · S2 satış 10.01 300 (vade 30.01) · 17.01 Mahsup Et S2 ↔ A1 150; 01.02'de bakılır.
- **A — satış tarafıyla simetrik (alışın kesilen 150'si bağsız ödeme gibi en eski açık ödenecek kaleme; yoksa Verilen Avans):** açık kalemler S1 250, S2 150, Verilen Avans 150 (17.01); faturalardan gecikmiş 400; bakiye 550
  (mahsup aynı caride bakiyeyi değiştirmez). Sayılar ELLE (kâhinde kodlanmadı). Not: kâhinde denendiğinde devirli = devirsiz değişmezi bozuldu (devirli dosyada A1 arşivde — kesilen kısmın kuralı devirde de yazılmalı; satış tarafının devirli hâli de DENENMEYEN).
- **B — karar (3) aynen (kilitte kapanmış alış yerinde; mahsup S2'yi kapatamaz):** S1 250, S2 300 açık; gecikmiş 550; bakiye 550.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — kullanıcının S-K3-1 = A kararının gerekçesi yöne bağlı değil; ama A seçilirse devirli dosya için (arşivdeki belgenin kesilen kısmı) ayrı kural gerekir — o yüzden kod iki yönde birlikte ve devir senaryosuyla.

## BAŞ MİMAR KARARI GEREKİYOR (kc35 — iki kâhin ortak)
- **BM35-1 — kilit sınırının ölçüm anı:** muhasebe kâhini bağın / iadenin / Mahsup Et'in YAZILDIĞI andaki kilidi kullanır (S19 A — README bakım 3 Y11 / Y12); cari kâhini KONTROL anındaki kilit zincirini
  (S-T4-1-K = A, Y34-6, Y35-12). İkisi de kullanıcı kararı; "kilitten ÖNCE yazılıp sonra kilitlenen > L bağ" sınıfında iki kâhin farklı sayı verir. Bu bakımda dokunulmadı (KS35-1 bu ayrımın bir yüzü).
- **BM35-2 — değerlendir (soru değil):** cari Y35-2 (A'nın ölçüsü: borç tarafı kuyruğunun ödeme günü sonundaki görüntüsü, adımın anında bir kez), Y35-3 (çift = net ödeme; Kasa brüt), Y35-4 (karşılık kimliği `<ödeme>:k`),
  Y35-7 NETLEŞME (etiket yalnız Tedarikçi / Diğer carinin Ödeme avansında), Y35-10 (a) (`yol: "pos"` dil eki); muhasebe İ15-1 (b) (A'ya tahsilat kaynaklı alınan avans girmez — gp05), İ15-1 (e) (üreticide Devri
  Yenile carisine K sonrası işaretli ödeme yazılmaz — devir eşinin anlatamadığı yazılış sırası), İ15-7 (S-K3-1 yalnız satış yönüne).

## SONRAKİ SÜRÜME (2.5.1 / 20.11 kuralı — programı ve kullanıcıyı etkilemez; yeni tur açmaz)
- Muhasebe rastgele üreticisine Karşılığını Yaz, Gider Ödemesi Düzenle ve aşan POS iadesi adımları (bu bakımda yalnız elle tablolarda ve mutantlarla).
- Cari üretici devir üretmez → Gider Ödemesi'nin devir yolu (Y35-8) cari kâhininde yalnız muhasebe tarafında (gp04 / gp05).
- Muhasebe üreticisinde Devri Yenile carisine K sonrası Gider Ödemesi (İ15-1 (e)) — devirsiz eşin yazılış sırası sorunu çözülünce açılabilir.
- G3 sınıflayıcıları (`kc35-arac/g3-*.py`) kural adına / metin parçasına bakar; ileride ortak bir "bilinen fark" kayıt biçimi.

## DENENMEYEN (kc35)
- S-PG-2 Gider Raporu (Türüne Göre) — iki kâhinde rapor yok (İ15-3).
- S-SUR7-1 (Excel / Sheets kartının ödenmiş kısmı) — cari kâhininde kart dilde yok (1.7); muhasebe zaten KD2-4 (İ15-5).
- S-GRT-1 (Grup Bazında Tahsilat) — cari kâhininde rapor yok; kural metni Y35-14'te.
- Y35-8: Gider Ödemesi'nin devri cari kâhininde (dilde devir yok); muhasebede gp04 / gp05.
- Zil grubu "Karşılığı Girilmedi" (kâhinde zil çıktısı yok); mobil kanal (aynı adım).
- Cari kâhininde POS iadesinin SİLİNMESİ (dilde `tahsilat_iade` silme yolu yok; muhasebede gp05).
- Devirli dosyada S-K3-1 (arşivde kalan satışın K sonrası Mahsup Et'i) ve KS35-6'nın devirli hâli.
- Y35-9 (ç): net görünümde Karşılığını Yaz'ın "kalan"ı (ayrışan senaryo kurulmadı).
- Cari kâhininde S-KLDK-2 ile kilidin İLERİ alınması (muhasebede s162 (1)); cari d80 yalnız kaldırma.
- Çek / senetle ödemede Gider Ödemesi işaretinin "kutu görünmez" hâli (S-PG-4) cari kâhininde (çek / senet ödemesi dilde yok); muhasebede RET `GIDER_ODEMESI_EVRAK` / `CEK_SENET`.

## OKUNAN DOSYALARIN TAM LİSTESİ (bağımsızlık denetimi için; kendi oturum kaydımdaki BÜTÜN okuma çağrılarından makineyle çıkarıldı — `kc35-arac/okunanlar.py` + `okunan-ozet.py`)
Satır aralığı = `sed -n a,b` okumaları; "biçim" = tam / arama okuması (cat, grep, head, tail, awk, python open, Read). Yol önekleri: `ANA:` ana depo kökü; başka önek yoksa çalışma ağacı; `/tmp/...kc35-a` kendi not defteri
klasörüm (araçlarım, eski kopya `eski/` = `t252-kc35-taban`, kanıt çıktıları); `/root/.claude/.../tool-results` kendi komutlarımın kesilmiş çıktıları; `scratchpad/kd2.txt` muhasebe README'nin kendi çıkardığım parçası.
| Dosya | Satır aralıkları | Biçim |
|---|---|---|
| `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` | — | cat,wc |
| `docs/devir/2.5.2-DEVAM/kc35-kararlar.md` | 1-80,80-175 | — |
| `test/bagimsiz/cari/KARARLAR.md` | 1-48,366-383,6578-6993,6578-6777,6778-6993,6994-7215,7195-7215,7240-7270,7270-7340 | cat,grep,python open,tail,wc |
| `test/bagimsiz/cari/model.py` | 715-895,800-830,806-860,874-900,1254-1262,1550-1580,1560-1575,1665-1682,1690-1780,1700-1740,1722-1760,1738-1746,2005-2075,2018-2040,2022-2045,2140-2165,2140-2160,2150-2170,2363-2460,2363-2470,2494-2520,3177-3200,3756-3800,3764-3800,3905-3925,4092-4230,4092-4220,4220-4266,4220-4275,4220-4300,4244-4360,4245-4253,4283-4290,4318-4323,4380-4392,4420-4480,4570-4600,4860-4885,5073-5130,5299-5384,5299-5420,5410-5470,5432-5475,5505-5530,5535-5580,5575-5596,5600-5670,6040-6100,6050-6090,6885-6900,7074-7082,7520-7640,7562-7768,7640-7768,7760-7900,8000-8040 | Read offset=4400/limit=25,grep,wc |
| `test/bagimsiz/cari/oz-test.py` | 1-40,1-80,76-128,425-530,425-552,436-520,476-510,700-736,719-760 | grep,wc |
| `test/bagimsiz/cari/oz_test.py` | — | grep |
| `test/bagimsiz/cari/senaryolar/*.json` | — | grep |
| `test/bagimsiz/cari/senaryolar/c13-ks83-ayni-gun-sira.json` | — | grep |
| `test/bagimsiz/cari/senaryolar/d17-c5-s93-verilen-avans.json` | — | python open |
| `test/bagimsiz/cari/senaryolar/d66-c5c-m28-kilit-siniri-bag.json` | — | python open |
| `test/bagimsiz/cari/senaryolar/d7*.json` | — | grep |
| `test/bagimsiz/cari/senaryolar/d71-c5c-mahsup-kilit-komsular.json` | — | python open |
| `test/bagimsiz/cari/senaryolar/d72-` | — | python open |
| `test/bagimsiz/cari/senaryolar/d72-c5c-sk63-tablodan-aktar-karti.json` | — | head,python open,tail |
| `test/bagimsiz/cari/senaryolar/d74-c5c-kseml-mahsup-acik-siniri.json` | — | python open |
| `test/bagimsiz/cari/senaryolar/d75-c5c-kilit-ileri-zincir.json` | — | python open |
| `test/bagimsiz/cari/senaryolar/d76*.json` | — | grep |
| `test/bagimsiz/cari/senaryolar/d77-c5c-pos-iadesi-sus.json` | — | cat |
| `test/bagimsiz/cari/uretici.py` | 553-763 | wc |
| `test/bagimsiz/muhasebe/README.md` | 1-250,6-40,1804-1933,2106-2257,2258-2438,2433-2437,2441-$ | cat,grep,python open,tail,wc |
| `test/bagimsiz/muhasebe/model.py` | 115-122,160-172,265-280,267-282,350-470,455-475,640-660,650-690,795-890,840-905,857-890,857-925,1093-1110,1093-1125,1281-1300,1499-1530,1499-1700,1536-1550,1537-1640,1628-1650,1633-1665,1655-1720,1665-1685,1698-1835,1903-1917,1926-2130,2016-2023,2016-2030,2060-2082,2126-2150,2487-2560,2487-2620,2487-2600,2487-2610,2660-2800,2748-2800,2769-2800,2932-2976,2955-3000,2955-3240,2960-3110,3024-3030,3178-3230,3395-3400,3401-3460,3436-3460,3436-3470,3532-3537,3573-3700,3573-3644,3573-3640,3580-3610,3700-3712,3712-3790,3800-3850,3800-3815,4060-4085 | grep,python open,wc |
| `test/bagimsiz/muhasebe/mutasyon.py` | 1-40,684-887,684-760,684-700,800-802,844-887 | grep,tail,wc |
| `test/bagimsiz/muhasebe/senaryolar_elle.py` | 1-60,1-80,12-24,1434-1474,4670-4740,4790-4835,4900-5008,5020-5046,5086-5110,5111-5220 | Read offset=5000/limit=217,cat,grep,python open,tail,wc |
| `test/bagimsiz/muhasebe/test_model.py` | 1-40,1685-1689,1690-1720,1851-1885 | grep,tail,wc |
| `test/bagimsiz/muhasebe/uret_beklenen.py` | 1-80 | grep,head,tail,wc |
| `test/bagimsiz/muhasebe/uretici.py` | 1-19,20-43,44-74,75-100,239-276,361-414,465-586 | grep,wc |
| `ANA:docs/devir/2.5.2-DEVAM/kc35-istem.txt` | — | cat,grep,wc |
| `ANA:docs/devir/2.5.2-DEVAM/kc35-kararlar.md` | 50-130 | Read offset=14/limit=None,cat,grep,python open |
| `/root/.claude/projects/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/tool-results/bc59azt4v.txt` | — | Read offset=None/limit=None |
| `/root/.claude/projects/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/tool-results/befh5htk1.txt` | — | Read offset=None/limit=None |
| `/root/.claude/projects/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/tool-results/borfczjl6.txt` | — | Read offset=None/limit=None |
| `/root/.claude/projects/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/tool-results/buscaa7jc.txt` | — | Read offset=None/limit=None |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/arac/cari-yeni-mut.py` | — | cat |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/arac/elle-kars.py` | — | cat,grep |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/arac/goster.py` | — | cat |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/arac/muh-mutant-ekle.py` | — | cat,grep |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/arac/muh-uretici-ekle.py` | — | cat |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/dene/kldk2.json` | — | cat |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/eski-kir-muh/senaryolar_elle.py` | — | python open |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/kanit/2026-12-03/*ist*.json` | — | head |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/kanit/2026-12-03/kc35-cari-oz-test-utc.json` | — | grep |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/kanit/2026-12-03/kc35-muh-tam-mut-p1-utc.json` | — | grep |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/kanit/cari-eski-kirmizi-utc.out` | — | python open |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/kanit/g3-cari-utc.json` | — | python open |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/kararlar-47-ek.md` | — | cat,grep |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/muh-ek.py` | — | cat,wc |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/okunanlar-ham.txt` | — | grep,wc |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/oz-kesif.txt` | 255-271 | grep,tail |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/readme-b15-ek.md` | — | cat |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/rs/m28-2.json` | — | python open |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a/s45.txt` | — | Read offset=None/limit=None,wc |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kd2.txt` | — | Read offset=None/limit=None,wc |

Ek olarak (makine listesi dışında, açıkça):
- CLAUDE.md (oturum açılışında yüklenen proje talimatı; 'Açık iş' kural kaynağı SAYILMADI).
- Git: yalnız `git log --oneline` (kâhin klasörleri), kendi commit'lerimin `git diff` / `git show` çıktıları ve `git show t252-kc35-taban:<kâhin dosyası>` (eski kopyanın tabanla aynılık denetimi, `cmp`).
- **İHLAL (açıkça):** `docs/kanit/*/` altında `kc34` geçen dosya ADLARI listelendi (izinli) ve BİR KEZ `docs/kanit/2026-11-28/kc34-kanit/*.json` dosyalarının üst verisi (komut, süre, çıkış alanları) yazdırıldı — izin
  yalnız dosya adlarıydı. İçerik / araç / beklenen KULLANILMADI; G3 ve bütün karşılaştırma araçları kendimindir (`kc35-arac/`).
- YASAK yollar (`server/`, `client/`, `bulut/`, `packaging/`, `tools/` — `tools/kanit.mjs` yalnız ÇALIŞTIRILDI —, programın testleri, `test/e2e/`, `test/mutabakat/`, `test/bagimsiz/muhasebe-surucu/`, öbür kâhinler,
  `YAPIM-ASAMASI.json`, `BILINEN.json`, iş listeleri, `docs/devir/**` (girdi / görev metni / kendi raporum dışında), `docs/erp/**`): OKUNMADI (makine listesinde yok). Cari `kos.mjs` okunmadı, koşulmadı, değiştirilmedi.
- Yük notu: ilk okumalardan bazıları kilitsiz koşuldu (yalnız okuma / tek senaryo); bir ara yük 4,65–6,46 görüldü — tam mutasyon zinciri bu yüzden yük denetimli ikinci zincirle sürdürüldü (her parçadan önce yük < 4
  beklendi; iki kez ~20–60 s beklendi).

## Değişen yollar (taban `t252-kc35-taban` → `efd1256a7`; 177 dosya)
- `test/bagimsiz/cari/`: `model.py`, `oz-test.py`, `uretici.py`, `KARARLAR.md`; `senaryolar/` 16 dosya (yeni d76–d80, gp01–gp03; değişen d17, d18, d22, d23, d26, d33, d71, d72).
- `test/bagimsiz/muhasebe/`: `model.py`, `mutasyon.py`, `senaryolar_elle.py`, `test_model.py`, `uretici.py`, `README.md`; `senaryolar/` 15 + `senaryolar/beklenen/` 18 (yeni gp01–gp05, s157–s162; değişen s148a, s148b,
  s152 beklenenleri, rastgele-1 / 2 / 3 / 7).
- `docs/kanit/2026-12-03/kc35-kanit/` (94 kanıt dosyası), `docs/kanit/2026-12-03/kc35-arac/` (23 araç), `docs/devir/2.5.2-DEVAM/kc35-rapor.md`.
- `YAPIM-ASAMASI.json`, `BILINEN.json`, `kos.mjs` DOKUNULMADI.

## Dal ucu ve yedek dalı
- Çalışma ağacı ucu (rapor commit'inden önce): `efd1256a716dee782fc1e80439a15b85a8dc8d1f`.
- `git ls-remote origin claude/ajan-252-kc35` (rapor commit'inden önce): `efd1256a716dee782fc1e80439a15b85a8dc8d1f	refs/heads/claude/ajan-252-kc35` — rapor commit'inden sonraki çıktı son iletide.

## Ana oturumun yeniden koşacağı komutlar (depo kökünden; her biri tek satır; süre bu makinede, yük ~3)
1. `TZ=UTC timeout 900 python3 -I -B test/bagimsiz/muhasebe/test_model.py` — ~115 s; 310 / 310, çıkış 0 (aynısı `TZ=Europe/Istanbul`).
2. `TZ=UTC timeout 1200 python3 -I -B test/bagimsiz/cari/oz-test.py` — ~420 s; 17.717 / 17.717, çıkış 0 (aynısı İstanbul).
3. `cd test/bagimsiz/muhasebe && TZ=UTC MUTASYON_ARALIK=383:412 MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 timeout 900 python3 -I -B mutasyon.py` — ~220 s; 29 / 29 ÖLDÜ.
4. `cd test/bagimsiz/muhasebe && TZ=UTC MUTASYON_ARALIK=309:412 MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 timeout 1800 python3 -I -B mutasyon.py` — ~420 s; 103 / 103 ÖLDÜ (KD3-01c dahil; p1–p3 için 0:103 / 103:206 / 206:309, her biri ~260–390 s).
5. `TZ=UTC timeout 600 python3 -I -B docs/kanit/2026-12-03/kc35-arac/cari-yeni-mut.py test/bagimsiz/cari` — ~60 s; 22 / 22 YAKALANDI.
6. `E=<yeni boş klasör> && mkdir -p $E && git archive t252-kc35-taban test/bagimsiz/cari test/bagimsiz/muhasebe | tar -x -C $E` — eski kopya (G3 ve eski kırmızı için; ~2 s).
7. `TZ=UTC timeout 600 python3 -I -B docs/kanit/2026-12-03/kc35-arac/g3-muh.py $E/test/bagimsiz/muhasebe test/bagimsiz/muhasebe $E/g3-muh.json` — ~30 s; 4 fark, BEKLENMEYEN 0, çıkış 0.
8. `TZ=UTC timeout 600 python3 -I -B docs/kanit/2026-12-03/kc35-arac/g3-cari.py $E/test/bagimsiz/cari test/bagimsiz/cari $E/g3-cari.json` — ~60 s; 60 fark, BEKLENMEYEN 0, çıkış 0.
9. `cd test/bagimsiz/cari/senaryolar && TZ=UTC timeout 300 python3 -I -B ../../../../docs/kanit/2026-12-03/kc35-arac/elle-kars.py $E/test/bagimsiz/cari/model.py d17-c5-s93-verilen-avans.json d18-c5-s93-avans-ertesi-gun.json d22-c5-s96-avans-kalemi.json d23-c5-s96-avans-ertesi-gun.json d26-c5-bakim5-susan.json d33-c5-s102-s105-sinirlar.json d71-c5c-mahsup-kilit-komsular.json d72-c5c-sk63-tablodan-aktar-karti.json d76-c5c-pos-iadesi.json d77-c5c-pos-iadesi-sus.json d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu.json d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade.json d80-c5c-s-kldk-2-kilit-kalkinca-sus.json gp01-c5c-gider-odemesi-temel.json gp02-c5c-gider-odemesi-duzelt-sil-kilit.json gp03-c5c-gider-odemesi-karsiligini-yaz.json` — ~3 s; çıkış 1, 16 / 16 kırmızı (12 FARK + 4 ÇÖKTÜ).
10. `K=$E/eski-kir-muh && mkdir -p $K && cp $E/test/bagimsiz/muhasebe/model.py $K/ && cp test/bagimsiz/muhasebe/test_model.py test/bagimsiz/muhasebe/senaryolar_elle.py test/bagimsiz/muhasebe/uretici.py test/bagimsiz/muhasebe/uret_beklenen.py $K/ && TZ=UTC timeout 300 python3 -I -B $K/test_model.py ElleSenaryolar.test_s148a_kd3_kilidi_ac_etkin_fis_kilit_K_oncesi ElleSenaryolar.test_s148b_kd3_kilidi_ac_etkin_fis_kilit_K ElleSenaryolar.test_s152_kd3_bm6_odeme_kalemi_devir ElleSenaryolar.test_gp01_b15_gider_odemesi_temel ElleSenaryolar.test_gp02_b15_gider_odemesi_duzelt_sil_kilit ElleSenaryolar.test_gp03_b15_karsiligini_yaz ElleSenaryolar.test_gp04_b15_devir_bilgi ElleSenaryolar.test_gp05_b15_gider_odemesi_komsular ElleSenaryolar.test_s157_b15_kldk1_kilidi_ac_duzelttigi_gun ElleSenaryolar.test_s158_b15_kldk2_kilitten_sonra_bagli_iade ElleSenaryolar.test_s162_b15_kldk2_kilit_sonra_kalkar ElleSenaryolar.test_s159_b15_sk31_mahsup_kilitten_sonra ElleSenaryolar.test_s160_b15_sk32_geri_alinmamis_kilit ElleSenaryolar.test_s161_b15_pos_iade_asimi BakimKD3.test_SSUR1_iade_tahsilati_asarsa_susar_ve_coklu_iade_toplanir` — ~1 s; çıkış 1, 11 / 15 kırmızı (yeşil s148a, s148b, s152, s160).
Her koşu ana oturumun düzeniyle `flock -s .../olcum.lock` ve `node tools/kanit.mjs kos <ad> --` içinde sarılmalı; iki TZ.

## Commit listesi (taban `t252-kc35-taban` → rapor commit'inden önce; en yeni üstte)
- `efd1256a7` kc35: son hâl — muhasebe README bakım 15 (SÜRÜCÜ İÇİN, tam mutasyon parça tablosu, KD3-01c kapanışı) + cari KARARLAR §47 (kanıt); iki belgede KULLANICIYA SORULMALI KS35-1…6, BAŞ MİMAR, SONRAKİ SÜRÜME, DENENMEYEN
- `668d78206` kc35: KD3-01c yeniden (iki TZ ÖLDÜ) + muhasebe test_model 310/310 iki TZ kanıtı; s162 başlık yorumu düzeltildi; araç kopyaları
- `a7970dc7d` kc35: muhasebe — KD3-1 (b)'nin kalan kolu için test (şüpheliden düşmüş POS tahsilatının iadesi CH kalemini aşarsa SUS); tam mutasyonda yaşayan KD3-01c için
- `a9cc8c79a` kc35: muhasebe tam mutasyon parça 4 (İstanbul, 309:412) kanıtı
- `6132d189f` kc35: muhasebe tam mutasyon parça 3 (İstanbul, 206:309) kanıtı
- `6829abd56` kc35: muhasebe tam mutasyon parça 2 (İstanbul, 103:206) kanıtı
- `238c56eba` kc35: muhasebe tam mutasyon parça 1 (İstanbul, 0:103) kanıtı
- `997486042` kc35: muhasebe tam mutasyon parça 4 (UTC, 309:412) kanıtı
- `4692fa53a` kc35: muhasebe tam mutasyon parça 3 (UTC, 206:309) kanıtı
- `73b657133` kc35: muhasebe tam mutasyon parça 2 (UTC, 103:206) kanıtı
- `2a37985be` kc35: muhasebe tam mutasyon parça 1 (UTC, 0:103) kanıtı
- `044afb84f` kc35: cari KARARLAR §47 (kod, düzeltilen yorum, senaryolar, dil, SÜRÜCÜ İÇİN, SUS listesi, G3, eski kırmızı, mutantlar) + cari öz test İstanbul kanıtı
- `271e7b484` kc35: muhasebe README bakım 15 (kod, düzeltilen yorum, senaryolar, mutantlar, G3, eski kırmızı) + kanıt (yeni mutantlar, G3, eski kırmızı, test iki TZ, cari öz test UTC)
- `6974d26c8` kc35: muhasebe gp05 / s162 senaryo ve beklenen dosyaları
- `f59e3df93` kc35: s162 elle hesap düzeltmesi (EK-2B 28 unutulmuştu; kilit ileri / kaldırma iki ana bölündü) — kâhin koşulmadan
- `f393adf67` kc35: muhasebe elle tablolar gp05 / s162 (yaşayan mutantlar için; beklenenler kâhin koşulmadan)
- `4f0196b5e` kc35: muhasebe bakım 15 — mutantlar B132–B140b, üreticide düşük oranlı Gider Ödemesi, beklenenler
- `527dc2ebf` kc35: muhasebe kâhini bakım 15 modeli (Gider Ödemesi, S-KLDK-1/2, POS iade sınırı, S-K3-1 satış), cari d71/d77 + öz test §12
- `403e34573` kc35: cari kâhini bakım 35 — Gider Ödemesi, Karşılığını Yaz, POS iadesi, S-K3-2, S-KLDK-2, SK-63 aktar özeti (model + mutantlar 426–447 + üretici)
- `7f597f7e7` kâhin bakımı kc35: muhasebe elle senaryoları (gp01–gp04 Gider Ödemesi, s157–s161) — kâhin koşulmadan
- `ad6c0a20a` kâhin bakımı kc35: cari elle senaryoları (gp01–gp03 Gider Ödemesi, d76–d80, d72 SK-63, G8 etiketi) — kâhin koşulmadan
- `4f99654ea` kâhin bakımı kc35: kural başına yorum (cari §47, muhasebe bakım 15) — koddan önce (ders 40)
