# Ç6-ÖN — rapor taslağı (2.5.2, iş listesi A madde 18; taban `t252-c6on-taban` = 04cd95816; yedek dalı `claude/ajan-252-c6on`)

SÜREN KOŞU: YOK (04.12 00:54 UTC). Hız tur 5 + tur 6 bitti (çıkış 0); /dev/shm/c6ond-* kopyaları silindi. Bütün kanıt commit'te ve yedek dalında.
Biten: İşler 0–9 ve Kabul A–F BİTTİ; G KOŞULLU (§6-4); H — KÖTÜLEŞEN YOL VAR: (iii) BULGU-1 durumunda Gelir Tablosu ×1,22–1,52 (§5) → DURDUM, karar ana oturumda (§6-5).

## EN BAŞTA — değişen gözlenebilir davranış, değişen dosyalar, hüküm
DEĞİŞEN DAVRANIŞ (tek): Gelir Tablosu (sunucu ucu income-statement; ekranı yok — Ç6-EKRAN) — YALNIZ 2.5.1'den gelen veride oluşabilen durumda: etkin Kural Farkı Düzeltme Fişi varken
Dönem Kilidi fişin yılının başından önceye geri çekilmiş ve okunan dönem fişin tarihini içeriyor. Önce: "Kural Değişikliği Farkı" nedeni YOK. Sonra: neden KALAN tutarla, aynı t'deki
Bilanço ve Yönetim planıyla aynı hesaplar (kasa: '770: 300,00 TL', '770 (770.90): −300,00 TL'; pos '602: −1.000,00 TL' / '602 (602.90): 1.000,00 TL'; stok ±400 / ±100; elle borç-alacak
±700 — §3.1). Tutarlar, Bilanço, fişin dönemi dışı ve bütün öbür durumlar 2.5.1 / taban ile AYNEN (eşdeğerlik 513 hücre, fark yalnız 12 beklenen neden hücresi).
DEĞİŞEN DOSYALAR: server/lib/financial-statements.mjs (+13 / −1); test/bagimsiz/muhasebe-surucu/{program.mjs, karsilastir.py, mali_karsilastir.py (yeni), siniflama.json, gerileme.py};
test/c6on-bulgu1.test.mjs, test/c6on-surum-sinif.test.mjs, test/fixtures/c6on-veri251.mjs (yeni); docs/devir/2.5.2-DEVAM/{c6on-tasarim.md, c6on-rapor.md, c6on-oneri-c6h-tek-okuma.patch};
docs/kanit/2026-12-03/c6on-*. client / göç / kâhin dizinleri DEĞİŞMEDİ (Kabul F).
HÜKÜM: Kabul A–F BİTTİ; G KOŞULLU (c6h-tek-okuma beklentisi — §6-4); H: (i) ve (ii) KÖTÜLEŞMEDİ, (iii) BULGU-1 durumunda Gelir Tablosu ×1,22–1,52 → KÖTÜLEŞEN YOL, DURDUM (§5, §6-5).
YENİ GÖZLEM (§6-5): BULGU-1'in alt defter farkı alt durumunda (`exact: false`) Gelir Tablosu düzeltmeden sonra da nedensiz — 100 bin hız verisinde görüldü; kalıcı testte yok.
Ekran görüntüsü YOK (ekran yok — Ç6-EKRAN).

