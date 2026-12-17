ANA YANIT HAZIR: kod 11d8965f2 (bu turun son kod değişikliği; sonrası yalnız test ve rapor), test son hâli 22401d5f4 — matris İKİ TZ 17 / 17 yeşil, test/devir-p4a-yaslandirma-253.test.mjs İKİ TZ 30 / 30, değişen alan (384 dosya) İKİ TZ yeşil, 20 mutantın 20'si öldü. Üç YÜKSEK kapandı; ÖNCEDEN VAR iki sınıf BİLİNEN FARK olarak testte iddia edildi (BAŞ MİMAR KARARI GEREKİYOR).
SÜREN KOŞU: yok — bütün koşular bitti (12:06 UTC). Temizlik: kendi dört kopyam (v252, eski-p345d, eski-p345c, mut) `git worktree remove --force` ile kaldırıldı, /root/destek-ortam/p345e/tmp silindi; ham çıktılar /root/destek-ortam/p345e/{kanit, dokum, alan, dk, arac} altında kaldı (34 MB; kanıt olanlar depoda).
Ortam (rapor anı, 12:2x UTC): yük 0,06 / 4 çekirdek, bellek boş 13 GB, disk boş 33 GB.

# 2.5.3 P345e — rapor (son)

Ajan: p345e (efor max — S-DKP345D-FREN = A). Taban: t253-p345d (18d883ebd). Yedek dalı: `claude/ajan-253-p345e`. Çalışma ağacı: `.claude/worktrees/agent-ac9bc557a60a488e4`.
Not: 07:47 → 10:42 UTC arası kullanım sınırı kesintisi (çalışma yok); ANA YANIT bu yüzden 08:06 hedefini kaçırdı, iş kesintiden sonra kaldığı yerden sürdü.

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

Hepsi YALNIZ DEVİRLİ dosyada (devir satırı olan cari); DEVİRSİZ dosya değişmez (bölüm 13). Sayılar matristen (05.01.2027; [VG · 1–30 · 31–60 · 61–90 · 90+ · Faturasız · Şüpheli · Toplam]).
- Alacak Yaşlandırma — 'Hangi Taksite' bağlı tahsilat + Taksit İadesi / bağlı çekin karşılıksız çıkması (YÜKSEK-1): Y1 (M08) ve K1 (M12) [600 · 400 · 1.000 · 0 · 0 · **400** · 600 · 2.000] → [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000];
  Y9 (M34) [500 · 500 · 0 · 1.000 · 1.000 · **500** · 1.500 · 3.000] → [1.000 · 0 · 0 · 1.000 · 1.000 · 0 · 1.500 · 3.000]. Taksit değişikliği (YÜKSEK-2): Y3 (M17) [1.000 · 100 · 600 · … · **100** · 700 · 1.700] → [1.000 · 0 · 700 · 0 · 0 · 0 · 700 · 1.700];
  taksit silme M18 [700 · 0 · 1.000 · …] → [1.000 · 0 · 0 · 0 · 700 · …], M19 [0 · 0 · 1.700 · 0 · 0 · …] → [0 · 0 · 1.000 · 0 · 700 · …].
- Alacak Yaşlandırma rapor toplamları (67 hücrelik dosya): Toplam Gecikmiş 67.700 → 63.000; 'Faturasız Alacak' 6.400 → 2.500; Vadesi Gelmemiş 51.300 → 56.000; 1–30 9.500 → 6.100; 31–60 38.200 → 35.900;
  61–90 8.600 → 9.000; 90+ 11.400 → 12.000 (= devirsiz). Toplam 119.000, Şüpheli 52.200, Mizan 120 66.800 / 128 52.200 aynı.
