# 2.5.2 D4a TUR 4 — rapor

Taban `t252-d4a4-taban` = 8e7532ee8 · yedek dalı `claude/ajan-252-d4a4` · görev metni `docs/devir/2.5.2-DEVAM/d4a4-istem.txt` · tasarım notu `docs/devir/2.5.2-DEVAM/d4a4-tasarim.md` ·
kanıt `docs/kanit/2026-12-03/d4a4/` (ham çıktılar + ölçüm betikleri `betik-*.txt`; ölçüm parolası yalnız ortam değişkeninden, hiçbir dosyada yok).

## §0 Gözlenen davranış değişiklikleri (önce → sonra)

1. **Yıl Sonu Devri — takas şartı, "Açılışı Henüz Yazılamayan Kalem Var" (DEVİR NEDEN DURDU).** Önce: Ocak'ta eski yıl faturasına Mahsup Et yapılmış şirkette devir şu cümleyle duruyordu
   — "Şu kalemlerin yeni yıla açılışı programın bu sürümünde henüz yazılamıyor: Mahsup Ayırımı (2 kalem, 350,00 TL)". Sonra: Mahsup Ayırımı bu listeye girmez (D4a TUR 3'ten beri
   iki türü de yeni yılda karşılanıyor: devir kalemi + BM-T4-1); devir bu nedenle durmaz.
2. **Yıl Sonu Devri — "Devir Denetimi Tutmadı … Mutabakat Testi (Yeni Yıl)".** Önce: aynı şirkette (B7 / B8 senaryosu) kuru koşunun tek kırmızısı yeni yılın Mutabakat'ı › "Fatura kapama bağı ve
   mahsup fişleri" (bağ 1 + mahsup 2) ve takas bu cümleyle duruyordu (ölçüm kancası olmadan). Sonra: kuru koşu yeşil, takas KANCASIZ geçer; yeni yılın cari bakiyeleri devirli = devirsiz.
3. **Mutabakat Testi › Fatura kapama bağı ve mahsup fişleri (yalnız DEVİRLİ dosyada).** Önce: yeni yılda devir kalemine (`devir-<yıl>-kalem-inv:<fatura>`) bağlı tahsilat / mahsup kırmızı.
   Sonra: aynı carinin devir kalemine bağ geçerli; iki tarafı devrin yazdığı biçimde olan mahsup (devir kalemi ya da devrin boşalttığı bağ — arşiv başvurusuyla) sayılmaz; başka carinin /
   var olmayan devir kalemine bağ, başvurusuz iki tarafı boş mahsup ve tutarı ≤ 0 mahsup yine kırmızı. Devirsiz dosyada sorgular ÖNCEKİYLE AYNI (100 bin veride yanıt özeti eski = yeni).
4. **Yıl Sonu Devri — yeni yıl kopyası, Çek / Senet tahsil kayıtları.** Önce: K'de AÇIK evrağın K ve öncesinde KAPANMIŞ bankaya tahsil kaydı (ör. 05.12 Bankaya Tahsile Ver → 15.12 Bankadan Geri Al)
   yeni yıla kalıyordu; başlıkları budandığı için yeni yılın Mutabakat'ı › "Tahsildeki Çek ve Senetler" kırmızı ("(withdrawn): verilme başlığı yok …", "verilme tarihi (05.12.2026) hesabın
   açılışından (01.01.2027) önce …") ve devir "Devir Denetimi Tutmadı" ile duruyordu. Sonra: bu kayıt yeni yıldan budanır (arşivde aynen); K'de bankada olan kayıt kalır.
5. **Ana Defter / kapı (yazım süzgeci) — devirsiz dosyada.** Önce: her kapı yazımında devir satırı sorguları dizini bütünüyle tarıyordu (EXPLAIN: `SCAN … USING INDEX idx_account_entries_devir_run`,
   `idx_cheque_events_kind`); satırlar toptan okumayla. Sonra: süzgeçli kurulumda sorgu aynı süzgeçle daralır, satırlar yalın okunur. Sayılar değişmez (eşdeğerlik §4).
6. Ekran metni / düğme / ekran görünümü değişmedi (istemci dosyası değişmedi → ekran görüntüsü yok).

## §1 Değişen dosyalar (taban 8e7532ee8 → uç; `git diff --stat t252-d4a4-taban HEAD -- server test`)

