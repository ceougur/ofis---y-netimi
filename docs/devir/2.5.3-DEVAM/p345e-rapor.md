ANA YANIT HAZIR: 3cd418ac2 (11:27 UTC; kod 11d8965f2 ile aynı) — matris (ana 67 hücre + BİLİNEN FARK bölümü M74 / M75) + üç düzeltme + ikinci devirde kalem payı kalanı; matris İKİ TZ 15 / 15 yeşil, test/devir-p4a-yaslandirma-253.test.mjs İKİ TZ 30 / 30 (11d8965f2). Kalan: mutant tablosu (son test), kanıt koşuları, değişen alan testleri, rapor.
SÜREN KOŞU: kanıt koşuları (matris yeni / eski p345d / p345c + p4a yeni; iki TZ) ve ardından değişen alan testleri (384 dosya, 6 parça × iki TZ + beş kaynak tarayıcı) — 11:35 UTC başladı; /root/destek-ortam/p345e/kanit/kos-alan-zincir.out, kanıt /root/destek-ortam/p345e/kanit/kos ve /root/destek-ortam/p345e/kanit/alan. (15 mutant son testle BİTTİ: 15 / 15 öldü — bkz. mutant tablosu.)

# 2.5.3 P345e — rapor (TASLAK; bölümler bittikçe eklenir)

Ajan: p345e (efor max — S-DKP345D-FREN = A). Taban: t253-p345d (18d883ebd). Yedek dalı: `claude/ajan-253-p345e`.
Not: 08:06 UTC'lik ana yanıt süresi kullanım sınırı kesintisi yüzünden kaçtı (07:47 → 10:42 UTC arası çalışma yok); iş kesintiden sonra kaldığı yerden sürdü.

## 1. Matris (kalıcı test `test/devir-p345e-matris-253.test.mjs`)

72 hücre (M01–M72; satır = 2026 durumu r1–r10, sütun = 2027 işlemi), her hücre ayrı cari; aynı veri iki dosyada (devirsiz + Dönem Kilidi K; devirli = programın kendi devri), aynı işlemler aynı günlerle.
Her hücrede karşılaştırılan: Alacak Yaşlandırma satırı (8 sütun) ve rapor özeti; cari kartı bakiye + Gecikmiş; Taksit Kartları (Ödenen / Kalan, her taksitin vade · tutar · ödenen · kalan · durum)
+ değişmez Tutar = Ödenen + Kalan; Nakit Akış (çoklu küme; tür / kaynak / ad — tek izinli sınıf NAKIT_IZIN, hücre + gün + tutar + gerekçe); takvim / Vade Takip; Geciken Taksitler;
WhatsApp hedefi (sıradaki, gecikmiş, son tahsilat); Mizan 120 / 128 / 129. ELLE sayılar: M08 (Y1), M34 (Y9), M12 (K1), M17 (Y3).
İkinci devir (31.12.2027; S-P345D-1 = A): alt küme M08, M12, M17, M34, M43, M45, M51, M53 — iki kez devredilmiş = hiç devredilmemiş; ön denetim boş.
2.5.2 dosyası: v2.5.2'nin GERÇEK koduyla (kendi worktree'si, bad65977a) üretilmiş devirli dosya (test/fixtures/p345e-v252; üretim kaydı iki TZ docs/kanit/2026-12-17/p345e-v252-uretim).

