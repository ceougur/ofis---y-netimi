# kc37 — cari kâhini bakımı 37 + muhasebe kâhini bakımı 17 / K-D 5 — RAPOR (09–10.12.2026)

Taban `t252-d2b` (fdc1f9dd8). Yedek dalı `claude/ajan-252-kc37`. Kodu görmeyen ajan; program koşulmadı.

## 1. Sonuç

Girdinin (kc37-kararlar.md) on bir maddesi iki kâhinde kural kural yorumlandı (muhasebe İ17-1 … İ17-13, cari Y37-1 … Y37-8). Muhasebe kâhininde beş kural değişti:
Mahsup Et avansı artık gecikmişe girer (susma kalktı), iade küçültmesinin ölçüsü devirde de asıl yazılış kilidi, devirde açık iade belgesi ayrı açık kalem,
Kural Farkı adım dizisi ret kaydında yapılandırılmış `adimlar` alanı (Kilidi Aç ile devir aynı dizi), kilitli / devredilmiş dönemdeki POS iadesinde susma yalnız o
carinin kalem raporlarına daraldı. Cari kâhininde kural değişmedi; iki yeni elle senaryo ve bir mutant eklendi. Yeni 20 muhasebe elle senaryosu (s174a … s183b) +
2 cari senaryo; öz testler iki TZ'de geçti (muhasebe 350 / 350, cari 17746 / 17746), eski kâhinde yeni testlerin 7'si beklenen nedenlerle kırmızı, hedefli 9
mutantın hepsi öldü, G3'te BEKLENMEYEN 0. Tam mutasyon iki TZ parça tablosu §6'da. Bir para sorusu (K-D 3 KS 1, yanıtsız) yeniden soruluyor; üç baş mimar notu var.

SÜREN KOŞU: muhasebe tam mutasyon (UTC p2 … p4, sonra İstanbul p1 … p4)

## 2. Madde yorumları (girdi §1.1–§1.7, §2.1–§2.4)

Tam tablolar: muhasebe `test/bagimsiz/muhasebe/README.md` "Kâhin bakımı 17 / K-D 5" (İ17-1 … İ17-13), cari `test/bagimsiz/cari/KARARLAR.md` §49 (Y37-1 … Y37-8). Kısa hâli:

| Girdi | Muhasebe | Cari |
|---|---|---|
| 1.1 S-DKD1-1 = A (KS36-1 geri alındı) | İ17-1 DEĞİŞTİ: `İ16-13-gecikmis` susması kalktı; Mahsup Et avansı (vade = Mahsup Et günü) gecikmişe girer; kararın örneği 550 (s137d g3 / s172 g01 55000) | Y37-1 yok — cari SK-60 SUS'unun nedeni S134 = C (KS36-1 değil), AYNEN |
| 1.2 (a) S-K4B3-2 = B | İ17-2 DEĞİŞTİ (yalnız devirli kol): ölçü asıl yazılış kilidi (`ilk_kilit`), devrin K'ye çekmesi değiştirmez; arşivdeki faturanın iadesi devir kartını en önce gelen açık taksitten küçültür. Devirsiz kol zaten var (İ15-6) | Y37-2 zaten var (Y35-13 (a)); yeni d81 + mutant 451 |
| 1.2 (b) S-K4B4-1 = A | İ17-3 zaten var (Düzenle yazılış kilidini değiştirmez); yeni s175 + mutant B159 (B okuması) | Y37-3 kapsam dışı — dilde iade Düzenle yok |
| 1.2 (c) S-K4B3-1 = C | İ17-4 kapsam dışı (kart gösterim alanları yok) | Y37-4 zaten SUS (Y35-13 (c)) |
| 1.3 KS36-2 = A | İ17-5 zaten var (KD21); yeni s180a / s180b | Y37-5 kapsam dışı (devir yok) |
| 1.4 S-D4A11-3 = A | İ17-6 kapsam dışı (Alacak Yaşlandırma raporu yok) — DENENMEYEN | Y37-6 kapsam dışı |
| 1.5 BAŞ MİMAR (açık iade belgesi) | İ17-7 DEĞİŞTİ: satıştan iade borcu da devirde ayrı açık kalem (`iade:<belge>`), `devir_net`'e katılmaz | Y37-6 kapsam dışı |
| 1.6 S-DKA611-1 = A | İ17-8 zaten var (İ16-10); yeni s181a / s181b ((a) / (c) / (d) tek dosyada); (b) sınıfı kâhinde adıyla yok — DENENMEYEN | Y37-6 kapsam dışı |
| 1.7 BAŞ MİMAR (fazla ödeme + iade Düzenle) | İ17-9 kural yok, beklenen İ17-2 / İ17-3 / İ16-12'den; yeni s177a / s177b | Y37-7 yeni d82 (P değerle, R SUS / tanımsız) |
| 2.1 S-DKK4A-1 = A | İ17-10 DİL EKİ: ret kaydında `adimlar` (tek işlev, kilidin şimdiki yerinden; ileri adım yok; Kilidi Aç ile devir aynı önek); yeni s178a–d | Y37-8 kapsam dışı |
| 2.2 BAŞ MİMAR (≤ K ayına mahsup) | İ17-11 zaten var (`KILITLI_DONEM`); yeni s182 | Y37-8 kapsam dışı |
| 2.3 BAŞ MİMAR (KF fişinden sonra devir) | İ17-12 zaten var; yeni s183a / s183b | Y37-8 kapsam dışı |
| 2.4 S-D4A11-2 = A | İ17-13: (i) / (ii) yeni s179a / s179b (iki dal); (iii) DİL EKİ — KD3-1 (a) susması o carinin kalem raporlarına daraldı (`PosIadeSus`), defter karşılaştırılır; KS 1 YANITSIZ (§10) | Y37-8 kapsam dışı |