- Taksit Kartları (Ödenen / Kalan): M08 / M12 400 / 1.600 → 0 / 2.000; M34 500 / 2.500 → 0 / 3.000; M17 400 / 1.600 → 300 / 1.700; M18 / M19 / M53 1.300 / 700 → 300 / 1.700; M36 500 / 2.500 → 300 / 2.700.
  Geciken Taksitler aynı yönde. Her taksitte Tutar = Ödenen + Kalan (tabanda M08, M09, M12, M14, M34, M56, M62'de tutmuyordu).
- Nakit Akış Projeksiyonu: M08 / M12 fazladan '20.11.2026 400 (faturasız)' satırı kalktı, 2. taksit 600 → 1.000; M34 '20.10.2026 500 (faturasız)' kalktı, 2. taksit 500 → 1.000; M18 '20.11.2026 300 (cari hareketi)'
  kalktı, 2. taksit 700 → 1.000; M53 '01.10.2026 300' kalktı, 700 → 1.000; M36 '20.10.2026 200' satırının türü faturasız → taksit.
- Takvim / Vade Takip: M18 '20.11.2026 300' ve M53 '01.10.2026 300' kalktı; M19 300 + 700 → 1.000; M36 '20.10.2026 200' geldi. Cari kartı Gecikmiş: M27 800 → 400; M18 / M28 / M53 300 → 0 (bakiye aynı).
- İkinci devir (31.12.2027) sonrası 2028 Alacak Yaşlandırma (iki kez devredilmiş dosya): önce 25 caride hiç devredilmemiş eşinden farklıydı (ör. M17 [0 · 400 · 0 · 0 · 1.300 · 400 · …], M43 / M45 'Faturasız' 400,
  M53 300, M73 [0 · 600 · 600 · 0 · 400 · 400 · …]), rapor 'Faturasız' 11.700 → sonra 67 cari de aynı, 'Faturasız' 2.500 (= hiç devredilmemiş). Mizan aynı.
- 2.5.2 ile devredilmiş dosyanın ikinci devri (YÜKSEK-3): şüpheli satırları `:1k` → `:1f` (E1 600 · E2 1.100 · E3 600); 2028 'Faturasız Alacak' 1.200 → 3.500 (E1 1.000 · E2 1.500 · E3 1.000); 2027 ekranları değişmez.
- İki devir kartı + devirden sonra vade değişikliği (M74 / M75 — BİLİNEN FARK, bölüm 7): taban [0 · 500 · 2.000 · 500 · 0 · **500** · 1.500 · 3.000] → [0 · 0 · 2.500 · 500 · 0 · 0 · 1.500 · 3.000]; hayalet 'Faturasız' 500 ve
  2028'de kalıcılaşan fark kalktı; kart A 0 / 1.000 → 500 / 500 (devirsiz 0 / 1.000 — tabanda doğruydu), M75 Nakit Akış 20.10.2026 200 + 20.11.2026 1.000 + 20.11.2026 300 (devirsiz ve taban 20.11.2026 1.000 + 500).
- DEVİR NEDEN DURDU cümleleri: DEĞİŞMEDİ (devir dosyalarına cümle değişikliği yok; ikinci devir hiçbir koşuda durmadı, ön denetim boş). Devir Raporu metni değişmedi (parça tutar / günü aynı; yalnız 2.5.2 dosyasında satır kimliğinin eki k → f).

## 2. Değişen dosyalar (18d883ebd..22401d5f4)

| Dosya | Satır | Ne |
|---|---|---|
| server/lib/obligation-queue.mjs | +138 / −31 | withDevir (2)/(2b): parça kartın GÜNCEL taksitlerine eşlenir — kendi kalemi → artan aynı kartın en yeni boş payına → yerleşmeyen hiç eşlenmez (adım c); queueOnce 1c: bağlı payın parçaya düşen kısmı iade / karşılıksızla netlenir (ayır / kes; kilit sınırı kullanımı geri alınır), iade kuralı açılışlı her devir kartında; taksit başına kapanış payı |
| server/lib/receivable-aging.mjs | +10 / −3 | ikinci devirde kalem payı parçasının şüphesiz kalanı (`devir-<yıl>-kalem-line:<…:<n>k | :<n>t.…>`) kalem, kalemin vadesiyle |
| server/lib/devir/plan.mjs | +3 / −1 | YÜKSEK-3: eksiz kimlik faturasız (`const kalem = piece ? Boolean(piece[1]) && piece[1] !== "f" : kalemli;`) |
| test/devir-p345e-matris-253.test.mjs | yeni (808) | İŞLEM MATRİSİ — 17 test, 4 bölüm |
| test/fixtures/p345e-v252/ | yeni | v2.5.2'nin GERÇEK koduyla üretilmiş devirli dosya (sonrasi.sqlite.gz 41.728 bayt), üretici uret.mjs.txt, üretim kaydı v252e.json |
| docs/devir/2.5.3-DEVAM/p345e-rapor.md, docs/kanit/2026-12-17/p345e-* | — | rapor ve kanıt |

Yasak dosyalara (apply.mjs, period.mjs, kurallar.mjs, vat-carry.mjs, routes/invoices.mjs, client, tools, .github, test/bagimsiz, göç, package.json) dokunulmadı. Muhasebe fişi (120 / 128 / 129) değişmedi.

## 3. Madde tablosu

| B satırı | Yapılan | Test | Durum |
|---|---|---|---|
| dk-p345d YÜKSEK-1 (bağlı tahsilat + iade / karşılıksız) | obligation-queue 1c: bağlı payın parça payı iade / karşılıksızla netlenir; kilit sınırı geri alınır (2.5.2 E3) | matris ELLE Y1 / Y9 / K1, her hücre (M05–M15, M27, M34, M36, M56, M62 …), Tutar = Ödenen + Kalan | KAPANDI — iki TZ yeşil; tabanda beklenen nedenle kırmızı |
| dk-p345d YÜKSEK-2 (taksit değişikliğinden sonra parça) | withDevir: parça güncel taksitlere eşlenir; taksit başına kapanış payı | ELLE Y3; M16–M19, M28, M36–M38, M50–M54 (`t.<kart>`), M57, M62 | KAPANDI; taksit silme (M18 / M19) ÖNCEDEN VAR — kapandı; M16 / M27 / M28 / M45 / M53 ÖNCEDEN VAR — kapandı |
| dk-p345d YÜKSEK-3 (2.5.2 eksiz satır) | plan.mjs tek satır | 2.5.2 bölümü (gerçek v2.5.2 dosyası) + üç biçim denetimi (bölüm 8) | KAPANDI |
| (komşu, kök nedeni ÖNCEDEN VAR) ikinci devirde kalem payı parçasının şüphesiz kalanı | receivable-aging: kalan kalem, vadesiyle | M43, M45, M73 (ELLE 2028) | KAPANDI |
| İki devir kartı + vade değişikliği (M74 / M75) | kapatılmadı (yeni kural gerekir) | BİLİNEN FARK bölümü — sayılar TAM | BAŞ MİMAR KARARI GEREKİYOR (1) |
| WhatsApp son tahsilat, hiç ödemesi olmayan cari (9 hücre) | kapatılmadı (alan dışı dosya) | farklar(): SON_TAHSILAT_BILINEN — açık iddia | BAŞ MİMAR KARARI GEREKİYOR (2) |
| dk-p345d DÜŞÜK (Devir Raporu kalem satırı) ve kilitli dönemde taksit silme | — | — | SONRAKİ SÜRÜME (görev metni) |

## 4. Matris (kalıcı test `test/devir-p345e-matris-253.test.mjs`, 17 test / 4 bölüm; tek TZ ≈ 25 sn — bölünmedi)

- Ana: 67 hücre (M01–M73; M29, M39, M58, M59, M68, M69 kullanılmadı), satır = 2026 durumu r1–r10, sütun = 2027 işlemi; hücre listesi testin başında tablo. Her hücre ayrı cari; aynı veri iki dosyada
  (devirsiz + Dönem Kilidi K; devirli = programın kendi devri), aynı işlemler aynı günlerle programın API'sinden (her yanıt kodu okunur). Karşılaştırılan: Alacak Yaşlandırma satırı ve rapor toplamları;
  cari kartı bakiye + Gecikmiş; Taksit Kartları (Ödenen / Kalan; her taksitte vade · tutar · ödenen · kalan · durum) + Tutar = Ödenen + Kalan; Nakit Akış (çoklu küme; tür / kaynak / ad — tek izinli sınıf
  NAKIT_IZIN: K öncesi satış faturasının kalanı, hücre + gün + tutar + gerekçe); takvim / Vade Takip; Geciken Taksitler; WhatsApp hedefi (sıradaki, gecikmiş, bakiye, son tahsilat); Mizan 120 / 128 / 129.
  ELLE: M08 (Y1), M34 (Y9), M12 (K1), M17 (Y3). Mobil özet borç sırasını okumuyor (git grep: server/lib/mobile-ozet.mjs).
- İkinci devir (31.12.2027; S-P345D-1 = A): alt küme M08, M12, M17, M34, M43, M45, M48, M49, M51, M53, M73 (R9 / W3 benzeri, bağlı + iade, çek, bölünen taksit, `t.<kart>`, önceki devrin `:<n>f` parçası)
  + BÜTÜN 67 hücre ve rapor toplamları: iki kez devredilmiş = hiç devredilmemiş; Mizan; ön denetim boş; M73 2028 sayıları ELLE.
- BİLİNEN FARK: M74 / M75 (bölüm 7) ayrı sunucu çiftinde; sayılar TAM iddia edilir.
- 2.5.2 dosyası: SEÇİLEN YOL — v2.5.2'nin GERÇEK koduyla (kendi worktree'si /root/destek-ortam/p345e/v252, v2.5.2 = bad65977a) iki TZ'de üretilen devirli dosya depoya fikstür olarak girdi (test/fixtures/p345e-v252;
  üretim kaydı docs/kanit/2026-12-17/p345e-v252-uretim). GEREKÇE: CI'de v2.5.x kökü yok (depo düzeni: eski sürüm testleri ortam değişkeniyle); fikstürle hücre CI'de ATLANMAZ ve veri programın
  kendi ürettiği veridir (CLAUDE.md test kuralı) — '2.5.3 devriyle üretip kimliği 2.5.2 biçimine çevirme' ek denetimine gerek kalmadı. Bölüm: ön koşul (kod v2.5.2, satırlar EKSİZ 1.000 / 1.500 / 1.000);
  2027 E1–E3 sayıları; genel defter (açılış B 128 / A 519); ikinci devir `:1f` ve 2028 Faturasız 3.500, Toplam 6.200, Şüpheli 2.300.