Test tasarımı notu: "Kapatılacak Fatura" ile K öncesi faturayı seçmek devirli dosyada YAPILAMAZ (404 "Kapatılacak fatura bu caride bulunamadı." — eski yılın faturası yeni dosyada yok;
devrin tasarımı, bu turun konusu değil) → M46 / M71 iki dosyada da bağsız cari tahsilatıyla kuruldu (DENENMEYEN'e yazılacak).

## 2. Taban (t253-p345d) kırmızıları — beklenen nedenle (UTC, temiz kopya /root/destek-ortam/p345e/eski-p345d)

| Hücre | Devirsiz (kâhin) [VG·1–30·31–60·61–90·90+·Faturasız·Şüpheli·Toplam] · [bakiye, Gecikmiş] · kart [Ödenen, Kalan] | Taban devirli |
|---|---|---|
| M08 (s6 Y1) | [1000·0·1000·0·0·0·600·2000] · [2000, 400] · [0, 2000] | [600·400·1000·0·0·**400**·600·2000] · [2000, 400] · [400, 1600] |
| M34 (s6 Y9) | [1000·0·0·1000·1000·0·1500·3000] · [3000, 500] · [0, 3000] | [500·500·0·1000·1000·**500**·1500·3000] · [3000, 500] · [500, 2500] |
| M12 (s10 K1) | [1000·0·1000·0·0·0·600·2000] · [2000, 400] · [0, 2000] | [600·400·1000·0·0·**400**·600·2000] · [2000, 400] · [400, 1600] |
| M17 (s8 Y3) | [1000·0·700·0·0·0·700·1700] · [1700, 0] · [300, 1700] | [1000·100·600·0·0·**100**·700·1700] · [1700, 0] · [400, 1600] |
| 2.5.2 (E1–E3) | ikinci devir `:1f` (600 · 1.100 · 600); 2028 Faturasız 3.500 | `:1k`; 2028 Faturasız **1.200** |

Üçü de girdi §1b'nin sayılarıyla AYNI nedenle kırmızı (hayalet Faturasız 400 / 500 / 400; Y3 100; `:1k`).
Öbür taban kırmızıları (hücre: devirsiz → taban devirli): M09 [1000·0·600·…·400·1600] → [800·200·600·…·200·…]; M14 = M08; M16 [1000·0·600·0·100·0·700] → [1000·100·600·0·0·100·700];
M18 (s8 Y1) [1000·0·0·0·700·0·700] Gecikmiş 0 → [700·0·1000·…] Gecikmiş 300; M19 (s8 Y6) [0·0·1000·0·700] → [0·0·1700·0·0]; M27 Gecikmiş 400 → 800; M28 [1700 VG] → [700·0·1000] Gecikmiş 300;
M36 [1000·0·0·1000·700] → [1000·200·0·1000·500·200]; M37 [1000·0·0·1000·600] → [1000·300·0·700·600·300]; M38 [1000·0·0·1000·400] → [1000·0·0·900·500]; M45 Gecikmiş 400 → 800;
M53 [1000·0·700] Gecikmiş 0 → [700·0·0·0·1000] Gecikmiş 300; M56 Faturasız 0 → 400; M57 Faturasız 0 → 100; M62 [1000·1500] → [600·1900·…·400]. Rapor özeti: Toplam Gecikmiş 63.000 → 67.700,
Faturasız 2.500 → 6.400 (Mizan 120 / 128 / 129 iki dosyada aynı). 2028 alt kümesi: M17, M43, M45, M53 kırmızı.

### Sınıflama (aynı matris t253-p345c'de — /root/destek-ortam/p345e/eski-p345c; sınıf düzeyinde: hücrenin aynı ekranı p345c'de de kırmızıysa ÖNCEDEN VAR)

GERİLEME (p345d ile geldi): M08 / M09 / M12 / M14 (Tutar ≠ Ödenen + Kalan, yaşlandırma, Nakit Akış), M17 (yaşlandırma, 2028), M34 (Tutar ≠, Nakit Akış), M36 (Nakit Akış, takvim),
M37 / M38 (yaşlandırma), M43 (2028), M56 (Tutar ≠), M57 (yaşlandırma), M62 (Tutar ≠, yaşlandırma). ÖNCEDEN VAR: M16, M18, M19, M27, M28, M45, M53 (yaşlandırma / cari / Nakit Akış / takvim)
ve p345c'nin hemen her kart hücresindeki Taksit Kartları / Geciken Taksitler farkı (p345d'nin kapattığı sınıf; değerler p345d'de değişti). Satır satır tablo: kanıt klasöründe `sinif-tablosu.md`.

## 3. Yeni kod — UTC (08337c67d)

2027: bütün hücreler yeşil (ELLE sayılar, değişmez, her hücre, özet + Mizan). ÖNCEDEN VAR M18 / M19 (taksit silme) — kapandı; M16 / M27 / M28 / M45 / M53 — kapandı.
2.5.2: `:1f` (E1 600 · E2 1.100 · E3 600), 2028 Faturasız 3.500, Toplam 6.200, Şüpheli 2.300; 2027 ekranları eski kodla aynı.
İkinci devir: durmaz, ön denetim boş; 08337c67d'de alt kümede M08 / M12 / M17 / M34 / M51 / M53 yeşil, M43 / M45 kırmızı (2028 'Faturasız' 400) → bölüm 4.

## 4. İkinci devir — kalem payı parçasının şüphesiz kalanı (M43 / M45 / M73; 11d8965f2)

Kök neden (yeniden üretildi; satırlar dökülerek): ilk devir şüpheli faturanın payını `:1k` parçası yazar (1.000). 2027'de karta 400 (M43) ya da bağlı 400 + iade (M45) şüpheliyi
600'e düşürür; parça 1.000 kalır (600 şüpheli + 400 şüphesiz — 2027 ekranında parçanın tamamı kalem). İkinci devir bunu `:1k` 600 + `devir-2027-kalem-line:<parça>` 400
("Devir: Borç Yaz (10.12.2026)") yazar; 2028 Alacak Yaşlandırma o 400'ü FATURASIZ hareket sayıp açıklamadaki günle (10.12.2026) yaşlandırıyordu. Devirsizde o 400 faturanın
kalanıdır (kalem; vadesiyle). Sınıf: M45 p345c'de de kırmızı → ÖNCEDEN VAR. M43 p345c'de 'yeşil' görünüyordu çünkü 2027'si yanlıştı (kart tahsilatı parçaya gidiyor, şüphesiz kalan
oluşmuyordu — p345c M43 2027: kart 1.000 / 1.000, devirsiz 1.400 / 600); p345d 2027'yi düzeltince aynı kök neden M43'te görünür oldu → 'GERİLEME görünümü, kök neden ÖNCEDEN VAR'.
Düzeltme (yalnız okuma — server/lib/receivable-aging.mjs): `devir-<yıl>-kalem-line:<…:<n>k | :<n>t.<kalem>>` satırı kalem payı parçası gibi kalem döner (tek borç sırasındaki açık
kalanıyla), kalemin vadesiyle (due_date) yaşlanır. `f` / eksiz parçanın kalanı AYNEN faturasız. Veri, devir planı, defter (Mizan) ve devirsiz dosya değişmez (devirsizde devir satırı yok →
dal hiç çalışmaz; sorgu aynı). Nakit Akış Projeksiyonu bu dala girmez (doubtfulInBalance false — bugünkü gibi).
DERS 59 için yeni hücre M73 (M43'ün eşi; fatura vadesi 15.11.2027, 2. taksit 20.12.2027): 2028'de devirsiz fatura '31–60 Gün' → 'kalanı açıklama günüyle yaşlandıran' yanlış kod '90+'
yazar (M43 / M45'te iki gün de 90+). 2028 sayıları ELLE de yazıldı: [0·600·1000·0·0·0·600·1600] · [1600, 1000].
Taban (t253-p345d) M73 2028 iki kez devredilmiş: [0·600·600·0·400·**400**·600·1600] (faturasız, 90+) — beklenen nedenle kırmızı; p345c'de de aynı → ÖNCEDEN VAR — kapandı.
Sonuç (11d8965f2): matris UTC 11 / 11, Europe/Istanbul 11 / 11 (0 fail / 0 cancelled / 0 skipped); test/devir-p4a-yaslandirma-253.test.mjs UTC 30 / 30, Europe/Istanbul 30 / 30.

## 5. BİLİNEN FARK — M74 / M75 (ÖNCEDEN VAR; BAŞ MİMAR KARARI GEREKİYOR; 3cd418ac2)

Neden eklendi: yaşayan mutant MUT-03a (adım (c) yok — kısmen yerleşen parça eşlemede kalır) ana matriste ayırt edilemiyordu (ders: yaşayan mutant = eksik hücre). Adım (c) ancak parça kendi
kartına sığmadığında çalışır; devir kartının tutarı değişmediği için bu yalnız İKİ devir kartlı caride, devirden sonra taksit vadesi öbür kartın vadesinin önüne alınınca olur.
Hücreler: M47'nin kurulumu (kart A 1.000 01.09 + kart B 1.000 02.09, ikisi 20.11.2026; fatura 1.000 vade 20.11.2026; şüpheli 1.500) + 2027'de kart B'nin vadesi 20.10.2026 (M74) ve + kart A 200 (M75).
Kök neden (iz dökümüyle — withDevir (2)/(2b)): devirsiz dosyada şüpheli kayıt açık taksitleri EN ESKİDEN tutar → vade değişince tutulan pay kart A'dan kart B'ye geçer (B 1.000 + A 500).
Devirli dosyada net pay (tutulan) güncel sırayla en yeniden dağılır (A'ya 500 — doğru), ama şüpheli parçalar K'deki kartlarına bağlı (`:1t` 1.000 → A, `:2t` 500 → B); A'da yer kalmadığı için
`:1t` sığmaz → adım (c) onu hiç eşlemez. Kartlar arası kayma (parçanın öbür devir kartının boş payına yazılması) bu turda YENİ KURAL olur (2b'nin (b) maddesi yalnız aynı kartı ve 'taksit
silinmiş, TEK boş kart' durumunu tanır) → konmadı; ayrıca görünüm (assemble) parçanın birden çok karta bölünmesini taşımıyor (parçanın tutulanı / kapanışı kart başına baştan sayılır).
Sınıf: ÖNCEDEN VAR (t253-p345c ve t253-p345d'de de kırmızı, başka sayılarla) — bu turun düzeltmesi KAPATMIYOR → testte açık adı ve gerekçesiyle 'BİLİNEN FARK' bölümü, sayılar TAM iddia edilir.

| | Devirsiz (ELLE) | Yeni kod (bu tur) | t253-p345d (taban) | t253-p345c | Adım (c) yok (MUT-03a) |
|---|---|---|---|---|---|
| M74 yaşlandırma [VG·1–30·31–60·61–90·90+·Faturasız·Şüpheli·Toplam] | [0·0·2.000·1.000·0·0·1.500·3.000] | [0·0·**2.500·500**·0·0·1.500·3.000] | [0·**500**·2.000·**500**·0·**500**·1.500·3.000] | [0·0·**3.000·0**·0·0·1.500·3.000] | = taban |
| M74 kart A / kart B [Ödenen, Kalan] | 0 / 1.000 · 0 / 1.000 | **500 / 500 · 500 / 500** | 0 / 1.000 · **500 / 500** | **500 / 500 · 1.000 / 0** | = taban |
| M74 Nakit Akış / takvim | 20.11 1.000 + 20.11 500 | aynı | aynı | aynı | aynı |
| M74 2028 (iki kez ↔ hiç) | [0·0·0·0·3.000·0·1.500·3.000] | aynı | **[0·500·0·0·2.500·500·…]** | aynı | = taban |
| M75 yaşlandırma | [0·0·1.800·1.000·0·0·1.300·2.800] | [0·0·**2.300·500**·0·0·1.300·2.800] | [0·**300·2.000·500**·0·**300**·1.300·2.800] | [0·0·**2.800·0**·…] | [0·**500**·1.800·**500**·0·**500**·…] |
| M75 kart A / kart B | 200 / 800 · 0 / 1.000 | **700 / 300 · 500 / 500** | **0 / 1.000 · 500 / 500** | **500 / 500 · 1.000 / 0** | 200 / 800 · **500 / 500** |
| M75 Nakit Akış / takvim | 20.11 1.000 + 20.11 500 | **20.10 200 + 20.11 1.000 + 20.11 300** | aynı | aynı | aynı |
| M75 2028 | [0·0·0·0·2.800·0·1.300·2.800] | aynı | **[0·500·0·0·2.300·500·…]** | aynı | **[0·500·0·0·2.300·500·…]** |

Bütün sürümlerde AYNI: bakiye (3.000 / 2.800), Gecikmiş (1.500 / 1.500), Şüpheli, Toplam, Mizan 120 / 128 / 129, WhatsApp hedefi. Geciken Taksitler kartların Ödenen / Kalan'ını izler.
DİKKAT (gerileme görünümü, saklanmadan): yeni kodda M74 kart A (tabanda doğruydu) ve M75 Nakit Akış / takvim günü (p345c ve p345d'de doğruydu) farklı; karşılığında tabandaki hayalet
'Faturasız' 500 (M74 ve M75), '1–30 Gün' payı ve İKİNCİ DEVİRDE KALICILAŞAN fark (2028) yok, rapor toplamı 'Faturasız' devirsizle aynı. Adım (c) kaldırılırsa (MUT-03a) kart A ve
Nakit Akış devirsizle aynı olur, hayalet 'Faturasız' 500 ve 2028 farkı geri gelir — ana matriste başka hiçbir hücre değişmez (MUT-03a ana matriste 0 kırmızı). Karar sorusu bölüm
'BAŞ MİMAR KARARI GEREKİYOR'da.
Kanıt: yeni kod UTC 15 / 15 (kanit yeni6-utc.log), Europe/Istanbul 15 / 15 (yeni6-ist.log); taban (eski-p345d) 5 / 15 — BİLİNEN FARK bölümünde 3 kırmızı (rapor 'Faturasız' 1.000 ≠ 0,
M74 / M75 devirli sayıları, 2028 iki ≠ hiç); p345c 9 / 15 — BİLİNEN FARK bölümünde 1 kırmızı (devirli sayılar); MUT-03a artık 3 kırmızı (ölü).