## 3. Yeni dil adımları / alanları + SÜRÜCÜ İÇİN

- Muhasebe: yeni olay yok, yeni rapor yok. Ret kaydına `adimlar` (KILIDI_AC_DUZELTME_FISI, DEVIR_KURAL_FARKI_YENI_YIL): `{"adim":"kilidi_geri_al","tarih":<gün>}` · `{"adim":"kilidi_geri_al","once":<K>}` ·
  `{"adim":"ters_kaydet","fis":<kimlik>,"tarih":<fiş günü>}` · `{"adim":"kilidi_kaldir"}` · `{"adim":"kural_farki_duzelt"}`. Devir reddinde `aylar` ile birlikte gelebilir.
  `acik_kalemler` devirli dosyada açık iade `iade:<belge>` (işaretli tutar). `susmalar` yeni kural adı `KD3-1a` (rapor değeri `None`). Anlamı değişen var olan alan: `gecikmis`
  (Mahsup Et avansını içerir; alan adı aynı). README "SÜRÜCÜ İÇİN (bakım 17)" 1–5.
- Cari: yeni adım / alan YOK (KARARLAR §49 "SÜRÜCÜ İÇİN").

## 4. SUS'a dönen / SUS'tan çıkan anahtarlar (tam liste)

| Kâhin | Senaryo | Anahtar | Yön | Madde |
|---|---|---|---|---|
| muhasebe | s137d | `g2/gecikmis`, `g3/gecikmis` (+ `gecikmis_tumu`, hatırlatma) — `İ16-13-gecikmis` susma kayıtları | SUS'TAN ÇIKTI (değer 40000 / 55000) | İ17-1 |
| muhasebe | s172 | `g20/gecikmis`, `g01/gecikmis` | YENİ (önceden susacağı için yazılmamıştı) — 40000 / 55000 | İ17-1 |
| muhasebe | BakimB16 rastgele tohum 19 (1 ve 3 yoğunluk, devirli + devirsiz) | `gec_son` (C8) `İ16-13-gecikmis` | SUS'TAN ÇIKTI (değer aynı) | İ17-1 |
| muhasebe | KD3-1 (a) sınıfı (kilitli / devredilmiş dönemdeki POS tahsilatının iadesi) — s179a, test_SSUR1 | önceden BÜTÜN senaryo (senaryo hatası); şimdi yalnız o carinin `acik_kalemler` / `acik_faturalar` / `gecikmis` / hatırlatma / `kartlar` raporu (`KD3-1a`) | DARALDI — mizan / defter / modül alanları SUS'TAN ÇIKTI | İ17-13 (iii) |
| cari | — | — | değişiklik yok (d82'de R için `elleBelirsiz` "cari R / tanımsız", TF gösterimi Y23-6 (ii) — var olan SUS'lar, yeni senaryoda kullanıldı) | Y37-7 |