| Dosya | Ne |
|---|---|
| `server/routes/ledger.mjs` | (a) + (d): devir satırı / kartı / taksit satırı / evrak olayı / tahsil kaydı sorguları süzgeçli kurulumda AYNI süzgeçle (birincil anahtar / kart / evrak kimlikleri), durum kolonları `X` ile dizinsiz, satırlar `all` / `leanAll`; `devirIdsOf` (store.all, süzgeçten bağımsız) kaldırıldı |
| `server/lib/integrity.mjs` | YALNIZ `invoice:offset` bloğu (fatura kapama bağı + mahsup fişleri): devirli dosyada devir kalemi hedefini tanır; devirsiz dosyada SQL aynen |
| `server/lib/devir/apply.mjs` | (1) Mahsup Ayırımı "yazılamayan kalem" listesinden çıktı (sayısı `written.mahsupAyirimi`); (2) `pruneNewYear`: açık evrağın ≤K kapanmış tahsil kaydı yeni yıldan budanır |
| `test/defter-kaynak-iz-250.test.mjs` | (b) gerekçeli istisnalar (devir sütunları — yalnız devir uygulayıcısı yazar; `devir-d4a4-kilit-istisna` tutar) |
| `test/devir-d3-damga-kaynak.test.mjs` | (e) `vat_openings` gerekçesi (devir türevi) |
| `test/devir-d4a4-kilit-istisna.test.mjs` (yeni) | kaynak taraması: devir sütunlarını ve `vat_openings`'i yalnız `lib/devir/` + göç yazar |
| `test/devir-d4a4-is-parcacigi.test.mjs` (yeni) | (c) iş parçacığı = canlı: 2.4.9 fikstürleri (kilitli / kilitsiz), devirsiz ve devirli |
| `test/devir-d4a4-kapi.test.mjs` (yeni) | süzgeçli türetme = süzgeçsiz (devirli dosya, 7 süzgeç; K'de bankada evrak dahil) |
| `test/devir-d4a4-bekleyen.test.mjs` (yeni) | 2c: kancasız takas, devirli = devirsiz, yeni yıl yazımı, 3 DİŞ, 1 BİLİNEN |
| `test/devir-d4a4-evrak-tahsil.test.mjs` (yeni) | 2d: ≤K kapanmış tahsil kaydı yeni yılda yok, K sonrası kayıt aynen, yeni yılda yeniden tahsile |
| `test/devir-d4a3-kuyruk.test.mjs` | B7: `skipGate` kaldırıldı — BEKLENTİ BİLEREK DEĞİŞTİ (takas kancasız geçer) |
| `test/devir-d4b2-takas.test.mjs` | durma yolunun örneği "K'de bankada tahsilde evrak" oldu (eski örnek 2c ile kapandı) — BEKLENTİ BİLEREK DEĞİŞTİ |
| `docs/devir/2.5.2-DEVAM/d4a4-tasarim.md`, bu rapor, `docs/kanit/2026-12-03/d4a4/` | belge / kanıt |

Göç YOK. İstemci, `.github/**`, `package.json`, `tools/**`, `test/bagimsiz/**`, Geri Al / Yenile, Dönem Kilidi uçları DEĞİŞMEDİ.

## §2 TARAMA tablosu (komşular — `git grep` ile; ders 10)

| Değişen | Tarama | Komşu testler (koşuldu, iki TZ) |
|---|---|---|
| `routes/ledger.mjs` rows() devir okumaları | `git grep -l "devir_run" test/` + kapı / iz / damga / donmuş defter | banka-210-kapi-plan, defter-kaynak-iz-250, devir-d3-damga-kaynak, donmus-defter-bellek-250, devir-d4* (31 dosya), devir-d4a4-kapi |
| `integrity.mjs` invoice:offset | `git grep -l "invoice:offset\|mahsup" test/` | devir-d3-ileti-tum, devir-d3-kilit-bag, devir-d3-mahsup-borc, devir-d3-mahsup, devir-d3-sifir-pay, devir-d3-tarih, devir-d4a3-kuyruk, devir-d4a4-bekleyen, devir-d4b2-ileti, fatura-217, ux18-cek-fatura-244, mutabakat-213, mutabakat-cekirdek, mutabakat-yil-donumu |
| `apply.mjs` yazılamayan listesi + budama | `git grep -l "yazilamayan-kalem\|Mahsup Ayırımı\|cheque_collections" test/` | devir-d3-ileti, devir-d3-ileti-tum, devir-d4b2-ileti, devir-d4b2-takas, devir-d4a3-takas, devir-d4b1-uygula, devir-d4c1-* (geri al), devir-d4a4-evrak-tahsil |

Komşu koşusu (üç parça × iki TZ; `betik-komsu.sh.txt`): A1 (devir-d4* ilk yarı) UTC 97/97, İstanbul 97/97 · A2 (ikinci yarı) UTC 135/136, İstanbul 136/136 · B (d3 + fatura + kapı + iz + mutabakat) UTC 118/118, İstanbul 118/118.
A2-UTC'nin tek kırmızısı `devir-d4b2-takas` › "bekleyen değişmez kırmızıyken … takas YAPILMAZ" (`'done' !== 'stopped'`): testin örnek verisi (K sonrası eski yıl faturasına bağ) bu turun 2c düzeltmesiyle artık
yeşil — BEKLENEN; örnek değiştirildi (commit 6caddc1f3), dosya iki TZ'de 6/6 (`d4a4-d4b2-takas-*`); A2-İstanbul bu commit'te koştu (136/136).

## §3 8 KIRMIZI TABLOSU (BM-D4A2-AK-2)

| # | Test | Kök neden | Düzeltme | Tabanda kırmızı nedeni (okundu) | Bu turda | İki TZ |
|---|---|---|---|---|---|---|
| (a) 1–4 | banka-210-kapi-plan › günlük işler / Bu Hesaba Ata / Banka Fişi masrafı / Bankaya Tahsile Ver | D4a TUR 2'nin `devirIdsOf` (store.all, süzgeçsiz) ve evrak devir sorgusunda `kind` dizini | süzgeçli kurulumda aynı süzgeçle, `X` | "süzgeç yolunda tam tarama" (`SCAN … idx_account_entries_devir_run`, `idx_cheque_events_kind`) | yeşil | UTC + İst. |
| (b) 5 | defter-kaynak-iz-250 | yeni devir sütunları kilit izinde de istisnada da yok | gerekçeli istisna + `devir-d4a4-kilit-istisna` kaynak taraması | "kilit izinde OLMAYAN … cheque_events.devir_run, … vat_openings.*" | yeşil | UTC + İst. |
| (e) 6 | devir-d3-damga-kaynak › v-5 | `vat_openings` damgada / gerekçede yok | gerekçe (devir türevi) + aynı tarama | "B / A tablosu damgada sayılmıyor ve gerekçesi yok" | yeşil | UTC + İst. |
| (d) 7 | donmus-defter-bellek-250 › B3 | üç devir sorgusu store.all | `all` / `leanAll` | "kaynak sorguları store.all'a düşmemeli" | yeşil | UTC + İst. |
| (c) 8 | donmus-defter-bellek-250 › B4 | ÜRÜN HATASI DEĞİL: B3'ün ardışık sonucu (B3 düşünce kilit + 2.4.9 dondurması yapılmıyor, B4 fikstürün 2.4.9 koşusunu donduruyor) | (d) ile kendiliğinden; yeni test iş parçacığı = canlı | "yeni dönem güncel kuralla: donmuş = canlı" | yeşil | UTC + İst. |

Kanıt: `d4a4-taban8-{utc,ist}` (16 test, 8 kırmızı, iki TZ aynı liste) · `d4a4-yeni8-{utc,ist}` (21 / 21) · (c) kanıtı `d4a4-b4-ardisik-taban` (tabanda yalnız B3'ün store.all denetimi çıkarılınca B4 GEÇER),
`d4a4-b4-debug-taban` (salt okunur ayrı bağlantıyla iş parçacığı türetmesi canlıyla 430 / 430 madde AYNI), `d4a4-b4-runs-taban`.

## §4 Devirsiz eşdeğerlik (100 bin, `temiz-100k`; eski = taban kopyası, yeni = bu tur; yanıt özeti sha256, zaman alanları hariç)

| Okuma yolu | Devirsiz eski = yeni | Devirli (taban zorla devrinin yeni yılı) eski = yeni |
|---|---|---|
| Ana Defter (tam) | AYNI (a0ddc028…) | AYNI (4c7820ec…) |
| Ana Defter (2026) | AYNI | AYNI |
| Ana Defter (Ocak 2027) | AYNI | AYNI |
| Mutabakat Testi | AYNI (ce046111…) — uçta yeniden: AYNI | AYNI (6d24f778…) — uçta yeniden: AYNI |
| Dönem Kilidi kartı | AYNI | AYNI |
| türetme süzgeçsiz / 40 cari / 40 kart / 40 evrak | AYNI | AYNI |

Kanıt `d4a4-esdeger-*.json` (6cf84bc1a + o anki integrity / apply) ve uçta (6caddc1f3) `d4a4-mhiz-*.json` (Mutabakat + Ana Defter tam).

## §5 Yeni / değişen testler — kırmızı nedeni + yeşil

| Test | Tabanda (ayrı kopya) | Önceki commit'te | Uçta UTC | Uçta İstanbul |
|---|---|---|---|---|
| devir-d4a4-bekleyen | 1/7 — "invoice:offset bağ 1 + mahsup 2"; takas "Devir Denetimi Tutmadı … Mutabakat Testi (Yeni Yıl)" | 7/8 (3575293): DİŞ 6 kırmızı — `"ok": true` (başvurusuz boş mahsup yeşil sayılıyordu) | 8/8 | 8/8 |
| devir-d4a4-evrak-tahsil | 1/5 — "(withdrawn): verilme başlığı yok ya da kayıtla uyuşmuyor" | 1/5 (0c579311b) aynı neden | 5/5 | 5/5 |
| devir-d4a4-kapi | tabanda yeşil (taban bütün dizini tarıyordu — eşdeğerlik o zaman da vardı); DİŞ mutasyonla (M2–M4) | M4 YAŞIYORDU → K'de bankada evrak eklendi (3662510ce) | 2/2 | 2/2 |
| devir-d4a4-is-parcacigi | tabanda yeşil ((c) ürün hatası değil) | — | 5/5 (komşu A1) | 5/5 |
| devir-d4a4-kilit-istisna | — (tarayıcı; DİŞ M10) | — | 8/8 | 8/8 |
| defter-kaynak-iz-250, devir-d3-damga-kaynak, banka-210-kapi-plan, donmus-defter-bellek-250 | 8 kırmızı (§3) | — | yeşil | yeşil |
| devir-d4a3-kuyruk (B7 beklentisi) | (takas durur) | — | 7/7 | 7/7 |
| devir-d4b2-takas (örnek değişti) | — | A2-UTC'de 'done' !== 'stopped' (beklenen) | 6/6 | 6/6 |

## §6 Kabul sayıları

- 8 kırmızı: tabanda 8 / 16 kırmızı → uçta 21 / 21 (iki TZ).
- 2c (küçük senaryo, B7 / B8 verisi): kuru koşu değişmezleri 0 kırmızı; takas `done` (kancasız); yeni yıl `invoice:offset` yeşil; dört cari bakiyesi (bakiye, gecikmiş) devirli = devirsiz; yeni yılda dört cariye Borç Yaz 10 → 200, denetim yeşil.
- 2d (küçük senaryo): yeni yıl `cheque_collections` = tek satır [G2, 03.01.2027, 04.01.2027, collected]; Mutabakat "Tahsildeki Çek ve Senetler" yeşil; evrak durumları devirli = devirsiz; G1 yeni yılda tahsile + tahsil → 200 / 200, denetim yeşil.
- 100 bin (UTC, `sinif-yeni-*`): §7.
- Kâhin: cari 29.333 / 29.333 (taban da 29.333 / 29.333); defter 187 / 187 (taban 187 / 187); muhasebe sürücüsü 18.878 geçti / 154 başarısız / 434 atlanan — TABANLA BİREBİR (sınıf sayıları AYNI 18.424 / U 454 / P 24 /
  K 90 / R 24 / SINIFLANMADI 4 / OLCULEMEDI 412 / SUSMA 22; başarısız satır listesi `diff` boş — 90 satır iki tarafta da). Bu turun farkı kâhinlerde hiçbir sayıyı değiştirmedi.

## §7 100 BİN SINIF TABLOSU (temiz-100k, UTC; taban = `d4a4-sinif-taban-*`, bu tur = `d4a4-sinif-yeni-*`)

| Değişmez / sınıf | Taban | Bu tur | Kök neden | Durum |
|---|---|---|---|---|
| devirli-devirsiz 102.00 / 108.00 | −3.989.613,41 / −55.832.433,27 | AYNI | atanmamış banka / POS açılışı yazılmıyor | 2a — D4a TUR 5'E |
| devirli-devirsiz-bekleyen 120 (Şüpheli B T11) | −1.690,70 | AYNI | ≤K şüpheli maddesi yeni yılda | 2b — D4a TUR 5'E |
| devirli-devirsiz-bekleyen 336.90 | +38.675.590,36 | AYNI | kayıt tahsilatı alt defteri yazılmıyor (yer yok) | BAŞ MİMAR KARARI (göç) |
| devirli-devirsiz-bekleyen 519 | +21.148.147,02 | AYNI | öbür sınıfların karşılığı (102 + 108 − 336.90 + 1.690,70 — kuruşu kuruşuna) | öbürleriyle kapanır |
| yeni-k-oncesi-madde | 2 (doubtful-take) | AYNI | 2b | D4a TUR 5'E |
| Mutabakat (yeni yıl) doubtful:balance / records / ledger:rule-diff | 1 / 2 / 2 (1.690,70) | AYNI | 2b | D4a TUR 5'E |
| Mutabakat (yeni yıl) stock:opening | 903 (±0,02 TL) | AYNI | denetim birim fiyatı 4 haneye yuvarlar, devir tam ondalık yazar | KULLANICIYA SORULMALI (stok değeri) |
| Mutabakat (yeni yıl) opening:519 | −7,97 | AYNI | aynı yuvarlama (903 satırın toplamı) | aynı soru |
| Mutabakat (yeni yıl) invoice:cheque | 5 | AYNI | bağ listesinde evrağın fatura bağı (`cheques.invoice_id`) yok | BAŞ MİMAR KARARI |
| Mutabakat (yeni yıl) cheque:collections | 17 (withdrawn + pending) | **8 (yalnız pending)** | withdrawn: budama eksikti (DÜZELTİLDİ); pending: verilme başlığı / tarihi ≤K | pending — BAŞ MİMAR KARARI |
| Mutabakat (yeni yıl) invoice:offset | (bu veride yok) | — | 2c küçük senaryoda | DÜZELTİLDİ |
| Takas başlatma | 409 atanmamış banka (aşağıda cümle) | AYNI | S-D4B2-1 = A kodlanmadı | 2a — D4a TUR 5'E |

Ön izleme 21,6 → 23,0 sn (yük 3,3; geçersiz ölçüm, yalnız bilgi); kuru koşu 62,5 → 66,7 sn (aynı). Zorla takasta (tanı) yeni yılın Mutabakat'ı: aynı liste, cheque:collections 17 → 8.

## §8 Mutant tablosu (ayrı kopya `/dev/shm/d4a4-eski/mut`, uç koduyla eş; iki TZ; `d4a4-mutant-sonuc.json`)

| Mutant | Değişiklik | Test | UTC | İstanbul |
|---|---|---|---|---|
| M1 | ledger: devir cari satırı sorgusundan süzgeç çıkarılır | banka-210-kapi-plan | ÖLDÜ (2 kırmızı: tam tarama) | ÖLDÜ |
| M2 | ledger: süzgeçte devir cari satırı kümesi boş | devir-d4a4-kapi | ÖLDÜ | ÖLDÜ |
| M3 | ledger: süzgeçte devir kartı kümesi boş | devir-d4a4-kapi | ÖLDÜ | ÖLDÜ |
| M4 | ledger: süzgeçte evrak devir tarihi boş | devir-d4a4-kapi | ilk koşuda YAŞADI → test güçlendirildi → ÖLDÜ ("cheque-deposit:… süzgeçsizdekiyle aynı değil") | ÖLDÜ |
| M5 | integrity: devir kalemi carisi denetlenmez | devir-d4a4-bekleyen | ÖLDÜ (DİŞ 5) | ÖLDÜ |
| M6 | integrity: devirli dosya tanınmaz | devir-d4a4-bekleyen | ÖLDÜ (7 kırmızı) | ÖLDÜ |
| M7 | integrity: boş taraf başvurusuz da devir biçimi | devir-d4a4-bekleyen | ÖLDÜ (DİŞ 6) | ÖLDÜ |
| M8 | integrity: tutar denetimi devir mahsubunda yok | devir-d4a4-bekleyen | ÖLDÜ (DİŞ 6) | ÖLDÜ |
| M9 | apply: Mahsup Ayırımı yine "yazılamayan" | devir-d4a4-bekleyen + devir-d4a3-kuyruk | ÖLDÜ | ÖLDÜ |
| M10 | devir sütunu lib/devir dışında yazılır | devir-d4a4-kilit-istisna | ÖLDÜ | ÖLDÜ |
| M11 | apply: ≤K kapanmış tahsil kaydı budanmaz | devir-d4a4-evrak-tahsil | ÖLDÜ (4 kırmızı) | ÖLDÜ |
| M12 | apply: budama fazla (bütün kapanmış / bekleyen) | devir-d4a4-evrak-tahsil | ÖLDÜ | ÖLDÜ |

12 / 12 öldü (M4 test eklendikten sonra). (b) / (e) için ürün kuralı yok (yalnız test listesi) → mutant M10 (tarayıcı); (c) için ürün değişikliği yok → mutant yok.

## §9 Hız (100 bin; `betik-hiz-kapi.sh.txt` 7 tekrar, `betik-mutabakat-hiz.sh.txt` 5 ölçüm; ortanca ms)

DİKKAT: bütün koşular `flock -x` altında, ama makinenin yükü 2,0–2,8 → kural gereği (yük > 2) **GEÇERSİZ**; değerler yalnız yön için. Yükün bir kısmı KENDİ HATAM: ölçüm sürerken
bitişi beklemek için kurduğum kabuk döngüsü (`until grep …; do read -t 5 < /dev/zero; done`) bir çekirdeği sürekli %100 kullanıyordu (ana oturum fark etti, ders 50 ihlali; döngü durduruldu,
bundan sonra yalnız bitiş bildirimi beklendi). Öbür kısım öbür ajanların e2e koşuları (chromium).

| Veri | Yol | Eski | Yeni | Not |
|---|---|---|---|---|
| devirsiz | Borç Yaz (UTC / İst.) | 200,4 / 168,8 | 159,0 / 171,3 | kapı yolu scoped |
| devirsiz | banka hesabı yazımı | 9,1 / 7,6 | 7,2 / 7,2 | scoped |
| devirsiz | Banka Fişi | 14,0 / 16,2 | 10,5 / 10,4 | scoped |
| devirsiz | Bankaya Tahsile Ver | 25,0 / 21,2 | 16,5 / 18,7 | scoped |
| devirli | dört yazım | 2.559–2.810 | 2.481–2.839 | kapı yolu full (taban sapması — zorla devrin Mutabakat kırmızıları); ±%10, yön yok |
| devirsiz | Mutabakat Testi | 8.918 | 7.740 | yanıt AYNI |
| devirsiz | Ana Defter (tam) | 3.859 | 3.503 | yanıt AYNI |
| devirli | Mutabakat Testi | 2.669 | 2.735 | yanıt AYNI |
| devirli | Ana Defter (tam) | 1.247 | 1.441 | yanıt AYNI; yük > 2 → GEÇERSİZ, +%16 doğrulanmadı (yeniden ölçülmedi: bitişte yük 3,2) |

## §10 Ekran görüntüleri
Yok — istemci dosyası değişmedi; değişen davranış devrin durma / geçme yolu ve Mutabakat sonucu (sayılar §6–§7).

## §11 DEVİR NEDEN DURDU (programın cümlesiyle AYNEN)

- KALDIRILAN (bu veri için): "Açılışı Henüz Yazılamayan Kalem Var — Şu kalemlerin yeni yıla açılışı programın bu sürümünde henüz yazılamıyor: Mahsup Ayırımı (2 kalem, 350,00 TL)" — Mahsup Ayırımı artık
  bu listeye girmez. İleti şablonu (`lib/devir/iletiler.mjs` "yazilamayan-kalem") değişmedi; öbür kalemler (KDV ve Vergi Açılışı, Öbür Alt Defter Açılışı, …) için aynen çıkar.
  Not: `routes/devir.mjs` UNWRITTEN_MONEY'de "mahsup-ayirimi" adı kaldı (artık üretilmiyor; dosya bu turun sınırında belirsiz olduğu için dokunulmadı — SONRAKİ SÜRÜME temizlik).
- DAHA AZ ÇIKAN: "Devir Denetimi Tutmadı — Hazırlanan kopyalarda devrin denetimi tutmadı: Mutabakat Testi (Yeni Yıl). Denetimi tutmayan devir arşivin ve yeni yılın bakiyelerini bozar; devir uygulanmadı."
  — Ocak'ta eski faturaya bağ / mahsup olan şirkette ve K'de açık evrağın ≤K Bankadan Geri Al'ı olan şirkette artık çıkmaz; K'de BANKADA tahsilde evrak olan şirkette hâlâ çıkar (D4a TUR 5'E).
- AYNEN (100 bin veride takas başlatma reddi, değişmedi): "Devir için son işlem tarihinde (31.12.2026) hesabı atanmamış banka / POS bakiyesi var: 102.00 Hesabı Atanmamış Eski Hareketler borç yönünde
  3.989.613,41 TL ve 108.00 Hesabı Atanmamış Eski Hareketler borç yönünde 55.832.433,27 TL. Hesabı atanmamış eski banka ve POS hareketlerinin bakiyesi programın bu sürümünde yeni yıla açılış olarak
  taşınamıyor; devredilirse yeni yılda kaybolur, bu yüzden devir başlatılmadı. Yapılacaklar: (1) Hesabı Atanmamış Eski Hareketler'de her banka hareketini “Bu Hesaba Ata” ile bir banka hesabına
  atayın; POS / kart hareketleri için “Bankaya Geçmiş Say” ya da “Kart Borcuna Aktar”ı kullanın. (2) Hareketler kilitli dönemdeyse önce Dönem Kilidi'ni bu hareketlerin tarihinden önceye çekin.
  (3) Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın. Gidilecek yer: Banka › Hesabı Atanmamış Eski Hareketler. Verileriniz değişmedi."
- EKLENEN neden YOK.

## §12 KULLANICIYA SORULMALI

S-D4A4-1 (stok değeri; 100 bin veride 903 ürün, ±0,02 TL / ürün, toplam 519 farkı −7,97 TL): devir stok açılışını "değer ÷ miktar" tam ondalık birim fiyatla yazıyor; Mutabakat'ın stok açılış denetimi ve
açılış karşılığı birim fiyatı 4 haneye yuvarlayıp miktarla çarpıyor → birim fiyatı 4 haneye sığmayan üründe denetim ±kuruş sapıyor, takas şartı bu yüzden de duruyor.
- A) Devrin açılışı kuruşu kuruşuna değeri taşır (arşiv kapanış değeri = yeni yıl açılış değeri); denetim "değer" üzerinden karşılaştırır (birim fiyat yalnız gösterim). Yaygın programlarda devir
  satırı tutar (değer) ile taşınır, birim maliyet tutar ÷ miktar diye türetilir (hafızadan değil — doğrulanmadı; bu satır yalnız öneri gerekçesi).
- B) Devir her ürüne iki açılış hareketi yazar (4 haneli birim fiyatla miktar × fiyat + kuruş farkı için ayrı değer düzeltmesi).
- C) Uç durum böyle kalsın (BİLİNEN SINIR) — devir bu verilerde durmaya devam eder.
- ÖNERİ: A (değer korunur, tek satır, ekran / rapor sayısı değişmez; denetim kuralı değişir — lib/integrity.mjs stok bloğu + lib/ledger-opening.mjs, bu turun sınırı dışı).