- "Kapatılacak Fatura" ile K öncesi faturayı seçmek devirli dosyada YAPILAMAZ (404 "Kapatılacak fatura bu caride bulunamadı." — eski yılın faturası yeni dosyada yok; devrin tasarımı) → M46 / M71 iki
  dosyada da bağsız cari tahsilatıyla kuruldu (DENENMEYEN).

## 5. Eski kodda kırmızı NEDENİ ve yeni kodda yeşil (iki TZ)

| Bölüm · test | t253-p345d (taban) — kırmızı NEDENİ (ham çıktıdan) | Yeni kod UTC / Europe/Istanbul |
|---|---|---|
| Ana · yanıt kodları (ders 3) | yeşil (işlemler iki dosyada kabul) | yeşil / yeşil |
| Ana · ELLE Y1 / Y9 / K1 / Y3 | KIRMIZI — M08 devirli [600 · 400 · 1.000 · …] (beklenen [1.000 · 0 · 1.000 · …]; hayalet 'Faturasız' 400) | yeşil / yeşil |
| Ana · Tutar = Ödenen + Kalan | KIRMIZI — 'devirli M08 kart 2026-11-20: tutar 1000 ≠ ödenen + kalan 1400', M09 1.200 … | yeşil / yeşil |
| Ana · her hücre | KIRMIZI — 'M08 yaşlandırma: devirsiz [1000,0,1000,0,0,0,600,2000] · devirli [600,400,1000,0,0,400,600,2000]', Taksit Kartları … | yeşil / yeşil |
| Ana · rapor toplamları + Mizan | KIRMIZI — Vadesi Gelmemiş 51.300 ≠ 56.000, 1–30 9.500 ≠ 6.100 … (Mizan aynı) | yeşil / yeşil |
| 2028 · ikinci devir durmaz, ön denetim boş | yeşil | yeşil / yeşil |
| 2028 · alt küme (11 hücre) | KIRMIZI — M17 iki [0,400,0,0,1300,400,…] ≠ hiç [0,0,0,0,1700,0,…]; M43 'Faturasız' 400 … | yeşil / yeşil |
| 2028 · bütün hücreler + rapor toplamları (bu tur eklendi) | KIRMIZI — 25 cari (M07 'Faturasız' 400, M10 400 …), rapor 'Faturasız' 11.700 ≠ 2.500 | yeşil / yeşil |
| 2028 · ELLE M73 | KIRMIZI — '31–60 Gün' 600 (1.000 beklenir), '90+' 400 | yeşil / yeşil |
| BİLİNEN · kabul, yanıt kodu, Tutar = Ödenen + Kalan | yeşil | yeşil / yeşil |
| BİLİNEN · AYNI kalanlar | KIRMIZI — rapor 'Faturasız' 800 ≠ 0 (M74 500 + M75 300) | yeşil / yeşil |
| BİLİNEN · sayılar | KIRMIZI — M74 devirli [0,500,2000,500,0,500,…] (bu kodun sayısı [0,0,2500,500,0,0,…]) | yeşil / yeşil |
| BİLİNEN · ikinci devir | KIRMIZI — 2028 M74 iki [0,500,0,0,2500,500,…] ≠ hiç | yeşil / yeşil |
| 2.5.2 · ön koşul (v2.5.2, EKSİZ) | yeşil | yeşil / yeşil |
| 2.5.2 · genel defter B 128 / A 519 (bu tur eklendi) | yeşil — genel defter bu turda değişmedi; bekçi (dişi: MUT-18 kırmızı) | yeşil / yeşil |
| 2.5.2 · 2027 ekranları | yeşil | yeşil / yeşil |
| 2.5.2 · ikinci devir `:1f`, 2028 'Faturasız' 3.500 | KIRMIZI — `:1k` (`:1f` beklenir), 2028 'Faturasız' 1.200 | yeşil / yeşil |