## 5. Yeni / değişen elle senaryolar (tutarlar kuruş; beklenenler ELLE, kâhinin kurallarından)

| Senaryo | Madde | Elle beklenen (seçme) | Hangi yanlış kod geçerdi? (ders 59) |
|---|---|---|---|
| s137d (değişti) | İ17-1 | g2 (20.01) gecikmiş 40000 (S1 25000 + avans 15000), g3 (01.02) 55000 | Avansı gecikmişe katmayan → 25000 / 40000 kırmızı; avansı vadesine bakmadan katan → g2'de de S2 dahil kırmızı |
| s172 (değişti) | İ17-1 | g20 40000, g01 55000 (alış yönü, kilit) | Alış yönünde kesileni sayan (B karar (3)) → S2 30000 açık kırmızı; avansı alacak yönlü sayan → kırmızı |
| s174a / s174b | İ17-2 | g20 = g05 = 15000; devirli açık kalem 0 `fatura:F2` 15000, 1 30000 (vade 01.04); bakiye 45000; devirsizde kart taksitleri (kt) | Devirli dosyada küçültmeyen (B153) / ölçüyü son kilitten okuyan (B152) → g20 0 / taksit dağılımı farklı kırmızı |
| s175 | İ17-3 | kt kart KF açık (`kapali` false), tek taksit kalan 0; bakiye 0 | Ölçüyü Düzenle anına taşıyan (B159, B okuması) → kart 900, taksitler farklı kırmızı (bakiye aynı — yalnız kt ayırır) |
| s176a / s176b | İ17-7 | açık kalem `iade:AI` 7000, `iade:SI` −8000; gT 7000; 320|T1 7000; 120|C2 −8000 | Satıştan iadeyi `devir_net`'e katan (B154; bakım 16'ya kadar böyleydi) → `devir_net:C2` kırmızı |
| s177a / s177b | İ17-9 (1.7) | açık kalem −5000 / iade −30000 → −20000; kt `kapali` false, üç taksit kalan 0; bakiye −25000 | Ödenmiş kartı iadeyle küçültüp ödeneni avansa çeviren → kt 600 / avans −35000 tek kalem kırmızı |
| s178a / b / c | İ17-10 | `redler/0/adimlar` dizisi (bir kilit; kilit fiş gününden ileride; 2.5.1 düzeni — önek `kilidi_geri_al` 30.11) | Adım taşımayan devir reddi (B156), Ters Kaydet'i atlayan (B157), öneki olmayan (B155), öneki fiş tarihine (01.12) koyan → kırmızı |
| s178d | İ17-10 / İ16-9 | dizi yürününce devir geçer: 100 2230000, 519 −2230000, 500 0, kural farkı önerisi yok | Fişi devirde iki kez sayan → 519 −4460000 kırmızı; eksik / yanlış sıralı dizi → red kırmızı |
| s179a / s179b | İ17-13 | A: mz0 108 78000, 120|C1 10000; mz5 102 78000; Ocak sonu 102 58000, 108 0, 120|C1 30000. KG6=B: mz0 108 80000 | Komisyonu iki kez yazan → 102 57800 / 76000; ödeme kuruluşunu banka POS'u gibi yazan → B'de 78000; iadeyi ters yazmayan → 102 98000; bütün senaryoyu susturan (B158) → senaryo hatası — hepsi kırmızı |
| s180a / s180b | İ17-5 | RET `KILITLI_DONEM` (C2, bakiye 0 ama K öncesi hareketli); 120|D1 5000, 336|D1 0 | Açılışsız cariyi kabul eden → redler [] kırmızı; hareketsiz cariyi de reddeden → iki red kırmızı |
| s181a / s181b | İ17-8 | 31.10 C1 / C2 240000; 30.11 C1 240000, C2 180000; 02.12 + C3 180000; 03.12 hepsi 180000; 2027'de 180000 | (c)'yi Kayıt Tarihi'ne taşıyan (B150 sınıfı) → mz31 C2 farklı; (a)'yı taşıyan → mz30 C1 farklı — kırmızı |
| s182 | İ17-11 | RET `KILITLI_DONEM` (≤ K ayı); 391 −20000, 191 20000, 360 0 → Ocak mahsubu −6000 | ≤ K ayını kabul eden → redler [] ve 391 0 kırmızı; Ocak mahsubunu da reddeden → kırmızı |
| s183a / s183b | İ17-12 | 100 2230000, 120|C1 180000, 519 −2410000, 500 0, modül cari 180000, öneri yok | Fişi devirde iki kez sayan → 519 farklı; fişi K+1 yılına sayıp devri durduran → redler; Excel P'sini Kayıt Tarihi'ne koyan → 120 farklı — kırmızı |
| cari d81 | Y37-2 | SKF2 açık 30000, gecikmiş 30000, kart KS toplam 30000 / kalan 30000 / ödenen 0, bakiye 60000 | Kilit yokken yazılan iadeye de kilit kuralı uygulayan (mutant 451) → SKF2 0, gecikmiş 0, KS 60000 kırmızı |
| cari d82 | Y37-7 | P: bakiye −35000, SIP açık 30000, TFP açık 0, gecikmiş 0; R: bakiye −35000 (R gecikmiş `elleYok`, R / TFP `elleBelirsiz`) | Mutant 451 → P anahtarları yok (kırmızı); fazla ödemeyi iadeyle ikinci kez düşen → P bakiye farklı kırmızı |