## §13 BAŞ MİMAR KARARI GEREKİYOR

1. **invoice:cheque (100 bin: 5 satır)** — devir bağ listesi (`lib/devir/plan-reader.mjs` linksAfter) evrağın fatura bağını (`cheques.invoice_id`, Kapatılacak Fatura ile bağlanan evrak) içermiyor →
   yeni yılda evrak budanmış ≤K faturaya bağlı kalıyor. Düzeltme açık: bağ listesine eklenir (açık kalemse devir kalemine, kapanmışsa '' + arşiv başvurusu). Karar gereken yan etki: evrağın
   "faturaya bağlı" düzenleme kilidi / ekrandaki bağ metni yeni yılda arşiv başvurusuna döner (UX18 kuralı). Öneri: düzelt, ekran metni "Arşiv 2026 · Fatura No …" (B1 ile aynı).
2. **cheque:collections pending (100 bin: 8)** — K'de BANKADA olan evrağın ≤K verilme kaydı yeni yılda kalıyor ama verilme başlığı (fin_events ≤K) budanıyor ve verilme tarihi yeni yıl banka hesabının
   açılışından (01.01.2027) önce. Seçenekler: (a) kayıt yeni yılda devrin gününe taşınır (given_date = K+1, başlık devir olayına bağlanır — Ana Defter zaten öyle türetiyor, devirDates); (b) Mutabakat
   denetimi devir olayını verilme başlığı sayar. Öneri (a) (tek kaynak, Ana Defter ile aynı tarih). Para tutarı değişmez (tarih / başlık bağı) — kural sorusu değil, tasarım.