Toplam (kanıt p345e-kos, -son koşuları; test 22401d5f4 ile aynı içerik d7a10273e'de): yeni kod 17 / 17 UTC (25,4 sn) ve Europe/Istanbul (23,5 sn); taban t253-p345d 6 geçti / 11 KIRMIZI (iki TZ aynı);
t253-p345c 10 geçti / 7 KIRMIZI (ELLE, her hücre, toplamlar, alt küme, bütün hücreler 2028, ELLE M73, BİLİNEN sayılar — Tutar = Ödenen + Kalan ve `:1f` p345c'de yeşil → o ikisi p345d ile gelen GERİLEME).
Bu tur eklenen ve tabanda YEŞİL kalan iddialar (değişmeyen davranışın bekçisi; dişleri mutantla): M48 / M49 alt kümede (MUT-16), genel defter (MUT-18), WhatsApp son tahsilat BİLİNEN FARK (fark
değişirse kırmızı).

Taban (t253-p345d) kırmızı ayrıntısı (UTC; devirsiz → taban devirli): üç bulgunun hücreleri girdi §1b'nin sayılarıyla: M08 / M12 [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000] → [600 · 400 · 1.000 · 0 · 0 · **400** · …],
kart 0 / 2.000 → 400 / 1.600; M34 'Faturasız' **500**; M17 'Faturasız' **100**, kart 300 / 1.700 → 400 / 1.600; 2.5.2 `:1k`, 2028 'Faturasız' **1.200**. Öbürleri: M09 [1.000 · 0 · 600 · … · 400 · 1.600] → [800 · 200 · 600 · … · 200 · …];
M14 = M08; M16 [1.000 · 0 · 600 · 0 · 100 · 0 · 700] → [1.000 · 100 · 600 · 0 · 0 · 100 · 700]; M18 (Gecikmiş 0 → 300); M19 [0 · 0 · 1.000 · 0 · 700] → [0 · 0 · 1.700 · 0 · 0]; M27 Gecikmiş 400 → 800; M28 (Gecikmiş 0 → 300);
M36 [1.000 · 0 · 0 · 1.000 · 700] → [1.000 · 200 · 0 · 1.000 · 500 · 200]; M37 [1.000 · 0 · 0 · 1.000 · 600] → [1.000 · 300 · 0 · 700 · 600 · 300]; M38 [1.000 · 0 · 0 · 1.000 · 400] → [1.000 · 0 · 0 · 900 · 500]; M45 Gecikmiş 400 → 800;
M53 (Gecikmiş 0 → 300); M56 'Faturasız' 0 → 400; M57 'Faturasız' 0 → 100; M62 [1.000 · 1.500] → [600 · 1.900 · … · 400]. Rapor: Toplam Gecikmiş 63.000 → 67.700, 'Faturasız' 2.500 → 6.400. 2028: 25 cari farklı, 'Faturasız' 2.500 → 11.700.

Sınıflama (aynı matris t253-p345c'de — /root/destek-ortam/p345e/eski-p345c; hücrenin aynı ekranı p345c'de de kırmızıysa ÖNCEDEN VAR; satır satır tablo kanıtta `sinif-tablosu.md`):
GERİLEME (p345d ile geldi): M08 / M09 / M12 / M14 (Tutar ≠ Ödenen + Kalan, yaşlandırma, Nakit Akış), M17 (yaşlandırma, 2028), M34 (Tutar ≠, Nakit Akış), M36 (Nakit Akış, takvim), M37 / M38 (yaşlandırma),
M43 (2028), M56 (Tutar ≠), M57 (yaşlandırma), M62 (Tutar ≠, yaşlandırma). ÖNCEDEN VAR — kapandı: M16, M18, M19, M27, M28, M45, M53 ve p345c'nin hemen her kart hücresindeki Taksit Kartları / Geciken Taksitler farkı.
ÖNCEDEN VAR — KAPANMADI: M74 / M75 (bölüm 7) ve WhatsApp son tahsilatı (bölüm 12 (2)).

## 6. Kabul koşullarının sayıları

- Taban beklenen nedenle kırmızı (ders 7 / 38): Y1 / K1 'Faturasız' 400, Y9 500, Y3 100; E1–E3 `:1k` ve 2028 'Faturasız' 1.200 — EVET, iki TZ (bölüm 5). t253-p345c sınıflaması bölüm 5'te.
- Yeni kodda matrisin TAMAMI iki TZ: 17 / 17 UTC, 17 / 17 Europe/Istanbul; 0 başarısız / iptal / atlanan.
- test/devir-p4a-yaslandirma-253.test.mjs (bütün bölümler): 30 / 30 UTC, 30 / 30 Europe/Istanbul (5607e6663; kod aynı).
- Değişen alan (384 dosya; 6 parça, her biri ≤ 3 dk): UTC 4.084 / 4.084, Europe/Istanbul 4.086 / 4.086 (fark: Istanbul p04 matrisin son hâlini koştu — iki test fazla); 0 başarısız / iptal / atlanan.
  Beş kaynak tarayıcı (ders 58): 78 / 78 iki TZ. Not: koşu sürerken matris dosyası düzenlendi — UTC p02 / p03 / p05 ve Istanbul p00 'kirli 1' (yalnız o dosya); matrisin son hâlinin kanıtı -son koşuları.
- ÖNCEDEN VAR: kapandı M16 / M18 / M19 (taksit silme) / M27 / M28 / M45 / M53; kapanmadı M74 / M75 ve WhatsApp son tahsilat (9 hücre) → testte açık BİLİNEN FARK, bölüm 12.
- Mutantlar: 20 (görev ≥ 8) — 20'si de öldü (MUT-17 mevcut test/devir-d4a9-kg17.test.mjs'te; matriste bakiyede eşdeğer); önce yaşayan üçü (MUT-03a, MUT-16, MUT-18) yeni hücre / iddiayla öldü.
- Kilit (senaryo-9): Dönem Kilidi altında tahsilat düzenleme / silme reddi eski = yeni, iki TZ.
- DEVİRSİZ DEĞİŞMEZ: iki TZ (bölüm 13). HIZ: bölüm 13 (ölçüm ana oturumda).

## 7. BİLİNEN FARK — M74 / M75 (ÖNCEDEN VAR; testte açık adıyla; BAŞ MİMAR KARARI GEREKİYOR (1))

Neden eklendi: yaşayan mutant MUT-03a (adım (c) yok — kısmen yerleşen parça eşlemede kalır) ana matriste ayırt edilemiyordu (yaşayan mutant = eksik hücre). Adım (c) ancak parça kendi kartına sığmadığında
çalışır; devir kartının tutarı değişmediği için bu yalnız İKİ devir kartlı caride, devirden sonra bir taksitin vadesi öbür kartın vadesinin önüne alınınca olur. Hücreler: M47'nin kurulumu (kart A 1.000 01.09.2026 +
kart B 1.000 02.09.2026, ikisi 20.11.2026; fatura 1.000 vade 20.11.2026; şüpheli 1.500) + 2027'de kart B'nin vadesi 20.10.2026 (M74) ve + kart A'ya 200 (M75).
Kök neden (iz dökümüyle): devirsiz dosyada şüpheli kayıt açık taksitleri EN ESKİDEN tutar → vade değişince tutulan pay kart A'dan kart B'ye geçer (B 1.000 + A 500). Devirli dosyada net pay güncel sırayla
en yeniden dağılır (A'ya 500 — doğru), ama şüpheli parçalar K'deki kartlarına bağlı (`:1t` 1.000 → A, `:2t` 500 → B); A'da yer kalmadığı için `:1t` sığmaz → adım (c) onu eşlemez. Kartlar arası kayma
YENİ KURAL olur (2b yalnız aynı kartı ve 'taksit silinmiş, TEK boş kart' durumunu tanır) ve görünüm (assemble) parçanın birden çok karta bölünmesini taşımıyor → bu turda konmadı.

| | Devirsiz (ELLE) | Yeni kod | t253-p345d (taban) | t253-p345c | Adım (c) yok (MUT-03a) |
|---|---|---|---|---|---|
| M74 yaşlandırma | [0 · 0 · 2.000 · 1.000 · 0 · 0 · 1.500 · 3.000] | [0 · 0 · **2.500 · 500** · 0 · 0 · 1.500 · 3.000] | [0 · **500** · 2.000 · **500** · 0 · **500** · 1.500 · 3.000] | [0 · 0 · **3.000 · 0** · 0 · 0 · …] | = taban |
| M74 kart A / kart B [Ödenen, Kalan] | 0 / 1.000 · 0 / 1.000 | **500 / 500 · 500 / 500** | 0 / 1.000 · **500 / 500** | **500 / 500 · 1.000 / 0** | = taban |
| M74 Nakit Akış / takvim | 20.11 1.000 + 20.11 500 | aynı | aynı | aynı | aynı |
| M74 2028 (iki kez ↔ hiç) | [0 · 0 · 0 · 0 · 3.000 · 0 · 1.500 · 3.000] | aynı | **[0 · 500 · 0 · 0 · 2.500 · 500 · …]** | aynı | = taban |
| M75 yaşlandırma | [0 · 0 · 1.800 · 1.000 · 0 · 0 · 1.300 · 2.800] | [0 · 0 · **2.300 · 500** · 0 · 0 · …] | [0 · **300 · 2.000 · 500** · 0 · **300** · …] | [0 · 0 · **2.800 · 0** · …] | [0 · **500** · 1.800 · **500** · 0 · **500** · …] |
| M75 kart A / kart B | 200 / 800 · 0 / 1.000 | **700 / 300 · 500 / 500** | **0 / 1.000 · 500 / 500** | **500 / 500 · 1.000 / 0** | 200 / 800 · **500 / 500** |
| M75 Nakit Akış / takvim | 20.11 1.000 + 20.11 500 | **20.10 200 + 20.11 1.000 + 20.11 300** | aynı | aynı | aynı |
| M75 2028 | [0 · 0 · 0 · 0 · 2.800 · 0 · 1.300 · 2.800] | aynı | **[0 · 500 · 0 · 0 · 2.300 · 500 · …]** | aynı | **[0 · 500 · 0 · 0 · 2.300 · 500 · …]** |

Bütün sürümlerde AYNI: bakiye (3.000 / 2.800), Gecikmiş (1.500 / 1.500), Şüpheli, Toplam, Mizan, WhatsApp hedefi. Geciken Taksitler kartların Ödenen / Kalan'ını izler.
DİKKAT (gerileme görünümü, saklanmadan): yeni kodda M74 kart A (tabanda doğruydu) ve M75 Nakit Akış / takvim günü (p345c ve p345d'de doğruydu) farklı; karşılığında tabandaki hayalet 'Faturasız' 500,
'1–30 Gün' payı ve İKİNCİ DEVİRDE KALICILAŞAN fark yok, rapor 'Faturasız' devirsizle aynı. Adım (c) kaldırılırsa (MUT-03a) kart A ve Nakit Akış devirsizle aynı olur, hayalet 'Faturasız' 500 ve 2028 farkı
geri gelir — ana matriste başka hiçbir hücre değişmez.

## 8. YÜKSEK-3 — parça kimliğini okuyan her yol, üç biçim (`git grep -n "supheli" server/`)

| Yol | Nasıl okur | Eksiz (2.5.2) | `:<n>k` / `:<n>f` | `:<n>t.<taksit>` / `t.<kart>` | Test / mutant |
|---|---|---|---|---|---|
| Devir planı — ikinci devrin önceki parçayı okuması (devir/plan.mjs DOUBTFUL_PIECE_LINE, doubtfulShares) | ek → kalem / faturasız / kart | faturasız (BU TUR; önce kalem) | k kalem, f faturasız | kart parçası kimliğiyle | 2.5.2 bölümü `:1f` (MUT-01); M43 / M45 / M73 (k), M48 / M49 (f; MUT-16 — bu tur alt kümeye); M08 / M12 / M17 / M34 (`t.<taksit>`), M51 / M53 (`t.<kart>`); 67 hücre 2028 |
| Plan okuyucusu (devir/plan-reader.mjs) | kimlik okumaz (borç sırasını kurar) | — | — | — | matris (bütün hücreler) |
| Yaşlandırma (receivable-aging.mjs KALEM_PIECE, KALEM_PIECE_REST) | k / t → kalem; eksiz / f → faturasız; ikinci devrin kalem-line kalanı (k / t) kalem | faturasız | k kalem, f faturasız | kart parçası (kartın kaleminde) | 2.5.2 bölümü 2027 E1–E3; M43–M49, M70–M73; MUT-10 / MUT-11 / MUT-20 |
| Borç sırası girdisi (obligation-input.mjs SQL) | kayıt kimliği = ':' öncesi | bütün kimlik | ':' öncesi | ':' öncesi | MUT-19 (ekli biçimler); eksiz: 2.5.2 bölümünün 2027 sayıları (mutantla ayrıştırılmadı) |
| Borç sırası (obligation-queue.mjs DEVIR_DOUBTFUL_LINE / DEVIR_DOUBTFUL_CARD) | önek (bütün biçimler); `t.` → kart eşlemesi | önek | önek | kart (bu turun YÜKSEK-2'si) | matris; MUT-03a / 03b / 04 / 13 |
| Genel defter (general-ledger.mjs:528) | üç biçim → şüpheli; açılış B 128 / A 519 | şüpheli | şüpheli | şüpheli | MUT-18 (BU TUR 2.5.2 bölümüne yevmiye denetimi); MUT-17 mevcut test/devir-d4a9-kg17.test.mjs'te ölür (matris yalnız Mizan bakiyesine bakar — bakiyede EŞDEĞER, KG-17 A: net aynı, yalnız 120'nin borç / alacak hareketi şişer) |
| Devir Raporu (devir/report.mjs) | ek OKUMAZ (planın parça tutar / günü) | — | — | — | dk-p345d senaryo-7 / p1-taksit-kenar yeni = eski (UTC) |
| Devri Yenile / Geri Al (devir/renew.mjs, apply.mjs) | kayıt kimliği / devir_run (ek okumaz) | — | — | — | senaryo-7 (Yenile / Geri Al / yeniden devir), senaryo-4 (ikinci devir ön izlemesi) yeni = eski (UTC) |
| Vade kalemi okuyucusu (routes/accounts.mjs) | kimlik okumaz (calendarState) | — | — | — | matris takvim / cari kartı |

Kimlik ayrıştırması TEK yardımcıda toplanmadı (dört dosyada ayrı düzenli ifade; davranış aynı) — SONRAKİ SÜRÜME (iç bakım).

## 9. DERS 59 TABLOSU (test · beklenen sayı · ayırt ettiği yanlış yollar · ayırt edemediği)

| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği / neden |
|---|---|---|---|
| ELLE Y1 (M08) / K1 (M12) | [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000], Gecikmiş 400, kart 0 / 2.000 | iade / karşılıksızla netlemeyen (taban, MUT-02: 'Faturasız' 400 + 1–30 400, kart 400 / 1.600); parçaya giden tahsilatı göstermeyen (MUT-07) | — |
| ELLE Y9 (M34) | [1.000 · 0 · 0 · 1.000 · 1.000 · 0 · 1.500 · 3.000], kart 0 / 3.000 | 'Hangi Taksite'yi yok sayan (MUT-05: M07 / M31–M34); netlemeyen ('Faturasız' 500) | — |
| ELLE Y3 (M17) | [1.000 · 0 · 700 · 0 · 0 · 0 · 700 · 1.700], Gecikmiş 0, kart 300 / 1.700 (600 · 300 · 300; 400 · 0 · 400; 1.000 · 0 · 1.000) | kısmen eşleneni gizleyen (taban, MUT-03b: 'Faturasız' 100 + 1–30 100, kart 400 / 1.600); yalnız kimliğiyle eşleyen | — |
| Her hücre devirli = devirsiz (67 × 8 alan) | devirsiz eş | taşmayı en eski boş paya yazan (MUT-13: M57); yalnız vadeyle eşleyen (MUT-04: M43–M49); artanı kapanmış taksite yazan (MUT-06: M31); parçayı hep öne alan (MUT-08: M36 / M60 / M67 / M70); belge gününe göre sıralayan (MUT-09); ayırmayan (MUT-14: M36); iade kuralını yalnız parçalı kartta uygulayan (MUT-15: M45) | M01 / M30 / M50 (işlem yok) bütün kodlarda aynı — taban durumunun bekçisi |
| Tutar = Ödenen + Kalan (iki dosya) | her taksitte eşit | tutarsız kart satırı (taban M08 / M09 / M12 / M14 / M34 / M56 / M62) | Ödenen / Kalan'ı birlikte kaydıran yol (her hücre testi yakalar) |
| Rapor toplamları + Mizan | Toplam Gecikmiş 63.000, 'Faturasız' 2.500, Şüpheli 52.200, Toplam 119.000; Mizan 120 66.800 / 128 52.200 | hayalet 'Faturasız' (taban 6.400 / 67.700) | bakiye / Mizan'ı değiştirmeyen yollar (tasarım gereği; hücre testleri yakalar) |
| İkinci devir alt kümesi (11) + bütün hücreler + rapor toplamları 2028 | iki kez = hiç; 'Faturasız' 2.500 | kalem payı kalanını faturasız sayan (MUT-10: M43 / M45 / M73 'Faturasız' 400); `:f`'yi kalem okuyan (MUT-16: M48 / M49 'Faturasız' 200 / 500 → 0); kısmen eşleneni gizleyen (MUT-03b) | 2028'de 90+'ya düşen hücrelerde gün yanlışı (M43 / M45) — M73 bu yüzden eklendi |
| ELLE M73 2028 | [0 · 600 · 1.000 · 0 · 0 · 0 · 600 · 1.600], [1.600, 1.000] | kalanı açıklama günüyle yaşlandıran (MUT-11: '90+' 400 '31–60' yerine) | — |
| BİLİNEN FARK M74 / M75 (sayılar TAM) | bölüm 7 tablosu | adım (c)'yi kaldıran (MUT-03a: 'Faturasız' 500, 2028 iki ≠ hiç); farkın sessizce değişmesi | — |
| 2.5.2 bölümü | ön koşul EKSİZ; 2027 E1 [600 · 0 · 0 · 0 · 1.000 · 1.000 · 600 · 1.600] …; yevmiye B 128 / A 519 (1.000 / 1.500 / 1.000); `:1f` 600 / 1.100 / 600; 2028 'Faturasız' 3.500 | eksizi kalem sayan (MUT-01: `:1k`, 1.200); kilit sınırını geri almayan (MUT-12: E3); genel defterde eksizi okumayan (MUT-18) | — |
| WhatsApp son tahsilat (BİLİNEN FARK, 9 hücre) | devirsiz null · devirli { 01.01.2027, 0 } yalnız M01, M24, M30, M49, M50, M63, M64, M65, M74 | farkın başka hücreye yayılması ya da kapanması (test güncellenmeli) | — |

## 10. Mutant tablosu (matris UTC; kopya /root/destek-ortam/p345e/mut, betik kanıtta `mutant.py`)

| Mutant | Dosya | Ne | Sonuç | Kırmızı (bölüm: hücreler) |
|---|---|---|---|---|
| MUT-01 | plan.mjs | YÜKSEK-3 kök nedeni: eksiz kimliği KALEM say | ÖLDÜ | 2.5.2 |
| MUT-02 | obligation-queue | YÜKSEK-1 kök nedeni: bağlı payı iade / karşılıksızla netleme | ÖLDÜ | ana: M27 M36 M45 |
| MUT-03a | obligation-queue | YÜKSEK-2 kök nedeni: kısmen eşlenen parçayı eşlemede bırak (adım (c) yok) | ÖLDÜ (önce YAŞADI → M74 / M75 eklendi) | bilinen fark: M74 M75 |
| MUT-03b | obligation-queue | YÜKSEK-2: yalnız kendi kalemine eşle + kısmen eşleneni gizle (taban) | ÖLDÜ | ana, 2028, bilinen: M16–M19 M28 M37 M38 M53 M57 |
| MUT-04 | obligation-queue | parçayı yalnız vadeyle eşle | ÖLDÜ | ana, 2028, bilinen, 2.5.2: M43–M49 M73 |
| MUT-05 | obligation-queue | 'Hangi Taksite'yi yok say | ÖLDÜ | ana: M07 M31–M34 |
| MUT-06 | obligation-queue | artanı kapanmış taksite yaz | ÖLDÜ | ana: M31 |
| MUT-07 | obligation-queue | kartta parçaya giden tahsilatı gösterme | ÖLDÜ | ana: 37 hücre |
| MUT-08 | obligation-queue | parçayı her zaman öne al | ÖLDÜ | ana: M36 M60 M67 M70 |
| MUT-09 | plan.mjs | şüpheli payları belge gününe göre sırala | ÖLDÜ | ana, 2028, bilinen, 2.5.2: M36 M42–M49 M60 M67 M70–M73 |
| MUT-10 | receivable-aging | ikinci devir: kalem payı kalanını faturasız say | ÖLDÜ | 2028, bilinen: M43 M45 M73 |
| MUT-11 | receivable-aging | ikinci devir: kalanı açıklamadaki günle yaşlandır | ÖLDÜ | 2028: M73 |
| MUT-12 | obligation-queue | bağlı payı geri alırken kilit sınırını geri alma | ÖLDÜ | 2.5.2 (E3) |
| MUT-13 | obligation-queue | taşmayı en eski boş paya yaz | ÖLDÜ | ana: M57 |
| MUT-14 | obligation-queue | YÜKSEK-1: bağlı payı açılıştan ayırma | ÖLDÜ | ana: M36 |
| MUT-15 | obligation-queue | YÜKSEK-1: iade kuralını yalnız parçalı kartta uygula | ÖLDÜ | ana: M45 |
| MUT-16 | plan.mjs | ikinci devir: önceki devrin `:f` parçasını KALEM say | ÖLDÜ (önce matriste YAŞADI, p4a'da öldü → M48 / M49 alt kümeye) | 2028: M48 M49 |
| MUT-17 | general-ledger | ekli parça kimliğini şüpheli sayma | matriste YAŞADI (Mizan bakiyesinde EŞDEĞER — KG-17 A); mevcut test/devir-d4a9-kg17.test.mjs'te ÖLDÜ (2 kırmızı) | kg17: Hesap Planı Mizanı, Yevmiye B 128 / A 519 |
| MUT-18 | general-ledger | eksiz (2.5.2) kimliği şüpheli sayma | ÖLDÜ (önce matriste ve kg17'de YAŞADI → 2.5.2 bölümüne yevmiye denetimi) | 2.5.2: genel defter |
| MUT-19 | obligation-input | kayıt kimliğini ekten ayırma | ÖLDÜ | ana, bilinen: 3 test |
| MUT-20 | receivable-aging | `t.` kimliğini kalem parçası sayma | ÖLDÜ | ana, bilinen: 5 test |

Test sürümleri: MUT-01–15 3cd418ac2'nin testiyle ('son' koşusu, 15 / 15 öldü), MUT-16 3de1ae2c7, MUT-18 3392da74a, MUT-17 / 19 / 20 3cd418ac2 (+ kg17). Sonraki test değişiklikleri yalnız iddia EKLER — ölü mutant dirilmez.

## 11. KOMŞU LİSTESİ (ana oturum koşacak)

- Komutlar: `git grep -ln "obligation-queue" -- server` · `git grep -ln "receivable-aging" -- server` · `git grep -ln "devir/plan.mjs\|from \"./plan.mjs\"" -- server` ·
  değişen alanın testleri: `{ ls test/devir*.test.mjs test/*yaslandirma*.test.mjs test/*supheli*.test.mjs test/*taksit*.test.mjs test/*obligation*.test.mjs; git grep -l -E "receivable-aging|reconcileReceivables|alacak-yaslandirma|nakit-akisi|obligation-queue|obligation-input|buildObligations|api/workspace/dues|geciken-taksitler|api/workspace/plans|devir/plan|buildDevirPlan|withDevir|vade-takip|DOUBTFUL_PIECE|devir-.*-supheli" -- 'test/*.test.mjs'; } | sort -u` (372) ∪ P345d'nin listesi (docs/kanit/2026-12-17/p345d-alan-liste-p0*.txt) = 384 dosya (kanıtta alan-liste-p00…p05).
- Sunucu komşuları: obligation-queue'yu kullananlar server/lib/{account-lines, accounts, bank/doubtful, cover-scope, devir/apply, devir/archive-invoices, devir/open-items, devir/plan-reader, devir/plan, doubtful-gl,
  finance-report, obligation-input, receivable-aging}.mjs, server/routes/{accounts, invoices, plans}.mjs; receivable-aging'i server/routes/report-center.mjs (Alacak Yaşlandırma) ve routes/overview.mjs (Nakit Akış; dal etkin değil);
  devir/plan.mjs'i devir/{apply, open-items, plan-reader, plan-worker, preflight}.mjs, general-ledger.mjs, routes/devir.mjs.
- PARA ÇEKİRDEĞİ (ders 60): `npm run test:mutabakat`, `npm run test:guvenilirlik`, `npm run test:kahin-cari`, `npm run test:kahin-defter`; tam `npm test`; ci.yml'nin BÜTÜN e2e listesi (ders 37), özellikle senaryo-d5*,
  senaryo-ktaiade-iade-devir-252, senaryo-ktapos-devir-252, senaryo-kta-x-pos-devir-252 ve Taksit Kartı senaryoları. Şema / ayar / yedek değişmedi (şema kapısı ve geri yükleme ana oturumun kararına).
- Ders 58 — kaynak tarayan beş test (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) bu turda iki TZ koşuldu (bölüm 6).

## 12. BAŞ MİMAR KARARI GEREKİYOR

(1) M74 / M75 — iki devir kartlı caride devirden sonra kart B'nin vadesi kart A'nın önüne alınınca (ÖNCEDEN VAR; sayılar bölüm 7). Seçenekler:
  A — (ÖNERİ; bugünkü kod) adım (c) kalır: hayalet 'Faturasız' yok, rapor toplamları ve 2028 devirsizle aynı; kart A Ödenen 500 (devirsiz 0) ve M75'te Nakit Akış'ta 20.10.2026 200 + 20.11.2026 300 (devirsiz 20.11.2026 500).
  B — adım (c) kaldırılır (= taban): kart A ve Nakit Akış devirsizle aynı; hayalet 'Faturasız' 500 + '1–30 Gün' 500 ve 2028'de kalıcı 'Faturasız' 500 geri gelir.
  C — kartlar arası kayma (parçanın öbür devir kartının boş payına yazılması + görünümün parçayı kartlara bölmesi): YENİ KURAL; 2.5.4'te ayrı tasarım + matris; beklenen devirli = devirsiz (bütün alanlar).
  D — Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır): A'nın kodu; iş listesi B'ye ve BİLİNEN SINIRLAR'a.
  Öneri: A + D (bu sürüm), C müşteri bildirirse 2.5.4. Seyreklik: aynı caride İKİ devir kartı, ikisinde de şüpheli pay ve devirden sonra vade öne alma. Yaygın programlarda nasıl: belgesi okunmadı (hafızadan dayanak yazılmaz).
  Not: kapama / gösterim sırası (hangi taksit 'ödenmiş' görünür) niteliğinde — ana oturum ders 43 kapsamında görürse kullanıcıya bu seçeneklerle sorulur.
(2) WhatsApp son tahsilatı (ÖNCEDEN VAR — t253-p345c ve t253-p345d'de de; okuyan dosya bu turun alanı dışında): HİÇ ödemesi olmayan caride devirsiz dosya {Son Ödeme} 'yok', devirli dosya devir kartının açılış
  satırını son tahsilat sayar → mesajda '01.01.2027 · 0,00 TL' (matriste 9 hücre: M01, M24, M30, M49, M50, M63, M64, M65, M74; test bunu BİLİNEN FARK diye açıkça iddia eder — önceden koşullu karşılaştırmayla
  sessizce atlanıyordu). Seçenekler: A (ÖNERİ) — sonraki düzeltme turunda son tahsilat okuyucusu devir açılış satırını (tutar 0) saymaz; devirli = devirsiz 'yok' (testten SON_TAHSILAT_BILINEN kalkar);
  B — Uç durum böyle kalsın (BİLİNEN SINIR). Not: K öncesi son ödemesi olan caride devirli dosya eski yılın ödemesini göremez (arşiv; matriste böyle hücre yok — DOĞRULANMADI).

## 13. Öbür kanıtlar

- DEVİRSİZ DEĞİŞMEZ: aynı matris dosyasının (22401d5f4) yeni ve taban koşularının dökümleriyle, İKİ TZ: 2027 devirsiz 67 hücre, özet, Mizan, işlem yanıtları AYNI; 2028 hiç devredilmemiş 67 hücre, özet, Mizan AYNI; devirli Mizan taban ↔ yeni AYNI (120 66.800 / 128 52.200 / 129 yok) (kanıt p345e-devirsiz).
- Kilit (senaryo-9; dar kontrolün betiği): Dönem Kilidi altında tahsilat düzenleme / silme reddi eski = yeni, iki TZ (kanıt p345e-kilit).
- dk-p345d senaryoları (1, 4, 5, 6, 7, 8, 10, 11, 12, p1-taksit-kenar; UTC): yeni kodda izinli sınıf dışında devirli ≠ devirsiz YOK; tabandaki farklar (senaryo-6 / 8 / 10 / 11: Y1, Y3, Y6, Y9, K1 cari / Nakit Akış /
  takvim / özet) kapandı; senaryo-4 (ikinci devir ön izlemesi), senaryo-7 (Yenile / Geri Al, Devir Raporu), p1-taksit-kenar yeni = eski (kimlik ve sıra dışında) (kanıt p345e-dk).
- HIZ (ders 47 / 53): sıcak yolda öğe başına veri tabanı okuması / SQL YOK. Yeni döngüler yalnız devir satırı olan carilerde: withDevir (2b) parça × kalem eşlemesi (cari başına O(parça × kalem));
  queueOnce 1c ayır / kes bloğu (kart başına O(t log t)); assemble'da kapanış başına pay; receivable-aging'de satır başına bir düzenli ifade ve aynı sorguya due_date sütunu (ek sorgu yok; yalnız devir
  satırı varsa). Devirsiz yol değişmedi (erken dönüşler). Ölçüm ana oturumda.

## 14. Ekran görüntüleri
Yok — bu tur yalnız sunucunun okumasını değiştirdi; ekran yürüyüşü ana oturumda (devirli dosya: Alacak Yaşlandırma, Taksit Kartları, Nakit Akış, Vade Takip, Geciken Taksitler, cari kartı, WhatsApp önizleme).

## 15. KULLANICIYA SORULMALI
Yok — Mizan / muhasebe fişi değişmedi; para kuralı değiştirilmedi. (Bölüm 12 (1) ana oturumca kapama sırası sorusu sayılırsa seçenekleri hazır.)

## 16. SONRAKİ SÜRÜME
- Görev metninden: dk-p345d DÜŞÜK (Devir Raporu kalem satırında kart / fatura ayrımı); kilitli dönemde (≤ K) taksit silme 200 (önceden var).
- Parça kimliği ayrıştırmasının tek yardımcıda toplanması (dört düzenli ifade; davranış aynı — iç bakım).
- Matrisin Mizan karşılaştırmasına 120 borç / alacak hareketi (MUT-17 matriste bakiyede eşdeğer; mevcut kg17 testi öldürüyor).
- Bölüm 12 (1) C seçeneği (kartlar arası kayma) — kararla.

## 17. DOĞRULANMADI
- Kartlar arası kayma (C) ve M74 / M75 dışında aynı sınıfın başka biçimleri (üç ve daha çok devir kartı).
- dk-p345d senaryoları yalnız UTC'de koşuldu (DEVİRSİZ DEĞİŞMEZ ve matris iki TZ).
- K öncesi son ödemesi olan caride WhatsApp {Son Ödeme} (matriste yok).
- Obligation-input'un eksiz biçimi mutantla ayrıştırılmadı (2.5.2 bölümünün 2027 sayılarıyla tutuluyor).

## 18. DENENMEYEN
- Tam `npm test`, mutabakat / güvenilirlik, kâhin koşucuları, e2e yığını, hız ölçümü, ekran yürüyüşü (görev metni: ana oturum).
- "Kapatılacak Fatura" ile K öncesi faturanın devirli dosyada kapatılması (devirli dosyada yapılamıyor — 404; M46 / M71 bağsız tahsilatla).
- Üçüncü devir (2028 → 2029); Windows.

## 19. CI listesine eklenecek
Yok — test/devir-p345e-matris-253.test.mjs `npm test`'in `test/**/*.test.mjs` deseninde; e2e eklenmedi; ci-kapi-listesi testi yeşil.

## 20. Kılavuz metni önerisi
Kılavuz değişikliği gerekmez (davranış düzeltmesi; yeni adım yok). İstenirse Yıl Devri bölümüne tek satır: "Şüpheli alacağı olan carilerde devirden sonra yapılan tahsilat, iade ve taksit değişiklikleri
raporlarda devir yapılmamış gibi görünür."

## 21. Commit listesi ve yedek dalı

Taban 18d883ebd (t253-p345d). Commit'ler (UTC saatiyle, eskiden yeniye):

- `1d9e07428` 07:10 — P345e: işlem matrisi (devirli = devirsiz) + YÜKSEK-3 (eksiz satır faturasız) + YÜKSEK-1 (iade bağlı payı geri alır) — ara
- `08337c67d` 10:45 — P345e: YÜKSEK-2 — parça kartın GÜNCEL taksitlerine eşlenir (kendi kalemi, artan en yeni boş paya, yerleşmeyen eşlenmez); taksit başına kapanış payı; iade kuralı açılışlı her devir kartında
- `f60d6cc44` 10:46 — P345e: rapor taslağı — ANA YANIT HAZIR (08337c67d), taban kırmızı tablosu ve sınıflama
- `11d8965f2` 10:58 — P345e: ikinci devirde kalem payı parçasının şüphesiz kalanı kalem okunur (Alacak Yaşlandırma) + matris M73 (vade ↔ açıklama günü ayrışır)
- `ead0d569a` 10:59 — P345e: rapor taslağı — ikinci devir kalem payı kalanı (M43 / M45 / M73), iki TZ sonuç
- `3cd418ac2` 11:27 — P345e: matris — BİLİNEN FARK bölümü (M74 / M75: iki devir kartı, devirden sonra kart B'nin vadesi kart A'nın önüne; ÖNCEDEN VAR, BAŞ MİMAR KARARI GEREKİYOR)
- `5607e6663` 11:28 — P345e: rapor taslağı — BİLİNEN FARK M74 / M75 (sayılar dört sürümde), ANA YANIT HAZIR 3cd418ac2
- `dccac94f5` 11:39 — P345e: rapor taslağı — SÜREN KOŞU (kanıt + değişen alan zinciri), mutantlar bitti
- `3de1ae2c7` 11:46 — P345e: matris — ikinci devir alt kümesine önceki devrin `:<n>f` parçası (M48 / M49; yaşayan mutant MUT-16 ölür)
- `ce0e3ee6b` 11:50 — P345e: matris — WhatsApp son tahsilatı: hiç tahsilatı olmayan caride fark BİLİNEN FARK olarak açıkça iddia edilir (ÖNCEDEN VAR; sessiz atlama yok, ders 34)
- `3392da74a` 11:53 — P345e: matris — 2.5.2 dosyası: genel defter eksiz şüpheli satırını da şüpheli okur (açılış B 128 / A 519, KG-17 A; üç biçimin eksizi — yaşayan mutant MUT-18 ölür)
- `22401d5f4` 11:56 — P345e: matris — ikinci devir: BÜTÜN hücreler ve rapor toplamları 2028'de iki kez = hiç (alt küme ayrıca)
- `d7a10273e` 11:59 — P345e: rapor — son biçim (bölümler; koşu sonuçları gelince doldurulur)
- `54f1798f6` 12:07 — Kanıt: P345e — matris son koşuları (yeni / t253-p345d / t253-p345c, iki TZ), p4a, değişen alan 384 dosya iki TZ + kaynak tarayıcılar, 20 mutant, devirsiz değişmez, kilit, dk senaryoları, v2.5.2 üretimi, araçlar
- (+ bu raporun son commit'i)

Kod commit'leri: 1d9e07428, 08337c67d, 11d8965f2. Test: 1d9e07428 … 22401d5f4. Kanıt: 54f1798f6. Yedek dalı `claude/ajan-253-p345e` — ucu: bu raporun son commit'i (hash teslim iletisinde; `git ls-remote origin claude/ajan-253-p345e`). Çalışma dalına, master'a ve etiketlere gönderim YOK.

## 22. Ana oturumun yeniden koşacağı komutlar

```
cd <ağaç> && git log --oneline -1                      # 22401d5f4 ya da sonrası (kod 11d8965f2)
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p345e-matris-${tz//\//-} -- node --test test/devir-p345e-matris-253.test.mjs; done
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p345e-p4a-${tz//\//-} -- node --test test/devir-p4a-yaslandirma-253.test.mjs; done
# eski kod kırmızısı (ayrı kopya): git worktree add --detach <yol> t253-p345d; cp test/devir-p345e-matris-253.test.mjs <yol>/test/; cp -r test/fixtures/p345e-v252 <yol>/test/fixtures/; aynı komut <yol>'da
# mutantlar: önce kendi kopyan (git worktree add --detach <mut-yolu> HEAD; node_modules bağı), betiğin başındaki SRC / MUT / OUT yollarını kendi yollarına çevir;
#   python3 -I docs/kanit/2026-12-17/p345e-arac/mutant.py hepsi   (MUT-17 için ayrıca P345E_MUT_TEST=test/devir-d4a9-kg17.test.mjs; benim /root/destek-ortam/p345e/mut kopyam kaldırıldı)
# değişen alan: docs/kanit/2026-12-17/p345e-arac/alan-liste-p00…p05.txt (iki TZ); para çekirdeği komşuları bölüm 11
```
