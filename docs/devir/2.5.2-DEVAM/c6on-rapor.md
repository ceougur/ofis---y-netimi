# Ç6-ÖN — rapor taslağı (2.5.2, iş listesi A madde 18; taban `t252-c6on-taban` = 04cd95816; yedek dalı `claude/ajan-252-c6on`)

SÜREN KOŞU: tabanın muhasebe sürücüsü TZ=Europe/Istanbul (81 senaryo; çıktı /dev/shm/c6on-x/cikti/taban-Istanbul — yeniden üretilebilir; kesilirse yalnız bu koşu yeniden).
Biten: taban sürücü TZ=UTC (kanit c6on-taban-UTC: çıkış 1; 5751/5923 geçti, 4 başarısız — rastgele-7 ×3 ve s14 P, tabanın bilinen P'leri; SINIFLANMADI 0).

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
| kesin_degil kodları | `kesinDegil[].kod` (eşleme 1.4) | `gt_kd:<kâhin kodu>` / programda fazla: `gt_kd_program:<kod>` | kod düzeyi; ayrıntı (ör. kapanmamış yıllar) iki yanda varsa ayrıca |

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
| detay[kalem]{"120\|C1", "153 (Tahmini Değerleme)", "570.2025", "Dönem Net Kârı (Hesaplanmış)", "Geçmiş Yıllar — Kapanmamış (Hesaplanmış)"} | kalemin `hesaplar[]`: (kalem, ana hesap) toplamı; hesaplanmış satırlar: V.F `hesap ""` → "DNK", V.GY → "GY" | `bil_hesap:<kalem>\|<ana>` | cari ayrıntısı programda YOK (yalnız `cariSayisi`) → (kalem, ana hesap) düzeyinde karşılaştırılır; cari düzeyi sürücünün var olan `cari` satırlarında |
| kesin_degil | `kesinDegil[].kod` (1.4) | `bil_kd:<kâhin kodu>` / `bil_kd_program:<kod>` | |
| bilgi (KDV_MAHSUBU_YAPILMAMIS:<ay>) | `bilgi[].kod` (programda yalnız `kural-farki-duzeltildi`) | `bil_bilgi:<kod>` / `bil_bilgi_program:<kod>` | 1.4 |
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
| SINIFLANDIRILMAMIS_TAHSILAT (Bil 1 — s11) | — (programda Kesin Değil değil; `siniflandirilmamis` dipnotu) | veriyle bakılır (K / R / U) |
| ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS (Bil 6), KDV_MAHSUBU_GUNCEL_DEGIL (Bil 1), bilgi KDV_MAHSUBU_YAPILMAMIS:<ay> | `onceki-yil-kdv` (kodu var, BESLEYEN YOK) | U — program özelliği yok: Ç6-EKRAN (C6 tasarım §10 B-e, KDV dönemi besleyen) |
| — (kâhinde yok) | `defter-farki`, `eksi-birim-maliyet`, `siniflandirilmamis-hesap` | programda fazla çıkarsa veriyle bakılır |
| — | bilgi `kural-farki-duzeltildi` (Fiş …) | veriyle bakılır (kâhinin bilgi listesinde yok) |

### 1.5 Programda karşılığı OLMAYANLAR / ÖLÇÜLEMEYENLER
- Kâhinin Bilanço `detay` cari ayrıntısı ("120|C1"): programın Bilanço yanıtında cari adı / tutarı yok (yalnız `cariSayisi`) → (kalem, ana hesap) toplamı karşılaştırılır; cari düzeyi
  sürücünün var olan `cari` satırları (Cari Mizanı) zaten karşılaştırıyor. Program özelliği yok — Ç6-EKRAN (cari kırılımı ekranda).
- Devir sonrası raporlar (arşiv / yeni yıl dosyası; `onceki_yil_dagitilmamis`, V.D / V.E kapanmış yıllar): program devri uygulamıyor → bu raporlar okunmuyor (sürücüde 'bekleyen',
  kimlik D4-YENI-YIL-BILANCO / D4-ARSIV) — yeni karşılaştırma bunları DEĞİŞTİRMEZ.
- `hesaplanmadi`: programda karşılık yok; kâhinde hep false → true görülürse ÖLÇÜLEMEDİ.
- Kâhin raporu ara adımda susuyorsa (sürücünün var olan 'ara susma' kuralı) yeni satırlar da SUSMA.