Senaryo düzeltmeleri (kural değişmedi; her biri senaryo yorumunda "ELLE HESAP / SENARYO DÜZELTMESİ" notuyla): s175 / s177 `kapali` (Y9: işaret Kartı Kapat / iptal, ödenmiş kart açık görünür);
s182 2025 kârını sıfırlayan alış eklendi (iki yıllık arşiv değişmezi, §11); s179a / s179b F0 öne alındı (öz test SenaryoHijyeni — aynı seride geri tarih; sayılar değişmez).

## 7. Eski modelde kırmızı (ders 7, 38)

Eski kâhin: taban `t252-d2b`'nin `test/bagimsiz/muhasebe/` kopyası (`/root/destek-ortam/kc37-a/eski/`, git archive) + bu bakımın yeni `senaryolar_elle.py` / `senaryolar/` / `test_model.py` (`/root/destek-ortam/kc37-a/eski-k/`).
Komut `python3 -I -B /root/destek-ortam/kc37-a/eski-k/test_model.py -k b17 -k s172 -k s137d -k BakimB16`, kanıt `kc37-muh-eski-kirmizi-UTC` / `-Istanbul`: 30 test, 23 geçti, 7 kırmızı, çıkış 1 (iki TZ aynı).

| Test | Eski modelde neden (ileti okundu) | Madde |
|---|---|---|
| s174a (devirli kilitsiz iade) | `g20` 0 ≠ 15000 — iade arşivdeki karta ulaşmıyor, küçültme yok | İ17-2 |
| s176a (açık iade devirli) | açık kalem `devir_net:C2` ≠ `iade:SI` | İ17-7 |
| s178a / s178b / s178c | KeyError `redler/0/adimlar: 'adimlar' yok` | İ17-10 |
| s179a (POS iadesi devirli) | senaryo hatası (KD3-1 (a) / S-SUR-1 — bütün senaryo susuyor) | İ17-13 |
| BakimB16 tohum testi | `İ16-13-gecikmis` susması BULUNDU (yeni test susmanın yokluğunu bekler) | İ17-1 |