## 0. KESİNTİDEN SONRA (devam ajanı, 04.12.2026; ilk ajan 04.12 ~00:13 UTC'de kesildi — dal ucu 1d89e70b6 = t252-c6on-kesik; ağaçta commit'siz KOD yoktu)
Her satır koddan / kanıttan / rapordan DOĞRULANDI (kanıt dosyalarının `hukum` alanı okundu; `git diff t252-c6on-taban` ile dosya sınırı denetlendi).
| Madde | Durum | Commit / kanıt (doğrulama) |
|---|---|---|
| İş 0 NASIL BOZULUR + tasarım | BİTTİ | 93eaba7cb (docs/devir/2.5.2-DEVAM/c6on-tasarim.md, 52 satır) |
| İş 1 EŞLEME TABLOSU | BİTTİ | 487c48160 (koddan önce); düzeltmeleri 814e87289 (§1) |
| İş 2 taban sürücü iki TZ + BULGU-1 yeniden üretimi + 409 | BİTTİ | 22e00a4da (c6on-taban-UTC / -Istanbul: hüküm BAŞARISIZ = tabanın 4 bilinen P'si, §2.1); BULGU-1 eski kodda üretildi b8c4064fa (c6on-bulgu1-taban-eski-kod-*); 409 gövdesi f386a137a (§3.6) |
| İş 3 sürücü mali tablo eşlemesi | BİTTİ | 43265b481 (kod), 424bf2b2f (c6on-yeni2-UTC / -Istanbul: hüküm BAŞARISIZ = 9 P + 4 K + tabanın 4'ü; SINIFLANMADI 0 — c6on-yeni2-*-mali-siniflama.txt) |
| İş 4 BULGU-1 testi (koddan önce) | BİTTİ | ef0d73203, 004dd2dbe (gt26c) |
| İş 5 BULGU-1 düzeltmesi + eşdeğerlik | BİTTİ | 692c9dd48 (server/lib/financial-statements.mjs +13 / −1); eşdeğerlik d6ed07134 (UTC) + fc04ac83a (İstanbul) — kos hükmü 'BELİRSİZ' (betik, TAP özeti yok), çıkış 0; sonuç dosyaları c6on-esdeger-*-sonuc.json: 513 hücre, AYNI 501, FARK 12, kurulamayan 21 (iki TZ aynı) |
| İş 6 eski sürüm sınıf tablosu (kalıcı test) | BİTTİ | e2435c48c, 9baf4f28b (c6on-surum-sinif-yeni2-*: GEÇTİ iki TZ; eski kod 1 / 5) |
| İş 7 mutantlar | BİTTİ | b8c4064fa (M1–M3), d6ed07134 (S0 kontrol + S1–S6) |
| İş 8 komşular | BİTTİ (1 beklenen kırmızı) | 1c5f6e625 (komşu A c6h-* 97 / 98 iki TZ — kırmızı c6h-tek-okuma BULGU-1'in eski davranışını sabitliyor, §6-4; kahin-defter iki TZ GEÇTİ), e414ada8f (B, C GEÇTİ iki TZ) |
| İş 9 HIZ | YARIM → bu turda | 0c2af3153 (tur 1), 1d89e70b6 (tur 2 kilitsiz); 1d89e70b6'dan SONRA koşulmuş, commit'siz altı günlük not defterinde (§5'te okundu ve kanıta alındı) |
| Kabul A | BİTTİ | yeni 13 / 13 iki TZ, eski 5 / 13 iki TZ (8 kırmızı, ileti "gt26: fişi içeren Gelir Tablosu'nda Kural Değişikliği Farkı nedeni yok (BULGU-1)") |
| Kabul B | BİTTİ | yukarıdaki eşdeğerlik (fark 12'nin hepsi neden alanında, beklenen hücrelerde) |
| Kabul C | BİTTİ | §3.3 |
| Kabul D | BİTTİ | §2.2 SINIFLANMADI 0 iki TZ; §2.3 gerileme GERÇEK FARK 0 |
| Kabul E | BİTTİ | düzeltme 3 / 3, sürücü 6 / 6 yakalandı |
| Kabul F | BİTTİ (04.12 yeniden denetlendi) | `git diff t252-c6on-taban -- client` BOŞ; `-- server` yalnız server/lib/financial-statements.mjs; `-- test/bagimsiz/muhasebe test/bagimsiz/cari` BOŞ |
| Kabul G | KOŞULLU | komşular 97 / 98 + 150 / 150 + 226 / 226, kahin-defter 187 / 187 iki TZ; tek kırmızı c6h-tek-okuma (beklenti eski davranışı bayt bayt sabitliyor) — önerilen yama c6on-oneri-c6h-tek-okuma.patch, dosya sınırı yüzünden uygulanmadı (§6-4 BAŞ MİMAR KARARI) |
| Kabul H | YARIM → bu turda | §5 |

## 1. EŞLEME TABLOSU (koddan ÖNCE yazıldı)

Kaynaklar: kâhin README 'Çıktı anahtarları' (Gelir Tablosu / Bilanço / değerleme), beklenen dosyalarının dal A raporları (81 senaryoda 112 Bilanço, 77 Gelir Tablosu,
7 değerleme raporu); program: `GET /api/workspace/financial-statements/{income-statement?from&to, balance-sheet?date, stock-valuation?date}` (server/routes/financial-statements.mjs →
server/lib/financial-statements.mjs; yanıt alanları anlamıyla okundu). Kâhin tarafı: senaryonun PROGRAMIN UYGULADIĞI olaylarıyla (programın reddettiği / uygulamadığı olay çıkarılır)
kâhinin kendi koşusu (`M.Model(S', dal).kos()["raporlar"][ad]`; program her olayı uyguladıysa beklenen dosyanın dal A raporuyla AYNI). Devirden sonraki raporlar programda okunmaz
(program devri uygulamıyor — sürücü 'bekleyen', D4) → karşılaştırılmaz (sayı raporda).

### 1.1 Gelir Tablosu (`gelir_tablosu` raporu: kâhin {bas, son, kalemler, hesaplar, tahmini, hesaplanmadi, bilgi_amacli, kesin_degil})
| Kâhin | Program (yanıt alanı) | Satır adı (sürücü) | Not |
|---|---|---|---|
| kalemler.A, B, D, E, F, G, H, I, J, K | `items[kod].tutarMinor` (aynı kod; tutar pozitif büyüklük, gider kalemleri eksiyle değil — iki yanda aynı) | `gt_kalem:<kod>` | |
| kalemler.C (Net Satışlar) | `subtotals.netSatislar` | `gt_kalem:C` | |
| kalemler.BSK | `subtotals.brutSatisKari` | `gt_kalem:BSK` | |
| kalemler.FK | `subtotals.faaliyetKari` | `gt_kalem:FK` | |
| kalemler.OK | `subtotals.olaganKar` | `gt_kalem:OK` | |
| kalemler.DK | `subtotals.donemKari` | `gt_kalem:DK` | |
| kalemler.DNK | `subtotals.donemNetKari` | `gt_kalem:DNK` | |
| hesaplar {hesap / alt hesap: tutar} ("621 (Tahmini)" eki tahmini SMM'yi gösterir) | `items[].hesaplar[]`: altlar doluysa her `altlar[].hesap` (ör. 600.90, 770, 770.90 — 632 satırının altları), boşsa `hesap`; ek " (Tahmini)" sökülür | `gt_hesap:<hesap>` | tutar iki yanda aynı işaretle |
| tahmini (SMM tahmini) | `smm.estimated` | `gt_tahmini:smm` | ayrıca "(Tahmini)" eki ↔ satırın `tahmini` |
| hesaplanmadi | (programda karşılığı yok — kâhinde 77 raporun hepsinde false) | `gt_hesaplanmadi:-` | true olursa ÖLÇÜLEMEDİ |
| bilgi_amacli | `bilgiAmacli` (Defter Türü ≠ Bilanço Esası) | `gt_bilgi_amacli:-` | sürücü senaryonun `defter_turu`'sunu programın Defter Türü'ne kurar (bilanco → balance, serbest_meslek → professional, isletme → operating; Fatura Ayarları ucu) |
| kesin_degil kodları | `kesinDegil[].kod` (eşleme 1.4) | `gt_kd:<kâhin kodu>` değer "var" / "yok"; kâhinde karşılığı olmayan program kodu `gt_kd:p:<program kodu>` | kod düzeyi |

### 1.2 Bilanço (`bilanco`: kâhin {aktif, pasif, aktif_toplam, pasif_toplam, fark, donem_net_kari, gecmis_yillar_kapanmamis, gecmis_yillar_kar, gecmis_yillar_zarar, detay, kesin_degil, bilgi, bilgi_amacli, onceki_yil_dagitilmamis})
| Kâhin | Program | Satır adı | Not |
|---|---|---|---|
| aktif[kalem] (I.A … II.x) | `aktif.gruplar[].kalemler[kod].tutarMinor` | `bil_kalem:<kod>` | |
| pasif[kalem] (III.x, IV.x, V.A … V.G) | `pasif.gruplar[].kalemler[kod].tutarMinor` | `bil_kalem:<kod>` | |
| pasif V.K (Geçmiş Yıllar — Kapanmamış, hesaplanmış; S-1 = A gösterimi) | kalem `V.GY` (hesaplanmış; 570 kâr / 580 zarar satırları, `yillar`) | `bil_kalem:V.K` | kod farkı yalnız adlandırma (ikisi de "Geçmiş Yıllar — Kapanmamış (Hesaplanmış)") |
| aktif_toplam / pasif_toplam / fark | `toplamlar.aktifMinor` / `pasifMinor` / `farkMinor` | `bil_toplam:aktif/pasif/fark` | |
| donem_net_kari | `hesaplanmis.donemNetKari.tutarMinor` (yoksa 0) | `bil_toplam:donem_net_kari` | V.F'nin hesaplanmış satırı (`hesap: ""`) ile aynı tutar |
| gecmis_yillar_kapanmamis | V.GY `tutarMinor` (yoksa 0) | `bil_toplam:gecmis_yillar_kapanmamis` | |
| gecmis_yillar_kar | V.GY satırı `hesap 570` tutarı (yoksa 0) | `bil_toplam:gecmis_yillar_kar` | |
| gecmis_yillar_zarar (pozitif büyüklük) | −(V.GY satırı `hesap 580` tutarı) (programda eksi) | `bil_toplam:gecmis_yillar_zarar` | işaret çevrilir (kâhin büyüklük yazar) |
| detay[kalem]{"120\|C1", "153 (Tahmini Değerleme)", "570.2025", "Dönem Net Kârı (Hesaplanmış)", "Geçmiş Yıllar — Kapanmamış (Hesaplanmış)"} | kalemin `hesaplar[]`: (kalem, ana hesap) toplamı; hesaplanmış satırlar: V.F `hesap ""` → "DNK", V.GY → "GY" | `bil_hesap:<kalem>\|<ana>` | TERS BAKİYE (kitap §7.3; ilk koşudan sonra düzeltildi — eşleme hatasıydı, program hatası değil): program satırı KARŞI kalemin hesabıyla adlandırır (alacaklı 120 → III.D '340') ve kaynağı `kaynaklar[{hesap, tutarMinor}]`'da verir; kâhinin anahtarı KAYNAK hesap → eşleme `kaynaklar` ile (kaynakla açıklanmayan kalan satırın kendi hesabında). Bu düzeltmeyle 136/336, 120/340, 159/320, 309/136, 102/300, 198/360 yer farkları AYNI oldu. Cari ayrıntısı programda YOK (yalnız `cariSayisi`) → (kalem, ana hesap) düzeyinde karşılaştırılır; cari düzeyi sürücünün var olan `cari` satırlarında |
| kesin_degil | `kesinDegil[].kod` (1.4) | `bil_kd:<kâhin kodu>` ("var" / "yok"; programa özgü kod `bil_kd:p:<kod>`) | |
| bilgi (KDV_MAHSUBU_YAPILMAMIS:<ay>) | `bilgi[].kod` (programda yalnız `kural-farki-duzeltildi`) | `bil_bilgi:<kod>` ("var" / "yok") | 1.4 |
| bilgi_amacli | `bilgiAmacli` | `bil_bilgi_amacli:-` | |
| onceki_yil_dagitilmamis | (devir sonrası; programda devir yok — bu raporlar okunmuyor) | — | ölçülmez (devir sonrası) |

### 1.3 Dönem sonu değerleme (`degerleme`: kâhin {urunler {U: {miktar, birim (kesir, kuruş), deger}}, toplam, eksi, uyarilar})
| Kâhin | Program (`stock-valuation?date`) | Satır adı | Not |
|---|---|---|---|
| urunler[U].deger | `products[id → U].valueMinor` | `deg_deger:<U>` | ürün kimliği → kâhin anahtarı: sürücünün `urun_kimlik` eşlemesi |
| urunler[U].miktar | `products[].qty` | `deg_miktar:<U>` | |
| urunler[U].birim (kesir, kuruş) | `products[].unitCost` (TL, 4 hane) | `deg_birim:<U>` | 4 haneye yuvarlanarak karşılaştırılır (programın gösterdiği hassasiyet) |
| toplam | `totals.dssMinor` | `deg_toplam:-` | |
| eksi [U] | `negative[]` (ürün kimliği) | `deg_eksi:<U>` | |
| uyarilar ["KG10_ALIS_FIYATI_YOK:U3"] | `warnings[]` (`type: "fiyat-yok"`, ürün) | `deg_uyari:<kod:U>` | başka program uyarı türleri (`kart-fiyati`, `silinmis-urun`) programda fazla satır |

### 1.4 Kesin Değil / bilgi kodları
| Kâhin kodu (81 senaryodaki sıklık) | Program kodu | Sınıf önerisi (fark çıkarsa) |
|---|---|---|
| TAMAMLANMAMIS_ACILIS (Bil 70) | `tamamlanmamis-acilis` | eşlenir |
| SATISLARIN_MALIYETI_TAHMINI (Bil 22, GT 20) | `smm-tahmini` | eşlenir |
| KAPANMAMIS_ONCEKI_YIL (Bil 7) | `kapanmamis-yil` | eşlenir |
| EKSI_STOK (Bil 3) | `eksi-stok` | eşlenir |
| BORCLU_360 (Bil 1) | `borclu-360` | eşlenir |
| KURAL_DEGISIKLIGI_FARKI (Bil 1 — s90) | `kural-farki` | eşlenir |
| BILGI_AMACLI (Bil 2, GT 2) | `bilgi-amacli` | eşlenir |
| AKTIF_PASIF_FARKI (bu kümede 0) | `aktif-pasif-farki` | eşlenir |
| EKSI_KASA / TERS_BAKIYE:<hesap> (bu kümede 0) | `eksi-bakiye` | eşlenir |
| ACILIS_OLABILIR_ONAY_BEKLIYOR (Bil 6) | — (programda kod yok) | P adayı: S47 = A "Bilanço 'Kesin Değil — Onay Bekliyor'" (karar metni) |
| SINIFLANDIRILMAMIS_TAHSILAT (Bil 1 — s11) | — (programda Kesin Değil değil; `siniflandirilmamis` dipnotu) | P (KG-3 'Kayıt tahsilatı B': "Gelir DEĞİL: 336.90 … + Kesin Değil"; 336.90 tutarı iki yanda AYNI, eksik olan yalnız Kesin Değil nedeni) |
| ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS (Bil 6), bilgi KDV_MAHSUBU_YAPILMAMIS:<ay> | `onceki-yil-kdv` (kodu var, BESLEYEN YOK) | U — BAŞ MİMAR KARARI 20.11 11:37 (B-e): Ç6-EKRAN ile kabul (bu kümede fark yalnız bilgi satırında çıktı: s04, s12) |
| KDV_MAHSUBU_GUNCEL_DEGIL (Bil 1 — s43) | — (programda kod yok) | P (EK-1 M8 S4: "… uyarısı + Kesin Değil"); B-e'nin kapsamına girip girmediği BAŞ MİMAR KARARI GEREKİYOR (§6) |
| — (kâhinde yok) | `defter-farki`, `eksi-birim-maliyet`, `siniflandirilmamis-hesap` | programda fazla çıkarsa veriyle bakılır |
| — | bilgi `kural-farki-duzeltildi` (Fiş …) | veriyle bakılır (kâhinin bilgi listesinde yok) |

### 1.5 Programda karşılığı OLMAYANLAR / ÖLÇÜLEMEYENLER
- Kâhinin Bilanço `detay` cari ayrıntısı ("120|C1"): programın Bilanço yanıtında cari adı / tutarı yok (yalnız `cariSayisi`) → (kalem, ana hesap) toplamı karşılaştırılır; cari düzeyi
  sürücünün var olan `cari` satırları (Cari Mizanı) zaten karşılaştırıyor. Program özelliği yok — Ç6-EKRAN (cari kırılımı ekranda).
- Devir sonrası raporlar (arşiv / yeni yıl dosyası; `onceki_yil_dagitilmamis`, V.D / V.E kapanmış yıllar): program devri uygulamıyor → bu raporlar okunmuyor (sürücüde 'bekleyen',
  kimlik D4-YENI-YIL-BILANCO / D4-ARSIV) — yeni karşılaştırma bunları DEĞİŞTİRMEZ.
- KALEMSİZ İADE: program kalemsiz iadede miktarı asıl satırdan seçer ve stoğa döndürür, kâhinin kalemsiz iadesi miktarsız → dönem sonu stok değeri (153), tahmini SMM (621) ve bunlara bağlı kalem / toplam satırları karşılaştırılamaz. Sürücü: raporun tarihine kadar kalemsiz iade varsa bu satırlar ÖLÇÜLEMEDİ (rastgele-1/2/3/7). Değerler devir karşılaştırmasının kapanış DSS / N01 satırlarıyla birebir aynı — orada da aynı gerekçeyle ÖLÇÜLEMEDİ (§0.4).
- `hesaplanmadi`: programda karşılık yok; kâhinde hep false → true görülürse ÖLÇÜLEMEDİ.
- Kâhin raporu ara adımda susuyorsa (sürücünün var olan 'ara susma' kuralı) yeni satırlar da SUSMA.

## 2. SÜRÜCÜ SONUÇLARI (kod 43265b4; 81 senaryo; kanıt docs/kanit/2026-12-03/c6on-yeni2-*)

### 2.1 Koşu
| TZ | kos çıkışı | geçen / toplam | başarısız | atlanan | taban (04cd958) |
|---|---|---|---|---|---|
| UTC | 1 | 7737 / 8004 | 17 = tabanın 4'ü + yeni P 9 + yeni K 4 | 250 | 5751 / 5923, 4 başarısız |
| Europe/Istanbul | 1 | 7737 / 8004 | 17 (aynı) | 250 | 5751 / 5923, 4 başarısız |
Başarısızlar sürücünün P / K satırlarıdır (kos P ve K'yı başarısız sayar); yeni bir sürücü / program hatası yok. İki TZ'nin AYNI olmayan mali satırları birebir aynı.

### 2.2 Sınıflama (mali satırlar; iki TZ AYNI — SINIFLANMADI 0)
| Senaryo kümesi | AYNI | ÖLÇÜLEMEDİ | U | P | K | R | SUSMA | SINIFLANMADI |
|---|---|---|---|---|---|---|---|---|
| elle yazılmış (s.., 76 senaryo) | 1730 | 18 | 7 | 9 | 4 | 0 | 0 | 0 |
| rastgele (4) | 220 | 64 | 8 | 0 | 0 | 0 | 0 | 0 |
| Gider Ödemesi (gp, 1) | 21 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| TOPLAM UTC | 1971 | 82 | 15 | 9 | 4 | 0 | 0 | 0 |
| TOPLAM Europe/Istanbul | 1971 | 82 | 15 | 9 | 4 | 0 | 0 | 0 |

Rapor türüne göre (iki TZ aynı): Gelir Tablosu AYNI 785 / ÖLÇÜLEMEDİ 44 / U 13 / K 1; Bilanço AYNI 1167 / ÖLÇÜLEMEDİ 38 / P 9 / K 3 / U 2; değerleme AYNI 19.

KAPSAM: kâhinin dal A mali raporları (81 senaryo) Gelir Tablosu 77, Bilanço 112, değerleme 7; karşılaştırılan 38 / 63 / 4; karşılaştırılmayan 39 / 49 / 3 raporun HEPSİ devirden sonra
(programda rapor yok; senaryoda 'bekleyen' olay var — program devri uygulamıyor). Kâhinin her kalem / hesap / Kesin Değil / bilgi / tahmin / ürün çıktısı bir satırla karşılaştırıldı
(kapsam denetimi `mali_kapsam` satırı 0).

ÖLÇÜLEMEDİ 82: rastgele-1 / 2 / 3 / 7 (64 = her birinde Bilanço 7 + Gelir Tablosu 9) kalemsiz iade (§1.5; ör. rastgele-1 canlı Bilanço 153: program 15.072,69 TL · kâhin 14.911,96 TL;
621: program 9.005,68 TL · kâhin 9.166,41 TL — devir karşılaştırmasının kapanış DSS / N01 değerleriyle aynı); s87 (18) var olan karşılaştırmanın 519 ÖLÇÜLEMEDİ satırından türev
(519: program 145,00 TL · kâhin 138,00 TL; sürücünün var olan OLC-S87 kuralı).
U 15: s04 / s12 bilgi 'KDV_MAHSUBU_YAPILMAMIS:<ay>' (2; B-e, Ç6-EKRAN); s04 Gelir Tablosu 770 / 780 ve E / FK / H kalemleri (5) ve rastgele 1/2/3/7 Gelir Tablosu 770 / 780 (8) — var olan
karşılaştırmanın 770 / 780 U satırlarından türev (gider yansıtma / stopaj; sürücünün var olan U kuralı).

### 2.3 Var olan karşılaştırmalar DEĞİŞMEDİ (iki TZ)
- fark.json'ların mali OLMAYAN satırları: 81 / 81 senaryoda birebir (yalnız kök 'ozet' sayıları değişti; ozet farkı = eklenen mali satırların sınıf sayısı, 81 / 81 tuttu). Mali dışı sınıflar
  taban = yeni: AYNI 4824, U 219, ÖLÇÜLEMEDİ 164, P 3.
- program.json (gerileme.py + sınıflayıcı): BİREBİR 42; yalnız sıra / süre / Defter Türü ayarı 39; GERÇEK FARK 0. 'Sıra': plan-reader carileri rastgele kimlik sırasıyla okuyor
  (`ORDER BY id`) — liste sırası koşudan koşuya değişir, çoklu küme olarak aynı. 'Defter Türü ayarı': sürücü ilk mali okumadan önce senaryonun Defter Türü'nü programa yazar (Fatura
  Ayarları ucu) → plan meta defterTuru (yok → balance), veriSurumu, Devir Raporu özet satırları ve ayar / denetim kaydı sayısı (+2 / +2) değişir; muhasebe sayıları değişmez.
  BAŞ MİMAR KARARI GEREKİYOR (§6-3).
- D4-YENI-YIL-BILANCO: 34 senaryoda 37 bekleyen Bilanço olayı taban = yeni (değişmedi). Program devri uygulamadığı için bu raporlar okunmuyor; yeni mali karşılaştırma onlara dokunmuyor
  (yukarıdaki KAPSAM: karşılaştırılmayan 49 Bilanço raporu bunlar + arşiv dosyası raporları).

### 2.4 P / K / R listesi (her biri: senaryo, kalem, iki sayı)
PROGRAM BULGUSU (P) — program karar metnindeki Kesin Değil nedenini göstermiyor (tutarlar AYNI; eksik olan neden satırı):
| Kod | Satır | Senaryo / rapor | Program | Kâhin | Karar |
|---|---|---|---|---|---|
| P-1 | bil_kd:ACILIS_OLABILIR_ONAY_BEKLIYOR | s83 bil0 (519: 20,00 TL), s83 bil1 (519: 40,00 TL), s87 bil0 / bil1 (519: 145,00 / 138,00 — ÖLÇÜLEMEDİ), s89 bil (519: 150,00 TL), s90 bil, s98 bil (519: 3,00 TL) — 7 satır | yok | var | S47 = A: "'Açılış Olabilir' listesindeki eski kayıt onaya kadar 519'da; Bilanço 'Kesin Değil — Onay Bekliyor'." |
| P-2 | bil_kd:SINIFLANDIRILMAMIS_TAHSILAT | s11 bil (III.C 336.90: 300,00 TL iki yanda) | yok | var | KG-3 'Kayıt tahsilatı B': "Gelir DEĞİL: 336.90 'Sınıflandırılmamış Tahsilatlar' (pasif) + Kesin Değil" |
| P-3 | bil_kd:KDV_MAHSUBU_GUNCEL_DEGIL | s43 bil2 (360: 140,00 TL, 391: 20,00 TL iki yanda) | yok | var | EK-1 M8 (S4): "… 'KDV Mahsubu Güncel Değil (fark X TL)' uyarısı + Kesin Değil" — B-e kapsamı mı: §6-2 |

KÂHİN BAKIMINA GİRDİ (K) — program karar metnine uygun, kâhin göstermiyor:
| Kod | Satır | Senaryo / rapor | Program | Kâhin | Dayanak |
|---|---|---|---|---|---|
| K-1 | bil_bilgi:kural-farki-duzeltildi | s30 bil, s49 bil | var ('Kural Farkı Düzeltildi (Fiş …)') | yok | BM 21.11 09:49 ORTA-2: "… KALAN 0 ise … neden düşer, yerine bilgi satırı 'Kural Farkı Düzeltildi (Fiş <numara>)'" |
| K-2 | bil_kd:KURAL_DEGISIKLIGI_FARKI | s30 bil0331 (fiş 01.04.2026; t = 31.03.2026) | var (ham: '2026 · 500: 1.500,00 TL', '519: −2.000,00 TL', '602: 700,00 TL', '770: −200,00 TL') | yok | tasarım §11.2: "Fiş tarihinden ÖNCEKİ t'lerin tabloları AYNEN (t'ye kadar fiş yok → ham fark)" |
| K-3 | gt_kd:KURAL_DEGISIKLIGI_FARKI | s90 gt25 | var ('2025 · 602: 30,00 TL') | yok | kitap §7.4: Kesin Değil nedenleri "… Kural Değişikliği Farkı (Ç3)" Gelir Tablosu ve Bilanço |
R: yok.

## 3. BULGU-1 DÜZELTMESİ — testler, eşdeğerlik, mutantlar

### 3.1 Değişen gözlenebilir davranış (önce → sonra)
Gelir Tablosu (uç: income-statement; ekranı 2.5.2'de Ç6-EKRAN ile) — YALNIZ şu durumda: 2.5.1'de etkin Kural Farkı Düzeltme Fişi varken Dönem Kilidi fişin yılının başından önceye geri
çekilmiş (2.5.1 bunu reddetmiyordu; 2.5.2'de 409) VE okunan dönem fişin tarihini içeriyor. Önce: "Kural Değişikliği Farkı" nedeni YOK (Bilanço aynı t'de gösteriyordu). Sonra: neden
KALAN tutarla — aynı t'deki Bilanço ve Yönetim'in planıyla aynı hesaplar. Örnek (2.5.1'in koduyla üretilmiş veri, fiş 01.07.2026, kilit 31.12.2025'e geri; Gelir Tablosu 01.01–20.10.2026):
| Sınıf | Gelir Tablosu nedeni önce | sonra | Bilanço 20.10.2026 nedeni (önce = sonra) | Yönetim planı (önce = sonra) |
|---|---|---|---|---|
| kasa | yok | '770: 300,00 TL', '770 (770.90): −300,00 TL' | '770: 300,00 TL', '770 (770.90): −300,00 TL' | 770: +300,00 · 770.90: −300,00 |
| pos | yok | '602: −1.000,00 TL', '602 (602.90): 1.000,00 TL' | aynı | 602: −1.000,00 · 602.90: +1.000,00 |
| stok | yok | '600: −400,00', '600 (600.90): 400,00', '610: 100,00', '610 (610.90): −100,00' | aynı | aynı dört satır |
| elle borç-alacak | yok | '770: 700,00 TL', '770 (770.90): −700,00 TL' | aynı | aynı |
Tutarlar (kalemler, ara toplamlar, Dönem Net Kârı) DEĞİŞMEDİ (kasa DNK −450,00 TL, pos 1.000,00 TL önce = sonra). Fişin dönemi dışında (2025, 01.01–30.06.2026, 01.08–20.10.2026) ve
Bilanço'da yanıt 2.5.1 ile AYNEN. İki etkin fiş durumunda (ikinci fiş BULGU-1 durumunda yazılmış, 01.01.2026): t = 20.10.2026 KALAN 0 → neden yok (ham neden de yok → bilgi satırı da yok;
§6-1); t = 30.06.2026 (yalnız ikinci fiş yazılmış) → neden = aynı t'deki Bilanço'nun KALAN'ı (kasa '671: −1.000,00', '681: 1.000,00', '770: −300,00', '770 (770.90): 300,00').

### 3.2 Yeni testler (kalıcı; kırmızı eski kodda — t252-c6on-taban ayrı kopyası /dev/shm/c6on-x/eski)
| Test | Yeni kod UTC | Yeni kod Europe/Istanbul | Eski kod UTC | Eski kod Europe/Istanbul | Kırmızı nedeni (iletiden okundu) |
|---|---|---|---|---|---|
| test/c6on-bulgu1.test.mjs | 13 / 13 | 13 / 13 | 5 / 13 (8 kırmızı) | 5 / 13 (8 kırmızı) | dört sınıfta "gt26: fişi içeren Gelir Tablosu'nda Kural Değişikliği Farkı nedeni yok (BULGU-1)" + iki fiş testinde t = 30.06 nedeni yok |
| test/c6on-surum-sinif.test.mjs | 5 / 5 | 5 / 5 | 1 / 5 (4 kırmızı) | 1 / 5 | "<sınıf> bulgu-1:gt26: güncel kod 2.5.1'den farklı olmalı (KALAN nedeni) — 2.5.1 ile AYNI (BULGU-1 düzelmemiş)" (satış faturası BULGU-1 hücreleri 2.5.1 ile AYNI ölçüldü — orada KALAN yok) |
Eski kodda geçen 5 / 13: dört KOMŞU ölçümü (kilit kaldırılmış + etkin fiş — bugünkü yanıt 2.5.1 ile AYNEN, tasarım gereği) ve 409 testi (taban zaten 409 veriyor — S-KLDK-1).
Kanıt: docs/kanit/2026-12-03/c6on-bulgu1-yeni2-*, c6on-bulgu1-taban-eski-kod-*, c6on-surum-sinif-yeni2-*, c6on-surum-sinif-taban-eski-kod-*.

### 3.3 Eski sürüm sınıf tablosu (v2.5.1 ↔ güncel; 2.5.1'in koduyla üretilmiş veri; iki TZ aynı)
| Sınıf | kilitsiz (7 okuma) | fişsiz (7) | fiş — içinde / dışında (7) | BULGU-1 (7) |
|---|---|---|---|---|
| kasa | AYNI | AYNI | AYNI | gt26, gt26b FARK (yalnız neden); gt25, gt26a, bs1231, bs0630, bsNow AYNI |
| pos | AYNI | AYNI | AYNI | aynı |
| stok | AYNI | AYNI | AYNI | aynı |
| elle borç-alacak | AYNI | AYNI | AYNI | aynı |
| satış faturası | AYNI | AYNI | AYNI | 7 okumanın hepsi AYNI |

### 3.4 Eşdeğerlik (taban ↔ yeni, aynı veri, bayt bayt; 13 c6h-v249 sınıfı × 6 durum × 9 okuma)
UTC: 513 hücre, AYNI 501, FARK 12 — hepsi yalnız neden alanında ve hepsi beklenen yerde: dört sınıfın BULGU-1 gt26 / gt26b (8) ve iki fiş gt26a (4; ikinci fiş 01.01.2026 tarihli,
dönemin içinde). Kurulamayan 21 durum: fiş yazılacak kural farkı olmayan sınıflar (boş, alış faturası, vergi), Açılış Olabilir onayı bekleyen sınıf (açılış — 2.5.1 fişi reddediyor) ve
ikinci fişte düzeltilecek fark kalmayan sınıflar — bunların kilitsiz / fişsiz durumları karşılaştırıldı. Europe/Istanbul: AYNI — 513 hücre, AYNI 501, FARK 12; FARK listesi ve kurulamayan 21 durum UTC ile birebir (sonuç dosyaları karşılaştırıldı).
Kanıt: docs/kanit/2026-12-03/c6on-esdeger-UTC*, c6on-esdeger-Istanbul*.

### 3.5 Mutantlar (hiçbiri commit edilmedi)
| Mutant | Değişiklik | Sonuç |
|---|---|---|
| M1 düzeltme | koşul devre dışı (eski davranış) | YAKALANDI — 8 kırmızı (BULGU-1 nedeni yok) |
| M2 düzeltme | KALAN yerine ham fark (yazılmış fişler düşülmez) | YAKALANDI — 8 kırmızı ("neden KALAN tutarla", "KALAN 0 → neden yok") |
| M3 düzeltme | dönem içi süzgeç kaldırıldı (fiş dönem dışındayken de KALAN) | YAKALANDI — 4 kırmızı ("gt26c: fişin dönemi dışı — 2.5.1 ile AYNEN"); ilk sürümde YAŞIYORDU → teste 01.08–20.10.2026 okuması eklendi (004dd2dbe) |
| S1 sürücü | Brüt Satış Kârı ← Net Satışlar | YAKALANDI — 4 SINIFLANMADI (s05, s16, s22, s36) |
| S2 sürücü | Bilanço kalem işareti ters | YAKALANDI — 243 SINIFLANMADI |
| S3 sürücü | Kesin Değil / bilgi satırları üretilmez | YAKALANDI — kapsam denetimi 88 SINIFLANMADI |
| S4 sürücü | tahmini SMM satırı üretilmez | YAKALANDI — kapsam denetimi 38 SINIFLANMADI |
| S5 sürücü | ters bakiye kaynak eşlemesi kaldırılır | YAKALANDI — 60 SINIFLANMADI + 2 P |
| S6 sürücü | değerleme miktarı okunmaz | YAKALANDI — 4 SINIFLANMADI |
Kontrol: değişmemiş sürücüyle aynı yeniden karşılaştırma → 0 satır değişti. Kanıt: c6on-mutant-duzeltme-*, c6on-mutant-surucu-*.

### 3.6 409 reddi (yeni kod = taban; S-KLDK-1 = A — BULGU-1 durumu 2.5.2'de YENİDEN OLUŞAMAZ, yalnız 2.5.1'den gelen veride)
kasa (2.5.1 verisi: kilit 30.06.2026, Fiş 2026-000001 01.07.2026), PUT /api/admin/period-lock {lockedUntil: "2025-12-31", force: true} → 409, kilit veri tabanında 30.06.2026 kalır:
- code: `rule-diff-correction-active`; ileti.baslik: "Önce Düzeltme Fişini Ters Kaydedin"
- error (AYNEN): "Fiş 2026-000001 (01.07.2026, 6.300,00 TL) numaralı Kural Farkı Düzeltme Fişi kilitli dönemin (30.06.2026 ve öncesi) Kural Değişikliği Farkını düzeltiyor. Kilit 31.12.2025
  gününe alınırsa fişin düzelttiği dönem yeniden donar ve aynı fark ikinci bir fişle yeniden düzeltilebilir; fark iki kez sayılır, defter tutmaz. Fiş yerinde kalırken kilit şimdiki
  gününden (30.06.2026) daha geriye alınamaz. Yapılacaklar: (1) Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2026-000001 için Ters Kaydet'i
  seçin (ters kayıt fişin kendi tarihiyle yazılır: 01.07.2026). (2) Sonra Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 31.12.2025 yazıp Kilitle'yi seçin; o dönemde fark hâlâ
  varsa program yeni düzeltme fişini önerir. Gidilecek yer: Yönetim › Sistem › Kural Farkı Düzeltme Fişi."
- `{lockedUntil: ""}` (kilidi kaldır) → aynı kod, "Kilit kaldırılırsa …", (2) "Sonra Dönem Kilidi'nde Kilidi Kaldır'ı seçin; kilit yeniden konduğunda …". pos / stok / elle borç-alacak aynı
  (tutar 1.000,00 / 500,00 / 1.500,00 TL). Ölçüm: c6on-bulgu1.test.mjs son testi (iki TZ yeşil) ve /dev/shm/c6on-x/bulgu1-taban-UTC.json (taban).

## 4. TARAMA — komşular (ders 10; `git grep` ile, tahminle değil)
| Yol | Nasıl bulundu | Sonuç |
|---|---|---|
| `incomeStatementOf` çağıranlar | `git grep incomeStatementOf -- server` | routes/financial-statements.mjs (uç) ve financial-statements-worker.mjs (aynı işlev, iş parçacığı) — ikisi de düzeltilen yol; uç testleri BULGU-1 / sınıf tablosu / eşdeğerlikte |
| Devir modülü | `git grep -n "incomeStatement\b\|incomeStatementOf\|ruleDiffRemainder\|postedCorrectionsAt" -- server/lib/devir` | plan.mjs SAF `incomeStatement` / `balanceSheet` işlevlerini çağırır (kapanış fişleri, satır 130 / 158), `incomeStatementOf`'u ÇAĞIRMAZ; düzeltme saf işleve dokunmuyor → devir etkilenmez. NOT: 2.5.1 BM 27.11 19:58 (3) "devir modülü Gelir Tablosu modülünü çağırmıyor" cümlesi kelimesi kelimesine doğru değil — saf hesap işlevini çağırıyor (uç / KALAN yolunu değil); sonuç aynı |
| plan-reader.mjs | aynı tarama | yalnız `closingDayOf` |
| Mali tablo testleri (c6h-*, 12) | `git grep -l` income-statement / balance-sheet / rule-diff-correction … | 98 testin 97'si iki TZ yeşil; KIRMIZI 1: c6h-tek-okuma "kasa: fişten sonra kilit 31.12.2025'e geri çekilir — yeni = tur 4" (§6-4) |
| Kural farkı / donmuş defter / kilit / açılış testleri (31; liste c6on-komsu-B-liste.txt, c6on-komsu-C-liste.txt) | aynı tarama + period-lock / frozenSums / lockedUntil süzgeci (kilit*, kural-farki*, donmus-defter*) | B 150 / 150, C 226 / 226 — iki TZ yeşil |
| Kâhin ↔ program | `npm run test:kahin-defter` | iki TZ 187 / 187 (0 fark, 0 yakalanmayan mutasyon) |
| Muhasebe sürücüsü (81 senaryo; devir senaryoları dahil) | §2 | var olan satırlar 81 / 81 birebir; devir karşılaştırması (kapanış / açılış satırları) bu satırların içinde → sürücü bakımı 7 / SE2 satırları değişmedi (özet sayıları yalnız eklenen mali satırlar kadar arttı) |

## 5. HIZ (temiz-100k, kendi kopyası; flock -x; her ölçümden hemen önce 1 dk yük ≤ 2; ABBA; n = 5 + ısınma; TZ UTC)
Durumlar 2.5.1'in GERÇEK koduyla kuruldu (docs/kanit/2026-12-03/c6on-betik/hiz-hazirla.mjs; v2.5.1 bootVersion): kilit eski sürüm benzetimiyle 30.06.2026 (Ç6-HESAP tur 4 / 5 ölçümünün
yolu; 2.5.1'in kendi ucuyla konan kilit güncel kuralla donuyor, fark çıkmıyor — 'rule-diff-nothing'), Fiş 2026-000001 (01.07.2026, 14 satır; 2.5.1 ucu, 200), BULGU-1: kilit 31.12.2025'e geri
(2.5.1 ucu, 200). Tur 5–6 için durumlar devam ajanınca YENİDEN kuruldu: aynı çıktı (Fiş 2026-000001, 14 satır, 200 / 200; hiz-hazirla-d.txt). Okumalar: Bilanço 08.10.2026; Gelir Tablosu
01.01–08.10.2026 ('yıl'), 01.07–08.10.2026 ('ikinci yarı', fiş dönemin içinde), 01.01–30.06.2026 ('ilk yarı', fiş dönemin dışında). Taban 04cd95816 (ayrı kopya), yeni = Ç6-ÖN ürün kodu
(tur 1–4: ilk ajanın ağacı, 1d89e70b6 ile aynı ürün kodu; tur 5–6: 717c331b0 — ürün kodu aynı, aradaki commit'ler yalnız belge / kanıt).

TUR ve GEÇERLİLİK (hiz_ozet2.py: kayıt 'çıkış 0' ile kapanmalı; kabuğun VE ölçüm betiğinin başta okuduğu 1 dk yük ≤ 2):
| Tur | Sıra | Saat (UTC) | Kilitsiz | Fiş | BULGU-1 | Commit |
|---|---|---|---|---|---|---|
| 1 | taban → yeni | 03.12 21:55–22:06 | GEÇERLİ | GEÇERLİ | GEÇERLİ | 0c2af3153 |
| 2 | yeni → taban | 22:33–22:35 (kilitsiz); fiş + BULGU-1 23:47–23:55 (ilk denemenin taban · fiş kaydı 22:37 YARIM — 30 dk sınırı) | GEÇERLİ | GEÇERLİ | GEÇERLİ | 1d89e70b6 (kilitsiz), 7b086a4bc (kalanı; kesintiden önce commit'siz kalmıştı) |
| 3 | taban → yeni | 23:54–00:04 | GEÇERLİ | GEÇERLİ | GEÇERSİZ (taban: betiğin başta okuduğu yük 2,14) | 7b086a4bc |
| 4 | yeni → taban | 04.12 00:04–00:11 | GEÇERLİ | GEÇERLİ | YARIM (yeni kaydı 'çıkış' satırsız, 'ilk yarı' yazılmamış; taban başlamadı — kesinti ~00:13) | 7b086a4bc |
| 5 | taban → yeni | 00:47–00:50 | — | — | GEÇERLİ | 2db656c10 |
| 6 | yeni → taban | 00:50–00:54 | — | — | GEÇERLİ | 2db656c10 |
Özel kilit (tur 5–6): istek 00:30:12, alındı 00:47:28 — bekleme 17 dk 16 sn (başka ajanın paylaşılan kilitli test parçası; bekleme ölçümün 30 dk sınırından AYRI: `flock -x -w 7200` dışta, her tur
`timeout -k 5 1800` içte). Her ölçümün yükü günlükte (başta / sonda); geçerli ölçümlerin başta 1 dk yükü 0,95–1,90.

SONUÇ (ortanca ms, taban / yeni; oran = yeni / taban, yalnız iki yanı GEÇERLİ turlar; 'özet' = yanıtın sha256'sı):
| Durum | Okuma | geçerli tur | taban (en az – en çok ortanca) | yeni | oran ortancası | oran aralığı | yanıt taban = yeni | Hüküm |
|---|---|---|---|---|---|---|---|---|
| (i) kilitsiz | Bilanço | 4 | 3775–4219 | 3766–4252 | 0,997 | 0,982–1,038 | EVET | kötüleşme yok |
| (i) kilitsiz | GT yıl | 4 | 2510–2635 | 2509–2821 | 1,017 | 1,000–1,071 | EVET | kötüleşme yok (kod yolu değişmedi — kapsam yok → eski dal) |
| (i) kilitsiz | GT ikinci yarı | 4 | 2440–2606 | 2466–2766 | 1,024 | 1,001–1,062 | EVET | kötüleşme yok (aynı) |
| (ii) fiş dönem içinde | Bilanço | 4 | 4520–4989 | 4587–4929 | 1,000 | 0,982–1,018 | EVET | KÖTÜLEŞMEDİ |
| (ii) fiş dönem içinde | GT yıl | 4 | 3122–3424 | 3201–3357 | 1,017 | 0,950–1,028 | EVET | KÖTÜLEŞMEDİ (BİLİNEN SINIR ×1,12–1,20 aynen) |
| (ii) fiş dönem içinde | GT ikinci yarı | 4 | 3146–3529 | 3194–3414 | 0,996 | 0,967–1,015 | EVET | KÖTÜLEŞMEDİ |
| (ii) fiş dönem dışında | GT ilk yarı | 4 | 2508–2750 | 2558–2687 | 0,995 | 0,965–1,020 | EVET | kötüleşme yok |
| (iii) BULGU-1 | Bilanço | 4 | 4206–5060 | 4305–4877 | 0,977 | 0,938–1,023 | EVET | kötüleşme yok |
| (iii) BULGU-1 | **GT yıl (fiş içinde)** | 4 | 2350–2768 | 3140–3850 | **1,364** | **1,219–1,483** | EVET | **KÖTÜLEŞTİ** (+0,6–1,1 sn) |
| (iii) BULGU-1 | **GT ikinci yarı (fiş içinde)** | 4 | 2152–2743 | 3171–3828 | **1,421** | **1,335–1,517** | EVET | **KÖTÜLEŞTİ** (+0,8–1,1 sn) |
| (iii) BULGU-1 | GT ilk yarı (fiş dışında) | 4 | 2217–2803 | 2138–2776 | 0,999 | 0,923–1,114 | EVET | kötüleşme yok |
Olay döngüsü en çok: (iii) GT yeni 10–15 ms (taban 9–15 ms) — istek boyunca döngü tıkanmıyor. Tam tablo: docs/kanit/2026-12-03/c6on-hiz/hiz-ozet-tur1-6.md.

HÜKÜM — KÖTÜLEŞEN YOL VAR → DURDUM (görev metni: "kötüleşen yol varsa DUR ve raporla"; ürün koduna dokunmadım):
- (iii) BULGU-1 durumunda (yalnız 2.5.1'den gelen veride oluşabilir: etkin fiş + kilit fişin yılının başından önce) fişi içeren Gelir Tablosu ×1,22–1,52 yavaş (100 bin veride ~2,4 sn → ~3,2–3,8 sn).
  Neden: düzeltilen dal bu durumda güncel türetmeyi (`ledger.build`), karma yevmiyeyi ve kapsamın tamamının donmuş toplamını (`frozenSums("" → kapsam)`) okuyup KALAN'ı hesaplıyor (tasarım
  notunda öngörülen 'seyrek durumun maliyeti'). Mutlak süre (ii)'nin BİLİNEN SINIR bandıyla aynı mertebede (fiş durumunda GT yıl yeni 3,2–3,4 sn; BULGU-1'de 3,1–3,9 sn).
- AMA bu 100 bin veride yanıt taban ile BAYT BAYT AYNI (özet e40dbde9…, 2a286a0b… iki yanda): KALAN hesabı `exact: false` dönüyor (alt defter farkı; ÇIKARIM: aynı t'deki Bilanço 'Kural Değişikliği Farkı'nı KALAN
  biçiminde değil, yıl satırlı HAM biçimde yazıyor — `exact: true` olsaydı KALAN satırları ya da 'Kural Farkı Düzeltildi' bilgi satırı çıkardı; ham ayrıntıda alt defter hesapları 102 / 108 var —; Bilanço 'Kural Değişikliği Farkı'nı HAM farkla, yıl satırlarıyla yazıyor: "2022 · 102 (102.00): −605.352,80 TL" …; hiz-neden-yeni.txt) ve `ruleFacts` ham farkı yazıyor — Gelir
  Tablosu'nun bu dönemde donmuş kısmı yok → ham fark BOŞ → neden YOK. Yani bu veride ek süre kullanıcıya görünür bir şey kazandırmıyor ve BULGU-1'in görünen belirtisi (Gelir Tablosu'nda neden
  yok, Bilanço'da var) alt defter farkı alt durumunda SÜRÜYOR. Karar §6-5.
- (i) ve (ii) KÖTÜLEŞMEDİ (dört geçerli turun hepsinde oran ≤ 1,071; (ii)'nin BİLİNEN SINIR'ı aynen).
- Kural sapması (açıkça): tur 5–6'nın DURUM HAZIRLAMASI (ölçüm değil) 1 dk yük 5,57 ve `free -g` boş 1 GB iken başlatıldı (ortak kural: yük > 4'te tek seferlik bekle, boş < 2 GB'ta 100 bin
  kopyası açma) — hazırlama 00:2x'te ~30 sn sürdü, çıkış 0; ölçümler ayrı ve yük ≤ 2'de. Başka ajanın koşusunu etkilemiş olabilir; ölçüm sonuçlarını etkilemez.


## 6. BAŞ MİMAR KARARI GEREKİYOR
1. KALAN = 0 iken ham neden de yoksa bilgi satırı (iki etkin fiş, kilit dönem başından önce; t = 20.10.2026): bugünkü tek işlev (`ruleFacts`) "ham neden yoksa bilgi satırı da yok"
   der (tur 4, test c6h-kural-farki-fis); görev metni "KALAN = 0'da neden düşer + bilgi satırı". SEÇİLEN (a): tek işlev değişmez — neden de bilgi de yok (Bilanço ve öbür Gelir
   Tablosu yolları bayt bayt aynı). (b) istenirse `ruleFacts`'e dokunur: fiş dönemin içindeyse ham neden olmasa da 'Kural Farkı Düzeltildi (Fiş …)' bilgi satırı. Görünüm kararı (para
   kuralı değil). Sayılar: kasa iki fiş, Gelir Tablosu 01.01–20.10.2026 — neden yok, bilgi yok; aynı t'de Bilanço 'Kural Farkı Düzeltildi (Fiş 2026-000002, Fiş 2026-000001)'.
2. P-3 (EK-1 M8 S4 'KDV Mahsubu Güncel Değil' Kesin Değil nedeni): BAŞ MİMAR KARARI 20.11 11:37 (B-e) KDV dönemi besleyen nedenleri Ç6-EKRAN'a bıraktı ("'Biten ay mahsupsuz' uyarısı +
   'Önceki Yıl KDV Mahsubu Yapılmamış' nedeni … Ç6-EKRAN ile KABUL"); S4 nedeni orada ADIYLA geçmiyor. Okuma (i): S4 de aynı KDV dönemi beslemesine bağlı → U (Ç6-EKRAN);
   okuma (ii): ayrı karar (EK-1 M8) → P (bugünkü sınıf). Sürücüde P yazıldı (tahminle U'ya çekilmedi); karar verilince siniflama.json'da tek satır değişir.
3. Sürücünün Defter Türü ayarı yan etkisi: mali okumadan önce senaryonun Defter Türü programa yazılıyor (Fatura Ayarları ucu; kâhinin `bilgi_amacli`'si için şart). Sonradan okunan
   devir planı meta'sı (defterTuru yok → balance), veriSurumu, Devir Raporu özet satırları ve ayar / denetim kaydı sayıları değişiyor (muhasebe sayıları DEĞİŞMİYOR; gerileme 0
   GERÇEK fark). Seçenek: (a) böyle kalsın (sürücü 'Defter Türü ayarı' farkını gerileme aracında ayrı sayar); (b) Defter Türü ayarı senaryonun başında (ilk olaydan önce) yazılsın —
   devir planı da aynı ayarla okunur, kâhinin devir beklentisiyle tutarlılığı ayrıca denetlenmeli. Öneri (a) bu tur; (b) sürücü bakımına.
4. VAR OLAN TEST BEKLENTİSİ — test/c6h-tek-okuma.test.mjs "kasa: fişten sonra kilit 31.12.2025'e geri çekilir (KALAN ≠ 0) — yeni = tur 4": tur 4'ün gövdesini başvuru alıp Gelir
   Tablosu'nu BAYT BAYT karşılaştırıyor; BULGU-1 durumunu (eski, nedensiz davranış) sabitliyor → düzeltmeyle iki TZ KIRMIZI (komşu A 97 / 98; ileti "kasa kilit geri · Gelir Tablosu
   2026-01-01..2026-10-20: yeni = tur 4", fark yalnız kesinDegil'deki "kural-farki" — '770: 300,00 TL', '770 (770.90): −300,00 TL'). Görev metninin "c6h-tek-okuma geri çekilme durumunda
   yalnız Bilanço'ya ve gt25'e bakıyor" cümlesi bu test için doğru değil. Dosya sınırı c6h-*'a yazmaya izin vermediği için UYGULANMADI; önerilen yama
   docs/devir/2.5.2-DEVAM/c6on-oneri-c6h-tek-okuma.patch: BULGU-1 hücresinde (kapsam < dönem yılı başı ve etkin fiş dönemin içinde) karşılaştırma "kural-farki" nedeni dışında bayt
   bayt sürer + kasa testine "Gelir Tablosu'nun nedeni KALAN ile (Bilanço ile aynı)" denetimi. Denendi (ayrı kopya): düzeltilmiş kodda 17 / 17 iki TZ; eski kodda 16 / 17 iki TZ, kırmızı
   "BULGU-1: Gelir Tablosu'nun nedeni KALAN ile (Bilanço ile aynı)". Bu yama birleşmeden dal CI'de KIRMIZI olur (beklenti bilerek değişiyor — ders 28: beklentisi değişen test koşulup
   yeşili görülmeli).
5. HIZ — KÖTÜLEŞEN YOL (§5; devam ajanı DURDU): BULGU-1 durumunda fişi içeren Gelir Tablosu ×1,22–1,52 (100 bin veride ~2,4 → ~3,2–3,8 sn; Bilanço ve fiş dışındaki dönem
   etkilenmiyor; (i) / (ii) kötüleşmedi). Aynı veride yanıt taban ile bayt bayt aynı: KALAN `exact: false` (alt defter farkı) → tasarım §11.2 "neden BUGÜNKÜ gibi ham farkla yazılır" →
   Gelir Tablosu'nun bu dönemde ham farkı boş → neden YOK; aynı t'de Bilanço neden gösteriyor (ham, yıl satırlı). Yani BULGU-1'in görünen belirtisi ALT DEFTER FARKI alt durumunda
   düzeltmeden sonra da sürüyor ve ek süre bu alt durumda görünür bir sonuç üretmiyor. Bu alt durum kalıcı testte YOK (BULGU-1 testinin dört sınıfı `exact: true`; ilk ajanın DOĞRULANMADI
   satırı) — 100 bin veride ölçüm sırasında görüldü (hiz-neden-yeni.txt; 2.5.1'in koduyla kurulmuş veri).
   Seçenekler (görünüm + hız; para / tutar DEĞİŞMİYOR — tablo tutarları iki yolda aynı):
   (a) Böyle kalsın: durum yalnız 2.5.1'den gelen veride oluşur (2.5.2 409 ile reddediyor), mutlak süre (ii)'nin BİLİNEN SINIR bandında (GT yıl: (ii) yeni 3,2–3,4 sn, (iii) yeni
       3,1–3,9 sn) → hız BİLİNEN SINIR'a; alt defter alt durumunda Gelir Tablosu nedensiz → BİLİNEN SINIR.
   (b) Alt defter alt durumunda (`exact: false`, kapsam < dönem yılı başı, fiş dönemin içinde) Gelir Tablosu da neden yazsın: kapsamın tamamının ham farkının 6 / 7 ve 153 satırları
       (Bilanço'nun yazdığı ham satırların tablo hesaplarına düşen kısmı) — süre (a) ile aynı, görünür sonuç var; `ruleFacts` / §11.2 metni değişir (yeni temiz tur + dar kontrol).
   (c) Hız için: alt defter farkının varlığını tam türetmeden önce ucuz bir yoldan (ör. kilidin / Mutabakat Testi'nin saklanan sonucu) bilip `exact: false`'ta okumayı atlamak — tasarım
       ister, DOĞRULANMADI (böyle bir saklanan sonucun varlığı bu turda okunmadı).
   ÖNERİ: (b) + hızda (a) (seyrek, yalnız 2.5.1 verisi, (ii) bandında) — karar ana oturumun / baş mimarın; ürün kodu bu turda DEĞİŞMEDİ.

## 7. KULLANICIYA SORULMALI
S-C6ON-1 — Kilit kaldırılmış + etkin Kural Farkı Düzeltme Fişi (yalnız 2.5.1'den gelen veride oluşabilir; 2.5.2 kilidin kaldırılmasını 409 ile reddediyor). Bugün: Gelir Tablosu ve
Bilanço'da neden YOK (2.5.1 ile aynı); fiş defterde duruyor, Yönetim fiş önermiyor ('rule-diff-no-lock') ama planı fişin tamamını ters gösteriyor. Sayılar (2.5.1'in koduyla üretilmiş veri,
fiş 01.07.2026, sonra kilit kaldırıldı):
| Sınıf | Fişin satırları (defterde) | Gelir Tablosu 01.01–20.10.2026 | Bilanço 20.10.2026 |
|---|---|---|---|
| kasa | 500 B 5.000 · 519 A 5.000 · 671 A 1.000 · 681 B 1.000 · 770 A 300 · 770.90 B 300 | neden yok; DNK −450,00 | neden yok; DNK −450,00 |
| pos | 602 B 1.000 · 602.90 A 1.000 | neden yok; DNK 1.000,00 | neden yok |
| stok | 600 B 400 · 600.90 A 400 · 610 A 100 · 610.90 B 100 | neden yok; DNK 62,76 | neden yok |
| elle borç-alacak | 671 A 800 · 681 B 800 · 770 A 700 · 770.90 B 700 | neden yok; DNK −700,00 | neden yok |
(Fişin satırları tablolara girmiş durumda: ör. kasa'da 500 Sermaye ile 519 arasında 5.000,00 TL yer değiştirmesi, 671 / 681 ±1.000,00 — toplamlar değişmiyor, dağılım fişin düzelttiği
kilitli dönem artık olmadığı için gerekçesiz.)
- Seçenek A: Kilit yokken etkin fiş varsa Gelir Tablosu ve Bilanço'da 'Kural Değişikliği Farkı' nedeni fişin tamamıyla (Yönetim'in kilitsiz planı) gösterilsin + 'Fişi Ters Kaydedin'
  yönlendirmesi. Yaygın programlarda (Logo / Mikro / Netsis) kapanmış dönemin düzeltme fişi dönem açılınca ayrıca işaretlenir — DOĞRULANMADI (belge okunmadı; hafızadan yazılmadı).
- Seçenek B: Böyle kalsın — 2.5.2'de yeni oluşamaz; Yönetim'deki plan yeterli.
- Seçenek C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
- ÖNERİ: A (tutar bozulmuyor ama dağılım gerekçesiz; neden satırı ucuz ve dürüst; tek tanım: Yönetim'in planı). Kod bu turda YAZILMADI (§11.2 kapsamıyor).

## 8. PROGRAM BULGUSU (raporun başına; bu turda düzeltilmedi — dosya sınırı)
- P-1 (S47 = A): Bilanço 'Kesin Değil — Onay Bekliyor' nedeni yok; 7 rapor (s83 ×2, s87 ×2, s89, s90, s98). Örnek s83 bil0: 519 = 20,00 TL iki yanda; kâhin Kesin Değil
  ACILIS_OLABILIR_ONAY_BEKLIYOR, program yok.
- P-2 (KG-3 'Kayıt tahsilatı B'): Bilanço'da 'Sınıflandırılmamış Tahsilat' Kesin Değil nedeni yok; s11: 336.90 = 300,00 TL iki yanda.
- P-3 (EK-1 M8 S4): 'KDV Mahsubu Güncel Değil' Kesin Değil nedeni yok; s43 bil2 (360: 140,00 TL, 391: 20,00 TL iki yanda) — §6-2 kararıyla U'ya dönebilir.
Üçünde de tutarlar AYNI; eksik olan yalnız Kesin Değil nedeni (Ç6-EKRAN'dan önce kapatılması önerilir — ekranda 'Kesin Değil' kutusu bu nedenlerle eksik görünür).

## 9. KÂHİN BAKIMINA GİRDİ
K-1 'Kural Farkı Düzeltildi' bilgi satırı (s30, s49) · K-2 fişten önceki t'de ham Kural Değişikliği Farkı (s30 bil0331) · K-3 Gelir Tablosu'nda Kural Değişikliği Farkı nedeni (s90 gt25).
Kâhine YAZILMADI (ders 40); karar metinleri §2.4'te.

## 10. SONRAKİ SÜRÜME (20.11 kuralı) / DOĞRULANMADI / DENENMEYEN / BİLİNEN SINIRLAR
SONRAKİ SÜRÜME: Defter Türü ayarının senaryo başına alınması (§6-3 b); devir planı carilerin `ORDER BY id` (rastgele kimlik) sırası — sürücüde gürültü (çoklu küme ile karşılaştırıldı),
program davranışı değil; kâhinin `hesaplanmadi` alanının program karşılığı yok (81 senaryoda hep false).
DOĞRULANMADI: yaygın programların kilitsiz düzeltme fişi davranışı (S-C6ON-1); §6-5 (c)'deki 'ucuz yol' (saklanan sonuç) var mı — okunmadı. Alt defter farkı (`exact: false`) + kilit dönem başından önce: kalıcı testte KURULMADI; 100 bin hız verisinde GÖRÜLDÜ (Gelir Tablosu nedensiz, Bilanço ham nedenli; taban = yeni bayt bayt) → §6-5.
DENENMEYEN: Gelir Tablosu ekranı yok (Ç6-EKRAN) — ekran yürüyüşü / ekran görüntüsü YOK; Windows (CI'de görülecek); e2e senaryo-kilit-kural-farki-251 (CI e2e listesinde);
eşdeğerlikte kurulamayan 21 durum (fiş yazılacak fark yok / Açılış Olabilir onayı bekliyor) — kilitsiz / fişsiz durumları karşılaştırıldı.
BİLİNEN SINIRLAR (§6-5 (a) seçilirse ek): BULGU-1 durumunda fişi içeren Gelir Tablosu 100 bin veride ×1,22–1,52 (~3,2–3,8 sn); alt defter farkı alt durumunda Gelir Tablosu nedensiz.
BİLİNEN SINIRLAR: kalemsiz iade (rastgele 1/2/3/7) stok değerine bağlı mali satırlar ÖLÇÜLEMEDİ (devirdeki sınırın aynısı); s87 519 ÖLÇÜLEMEDİ (var olan OLC-S87).

## 11. CI LİSTESİNE EKLENECEK / KILAVUZ
CI: yeni testler `test/**/*.test.mjs` deseniyle `npm test`'e kendiliğinden girer (test/c6on-bulgu1.test.mjs, test/c6on-surum-sinif.test.mjs). İkisi v2.5.1 etiketini ister; etiket yoksa
komşu eski sürüm testleri (c7b-eski-surum-sinif-250, kilit4b1) gibi ATLANIR (tasarım notu NB-6'daki "atlanmaz" cümlesi kodla uyuşmuyor — kod komşularla aynı `skip` düzeninde);
Doğrulama Kapısı atlananı kabul etmediği için CI'de etiket bulunmalı (komşular bugün yeşil koştuğuna göre bulunuyor — CI'de görülecek). Muhasebe sürücüsü CI'de KOŞMUYOR
(ci.yml: "karşılaştırma test/bagimsiz/muhasebe-surucu/ (sürücü) — Ç / D işleri yazıldıkça ayrı adım olarak eklenir"); eklenirse yeni mali P (9) / K (4) satırları başarısız sayılır →
P'ler program düzeltmesine, K'lar kâhin bakımına bağlanana kadar ana oturumun kararı.
KILAVUZ (öneri, Ç6-EKRAN ile): "Kilitli dönemin farkı Kural Farkı Düzeltme Fişi ile düzeltildiyse Gelir Tablosu ve Bilanço 'Kesin Değil' kutusunda fişle kapanmamış kısmı gösterir;
fark tamamen kapandıysa kutu yerine 'Kural Farkı Düzeltildi' satırı görünür."

## 12. COMMIT LİSTESİ / DAL UCU / ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
Taban t252-c6on-taban = 04cd95816. İlk ajan (03.12 19:45 – 04.12 00:13 UTC): 93eaba7cb, 487c48160, 22e00a4da, ef0d73203, 692c9dd48, 43265b481, 424bf2b2f, 004dd2dbe, b8c4064fa, e2435c48c,
9baf4f28b, 814e87289, d6ed07134, 87cccdfbb, fc04ac83a, 1c5f6e625, f386a137a, f8679c0ee, e414ada8f, 0c2af3153, 1d89e70b6. Devam ajanı (04.12): f77a4270c (KESİNTİDEN SONRA tablosu), 7b086a4bc
(kesintiden önceki commit'siz hız günlükleri — tur 2 kalanı, tur 3, tur 4), 717c331b0 (SÜREN KOŞU), 2db656c10 (hız tur 5 + 6, tur 1–6 özeti), 2dd41b991 (§5, §6-5, §10) ve bu rapor commit'i.
Ürün kodu ilk ajanın 692c9dd48'inden beri DEĞİŞMEDİ (devam ajanı ürün koduna dokunmadı → biten koşuların hiçbiri yinelenmedi).
Yedek dalı: claude/ajan-252-c6on (ucu raporun son satırında / ls-remote ile).
KOMUTLAR (kök = bu dal; `bash scratchpad/yuk-kilit.sh` sarıcısıyla; HUKUK_LICENSE_URL=http://127.0.0.1:9; iki TZ: TZ=UTC ve TZ=Europe/Istanbul):
- `node --test test/c6on-bulgu1.test.mjs` (beklenen 13 / 13; tabanda 5 / 13, ileti "gt26: fişi içeren Gelir Tablosu'nda Kural Değişikliği Farkı nedeni yok (BULGU-1)")
- `node --test test/c6on-surum-sinif.test.mjs` (5 / 5; tabanda 1 / 5) — v2.5.1 etiketi gerekir
- `npm run test:kahin-defter` (187 / 187)
- komşular: docs/kanit/2026-12-03/c6on-komsu-{A,B,C}-liste.txt (A 97 / 98 — kırmızı c6h-tek-okuma, §6-4; B 150 / 150; C 226 / 226)
- muhasebe sürücüsü: docs/kanit/2026-12-03/c6on-betik/surucu.sh <kök> <etiket> <TZ> <çıktı> (81 senaryo, senaryolar81.txt; beklenen 7737 / 8004, 17 başarısız = tabanın 4'ü + P 9 + K 4, SINIFLANMADI 0)
- eşdeğerlik: c6on-betik/esdeger.mjs <yeni kök> <taban kökü> <çıktı.json> (513 hücre, AYNI 501, FARK 12)
- HIZ: durum hazırlama `node docs/kanit/2026-12-03/c6on-betik/hiz-hazirla.mjs <kök> scratchpad/ana-kabul/temiz-100k /dev/shm/<ad>/hazir`; ölçüm `flock -x -w 7200 scratchpad/olcum.lock
  timeout -k 5 1800 bash c6on-betik/hiz2.sh <tur> <çıktı> 5 bulgu1` (hiz2.sh içindeki YENI / TABAN / P yolları uyarlanır); özet `python3 -I c6on-betik/hiz_ozet2.py <günlük klasörü>`.