3. **336.90 (Sınıflandırılmamış Tahsilatlar — kayıt tahsilatı; +38.675.590,36)** — planda `digerAltDefter` (kayit-tahsilati); yeni yılda yazılacak alt defter yeri yok → göç gerekiyor. Göç bu
   turda YASAK. Öneri: kayıt tahsilatı alt defterine "açılış" satırı (yeni tablo / sütun) — ayrı tur.
4. **Yeni yılda devir kalemine bağlı tahsilatın düzeltilmesi bağı SESSİZCE boşaltıyor** (B1 ihlali; `routes/accounts.mjs` hareket düzeltmesi — sınır dışı). Kanıt: `devir-d4a4-bekleyen` son testi
   (BİLİNEN: PUT 200, `invoice_id` → ''). Öneri: düzeltme yolu `devir-<yıl>-kalem-inv:` hedefini geçerli bağ saysın (D5 / D4c turu).

## §14 SONRAKİ SÜRÜME
- `donmus-defter-bellek-250` B4'ün B3'e ardışık bağımlılığı (B3 düşerse B4 yanlış yerde kırmızı) — test düzeni; ürün değil (2.5.1'E BIRAK kuralının ruhuyla).
- `routes/devir.mjs` UNWRITTEN_MONEY'deki ölü "mahsup-ayirimi" adı.

## §15 DOĞRULANMADI
- Hız: bütün ölçümler yük 2,0–2,8'de (öbür ajanlar) → kural gereği geçersiz; özellikle devirli Ana Defter (tam) 1.247 → 1.441 ms (+%16, yanıt aynı) yük altında; yeniden ölçülmedi (bitişte yük 3,22 / 4 çekirdek) — DOĞRULANMADI, ana oturum aynı kopyayla önce / sonra ölçmeli (ders 53). Ana oturumun `kabul.sh` ölçümü gerekir.
- Devirli 100 bin veride kapı yolu "scoped" ölçülemedi (zorla devrin yeni yılında Mutabakat kırmızıları → full).
- (c) iş parçacığı için yaşayan / ölen mutant yok (ürün değişikliği yok).

## §16 DENENMEYEN
- 2a (atanmamış banka / POS açılışı — S-D4B2-1 = A) ve 2b (şüpheli ≤K) — yetişmedi (D4a TUR 5'E).
- 2d'nin invoice:cheque, cheque:collections pending, 336.90, stok — kod yazılmadı (§12, §13).
- Windows (CI) — çalışma dalına gönderme yok; ana oturum.
- e2e / ekran yürüyüşü — istemci değişmedi.

## §17 CI listesine eklenecek
Yok — yeni testler `npm test` kalıbına (`test/**/*.test.mjs`) giriyor; ci.yml'ye adım gerekmiyor.

## §18 Kılavuz metni önerisi
Gerekmez (kullanıcı ekranı ve iş akışı değişmedi; devir yalnız bu verilerde artık durmuyor).

## §19 'D4a TUR 5'E'
1. 2a S-D4B2-1 = A: 102.00 / 108.00 atanmamış bakiyenin K+1 açılışı (karşı 519) + takas başlatma reddinin kalkması.
2. 2b şüpheli ≤K: yeni yılda ≤K Al / karşılık maddesi üretilmez; açık kısım 128 / 129 açılışı (doubtful-gl.mjs + bank/doubtful.mjs SQL ikizi + ledger).
3. cheque:collections pending — §13-2 kararından sonra.
4. invoice:cheque — §13-1 kararından sonra.
5. stok açılışı / 519 −7,97 — §12 yanıtından sonra.
6. 336.90 — §13-3 kararından (göç) sonra.
7. Devir kalemine bağlı tahsilatın düzeltilmesi — §13-4.

## §20 TAM TEST (dört parça, UTC; `betik-tam-test.sh.txt`)

Commit 6caddc1f3, TZ=UTC, `node tools/kanit.mjs kos d4a4-tam-<n>`; 764 test dosyası, parça başı 191 (sıralı listeden dilim).

| Parça | Sonuç | geçti / toplam | başarısız | iptal | atlanan |
|---|---|---|---|---|---|
| 1 | GEÇTİ, çıkış 0 | 1.821 / 1.821 | 0 | 0 | 0 |
| 2 | GEÇTİ, çıkış 0 | 1.542 / 1.542 | 0 | 0 | 0 |
| 3 | GEÇTİ, çıkış 0 | 1.903 / 1.903 | 0 | 0 | 0 |
| 4 | GEÇTİ, çıkış 0 | 1.616 / 1.616 | 0 | 0 | 0 |
| Toplam | | 6.882 / 6.882 | 0 | 0 | 0 |

Kırmızı yok → tabanda karşı koşu gerekmedi. İstanbul saat diliminde tam test KOŞULMADI (değişen alanın testleri iki TZ'de koşuldu, §4–§7). Windows: CI'de (ana oturum).
Kanıt: `d4a4-tam-{1..4}.json|log`, `d4a4-tam-parca-{1..4}.txt` (dosya listeleri), `betik-tam-test.sh.txt`.

## §21 Commit listesi ve dal ucu

Taban `t252-d4a4-taban` = 8e7532ee8. Hepsi `claude/ajan-252-d4a4`'e gönderildi (zorla gönderme yok; çalışma dalına / master'a / etikete gönderme yok).

| Commit | Konu |
|---|---|
| 2fc6e0b23 | Tasarım: 8 kırmızının kök nedeni, 100 bin sınıf tablosu (taban), nasıl bozulur |
| 88adefa54 | Ana Defter devir okumaları süzgeçle ve yalın satırla (a/d); kilit izi / damga istisnası (b/e) |
| 6cf84bc1a | Test: iş parçacığı = canlı (c); kapı süzgeçli = süzgeçsiz |
| 98ab7b4b3 | Kanıt: 8 kırmızı, 100 bin sınıf tablosu, kapı hızı, devirsiz eşdeğerlik |
| 3575293bd | 2c: Mutabakat fatura kapama bağı / mahsup denetimi devir kalemini tanır; Mahsup Ayırımı takası durdurmaz |
| 0c579311b | 2c sıkılaştırma: başvurusuz boş ve sıfır tutarlı mahsup yine kırmızı |
| 3cc69bf75 | 2d: açık evrağın ≤K kapanmış tahsil kaydı yeni yıla taşınmaz |
| 3662510ce | Kapı testi: K'de bankada evrağın tahsil kaydı süzgeçli türetmede de devrin gününde |
| 6caddc1f3 | d4b2-takas komşu testi: bekleyen örneği K'de bankada tahsilde evrak (BEKLENTİ BİLEREK DEĞİŞTİ) |
| 3e7a6dcb1 | Kanıt: 2c / 2d / kapı / d4b2, komşu, mutasyon, kâhin, 100 bin sınıf, hız, tam test |
| (bu rapor) | Rapor: D4a TUR 4 — dal ucu bu commit'tir |

## §22 Ana oturumun yeniden koşacağı komutlar

```
cd <sınama ağacı>
# 8 kırmızı + yeni testler (iki TZ)
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test --test-concurrency=1 \
  test/banka-210-kapi-plan.test.mjs test/defter-kaynak-iz-250.test.mjs test/devir-d3-damga-kaynak.test.mjs test/donmus-defter-bellek-250.test.mjs \
  test/devir-d4a4-kilit-istisna.test.mjs test/devir-d4a4-is-parcacigi.test.mjs test/devir-d4a4-kapi.test.mjs test/devir-d4a4-bekleyen.test.mjs \
  test/devir-d4a4-evrak-tahsil.test.mjs test/devir-d4a3-kuyruk.test.mjs test/devir-d4b2-takas.test.mjs; done
# eski kod kırmızısı: taban kopyasına yalnız devir-d4a4-bekleyen + devir-d4a4-evrak-tahsil kopyalanır (beklenen: 1/7 ya da 1/8 "invoice:offset"; 1/5 "(withdrawn): verilme başlığı yok")
# komşular: betik-komsu.sh.txt (A1 / A2 / B × iki TZ); mutasyon: betik-mutant.py.txt; kâhin: npm run test:kahin-cari; npm run test:kahin-defter; node test/bagimsiz/muhasebe-surucu/kos.mjs
# 100 bin sınıf tablosu: OLCUM_PAROLA=… bash betik-sinif-yeni.sh.txt; hız: OLCUM_PAROLA=… flock -x <scratchpad>/olcum.lock bash betik-hiz-kapi.sh.txt <çıktı>; betik-mutabakat-hiz.sh.txt
```