Eskide de YEŞİL kalanlar (KAPSAM EKİ — kural eski kâhinde zaten vardı ya da değişiklik o senaryonun anahtarına dokunmuyor): s137d ve s172 (eski modelde `g2/g3` / `g20/g01` değeri aynı — susma
yalnız `susmalar` kaydıydı, elle karşılaştırması değeri okur; susmanın kendisini BakimB16 ve B151 yakalar), s174b, s175, s176b, s177a / s177b, s178d, s179b, s180a / s180b, s181a / s181b, s182, s183a / s183b.
Cari d81 / d82 eski cari modelde de yeşil (kural değişmedi — Y37-2 / Y37-7 "zaten var"); dişi mutant 451'le gösterildi (aşağıda).

## 8. Yaşayan mutantlar

Hedefli koşu (433:442, `kc37-muh-mutasyon-hedefli.txt`): temel 344 test 0 kırmızı; B151, B152, B153, B154, B155, B156, B157, B159, B158 — 9 / 9 ÖLDÜ, kırmızı testler beklenen
senaryolar (B151 s137d + s172; B152 / B153 s174a; B154 s176a; B155 s178b + s178c; B156 s178a + s178b; B157 s178a–c; B159 s175; B158 test_SSUR1 + s179a). Cari mutant 451: öz testte
DEĞERLE YAKALANDI (10 elle senaryo; d81 ve d82 doğrudan denetimle kırmızı, mut 0'da yeşil). Tam mutasyonun yaşayanları §6 tablosunda.
Kaldırılan mutant: B149c (`İ16-13-gecikmis` susmasının kendisi — kural kalktı, yerine B151). Hedefi güncellenen: B138b (`kucultme_kilidi`), N14 (`cari_devir_kalemleri`).

## 9. G3 dökümü (BEKLENMEYEN 0)

- Muhasebe elle (eski 194 senaryo → yeni 214; `kc37-g3-muh-elle.txt`): 8 dosya farklı, hepsi açıklandı — s137d iki susma kaydı çıktı (İ17-1); s139a, s139b, s141, s148a, s148b, s157 yalnız
  `adimlar` alanı eklendi (İ17-10); s172 g20 / g01 raporları eklendi (İ17-1). 20 yeni senaryo. BEKLENMEYEN 0.
- Muhasebe rastgele (40 tohum + B16 tohumları × yoğunluk 1 / 3 × devirli / devirsiz = 160 koşu; eski / yeni model ayrı süreçte; `kc37-g3-muh-rastgele.txt`): 5 farklı koşu —
  19/1, 19/1 devirsiz, 19/3, 19/3 devirsiz: yalnız `İ16-13-gecikmis` susma kaydı çıktı, rapor değeri aynı (İ17-1); 26/1: C3'ün K'de açık satıştan iadesi I215 (−55830) devirde
  "Devir Bakiyesi" satırı yerine `iade:I215` açık kalemi (vade 08.12; `cariler/C3/acilis` 0, ekstre "Devir: I215") — İ17-7; 26/1 devirsiz farksız. BEKLENMEYEN 0. İ17-2 / İ17-13 sınıfı rastgele
  üreticide çıkmadı (yalnız elle senaryolarda).
- Cari (212 koşu, 2.5.0 + 2.4.9 kuralları, eski ↔ yeni model): fark 0.

## 10. KULLANICIYA SORULMALI

**KS 1 (K-D 3'ten, YANITSIZ — girdi §3 "yanıtı gelmemiş sorular işlenmez"; kâhin bu sınıfta cari kalem raporlarını SUSAR, defteri karşılaştırır):** Kilitli ya da devredilmiş dönemde POS'la
tahsil edilmiş bir satış faturası yeni yılda POS iadesiyle (kısmen) geri ödenirse carinin hangi kalemi açılır?
Örnek: 30.12 F1 800 TL satış, aynı gün POS'la tahsil (F1 kapandı); 15.12 F0 100 TL (vade 25.01); devir 31.12; 08.01 POS iadesi 200 TL.
- **A — F1 yeniden açılır:** F1 200 TL açık (vadesi F1'in vadesi 30.12); Açık Faturalar: F1 200 + F0 100.
- **B — ayrı borç kalemi (öneri):** "POS İadesi 08.01" 200 TL borç kalemi (vade 08.01); F1 kapalı kalır (kilitli / arşivdeki belge değişmez); Açık Faturalar yalnız F0 100.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR):** kâhin bu sınıfta cari kalem raporlarını susmaya devam eder.
İki seçenekte bakiye 300 TL ve 20.01'deki gecikmiş 200 TL aynı; ayıran Açık Faturalar listesi ve kalemin vadesi (A'da 30.12'den gecikmiş sayılır — 01.01'de bile gecikmiş; B'de 08.01'den).
Öneri B: kilitli / devredilmiş dönemin belgesi değişmez (S24 A ve kilit kuralının genel yönü), iade kendi gününde yeni hareket olur. Yaygın programlarda: okunmadı.

## 11. BAŞ MİMAR KARARI GEREKİYOR

1. **Kâhinin iki yıllık dosya devri sınırı:** K yılından önceki yılın kârı kapanmamış (o yıl devredilmemiş) dosyada devirden sonra arşivin bilanço değişmezi (`aktif_pasif`) tutmuyor (s182'nin ilk
   kurulumunda −100000; eski modelde de aynı — bakım 17'nin değil kâhinin önceki sınırı). İlk devrini iki ya da daha çok yıllık veride yapan müşteri senaryosu kâhinde kurulamıyor.
   Seçenek: kâhin bakımında arşivin dönem sonucu kuralı (birikmiş kâr) yazılsın / BİLİNEN SINIR. Program davranışı için kural gerekiyorsa kullanıcıya sorulmalı (para / defter).
2. **Etkin fiş yokken devir adım dizisi:** kâhin fiş yokken (kilit ≥ K ve kural farkı varsa) önek ve Ters Kaydet vermez, yalnız `kilidi_geri_al once K` + `kural_farki_duzelt`. Girdi 2.1 fişli
   durumu anlatıyor; fişsiz durum tek okuma gibi göründü ama karar metninde açık değil — onay.
3. **`once` gününün eşlemesi:** devirde "kilidi K'den önceye geri al" adımının günü kâhinde yok (programın seçtiği gün). Sürücü yalnız "gün < K" denetlemeli mi, yoksa belirli gün (ör. fişin
   düzelttiği gün) mü? Kâhin ikincisini dayatmıyor.

## 12. SONRAKİ SÜRÜME (programı etkilemeyen — 20.11 kuralı)

- Cari `oz-test.py`'de bölüm seçeneği yok (yalnız elle senaryolar ya da yalnız mutantlar koşulamıyor; tek koşu ~11–30 dk).
- Mutantın ölü koda düşmesini yakalayan denetim yok (B138b'nin hedefi taşınınca eski satır ölü kaldı — bu bakımda elle bulundu; mutcheck benzeri "her mutant hedefi koşan satırda mı" denetimi).
- Çok yıllı arşivin bilanço değişmezi (§11.1) — kâhin iç bakımı kısmı.
- Cari dilinde iade Düzenle adımı (Y37-3) ve devir / POS / Kural Farkı (Y37-5 / -6 / -8) — cari dil eki.

## 13. DENENMEYEN

- İ17-6 (Alacak Yaşlandırma raporu kâhinde yok) — girdi 1.4.
- İ17-4 (kart 'Tahsil Edilen' / 'İade ile Kapandı' / Hareketler gösterimi) — girdi 1.2 (c).
- İ17-8 (b) sınıfı (girdi 1.6 "bakım 36'nın öbür sınıfı" — kâhinde adıyla yok; kurulabilen tek öbür sınıf `KILITLI_DONEM` reddi).
- İki etkin Kural Farkı fişi aynı anda (kâhinde kurulamıyor — fiş Ters Kaydet'siz ikinci kez yazılamaz).
- İ17-12 tam kurulumu (Excel kartı kilitten SONRA yazılır — kâhinde `KILITLI_DONEM`).
- Cari tarafta iade Düzenle (1.2 (b), 1.7 Düzenle kolu), devir / POS / KF / KDV (dil yok).
- KS 1'in kendisi (yanıtsız — §10).
- Programın koşusu (kâhin ajanı; sürücü / program karşılaştırması ana oturumda).
