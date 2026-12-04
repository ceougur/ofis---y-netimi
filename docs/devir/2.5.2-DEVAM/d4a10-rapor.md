# D4a TUR 10 — rapor

Taban: `t252-d4a10-taban` = e8d6fbd84 (D4a TUR 9'un ürün kodunun son hâli). Dal (yedek): `claude/ajan-252-d4a10`. Tasarım notu: `docs/devir/2.5.2-DEVAM/d4a10-tasarim.md`.
Kanıt: `docs/kanit/2026-12-04/d4a10-*`. Bütün koşular `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `TMPDIR=/dev/shm/d4a10-tmp`, yük kilidi (`yuk-kilit.sh`) ile.

SÜREN KOŞU: YOK (bütün koşular bitti, 04.12 10:55 UTC).

## 0. ÖZET
| iş | sonuç |
|---|---|
| 0 yeniden üretim + tasarım | 7a tabanda AYNEN kırmızı; DK B1 / B2 / B7 tabanda iki TZ'de yeniden üretildi (`d4a10-is0/`); tasarım notu commit'li |
| 1 S-SUR7-2 = A defter yarısı + 7a [YÜKSEK] | YAPILDI; kuru + takaslı devir 'done', devirli = devirsiz, Tahsilat Ocak 2027'de 4.000, olağan durum değişmedi, araya borç senaryosu yeşil; iki TZ; tabanda beklenen nedenle kırmızı. `routes/accounts.mjs`'e dokunmak gerekti → §12 BAŞ MİMAR KARARI GEREKİYOR |
| 2 DK B1 kapı [YÜKSEK] | YAPILDI; e6'nın dört yazımı süzgeçli (sayaç 'temiz'); tabanda 'evrak bazında eski sapma'; 100 bin süre §9 |
| 3 Cari Mizanı Devir sütunu | YAPILDI; 2027'de Devir net, Dönem Borç / Alacak 0; Cari Mizanı ↔ Hesap Mizanı aynı netlik; PDF / Excel 200; devirsiz 100 bin bayt bayt §9 |
| 4 S-D4A8-2 = B | YAPILDI; yalnız devredilen yılın ayları durdurur, önceki yıllar 'Önceki Yıl KDV Mahsubu Yapılmamış' uyarısı; 191 / 391 / 190 / 360 devirli = devirsiz; (C) düğmesi YOK |
| 5 v2.5.1 zinciri | YAPILDI; v2.5.1'in gerçek koduyla iki şirket × 24 ay; göç 54 → 63; her şirkette kuru + takaslı devir done; öbür şirket değişmedi; devirli = devirsiz iki TZ (yalnız S-D4A8-2 = B'nin BİLİNEN FARKI) |
| 6 DK B2 + B2 eki | YAPILMADI → TUR 11 (§12 BM gerekçesi: B2 eki belirsiz) |
| 7 DK B7 devir yanı | YAPILMADI → TUR 11 (zaman; tabandaki cümleler §8'de AYNEN) |
| 8 D1 + D2 | YAPILMADI → TUR 11 |
| 9 kâhin | cari 29.333 / 29.333, defter 187 / 187 (iki TZ); sürücü FARKLAR 180 → 170, kapanan 10 fark 7a, yeni fark YOK (§10) |
| 10 hız | §9 |
| 11 mutasyon | 10 mutant × iki TZ = 20 / 20 YAKALANDI (§11) |
| 12 tam test | 7.045 testten 7.042 geçti; 3 kırmızının ikisi İş 4'ün kaynak tarayıcıları (test uyarlandı, dar koşu iki TZ yeşil), biri TABAN kırmızısı (TUR 9'un 7ec22826a'sıyla birleşimde kapanır) (§13) |

## 1. ÖNCE → SONRA DAVRANIŞLAR
| konu | önce (taban) | sonra |
|---|---|---|
| Excel / Sheets'ten yüklenen kartın 'Excel'de ödenmiş' kısmı — Cari Ekstre, tarihli bakiye, Cari Mizanı, Vade Takip | yükleme gününde (örnek 03.12.2026) | kartın Kayıt Tarihi'nde (15.06.2026); 30.11 bakiyesi 12.000 → 8.000 |
| aynı tutar — Cari Bazında Tahsilat, Taksit Tahsilatları, Cari ekranının Tahsilat'ı | yükleme gününde | AYNI (yükleme gününde; S-SUR7-2 = A) |
| K'den SONRA yüklenmiş, Kayıt Tarihi ≤K, ödenmiş kısmı olan Excel kartı varken devir (7a) | kuru koşu "Devir Denetimi Tutmadı" ile DURUR | 'done'; arşivde K bakiyesi (T − P), yeni yılda açılış satırı Tahsilat okumaları için iz (para toplamına girmez) |
| Vade Takip — Kayıt Tarihi ile yükleme günü arasında başka borcu olan cari | 30.11 bakiyesi 13.000 (ödenmiş kısım yükleme gününde) | 9.000; kartın ödenmişi kartın taksitlerini kapatır, araya giren borç açık |
| devirli dosyada devir evrakına dokunan yazım (vade / tahsil / ciro / karşılıksız) | 'evrak bazında eski sapma' → tam doğrulama | süzgeçli yol ('temiz'); devirsiz dosyada AYNEN |
| 2027 Cari Mizanı (01.01–31.12) | Devir 0, Borç 6.000, Alacak 3.500 (devir satırları dönem içinde) | Devir 2.500, Borç 0, Alacak 0 (cari başına net) |
| devirden önce KDV mahsubu yapılmamış ÖNCEKİ yıl ayı (ör. Kasım 2025) | devri DURDURUR (`kdv-mahsup-yapilmamis`) | UYARIR (`onceki-yil-kdv-mahsubu`); devir sürer |
| devirsiz dosya — öbür bütün okumalar | — | AYNI (bu turun testleri + v2.5.1 zinciri; 100 bin bayt bayt §9) |

## 2. DEĞİŞEN DOSYALAR (ürün)
| dosya | iş | değişiklik |
|---|---|---|
| `server/lib/accounts.mjs` | 1 | accountLedger: yüklenen kartın Excel açılışı Kayıt Tarihi'nde + `collectedOn` (yükleme günü); devir kartında kalan Excel açılışı iz (`izCredit`, tutarsız) |
| `server/routes/report-center.mjs` | 1 | Cari Bazında Tahsilat: gün `collectedOn || date`, tutar `credit` ya da `izCredit` (3 satır; BKT-2 / BKT-3 satırlarına dokunulmadı) |
| `server/lib/devir/plan-reader.mjs` | 1 (7a) | `excelLateSql`; cardsAt ödenmişine K sonrası yüklenmiş Excel açılışı + `excelIzMinor` |
| `server/lib/devir/plan.mjs` | 1 (7a) | kart satırına `excelIzMinor` |
| `server/lib/devir/apply.mjs` | 1 (7a) | arşiv budaması bu satırı tutar; devir kart açılışı = ödenen − iz; tablo sayısı değişmezleri bu satırı bilir |
| `server/routes/accounts.mjs` | 1 (7a) | Cari Listesi bakiyesi devir kartındaki izi ikinci kez alacak yazmaz (`devirIz`) — DOSYA SINIRI İş 7'nindi → §12 |
| `server/lib/integrity.mjs` | 2 | chequeDriftOf düzenli ifadesine `devir-cheque` |
| `server/lib/finance-report.mjs` | 3 | trialBalance: `devir-<yıl>-` kimlikli satır `date <= to` ise Devir sütununa |
| `server/lib/devir/preflight.mjs` | 4 | KDV maddesi devredilen yılla sınırlı; `oncekiYilKdvIletisi` (uyarı) |
GÖÇ: YOK — 64 KULLANILMADI (saklı veri biçimi değişmedi; iz satırı mevcut `plan_entries` satırıdır).

Testler (yeni): `test/devir-d4a10-sur7.test.mjs` (13), `test/devir-d4a10-kapi.test.mjs` (3), `test/devir-d4a10-cari-mizani.test.mjs` (5), `test/devir-d4a10-kdv-kapsam.test.mjs` (4);
fikstür `test/fixtures/d4a10-v251/uret.mjs.txt`, `zincir.mjs.txt` (`.txt` — `npm test` kalıbına girmez, kaynak tarayıcılarından geçer).
Mevcut testlerde uyarlama (tam test parça 2'nin iki kırmızısı — İş 4'ün yeni yardımcısı, commit 0b1aeadfb): `test/devir-d3-ileti-tum.test.mjs` olgusuna önceki yılın (2025-11) mahsupsuz ayı eklendi ('kaynakta olup üretilmeyen neden: onceki-yil-kdv-mahsubu'); `test/devir-d3-ileti.test.mjs` izin listesine `oncekiYilKdvIletisi` + gövdesinin `devirIletisi`'nden geçtiği denetimi ('preflight.mjs:429 yardımcıyı atlıyor'). Dar koşu iki TZ: iki dosya yeşil (`d4a10-tam/dar-yeni-d3-*`).

## 3. TARAMA (değişen kodun komşuları — ders 10)
| değişen yer | okuyan yollar (test/ taramasıyla) | nasıl denendi |
|---|---|---|
| accountLedger açılış tarihi + `collectedOn` | Cari Ekstre, tarihli bakiye, Cari Mizanı, Vade Takip, Alacak Yaşlandırma, Cari Bazında Tahsilat, ödeme hatırlatma okumaları (`allLedgers`) | d4a10-sur7 (devirsiz bölüm 5 + araya borç 2); tam test (§13); v2.5.1 zinciri (Excel kartı K öncesi + K sonrası, iki şirket) |
| devrin tarih bölmesi (`excelLateSql`) | devir planı, uygulayıcı, değişmezler, Devri Geri Al / Yenile (dosya kopyası — mantık değişmedi) | d4a10-sur7 7a + olağan; v2.5.1 zinciri; mutant M7 / M10 |
| Cari Listesi `devirIz` | Cari Listesi, Mutabakat 120 alt defter, Cari ekranı | d4a10-sur7 7a (Mutabakat yeşil); mutant M8 |
| kapı düzenli ifadesi | bütün evrak yazımları (kapı süzgeci) | d4a10-kapi (devirli + devirsiz); hız §9; tam test |
| trialBalance Devir sütunu | Cari Mizanı ekran / PDF / Excel, Genel Bakış'ın mizan okumaları | d4a10-cari-mizani; 100 bin devirsiz bayt bayt §9 |
| preflight KDV kapsamı | ön izleme, kuru koşu, takaslı devir, Devir Raporu | d4a10-kdv-kapsam (4); komşu d4a8 / d4a9 KDV testleri (tam test); v2.5.1 zinciri (001: 2025 uyarır, 2026-12 durdurur) |

## 4. KABUL TABLOLARI

### 4.1 7a (İş 1 — BM-D4A9-4 (3)); test `test/devir-d4a10-sur7.test.mjs`, iki TZ
Senaryo: Excel kartı Kayıt Tarihi 15.06.2026, 12.000,00 (3 taksit, ilk vade 15.07.2026), Excel'de ödenmiş 4.000,00, yükleme 03.01.2027 (K'den sonra).
| ölçü | taban | bu tur |
|---|---|---|
| kuru koşu | DURDU: "Devir Denetimi Tutmadı" (120 beklenen 8.000 / bulunan 12.000; 519 aynı) — AYNEN aşağıda | done |
| takaslı devir | — | done |
| devirli = devirsiz (bakiye, Cari Mizanı 2027, ekstre dönem sonu, Vade Takip, üç Tahsilat okuması) | — | AYNI |
| bakiye / Vade Takip | — | 8.000; açık 15.08 ve 15.09 4.000'er |
| Tahsilat raporları | — | Ocak 2027'de (yükleme ayı) 4.000 |
| yeni yıl Mutabakat | — | yeşil (iki dosya) |
| olağan (yükleme 03.12.2026, K'den önce) | done | done, devirli = devirsiz (değişmedi) |
Tabandaki cümle AYNEN (DEVİR NEDEN DURDU): "Devir Denetimi Tutmadı" — "Hazırlanan kopyalarda devrin denetimi tutmadı: Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri (Hesap,
Alt Hesap, Cari), Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı) ve Mutabakat Testi (Yeni Yıl). İlk 3 fark: 120 Alıcılar (Müşteri Carileri) (cari): beklenen borç yönünde
8.000,00 TL, bulunan borç yönünde 12.000,00 TL; 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 8.000,00 TL, bulunan alacak yönünde 12.000,00 TL; 120 Alıcılar (Müşteri
Carileri) (cari): beklenen borç yönünde 12.000,00 TL, bulunan borç yönünde 8.000,00 TL (ve 2 fark daha)." Bu turdan sonra o senaryoda devir durmuyor → cümle kullanıcıya çıkmıyor.
Ara bulgu (yeni kod, ilk koşu — düzeltildi): Cari Listesi izi ikinci kez alacak sayıyordu → kuru koşu "Mutabakat Testi'nde 120 Alıcılar (alt defter ↔ Ana Defter): beklenen borç yönünde
4.000,00 TL, bulunan borç yönünde 8.000,00 TL" ile durdu; `devirIz` (cb0e8daf7).

### 4.2 S-SUR7-2 = A (İş 1 — devirsiz dosya); aynı test, iki TZ
| okuma | taban | bu tur |
|---|---|---|
| Cari Ekstre — ödenmiş satırı | 03.12.2026 | 15.06.2026 |
| tarihli bakiye (30.11.2026) | 12.000,00 | 8.000,00 |
| Cari Mizanı 01.01–30.11 (Borç / Alacak / Bakiye) | 12.000 / 0 / 12.000 | 12.000 / 4.000 / 8.000 |
| Cari Mizanı Aralık (Devir / Alacak) | 12.000 / 4.000 | 8.000 / 0 |
| Vade Takip | açık 15.08, 15.09 4.000'er | AYNI |
| Cari Bazında Tahsilat, Taksit Tahsilatları, Cari ekranının Tahsilat'ı | Aralık 4.000 | AYNI (Aralık 4.000, Haziran yok) |
| araya borç (Kayıt Tarihi ile yükleme günü arasında 1.000 borç) — 30.11 bakiyesi | 13.000 | 9.000; araya giren borç açık |
| Kilitli Kayıt Tarihi | yükleme satırı açmaz | AYNI (komşu `test/devir-d4a9-sur7.test.mjs` tam testte) |

### 4.3 KAPI (İş 2 — DK B1); test `test/devir-d4a10-kapi.test.mjs`, iki TZ
| yazım (devirli dosya) | taban sayaç | bu tur sayaç |
|---|---|---|
| evrak vade | evrak bazında eski sapma | temiz |
| evrak tahsil | evrak bazında eski sapma | temiz |
| evrak ciro | (taban: ilk iki yazım kırmızıyı verdi) | temiz |
| evrak karşılıksız | — | temiz |
| devirsiz dosya, aynı dört yazım | temiz | temiz (AYNEN) |
Mutabakat yeşil (iki dosya). 100 bin devirli veride yazım başına süre: §9.

### 4.4 CARİ MİZANI (İş 3); test `test/devir-d4a10-cari-mizani.test.mjs`, iki TZ
| Cari Mizanı 2027 (Devir / Borç / Alacak / Bakiye) | taban | bu tur | devirsiz |
|---|---|---|---|
| Çok Satırlı Müşteri, 01.01–31.12 | 0 / 6.000 / 3.500 / 2.500 | 2.500 / 0 / 0 / 2.500 | AYNI |
| Alacaklı Müşteri | — | −200 / 0 / 0 / −200 | AYNI |
| Devir Tedarikçisi | — | −900 / 0 / 0 / −900 | AYNI |
| Şüpheli Müşteri | — | 1.000 / 0 / 0 / 1.000 | AYNI |
| 03.01 100 borç sonrası 04.01–31.12 | — | 2.600 / 0 / 0 / 2.600 | AYNI |
| 03.01 100 borç sonrası 01.01–31.12 | — | 2.500 / 100 / 0 / 2.600 | — |
| Cari Mizanı net ↔ Hesap Planı Mizanı 120 + 320 + 336 + 128 | — | AYNI | — |
| PDF / Excel | — | 200 / 200 (aynı işlev) | — |

### 4.5 KDV KAPSAM (İş 4 — S-D4A8-2 = B); test `test/devir-d4a10-kdv-kapsam.test.mjs`, iki TZ
| durum | taban | bu tur |
|---|---|---|
| yalnız ÖNCEKİ yıl (Kasım 2025) mahsupsuz | DURUR (`kdv-mahsup-yapilmamis`) | devir done + uyarı; 191 / 391 / 190 / 360 devirli = devirsiz (|391| = 200) |
| yalnız DEVREDİLEN yıl (Aralık 2026) | durur | durur (cümle S-D4A2-1 = A AYNEN), uyarı yok |
| ikisi birden | durur (iki ay) | durur [2026-12] + uyarı [2025-11] |
| 49 ay (Aralık 2022 – Aralık 2026) | durur (49 ay) | 12 ay (2026) durdurur, 37 ay (2022–2025) uyarır; uzun listede ilk üç ay + "ve 34 ay daha" + tam liste |
Uyarı cümlesi AYNEN (DEVİR NEDEN DURDU dili; durdurmaz, bilgi):
- başlık "Önceki Yıl KDV Mahsubu Yapılmamış"
- ne oldu (tek ay) "2025 yılında KDV mahsubu yapılmamış 1 ay var — 2025: 1 ay (Hesaplanan KDV 200,00 TL, İndirilecek KDV 0,00 TL). Aylar: Kasım 2025 (Hesaplanan KDV 200,00 TL, İndirilecek KDV 0,00 TL)."
- ne oldu (v2.5.1 zinciri, 6 ay) "2025 yılında KDV mahsubu yapılmamış 6 ay var — 2025: 6 ay (Hesaplanan KDV 14.973,60 TL, İndirilecek KDV 4.512,00 TL). Aylar: Temmuz 2025 (Hesaplanan KDV 2.133,80 TL, İndirilecek KDV 638,00 TL); Ağustos 2025 (Hesaplanan KDV 2.332,60 TL, İndirilecek KDV 843,60 TL); Eylül 2025 (Hesaplanan KDV 2.606,60 TL, İndirilecek KDV 866,80 TL); ve 3 ay daha (tam liste Devir Raporu'nun ayrıntısında)."
- neden "Önceki yılların mahsupsuz ayları devri durdurmaz: 191 / 391 / 190 / 360 bakiyeleri bugünkü gibi dönemleriyle birlikte açılış olarak yeni yıla devreder; yeni yılın KDV Özeti'nde 'Önceki Dönemden Devreden' satırı devir yapılmamış dosyadakinden farklı görünebilir (hesap bakiyeleri aynıdır)."
- ne yapmalı "Bu ayların vergisi program dışında ödendiyse bir şey yapmanız gerekmez; devir sürer." / "Mahsup etmek isterseniz devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile en eski aydan başlayarak sırayla mahsup edin."
- nereye `DEVIR_TARGETS.kdvMahsup` (hedef "tax:vat-offset" — AYNEN). (C) 'Sırayla Mahsup Et' düğmesi bu turda YOK (TUR 11).

### 4.6 v2.5.1 ZİNCİRİ (İş 5); kanıt `docs/kanit/2026-12-04/d4a10-is5/` (KOMUTLAR.txt)
Üretim: v2.5.1'in gerçek kodu (etiket v2.5.1 = 2525b2f98, `git worktree add --detach`), tohum 2510, 3.782 istek, 103 sn; iki şirket (001 + 002 "Zincir İkinci Şirket") × 24 ay
(Ocak 2025 – Aralık 2026 + Ocak 2027 satırları); her şirkette 38 cari, 1.739 cari hareketi, 48 fatura, 49 stok hareketi, 4 evrak, 52 banka satırı, 3 kart (cariden + Excel K öncesi + Excel K
sonrası — 7a), şüpheli alacak + karşılık + tahsilat, POS (aylık geçiş), KDV mahsubu (001: 17, 002: 24). KDV: 001'de 2025 Temmuz–Aralık + 2026 Aralık mahsupsuz; 002'de hepsi mahsuplu.
| adım | UTC | İstanbul |
|---|---|---|
| göç (açılış / ilk erişimden sonra) | 001 54 → 63; 002 54 (açılışta) → 63 (ilk erişimde) | AYNI |
| Mutabakat açılış (iki kopya, iki şirket) | yeşil | yeşil |
| 001 ön izleme (mahsupsuz Aralık 2026) | durdurur yalnız `kdv-mahsup-yapilmamis` [2026-12]: "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 2.180,60 TL, İndirilecek KDV 626,00 TL)."; uyarır `onceki-yil-kdv-mahsubu` [2025-07…12] | AYNI |
| Aralık 2026 mahsubu (iki kopyada) → 001 kuru koşu | done (uyarır: onceki-yil-kdv-mahsubu, ice-aktarma, yeniden-baslatma, erken-devir) | AYNI |
| 001 takaslı devir → yeniden başlatma | done; 002'nin dosyası (veri özeti) AYNI | AYNI |
| 002 kuru koşu / takaslı devir → yeniden başlatma | done / done (uyarır: ice-aktarma, erken-devir); 001'in dosyası AYNI | AYNI |
| devirli = devirsiz (38 cari × kart + liste; Ocak cari ekranı; Vade Takip takvimi 280 / 275; Cari Bazında Tahsilat, Taksit Tahsilatları, Kasa Hareketleri, KDV Özeti (Ocak 2027); Cari Mizanı 2027; stok) | AYNI (fark 0) | AYNI |
| Hesap Planı Mizanı bakiye denklemleri (sonuç dışı hesaplar aynı; 6xx / 7xx = yeni yıl hareketi; 153 = K stok değeri; özkaynak dengesi) | 001: 19 hesap AYNI, 153 37.484 = 37.504 − 20 (Ocak faturasız girişi), özkaynak −3.457.374 = −3.457.374; 002: 17 hesap AYNI, 153 30.832, özkaynak −3.460.654 = −3.460.654 | AYNI |
| KDV hesapları (devirli / devirsiz) | 001: 191 4.512 / 4.512, 391 −14.973,60 / aynı, 360 −30.012 / aynı, 190 0; 002: 360 −40.219,20 / aynı | AYNI |
| Geç Yüklenen Öğrenci (7a kartı, K sonrası yükleme) | bakiye 8.000 (kart + liste); Taksit Tahsilatları Ocak: Önceden Ödenen (Açılış) 4.000 | AYNI |
| yeni yıl Mutabakat (iki şirket, iki dosya) | yeşil | yeşil |
| BİLİNEN FARK (S-D4A8-2 = B, BM-SORU-4 — kullanıcı kabul etti) | 001 KDV Özeti (Ocak 2027) devirsiz: "Mahsup Edilmemiş Ay: Temmuz 2025, …, Aralık 2025 (…)"; devirli: satır yok (hesap bakiyeleri aynı) | AYNI |
Zincirin kendi bulguları (ürün hatası DEĞİL; betik düzeltildi): (a) bir şirketin devri hazırlanınca program yeniden başlatılmayı bekler ve bütün şirketlerde kayıt kapanır (503
'maintenance': "“001 · Şirket 1” şirketinde yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez. …") — sıradaki şirketin ön izlemesinden önce yeniden
başlatılır; (b) Hesap Mizanı'nın DÖNEM borç / alacağı devirli dosyada açılış fişini içerir, 6xx / 7xx yıl sonunda 590'a kapanır — dönem hareketi değil bakiye denklemleri karşılaştırılır;
(c) valörü K'den SONRA olan bekleyen POS tahsilatı devri `pos-bekleyen` ile durdurur (ilk üretimde 30.12 satışıyla görüldü — BİLİNEN SINIR, D4a TUR 7; X TUR 11) — üretici aylık POS
geçişi + 24.12 satışıyla kuruldu.

## 5. SIFIRLA (DK B2 — İş 6, yapılmadı) — tabandaki yeniden üretim (iki TZ, `d4a10-is0/e8b-*`)
| ölçü | önce (sıfırla öncesi) | sıfırla sonrası (iki kip) |
|---|---|---|
| vat_openings | [{account 190, period '', 800,00}] | AYNI kalıyor |
| devir.years | [{2026, K 31.12.2026}] | AYNI kalıyor |
| dönem kilidi | 31.12.2026 | '' |
| Hesap Mizanı 2027 | — | 190 800 Borç / 519 800 Alacak; Mutabakat ok = true (sessiz) |
e8 (dar kontrolün betiği AYNEN, Aralık mahsupsuz): tabanda devir YAPILMADI (S-D4A2-1 = A durdurdu) → e8b (+ Aralık mahsubu) ile üretildi.

## 6. B7 (İş 7, yapılmadı) — tabandaki cümleler AYNEN (`d4a10-is0/e2b-taban-*`, iki TZ aynı)
| yol (devirli dosya) | kod | ileti |
|---|---|---|
| cari türü — açık kalemli / kartlı / tedarikçi | 409 `devir-account-type` | "… carisinin 2026 yılından devreden açılış bakiyesi var (yıl sonu devri); türü … olarak devredildi. …" (TUR 9'da düzeldi) |
| cari türü — KAPALI kartlı cari | 409 `period-locked` | "Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari türü değiştirilemez. Kapanmış dönemin mizanı değişirdi. Gerekirse yönetici dönem kilidini açmalı." |
| evrak kartı notu — Ocak'ta işlem görmüş devir evrakı | `coreNote` | "İşlem görmüş evrakta yalnız vade, no, banka ve açıklama değiştirilebilir. Tutar, cari ve tarih için önce son işlemi geri alın. Evrak kapatılmış (kilitli) dönemde alındı (05.12.2026); işlem geri alınsa da tutar, cari ve tarih için yönetici dönem kilidini açmalı." |
| evrak kartı notu — işlem görmemiş / geri alınmış devir evrakı | `coreNote` | "Bu evrak devredilmiş yılda alındı (…; 2026 yılı 31.12.2026 tarihinde devredildi); … düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı." (doğru) |
| kilit kaldırma | 409 `devir-base-lock` | "2026 yılı 31.12.2026 kesim günüyle devredildi; …" |
Kalan iki yer (kapalı kartlı carinin türü, işlem görmüş devir evrakının notu) 'yönetici dönem kilidini açmalı' diyor; kilit devir tabanının altına inemediği için ÇIKMAZ → TUR 11.

## 7. D1 / D2 (İş 8, yapılmadı)
D1 (devir satırı cari detayında düzenlenebilir görünüyor; sunucu 409 `devir-row` veriyor — tabanda `e2b` satır 30–32 AYNEN) ve D2 (Genel Bakış kasa 'Bu ay giriş' devir açılışını sayıyor)
TUR 11'e. D2 istemci değişikliği gerektirmez görünüyor (`money-lines.mjs` toplamı) — DOĞRULANMADI.

## 8. KİLİT 4b-2 NOTU (görev metnine AYNEN önerilir)
Devirli dosyada iki yer hâlâ kilit iletisini veriyor (tabanda ve bu turda — İş 7 yapılmadı): (1) KAPALI kartlı carinin türü (`PUT` cari → `period-locked`; kapalı kart devirde açılış izi
almadığı için `assertTypeFree` devir iletisini vermiyor, ≤K Kayıt Tarihi `lockedSince`'i tetikliyor); (2) Ocak'ta işlem görmüş devir evrakının kart notu (`coreNote`). Kilit iletisinin tek
yerden hesaplanması (S-DKK4A-1 = A) bu iki yerde de devir iletisini kilit iletisinden ÖNCE vermeli; cümleler §6'da AYNEN. Silinenler'den HAREKETLİ cari geri getirme yolu (TUR 9 §15) açık.

## 9. HIZ (İş 10) — 100 bin veri (`ana-kabul/temiz-100k`), eski = taban e8d6fbd84, yeni = bu tur
Betik `olc10.mjs` (TUR 9 olc9'dan; kanıt `docs/kanit/2026-12-04/d4a10-hiz/`, tablolar `tablo-*.md`). Özel ölçüm kilidi; her tarafın başında 1 dk yük ≤ 1,31 → GEÇERLİ (eşik 2).
Sıra: UTC eski önce, İstanbul yeni önce. Süreler ms (eski / yeni).
| yol (değişen) | UTC | İstanbul | yanıt eski = yeni |
|---|---|---|---|
| devirsiz Hesap Planı Mizanı 2026 | 2.940 / 2.879 | 2.549 / 2.749 | AYNI (34 satır) |
| devirsiz Yevmiye Aralık | 1.719 / 2.000 | 1.656 / 1.643 | AYNI |
| devirsiz Cari Mizanı 2026 (İş 3) | 1.457 / 1.472 | 1.229 / 1.504 | AYNI — 1.484 satır bayt bayt |
| devirsiz Cari Mizanı 01.01–30.11 (İş 1 + 3) | 1.523 / 1.349 | 1.279 / 1.197 | AYNI |
| devirsiz Cari Ekstre (en çok satırlı cari) (İş 1) | 173 / 178 | 159 / 164 | AYNI (97 satır) |
| devirsiz Cari Listesi (İş 1 `devirIz`) | 840 / 722 | 715 / 759 | AYNI |
| devirsiz Cari Bazında Tahsilat (İş 1) | 1.801 / 1.540 | 1.225 / 1.669 | AYNI (200 satır) |
| devirsiz Taksit Tahsilatları | 203 / 213 | 149 / 206 | AYNI (200 satır) |
| devirsiz Vade Takip | 878 / 707 | 579 / 628 | AYNI (5.000 satır) |
| devirsiz Mutabakat (İş 2 kapı) | 16.208 / 16.810 | 14.744 / 15.792 | AYNI |
| ön izleme 1 (İş 4 KDV kapsamı) | 16.861 / 16.505 | 16.501 / 16.110 | durdurur: eski 49 ay → yeni 10 ay (2026) + uyarı 39 ay (2022–2025) — BİLEREK |
| ön izleme 2 / 3 | 16.753 / 16.221 · 17.002 / 18.303 | 17.888 / 16.754 · 15.798 / 16.811 | — |
| kuru koşu (İş 1 bölme) | 49.892 / 48.184 | 50.868 / 47.487 | kırmızı değişmez yok (ikisi) |
| takaslı devir | 51.454 / 49.625 | 49.748 / 51.484 | done (ikisi) |
| yeni yıl Mutabakat | 2.466 / 2.697 | 2.472 / 2.486 | 92 / 92 (ikisi) |
| yeni yıl Hesap Planı Mizanı | 1.150 / 1.143 | 1.094 / 1.182 | AYNI (bütün hesaplar) |
| yeni yıl Cari Mizanı toplamı (İş 3) | — | — | eski Devir 0 · Borç 637.499.115,99 · Alacak 752.063.741,92 → yeni Devir −114.564.625,93 · Borç 0 · Alacak 0 (Bakiye −114.564.625,93 AYNI, 1.484 cari) — BİLEREK |
| DEVİR EVRAKI yazımları (İş 2): vade / tahsil / ciro / karşılıksız | 2.159 / 2.139 / 2.147 / 2.602 → 42 / 50 / 38 / 34 | 2.270 / 2.357 / 1.928 / 2.266 → 78 / 75 / 71 / 63 | kapı sayacı eski 'evrak bazında eski sapma' ×4 → yeni 'temiz' ×4 |
Olay döngüsü en çok (ms): eski 'evrak tahsil' 2.138 / 2.357 → yeni 0; öbür yollar aynı düzeyde (tablo dosyalarında).
DK B1 kabulü (yazım başına 7,8–8,2 sn önce): bu ölçümde ESKİ kod 1,9–2,6 sn (dar kontrolün 8 sn'si başka veri / yükte; aynı 100 bin kopyası, aynı betik) → yeni 34–78 ms.
Tek ölçümde Cari Bazında Tahsilat ve Cari Mizanı iki TZ'de TERS yönde oynadı (UTC yeni hızlı, İstanbul yeni yavaş, %±15–36) → TEKRARLI ek ölçüm (`olc-tekrar.mjs`: 1 ısınma +
9 tekrar, medyan; özel kilit; yük ≤ 1,37 GEÇERLİ; UTC eski önce, İstanbul yeni önce). Medyan ms (eski / yeni; parantezde en az–en çok):
| yol | UTC (eski önce) | İstanbul (yeni önce) |
|---|---|---|
| Cari Bazında Tahsilat | 1.435 (1.154–1.705) / 1.360 (1.199–1.556) | 1.259 (1.203–1.552) / 1.488 (1.358–2.316) |
| Cari Mizanı 2026 | 1.489 (1.241–1.900) / 1.315 (1.181–1.719) | 1.404 (1.147–1.691) / 1.642 (1.407–1.875) |
| Taksit Tahsilatları | 171 / 163 | 148 / 148 |
| Vade Takip | 574 (528–591) / 634 (516–644) | 584 (536–692) / 620 (528–770) |
| Cari Listesi | 707 / 670 | 625 / 651 |
| Cari Ekstre | 149 (143–157) / 164 (151–211) | 202 (187–228) / 163 (160–172) |
OKUMA: Cari Bazında Tahsilat ve Cari Mizanı'nda fark SIRAYI izliyor (önce koşan taraf yavaş — iki TZ'de iki koda ayrı ayrı); aralıklar örtüşüyor; Cari Ekstre'de iki TZ ters yönde; Vade
Takip'te yeni iki TZ'de de medyanda %6–10 yavaş ama aralıklar örtüşüyor (en az 516 / 528 ≤ eski). Kodda bu yollara eklenen iş satır başına iki karşılaştırma (100 binde bu sınıf
boş — Excel kartı yok). SONUÇ: kötüleşme ölçülemedi; KESİN değil (sıra etkisi) → ana oturumun hız kabul ölçümü (ders 53 (a)) Vade Takip ve Cari Bazında Tahsilat'ı ayrıca ölçmeli.
100 BİN SINIF: 100 bin veride Excel / tablodan yüklenmiş kart YOK (`plans.import_id` 001'de 0 / 13.992, 002'de 0 / 1.653) → İş 1'in bilerek değişen sınıfı (Excel açılışı Kayıt
Tarihi'nde) 100 binde boş; devirsiz eşdeğerlik bu yüzden bayt bayt. Sınıf testlerde (d4a10-sur7) ve v2.5.1 zincirinde (her şirkette iki Excel kartı) denendi. Devir evrakı 4 (portföyde gelen).

## 10. KÂHİN (İş 9)
Taban tarafı TUR 9'un 'yeni' koşusu (`scratchpad/d4a9/kahin/`; kodu ad5035650, server/ ve test/bagimsiz/ yolları e8d6fbd84 ile AYNI — git diff --stat boş, 04.12 okundu). Kanıt `docs/kanit/2026-12-04/d4a10-kahin/` (json + log + ham .out + `surucu-taban-karsilastirma.txt`).
| koşu | yeni (bu tur) | taban |
|---|---|---|
| cari kâhini UTC / İstanbul | 29.333 / 29.333 GEÇTİ (iki TZ) | aynı |
| defter kâhini UTC / İstanbul | 187 / 187 GEÇTİ (iki TZ) | aynı |
| kâhin sürücüsü UTC (`npm run test:kahin-devir` sınıfı; çıkış 1 — bilinen kural farkları) | 19.324 geçti / 160 kırmızı / 440 atlanan; FARKLAR 170 | 19.310 / 170 / 444; FARKLAR 180 |
FARKLAR karşılaştırması (satır satır, çoklu küme): yalnız tabanda olan 10 fark — hepsi `rastgele-7` C4 / EXD1, iki TZ: `bil_arsiv` / `bil_canli_K` / `mz_arsiv` cari C4 program 1.186.069 · kâhin 1.176.069 (fark 10.000 = K sonrası yüklenmiş Excel açılışı) ve `devir` / `devir@sadece_bakiye` EXD1 açık taksitleri (program 30.000 · kâhin 20.000) → İş 1 (7a + Kayıt Tarihi) ile KAPANDI. YALNIZ YENİDE OLAN FARK: YOK (gerileme yok). Sürücünün RED satırları 34 = 34, ÖLÇÜLEMEDİ 10 = 10 (sayıca aynı). Sürücü yalnız UTC koşuldu (görev metni; tabanın da UTC koşusu var).

## 11. MUTASYON (İş 11) — ayrı kopya `/dev/shm/d4a10-mut` (66a4434f5), iki TZ; kanıt `d4a10-mutasyon/`
| mutant | yer | UTC | İstanbul | ilk kırmızı |
|---|---|---|---|---|
| M1 kapı düzenli ifadesi `devir-cheque` silinir | integrity.mjs | YAKALANDI (1 / 3) | YAKALANDI | kapı: dört yazım süzgeçli |
| M2 Cari Mizanı Devir koşulu silinir | finance-report.mjs | YAKALANDI (3 / 5) | YAKALANDI | Devir NET, Borç / Alacak 0 |
| M3 KDV yıl süzgeci kalkar (bütün aylar durdurur) | preflight.mjs | YAKALANDI (2 / 4) | YAKALANDI | yalnız önceki yıl: devir durmaz |
| M4 önceki yıl uyarısı yazılmaz | preflight.mjs | YAKALANDI (2 / 4) | YAKALANDI | aynı |
| M5 ekstre Kayıt Tarihi kalkar | accounts.mjs | YAKALANDI (3 / 13) | YAKALANDI | ekstre 15.06 |
| M6 Tahsilat yükleme günü kalkar | report-center.mjs | YAKALANDI (2 / 13) | YAKALANDI | Tahsilat yükleme gününde |
| M7 devir açılışı izi düşmez | apply.mjs | YAKALANDI (1 / 13) | YAKALANDI | 7a devirli = devirsiz |
| M8 Cari Listesi izi düşmez | routes/accounts.mjs | YAKALANDI (3 iptal) | YAKALANDI | kuru koşu "Devir Denetimi Tutmadı" — Mutabakat 120 beklenen 4.000 / bulunan 8.000 (nedeni okundu) |
| M9 iz ledger'da alacak | accounts.mjs | YAKALANDI (1 / 13) | YAKALANDI | 7a devirli = devirsiz |
| M10 arşiv izi budanır | apply.mjs | YAKALANDI (3 iptal) | YAKALANDI | kuru koşu "Devir Denetimi Tutmadı" — 120 8.000 (nedeni okundu) |
20 / 20 yakalandı; kopya her mutanttan sonra temiz (`git checkout`).

## 12. BAŞ MİMAR KARARI GEREKİYOR
| no | konu | neden | öneri |
|---|---|---|---|
| BM-D4A10-1 | `server/routes/accounts.mjs` İş 1 için değişti (dosya sınırı yalnız İş 7'ye izin veriyordu) | 7a'nın yeni kodunda Cari Listesi (list) devir kartında yalnız devrin açılışını düşüyor, Excel izini ikinci kez alacak sayıyordu → kuru koşu Mutabakat 120 (4.000 ↔ 8.000) ile duruyordu; İş 1'in kabulü (7a 'done') bu satır olmadan sağlanamıyor | ayrı commit cb0e8daf7 (5 satır; devirsiz dosyada sorgu yok — `devirOpenings.size` 0); kabul et ya da İş 1'i TUR 11'e geri çek. Mutant M8 yakalıyor |
| BM-D4A10-2 | İş 6 B2 eki — "devir yılı kaydı kipin anlamına göre" | Şirket Verisini Sıfırla'dan sonra `devir.years` silinirse arşiv kaydı ile `assertDevirConsistent` / `reconcileArchives` tutarsızlaşır; aynı K ile yeniden devir mevcut 2026 arşiviyle çatışır; tutulursa yeni (boş) veride devir tabanı kilidi kalır. İki kipin (yalnız hareketler / her şey) hangisinde ne olacağı kararlarda yok | B2'nin KDV açılışı / arşiv başvurusu kısmı açık (sıfırlanan tablo listesine `vat_openings`, `archive_refs`); devir yılı kaydı için seçenek: (a) iki kipte de silinir + arşiv dosyası 'kopuk arşiv' olarak listelenir, (b) 'her şey' kipinde silinir, 'yalnız hareketler'de kalır. Kod TUR 11'de, kararla |

## 13. TAM TEST (İş 12) — dört parça, UTC, `--test-concurrency=1`, tam worktree `/dev/shm/d4a10-mut` (node_modules bağı)
Kod 2c2d3e6b5 (ürün kodu bu turun ucuyla AYNI; sonraki commit'ler yalnız test uyarlaması / kanıt / rapor). Liste `test/**/*.test.mjs` (find, LC_ALL=C) 792 dosya, parça başına 198; kanıt `docs/kanit/2026-12-04/d4a10-tam/` (json + log + parça listeleri + `tam10.sh`, `dar.sh`).
| parça | süre (UTC) | tests | pass | fail | cancelled | skipped | çıkış |
|---|---|---|---|---|---|---|---|
| 1 | 09:22:19–09:40:27 | 1.866 | 1.866 | 0 | 0 | 0 | 0 |
| 2 | 09:40:27–10:19:26 | 1.582 | 1.579 | 3 | 0 | 0 | 1 |
| 3 | 10:19:26–10:40:26 | 1.932 | 1.932 | 0 | 0 | 0 | 0 |
| 4 | 10:40:26–10:55 | 1.665 | 1.665 | 0 | 0 | 0 | 0 |
| toplam | | 7.045 | 7.042 | 3 | 0 | 0 | |
Parça 2'nin üç kırmızısı (nedenleri okundu):
| test | neden | durum |
|---|---|---|
| `test/devir-d3-ileti-tum.test.mjs` "D3 tur 4 — her neden üretilir…" | "kaynakta olup üretilmeyen neden: onceki-yil-kdv-mahsubu" — İş 4'ün yeni uyarısını olgu üretmiyordu | test uyarlandı (0b1aeadfb, §2); dar koşu iki TZ YEŞİL (`dar-yeni-d3-*`: 18 test, yalnız aşağıdaki d4a4-kapi kırmızı) |
| `test/devir-d3-ileti.test.mjs` "D3 tur 3 — (d) kaynak tarayan denetim…" | "preflight.mjs:429 yardımcıyı atlıyor" — izin listesinde `oncekiYilKdvIletisi` yoktu | test uyarlandı (0b1aeadfb); yardımcının `devirIletisi`'nden geçtiği ayrıca denetlenir; dar koşu iki TZ YEŞİL |
| `test/devir-d4a4-kapi.test.mjs` "D4a TUR 4 — kapı (süzgeçli) türetme devirli dosyada süzgeçsizle aynı" | "yalnız cariler: account:devir-2026-cari-account-…-alacak-toplami süzgeçsizde yok" — TABANDA DA KIRMIZI (iki TZ, `dar-taban-d4a4kapi-*`, kod e8d6fbd84): tabandaki KG-17 kodunda cari başına net maddenin kimliği ilk okunan devir satırından alınıyor, süzgeçli türetme satırları başka sırayla okuyunca kimlik değişiyor (tutar aynı) | TUR 9'un 7ec22826a düzeltmesiyle kapanır — birleşimde gelir (ana oturum bildirdi; `server/lib/general-ledger.mjs` tek satır; 7ec22826a `claude/ajan-252-d4a9` ucunda — `merge-base --is-ancestor` 0). Bu turda düzeltilmedi, mutant / test eklenmedi (ana oturumun kapsam daraltan bildirimi) |

## 14. KULLANICIYA SORULMALI
YOK. (S-D4A8-2 = B'nin KDV Özeti farkı kararın 'BİLİNEN FARK'ı — soru değil; teslim notunun BİLİNEN SINIRLAR'ına ve Devir Raporu'na.)

## 15. SONRAKİ SÜRÜME (20.11 kuralı)
- Zincir betiği `.txt` fikstürü; kalıcı teste çevrilmesi (ağır: 4 dk / TZ) — sonraki sürümde değerlendirilir.

## 16. DOĞRULANMADI / DENENMEYEN
- İş 6 / 7 / 8 YAPILMADI (TUR 11).
- Ekran görüntüsü: bu tur `client/**`'a dokunmadı; ekran yürüyüşü yapılmadı (sayılar API / rapor yanıtından) — ana oturumun yürüyüşüne.
- v2.5.1 zincirinde Devri Geri Al / Devri Yenile ve devirden sonra yedek → geri yükleme denenmedi (D4c TUR 2).
- Valörü K'den sonra olan bekleyen POS tahsilatı (devir durur — BİLİNEN SINIR; X TUR 11).
- Aynı carinin iki Excel kartı (biri K öncesi, biri K sonrası yüklenmiş) zincirde AYRI carilerde (Excel Öğrencisi / Geç Yüklenen Öğrenci) — aynı caride denenmedi (nasıl bozulur §6 madde 8).

## 17. SONRAKİ DEVİR TURUNA (TUR 11)
X (POS taşıma kodu); S-D4A8-2 (C) 'Sırayla Mahsup Et' düğmesi (sunucu ucu + KDV Mahsup Fişi ekranı); DK B6 (Alt Hesap Mizanı); İş 6 (DK B2 + B2 eki — BM-D4A10-2 kararıyla); İş 7 (DK B7
devir yanı — §6 / §8); İş 8 (D1 + D2); DK B4 (dağıtım sırası kalırsa KULLANICIYA SORULUR); BM-D4A10-1 geri çekilirse İş 1'in Cari Listesi satırı.

## 18. D4c TUR 2 / D5 GİRDİLERİ
- D4c TUR 2: 7a izi (K sonrası yüklenmiş Excel açılışı arşivde ve yeni yılda) Devri Geri Al → yeniden devir / geri yükleme sonrası AYNI mı (iz satırı `devir_run` boş, arşivde kalır).
- D5: yeni uyarı `onceki-yil-kdv-mahsubu` (seviye uyarır; `tamListe` uzun metin — Devir Raporu'nda sarma / kaydırma); KDV Özeti'nde devirli dosyada önceki yılın mahsupsuz ay satırının
  yokluğu Devir Raporu'nda uyarı cümlesiyle (BİLİNEN FARK).

## 19. CI LİSTESİ / KILAVUZ
- CI listesine eklenecek: YOK — dört yeni test `test/**/*.test.mjs` kalıbıyla `npm test`'e girer.
- Kılavuz metni önerisi (kılavuza dokunulmadı): "Yıl Sonu Devri, devredilen yılın KDV mahsubu yapılmamış aylarında durur; önceki yılların mahsupsuz ayları devri durdurmaz, ön izlemede
  uyarı olarak görünür. Devirden önce Aralık dahil devredilen yılın bütün aylarının KDV mahsubunu Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile en eski aydan başlayarak yapın."

## 20. KURU BİRLEŞİM (beş hedef)
`git merge-tree --write-tree HEAD <hedef>`, bitişte (04.12 ~11:00 UTC, HEAD 0c84a4ffa — ondan sonra yalnız rapor / kanıt betiği commit'i):
| hedef | uç | çıkış |
|---|---|---|
| `claude/epic-thompson-w0lc2l` (fetch) | 0efbefa10 | 0 (çakışmasız) |
| `t252-bkt3-sinama2` | 92fdac99e | 0 |
| `t252-se2-sinama1` | 04cd95816 | 0 |
| `t252-c6on-uc` | 575ebee66 | 0 |
| `claude/ajan-252-d4a9` (fetch) | 82d0fe5df (7ec22826a'yı içerir) | 0 |

## 21. COMMIT LİSTESİ / DAL UCU / YENİDEN KOŞU KOMUTLARI
Taban `t252-d4a10-taban` = e8d6fbd84. Commit'ler (eskiden yeniye):
| commit | içerik |
|---|---|
| fcb3909b6 | İş 0–3: tasarım notu, S-SUR7-2 = A defter yarısı + 7a, DK B1 kapı, Cari Mizanı Devir sütunu; testler |
| 90d765d08 | İş 4: S-D4A8-2 = B; test |
| cb0e8daf7 | İş 1 (7a): Cari Listesi `devirIz` — routes/accounts.mjs (BM-D4A10-1, ayrı commit) |
| 57da847df | testler: kapı sayaç kararı, araya borç; İş 5 üretici + zincir betiği |
| 07a19126a | rapor taslağı (1) |
| 3515884e5 | Kanıt: İş 1–4 testleri (yeni 25/25 iki TZ; taban kırmızı nedenleri) |
| ac6943c52 | İş 5 üretici: POS geçişleri |
| 66a4434f5 | Kanıt: İş 0 DK yeniden üretimi |
| 915d95f5e | İş 5 zincir: yeniden başlatma, bakiye denklemleri, bilinen fark |
| edcf015f6 | Kanıt: İş 5 v2.5.1 zinciri |
| 37b5bc07b | Kanıt: İş 11 mutasyon 20 / 20 |
| cd216b305 | rapor taslağı (3) |
| 2c2d3e6b5 | tasarım notu §5 (tam testin kodu) |
| b5b138995 | Kanıt: İş 10 hız |
| 54f8bf902 | Kanıt: İş 10 tekrarlı ölçüm + rapor §9 |
| 0b1aeadfb | tam test p2: iki kaynak tarayıcı `oncekiYilKdvIletisi`'ni tanır (test uyarlaması) |
| e46c31c9b | Kanıt: İş 9 kâhin + taban karşılaştırması |
| c98ed01b8 | rapor taslağı (4) |
| 0c84a4ffa | Kanıt: İş 12 tam test + dar koşu |
| (son) | rapor son hâli + kanıt betikleri (`kahin10.sh.txt`, `kahin-karsi.py.txt`, `mut-kos.sh.txt`) — dal ucu `git ls-remote origin claude/ajan-252-d4a10` |

Yeniden koşu komutları (ana oturum; `HUKUK_LICENSE_URL=http://127.0.0.1:9`, yük kilidi, iki TZ; not defteri yolları betiklerde):
- Yeni testler: `TZ=<UTC|Europe/Istanbul> node --test --test-concurrency=1 test/devir-d4a10-sur7.test.mjs test/devir-d4a10-kapi.test.mjs test/devir-d4a10-cari-mizani.test.mjs test/devir-d4a10-kdv-kapsam.test.mjs` (beklenen 25 / 25); eski kod kırmızısı: aynı dört dosya `git worktree add --detach <kopya> e8d6fbd84` kopyasında (beklenen 12 geçti / 10 kırmızı / 3 iptal — nedenler `d4a10-is1234/`).
- Uyarlanan iki test + taban kırmızısı: `bash dar.sh <ad> <kök> test/devir-d3-ileti-tum.test.mjs test/devir-d3-ileti.test.mjs test/devir-d4a4-kapi.test.mjs` (`d4a10-tam/dar.sh`; yeni uçta 18 testten yalnız d4a4-kapi kırmızı — TUR 9'un 7ec22826a'sıyla birleşimde kapanır).
- v2.5.1 zinciri: `d4a10-is5/KOMUTLAR.txt` (üretici `test/fixtures/d4a10-v251/uret.mjs.txt` tohum 2510, `zincir.mjs.txt`, `zincir.sh.txt`; beklenen 'SONUC AYNI', yalnız S-D4A8-2 = B'nin BİLİNEN FARKI).
- Mutasyon: `d4a10-mutasyon/mutant.py.txt` + `mut-kos.sh.txt` (ayrı kopya; beklenen 20 / 20).
- Hız: `flock -x <scratchpad>/olcum.lock bash hiz10.sh <TZ> <eski-once|yeni-once>` (`d4a10-hiz/hiz10.sh.txt`, `olc10.mjs.txt`; tekrarlı `hiz-tekrar.sh.txt`, `olc-tekrar.mjs.txt`; veri `ana-kabul/temiz-100k`).
- Kâhin: `bash kahin10.sh cari@UTC cari@Europe/Istanbul defter@UTC defter@Europe/Istanbul surucu@UTC` (`d4a10-kahin/kahin10.sh.txt`); taban karşılaştırması `python3 -I kahin-karsi.py.txt <taban .out> <yeni .out>`.
- Tam test: `bash tam10.sh 1 2 3 4` (`d4a10-tam/tam10.sh`; kod kopyası tam worktree; beklenen §13).
