# Birleşik düzeltme turu — D (devir) — RAPOR (2.5.2, 10.12.2026)

Taban `t252-s7-d` (c319431b4) · yedek dalı `claude/ajan-252-birlesik-d` · görev metni `docs/devir/2.5.2-DEVAM/birlesik-d-istem.txt` · tasarım notu `birlesik-d-tasarim.md`.
Kanıt: `docs/kanit/2026-12-10/birlesik-d-0 … birlesik-d-10` (+ `birlesik-d-eiv` ana oturumun betiği). Ortam: dört çekirdek; diğer ajanlar (K, KC-39) yüzünden 1 dk yük tur boyunca 3,7–10 arası gezdi — bütün koşular `yuk-kilit.sh` sarıcısıyla.

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra) — YALNIZ DEVİRLİ DOSYADA / DEVİR SIRASINDA

| # | Ekran / yol | Önce (taban) | Sonra | Karar |
|---|---|---|---|---|
| 1 | Yıl Sonu Devri › ön izleme / Devri Uygula | Aralık KDV mahsubundan SONRA Aralık'a KDV'li kayıt girilmiş (ör. 28.12 satış 100 + 20 KDV) dosyada devir DURMUYOR (`durdurur []`), mahsup bayat kalıyor; fark yeni yılda hiçbir mahsupla kapanamaz | Devir DURUR — "Mahsuptan Sonra Değişen KDV Ayı Var" (dört alanlı ileti, §6); Geri Al + yeniden mahsup → devir TAMAM. Önceki yılın aynı durumu durdurmaz, UYARIR | S-DKD2-2 = A |
| 2 | Yıl Sonu Devri | Faturaya BAĞLI, K'de bankaya geçmemiş POS tahsilatlı dosyada devir 4 / 4 DURUYOR: 'Devir Denetimi Tutmadı' — "yeni yılın Mutabakat Testi kırmızı … “Fatura kapama bağı ve mahsup fişleri” maddesi 1 kayıtta tutmadı" | Devir TAMAM; yeni yıl sayıları bağsız eşiyle (ivB) ve devirsiz eşle AYNI (Gecikmiş 20.01: 200 / 500; Açık Faturalar yalnız F0 100 (+ kısmi 500'de F1 300); bakiye 300 / 600); Mutabakat canlı / arşiv / yeni yıl yeşil | BM-EIV-YU ((e)-iv); yeni para kuralı yok |
| 3 | Rapor Merkezi › Açık Faturalar (devirli dosya) | K'de açık iade belgeleri (alıştan / satıştan) GÖRÜNMÜYOR — Açık Alacak 0, Açık Borç 0 (devirsiz 190 / 120) | Görünür: 'Alacak (Alıştan İade)' 120 ve 70, 'Borç (Satıştan İade)' 120 — Açık Alacak 190, Açık Borç 120 = devirsiz | BM-KTAIADE-R (a) |
| 4 | Yıl Sonu Devri (plan) · cari kartı kalemleri · Açık Faturalar | K'de açık SATIŞTAN iade net satıra eriyordu (ayrı kalem yok) | Ayrı devir kalemi: alacak yönlü 120, ödeme rolünde, vade 16.12 (asıl gün); bakiye / defter değişmez (net satır 120 küçülür). İade K'de borç sırasında tükenmişse (aynı carinin açık satışı) kalem YAZILMAZ | BM-KTAIADE-R (c) |
| 5 | Alacak Yaşlandırma (devirli dosya) | Şüpheli alacak devir satırı devir gününden yaşlanıyordu: Şüpheli Faturasız / Faturalı 600'leri '1–30 Gün'de; v2.5.1 fikstüründe Şüpheli Müşteri 1–30 1.300 + 90+ 500 (devirsiz 90+ 1.800) | Satır ASIL günüyle (faturasızda hareket günü, faturada vade) yaşlanır: devirli = devirsiz (61–90 1.000 / 31–60 1.000; v2.5.1'de 90+ 1.800) | BM-KTB-R (a), BAŞ MİMAR KARARI B |

Devirsiz dosyada değişen sayı / ileti YOK (100 bin veride altı okuma eski = yeni bayt bayt, iki TZ — §14; kâhin cari taban = sen — §11).

## 2. DEĞİŞEN DOSYALAR (t252-s7-d..dal ucu)
- `server/lib/devir/plan-reader.mjs` — `facts.kdvMahsupSonrasi` olgusu (KTA-2 öneri yaması uyarlandı: `kdvMahsupsuzAylar`'ın ay tablosu ikinci kez okunmadan `kdvMahsupSonrasiAylar`'a verilir).
- `server/lib/devir/apply.mjs` — `posTraceBondsOf` / `posTraceBondsCut`: yeni yıla İZ olarak kalan ≤K POS cari satırının ≤K belge bağı '' + `archive_refs` başvurusu (9b'nin biçimi; B1 bağ sessizce kopmaz); 7. adımda şüpheli satırın `due_date`'i plan vadesinden.
- `server/lib/devir/renew.mjs` — Devri Yenile 3b: iz bağının arşiv başvurusu yeni çalışmaya taşınır (TEK başvuru).
- `server/lib/devir/plan.mjs` — (c) K'de açık satıştan iade ayrı kalem (`returnDocOf` ile tek anlamlı eşlenen); şüpheli satırına `vade` = asıl gün (birden çok kalemde EN ESKİ).
- `server/routes/report-center.mjs` — devirli açık kalem kolunda `returns: true` (öneri yaması AYNEN).
- Testler: yeni `test/birlesik-d-kdv-olgu-252`, `-eiv-pos-bag-252`, `-ktaiade-252`, `-ktb-supheli-252`, `-pos-iptal-252`; BEKLENTİ BİLEREK DEĞİŞTİ: `test/devir-ktaiade-c-iade-kalemi` (satıştan iade kalemi artık var), `test/devir-ktb-tur11-kabul` (şüpheli satır vadesi `2026-09-01`, 'ayrık tutma' kaldırıldı).
- `test/bank-post-izinli.json` — K6 statik izin listesine `posTraceBondsCut` satırı (tür 'ayri-baglanti', keepPosTrace ile aynı gerekçe düzeni). Komşu p00 iki TZ'de 163 / 164 yakaladı (§15); düzeltmeden sonra iki TZ 6 / 6.
- Yazılmadı: integrity.mjs, bank/**, pos.mjs, invoices.mjs, hof-devir.js, receivable-aging.mjs (okuyucu zaten `due_date`'i kullanıyor), göç YOK.

## 3. TARAMA (git grep — değişen işlevlerin çağıranları)
- `kdvMahsupSonrasiAylar`: preflight.mjs (tanım + tüketici 450–456), plan-reader.mjs (yeni çağıran). Başka çağıran yok.
- `posTraceBondsOf/Cut`, `keepPosTrace`: yalnız apply.mjs + renew.mjs (3b).
- `returnDocOf`: plan.mjs içi (açık alıştan iade kolu + yeni satıştan iade kolu).
- `devirOpenInvoiceItems`: report-center.mjs (Açık Faturalar raporu); `openInvoiceItems({ returns })` öbür çağıranları (invoices.mjs Açık Faturalar ekranı) zaten `returns: true`.
- Şüpheli satır `due_date`: okuyanlar receivable-aging.mjs (`CASE … due_date`), obligation-queue (gecikmiş — vadeyi okur: aynı gün sınıfı, sonuç §5 kart = devirsiz), Devir Raporu (kalem listesi). Komşu listesi `docs/kanit/2026-12-10/birlesik-d-10/komsu-liste.txt` (171 dosya).

## 4. KDV OLGUSU TABLOSU (test/birlesik-d-kdv-olgu-252; iki seçenek × iki TZ)
| Durum | Tabanda | Sende | İleti (AYNEN, sende) |
|---|---|---|---|
| bayat — Aralık mahsubundan sonra 28.12 satış 100 + 20 | devir sürer (`durdurur []`) — KIRMIZI | DURDURUR; Geri Al + yeniden mahsup → TAMAM | başlık "Mahsuptan Sonra Değişen KDV Ayı Var"; ne oldu "Aralık 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı)"; neden "Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor"; ne yapmalı "KDV Mahsup Fişi … penceresinin mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin" → "Aralık 2026'yı yeniden mahsup edin" → yeniden başlat |
| alisiade — mahsuptan sonra Aralık alışının iadesi (KDV'si 391'e) | KIRMIZI | DURDURUR — "Hesaplanan KDV 100,00 TL iken 160,00 TL oldu (60,00 TL arttı)" | aynı dört alan |
| onceki — 2025-12 mahsuptan sonra değişti | KIRMIZI (uyarı yok) | durdurmaz, UYARIR ("Aralık 2025 KDV mahsubundan sonra …"; başlık "Önceki Yıl KDV Mahsubundan Sonra Değişiklik Var"); devir TAMAM | |
| temiz | yeşil | yeşil — ne durdurma ne uyarı | |
Sayılar: taban iki TZ 1/4 (3 kırmızı, neden `durdurur []`), sen iki TZ 4/4. Sürücü s188 (sur8 4075481ae): taban `# tests 9 / fail 1` ('RED #7 devir: kâhin DEVIR_KDV_MAHSUBU · program kabul → P'), sen iki TZ `# tests 95 / fail 0` (birlesik-d-1/sur8-s188-yeni-*.log).

## 5. (e)-iv TABLOSU (40 koşu: 2 TZ × banka POS'u / ödeme kuruluşu × 800 / 500 × ii devirsiz, iv, ivB × iki seçenek; `birlesik-d-2/eiv-matris-tablo.md`, FARK / HATA 0)
| Düzen | Devir | Mutabakat (canlı / arşiv / yeni yıl) | 20.01 kalemler | Gecikmiş 08.01 / 20.01 | Açık Faturalar | Bakiye |
|---|---|---|---|---|---|---|
| ii devirsiz (referans), 800 | — | [] / [] / [] | payment 08.01 200 · F0 25.01 100 | 0 / 200 | 001 100 | 300 |
| iv (bağlı) × 2 seçenek, 800 | TAMAM (taban: DURDU 'Devir Denetimi Tutmadı') | [] / [] / [] | payment 08.01 200 · entry 25.01 100 | 0 / 200 | 001 100 | 300 |
| ivB (bağsız) × 2 seçenek, 800 | TAMAM | [] / [] / [] | aynı | 0 / 200 | 001 100 | 300 |
| ii devirsiz, 500 | — | [] | F1 30.12 300 · payment 200 · F0 100 | 300 / 500 | 002 300 · 001 100 | 600 |
| iv / ivB × 2 seçenek, 500 | TAMAM | [] | entry 30.12 300 · payment 200 · entry 100 | 300 / 500 | 002 300 · 001 100 | 600 |
İki TZ ve banka POS'u / ödeme kuruluşunda AYNI. F1 yeni yılda yok (arşivde; 404). Kalıcı test `test/birlesik-d-eiv-pos-bag-252` 13 test (dört kombinasyon + Devri Yenile → Geri Al → eski yıl AYNEN): taban iki TZ 4/13 (neden: devir 'Devir Denetimi Tutmadı' — invoice:offset), sen iki TZ 13/13. Fark (ii ↔ iv) yalnız kalem türü adı (F1/F0 ↔ 'entry' — devir kalemleri; tutar, gün, gecikmiş aynı).

## 6. DEVİR NEDEN DURDU (değişen / yeni iletiler)
- YENİ (durdurur): "Mahsuptan Sonra Değişen KDV Ayı Var" — dört alan §4'te AYNEN. Önce: ileti YOK, devir sürüyordu.
- YENİ (uyarır): "Önceki Yıl KDV Mahsubundan Sonra Değişiklik Var" — neden "Önceki yılların ayları devri durdurmaz: mahsuptan sonraki fark dönemiyle birlikte açılış olarak yeni yıla devreder ve yeni yılda o ayın mahsubu yapılamaz"; ne yapmalı "Bu ayın vergisi program dışında düzeltildiyse bir şey yapmanız gerekmez; devir sürer" + Geri Al / yeniden mahsup adımları.
- KALKAN (e-iv dosyasında): "Devir Denetimi Tutmadı — yeni yılın Mutabakat Testi kırmızı çıktı. Fark: Yeni yılda Mutabakat Testi'nin “Fatura kapama bağı ve mahsup fişleri” maddesi 1 kayıtta tutmadı." — artık çıkmaz (devir tamamlanır).
- İletilerin metni / kodu preflight.mjs'te KTA-2'den beri vardı (tüketici); bu tur olguyu üretti. Ekranda okunması: §19 (ana oturum yürüyüşü).

## 7. KTA-IADE TABLOSU (test/birlesik-d-ktaiade-252; `birlesik-d-3/ktaiade-once|sonra.jsonl.txt`; UTC; İST aynı)
| Madde | Devirsiz referans | Devirli ÖNCE | Devirli SONRA |
|---|---|---|---|
| (a) Rapor Merkezi açık kalem | 3 satır: Alıştan İade 120 (Bir), 70 (İki), Satıştan İade 120; Açık Alacak 190 / Açık Borç 120 | 0 satır; 0 / 0 | 3 satır; 190 / 120 (iki seçenek) |
| (c) K'de açık satıştan iade | M: kalem payable 16.12 120; bakiye −120 | ayrı kalem YOK (net satırda) | ayrı kalem alacak yönlü 120 vade 16.12; bakiye −120, gecikmiş 0 |
| (c) EK: iade K'de tükenmiş (M'nin açık 600 satışı) | Açık Alacak 470 / Açık Borç 0; M 280 | (ölçüm betiği FIS sıra kuralına takıldı — kalıcı testin tabanda kırmızısı kanıt: test 2 'ayrı kalem yazılmaz') | kalem YOK; 470 / 0; M 280 = devirsiz |
| (b) Alacak Yaşlandırma dilimi | Vadesi Gelmemiş 120 / 70 | 1–30 Gün 120 / 70 | DEĞİŞMEDİ (1–30) — KULLANICIYA SORULMALI 1 |
Kart / Mutabakat: S1 120 / 120, S2 70 / 70, M −120 / 0; Mutabakat [] — önce = sonra = devirsiz. Kalıcı test: taban iki TZ 2/5 (kırmızılar: devirli Açık Faturalar'da iade yok; tükenmiş iade ayrı kalem), sen iki TZ 5/5; `test/devir-ktaiade-c-iade-kalemi` BEKLENTİ BİLEREK DEĞİŞTİ; iade komşuları iki TZ 92/92.

## 8. KTB TABLOSU (test/birlesik-d-ktb-supheli-252 + test/devir-ktb-tur11-kabul; 05.01.2027)
| Veri | Devirsiz | Devirli ÖNCE | Devirli SONRA |
|---|---|---|---|
| Şüpheli Faturasız (1.000 20.10; şüpheli 600) | 61–90 1.000, Şüpheli 600 | 61–90 400 + 1–30 600 | 61–90 1.000 (satır vadesi 2026-10-20) |
| Şüpheli Faturalı (fatura 25.09, vade 20.11; şüpheli 600) | 31–60 1.000 | 31–60 400 + 1–30 600 | 31–60 1.000 (vade 2026-11-20) |
| v2.5.1 gerçek verisi (tur11) Şüpheli Müşteri | 90+ 1.800 | 1–30 1.300 + 90+ 500 | 90+ 1.800 (vade 2026-09-01) |
| Şüpheli İki Kalem (1.000 20.08 + 1.000 20.11; şüpheli 1.500) — m12'nin eksik testi | 90+ 1.000, 31–60 1.000 | şüpheli 1.500 1–30 | 90+ 1.500 + 31–60 500 — KULLANICIYA SORULMALI S-BRLD-2 (§20; öneri C = BİLİNEN SINIR) |
Kart (bakiye / gecikmiş), özet, Toplam, Toplam Gecikmiş, Şüpheli sütunu: devirli = devirsiz (her satır). 'Faturasız Alacak' sütunu karşılaştırma dışı (B5 / D5 bilinen sınırı). Sayılar: taban iki TZ 7/11 → (m12 eki sonrası) 2/6 + tur11; sen iki TZ 11/11 ve 6/6; komşu 32 dosya iki TZ 489/489. Nakit Akış Projeksiyonu 'Faturasız Cari Alacağı' (tur11 (d)(b)) değişmedi.

## 9. İPTAL DENEMESİ TABLOSU (DENE; `birlesik-d-5/iptal-oz-cikti.txt`; iki dünya × iki TZ; banka POS'u + ödeme kuruluşu)
| Dosya | Kısmen taşınmış satış iptali (void) | Satışın / tahsilatın silinmesi | Durum (bekleyen POS, 102 / 108 / 653, bakiye, stok, Mutabakat) |
|---|---|---|---|
| Devirsiz + Dönem Kilidi K | 409 pos-settled ("Bu POS tahsilatı bankaya geçti; müşteriye iade ise POS İadesi yapın.") | 409 period-locked | değişmedi; Mutabakat [] |
| Devirli (iki seçenek) | 409 pos-provision-expired ("Provizyon süresi geçti; iptal (void) yapılamaz. Müşteriye iade ise POS İadesi yapın.") / pos-settled | 409 devir-row / devir-closed | değişmedi; Mutabakat [] |
| Devirsiz kilitsiz (karşı örnek) | 409 pos-settled; silme 200 → satış 'void' | 200 | değişir (beklenen) |
Sonuç: devirli = devirsiz kilitli (ikisi de reddeder, durum aynı) → kod YOK, kalıcı test `test/birlesik-d-pos-iptal-252` (5 test; taban ve sen iki TZ 5/5 — gerileme bekçisi; m15 mutantını yakalar). İleti kodu farkı (pos-settled / period-locked ↔ pos-provision-expired / devir-row) → SONRAKİ SÜRÜME (2.5.3).

## 10. GİRDİ (D)
- s188 = İş 1 (KDV olgusu) — kapandı (§4).
- s174a (DENE + SINIFLA; `birlesik-d-6`): K'den sonra (03.01.2027) devirden önce kilitsiz yazılmış iade. 10.01 / 20.01 / 15.03 / 15.04.2027 × iki seçenek × iki TZ × taban / sen: bakiye 45.000, Gecikmiş borç 15.000 (15.04'te 45.000, taksit 30.000), kart Kalan 30.000, açık kalem (F2 15.000), Yaşlandırma, Mutabakat devirli = devirsiz. Fark yalnız açılışın DAĞILIMI: Cari Ekstre (devirsiz "Dönem başı bakiye 80.000" ↔ devirli Borç Toplamı 60.000 / Alacak Toplamı 30.000 / F2 20.000 / F1 30.000; genel toplam aynı) ve 120'de Ocak açılış fişi (80.000; kapanış 45.000 aynı) → para / gecikmiş / kart etkisi YOK → SONRAKİ SÜRÜME (2.5.3), kod yok. Sürücü s174a sende iki TZ `# tests 74 / fail 16`, P satırları tabanla AYNI (kâhinin K resmi ↔ programın K resmi; kâhin bakımına girdi).

## 11. KÂHİN (taban ↔ sen; kâhin DEĞİŞMEZ; `birlesik-d-7`, sen = sunucu kodu f6089d2ed'den beri aynı)
| Kâhin · TZ | Taban | Sen | Fark |
|---|---|---|---|
| cari · UTC | 136 senaryo, 30.721 denetim, 0 fark, 7 bilinen, 622 yapım aşaması, 0 yakalanmayan mutasyon, çıkış 0 | AYNI (günlük satır satır aynı; yalnız ham çıktı yolu farklı) | 0 |
| cari · İstanbul | aynı sayılar, çıkış 0 | AYNI (`diff`: yalnız ham çıktı yolu satırı) | 0 |
| defter · UTC | 187 denetim, 0 fark, 0 atlanan / reddedilen olay, 0 yakalanmayan mutasyon, çıkış 0 | AYNI (yalnız ham çıktı yolu) | 0 |
| defter · İstanbul | aynı sayılar, çıkış 0 | AYNI (yalnız ham çıktı yolu) | 0 |
Yapım aşaması (622) paket dağılımı ve tek tek sonuçları taban = sen (günlükler satır satır aynı) — bu turun değişiklikleri kâhinin hiçbir denetimini değiştirmedi; KTB / KTA-IADE / (e)-iv / KDV olgusu kâhin senaryolarında yok (kâhin bakımına girdi §23).

## 12. MUTANT TABLOSU (ayrı kopya `/root/destek-ortam/birlesik-d/mut`, DİSKTE; iki TZ; `birlesik-d-9`)
| Mutant | Değişiklik | UTC | İST | Yakalayan test (kırmızı nedeni) |
|---|---|---|---|---|
| m01 kdv-olgu-yok | olgu üretilmez | 3/4 kırmızı | 3/4 | kdv-olgu: bayat / alisiade 'durdurur []'; onceki uyarı yok |
| m02 kdv-olgu-yanlis-ay | olgu bir ay kaydırılır | 2/4 | 2/4 | bayat, onceki |
| m03 pos-bagi-korunur | iz satırının ≤K bağı korunur ((e)-iv geri gelir) | 9/13 | 9/13 | devir 'Devir Denetimi Tutmadı' (invoice:offset) — DOĞRUDAN iddia da (iz bağı '' + arşiv başvurusu) |
| m04 arsiv-basvurusu-yok | bağ kesilir, başvuru yazılmaz | 9/13 | 9/13 | arşiv başvurusu F1'i göstermiyor |
| m05 yenile-tasimaz | Devri Yenile başvuruyu taşımaz | 1/13 | 1/13 | Yenile testi (başvuru TEK, yeni çalışmayla) |
| m06 iade-satiri-raporda-yok | report-center `returns: false` | 3/8 | 3/8 | ktaiade (a) Açık Faturalar |
| m07 iade-kalemi-yazilmaz | satıştan iade kalemi yok | 4/8 | 4/8 | ktaiade (c) |
| m08 iade-kalemi-iki-kez | kalem iki kez | 3/8 | 3/8 | ktaiade (c) / plan değişmezi |
| m09 yaslandirma-devir-gunu | receivable-aging vade yerine tarih | 10/23 | 10/23 | ktb + tur11 dilimler |
| m10 supheli-devir-gunu | şüpheli vade = devir günü | 6/11 | 6/11 | ktb vade iddiası + dilimler |
| m11 supheli-kayit-gunu | vade = şüpheli kaydın günü | 6/11 | 6/11 | ktb (S1 20.12 / S2 15.12 → 1–30) |
| m12 supheli-en-gec-gun | birden çok kalemde EN GEÇ gün | İLK KOŞU YAŞADI (11/11) → eksik test eklendi → 2/14 | 2/14 | ktb ikinci bölüm: vade 2026-11-20 ↔ beklenen 2026-08-20 |
| m13 supheli-fatura-tarihi | faturada vade yerine belge günü | 2/11 | 2/11 | ktb S2 90+ |
| m14 supheli-vade-yazilmaz | apply vadeyi yazmaz | 4/11 | 4/11 | ktb vade '' |
| m15 pos-iptal-devirli-kabul | bank-pos `voidable` denetimi kapalı | 2/5 | 2/5 | pos-iptal: devirli iptal 200 olur |
Yaşayan mutant: YOK (m12 eksik testle kapandı; commit 953652139). Mutant kopyası her mutanttan sonra geri yazıldı (cmp ile denetlendi).

## 13. HIZ (100 bin `/root/destek-ortam/temiz-100k`, her koşu taze kopya; `flock -x` ölçüm kilidi; iki sıra; `birlesik-d-8`)
Ölçümler GEÇERLİ: 1 dk yük UTC eski 1,38 / yeni 1,50; İST yeni 1,48 / eski 1,20 (hepsi < 2). Okumalar 3 kez, medyan ms (ilk soğuk okuma listede); "döngü" = olay döngüsü en çok (ms).
| Yol | UTC eski → yeni (eski önce) | İST yeni ← eski (yeni önce) | Hüküm |
|---|---|---|---|
| devirsiz Açık Faturalar (Rapor Merkezi) | 913 → 858 | 813 ← 838 | aynı |
| devirsiz Alacak Yaşlandırma | 2.019 → 2.150 | 1.725 ← 1.987 | aynı (sıra gürültüsü) |
| devirsiz Nakit Akışı (Genel Bakış) | 3.846 → 3.893 | 3.680 ← 3.358 | aynı |
| devirsiz Genel Bakış | 117 → 115 | 153 ← 140 | aynı |
| devirsiz Cari Listesi | 542 → 696 | 733 ← 604 | ±%20 iki yönde (gürültü; kod değişmedi) |
| devirsiz Mutabakat | 6.199 → 7.000 | 6.500 ← 6.833 | aynı (yönü sıraya bağlı) |
| devir ön izleme | 15.436 / 14.612 → 14.616 / 15.877 | 15.763 / 15.526 ← 18.220 / 17.725 | aynı |
| kuru koşu | 49.052 → 54.143 | 51.466 ← 53.933 | aynı |
| Devir Raporu PDF / Excel | 1.628 / 348 → 1.842 / 358 | 2.001 / 255 ← 1.745 / 243 | aynı |
| devir (takas) | 50.863 → 53.554 | 53.161 ← 58.118 | aynı |
| Devri Yenile | 88.733 → 82.749 | 84.716 ← 85.772 | aynı |
| devirli Mutabakat | 2.173 → 2.837 | 2.313 ← 2.418 | ikinci sırada yeni daha hızlı → sıra etkisi, kötüleşme YOK |
| devirli Alacak Yaşlandırma | 1.098 → 1.364 | 1.143 ← 1.177 | aynı |
| devirli Açık Faturalar / Nakit / Genel / Cari / kalıcı Devir Raporu | 65→73 / 2.085→2.117 / 53→46 / 484→536 / 52→81 | 71←63 / 2.459←2.074 / 43←54 / 442←496 / 65←57 | aynı |
Olay döngüsü en çok tabanla aynı düzeyde (devirsiz Mutabakat ~6,2–7,4 sn hem tabanda hem sende — önceden bilinen). BM-HIZ-D2: belirgin kötüleşme YOK. Bayt bayt devir ön izlemesi her iki kodda `DURDURUR []`, kuru koşu 'kırmızı değişmez YOK', yeni yıl Mutabakat 92 / 92, Devri Yenile sonrası Mutabakat [].

## 14. DEVİRSİZ BAYT BAYT (100 bin; eski ↔ yeni, sha (zaman alanları hariç); iki TZ — dört koşuda AYNI)
| Okuma | Taban | Sen |
|---|---|---|
| Rapor Merkezi Açık Faturalar | 5674d7eaa0681054 | 5674d7eaa0681054 |
| Alacak Yaşlandırma | 224930ff15e334b7 | 224930ff15e334b7 |
| Genel Bakış Nakit Akışı | a56e19d20cede2b5 | a56e19d20cede2b5 |
| Genel Bakış | 5160af773a183888 | 5160af773a183888 |
| Cari Listesi | 426c16298831b6e8 | 426c16298831b6e8 |
| Mutabakat | 11743c492233e611 | 11743c492233e611 |
DEVİRLİ dosyada tek değişen okuma: Alacak Yaşlandırma 7fe74e3deba48915 (taban) → 224930ff15e334b7 (sen) = DEVİRSİZ okumanın sha'sı — 100 bin veride devirli yaşlandırma artık devirsizle bayt bayt AYNI (KTB (a)). Öbür devirli okumalar (Açık Faturalar 879aee…, Nakit 2bb4d6…, Genel 0b4d3d…, Cari 8b9342…, Mutabakat 36b705…) taban = sen. Kalıcı Devir Raporu özeti her koşuda farklı (çalışma kimliği; taban ↔ taban da farklı — karşılaştırılamaz).

## 15. KOMŞU (`birlesik-d-10`; iki TZ; her parça `yuk-kilit.sh` + `timeout 1790` ile, kanit.mjs; 1 dk yük 3,9–12,2 — diğer ajanlar)
| Parça | İçerik | UTC | İstanbul |
|---|---|---|---|
| ders60 | ders 60'ın on dosyası (mutabakat / güvenilirlik) | 60 / 60, çıkış 0 | 60 / 60, çıkış 0 |
| tarayici | beş kaynak tarayıcı + şema kapısı + geri yükleme / yedek (ders 10 / 58) | 99 / 99 | 99 / 99 |
| p00 | komşu listesi 1. dilim (18 dosya) | İLK KOŞU 163 / 164 KIRMIZI → düzeltme → 164 / 164 | İLK KOŞU 163 / 164 KIRMIZI → 164 / 164 |
| p01–p09 | komşu listesinin kalanı (153 dosya; liste git grep ile, `komsu-liste.txt` 171 dosya) | 122, 112, 92, 107, 170, 242, 199, 232, 39 — hepsi geçti, 0 başarısız / iptal / atlanan | aynı sayılar, hepsi geçti |
| duman-mutabakat | `test/mutabakat/kos.mjs --islem 500 --tohumlar 2` | 2 / 2 tohum, çıkış 0 ("her işlemden sonra … kuruşu kuruşuna tutarlı") | 2 / 2, çıkış 0 |
| duman-guvenilirlik | `test/guvenilirlik/kos.mjs --islem 500 --tohumlar 2` | 4 / 4, çıkış 0 | 4 / 4, çıkış 0 |
**p00 kırmızısı (yeniden üretildi, NEDENİ okundu):** `test/banka-210-post-statik` "gerçek kod: liste dışında ham yazım yeri yok" — gerçek `['server/lib/devir/apply.mjs:432 UPDATE $ (posTraceBondsCut)']`, beklenen `[]` (K6: para tablosuna yazan her yer bank.post içinde ya da `test/bank-post-izinli.json`'da). Kök neden: İş 2'nin yeni işlevi izin listesine yazılmamıştı (ders 58 / 10 — tarayıcı testi dar testimde yoktu). Yazım devir KOPYASINDA, kopyanın kendi bağlantısında, yalnız bağ alanını '' yapar (para alanı yok) → keepPosTrace ile aynı tür 'ayri-baglanti' izin satırı eklendi (test/** — sınır içi). Düzeltmeden sonra `banka-210-post-statik` iki TZ 6 / 6, p00 iki TZ 164 / 164. Kırmızı ham çıktı `duzeltme-oncesi-kirmizi-p00-*`. Mutantlar bunu kapsamıyordu (statik test).

## 16. KURU BİRLEŞİM (`git merge-tree --write-tree HEAD <hedef>`; `birlesik-d-birlesim/kuru-birlesim.txt`)
İLK tur (dal ucu 953652139) dört hedefte çakışmasızdı; K dalı sonra ilerlediği için BİTİŞTE yeniden yapıldı (dal ucu 6c14bebbd, taban c319431b4):
| Hedef | Uç | Sonuç | Ortak dosya |
|---|---|---|---|
| claude/epic-thompson-w0lc2l | 4115222c1 (ortak ata 476cae1d2; 25 commit, server / client'a dokunmuyor) | çakışmasız (çıkış 0) | yok |
| claude/ajan-252-birlesik-k | 07f78882f (21 commit; server: integrity.mjs −30, obligation-queue.mjs; test: kta2-d81-iade-bag-252 değişti, devir-ktb-kilit-cari + fikstürü silindi) | çakışmasız (ağaç 21e1e2f07) | yok |
| claude/ajan-252-kc39 | 032e8c5e0 (yalnız test/bagimsiz/**) | çakışmasız | yok |
| claude/ajan-252-sur8 | 4075481ae (yalnız test/bagimsiz/muhasebe-surucu/**) | çakışmasız | yok |
Etkileşen testler D + K birleşik ağacında (yerel birleşim commit'i a3da7d423 = ağaç 21e1e2f07, ebeveynler 6c14bebbd + 07f78882f; GÖNDERİLMEDİ; ağaç `/root/destek-ortam/birlesik-d/birlesik`): 19 dosya — beş yeni birlesik-d testi, devir-ktaiade-c, devir-ktb-tur11, kta2-d81 / kdv-mahsup-sonrasi / kc37-pos-iade, devir-ktapos2, devir-kta-x-pos, devir-ktaiade-b-alis / -iade, mutabakat-cekirdek, mutabakat-yil-donumu, banka-210-post-statik, devir-d4a14-iade-kart, banka-210-gg2-devir → **UTC 174 / 174, İstanbul 174 / 174**, çıkış 0, 0 iptal / atlanan.

## 17. CI LİSTESİNE EKLENECEK
Yeni e2e YOK. Yeni node testleri (`test/birlesik-d-*.test.mjs`, beş dosya) `npm test` kalıbına zaten girer (test/*.test.mjs); ci.yml'ye ek gerekmez.

## 18. EKRAN GÖRÜNTÜLERİ — ALINMADI (DOĞRULANMADI)
İstemci kodu değişmedi (hof-devir.js, Rapor Merkezi ekranı aynı); değişen iletiler mevcut dört alanlı devir iletisi görüntüleyicisiyle, değişen satırlar mevcut Açık Faturalar tablosuyla gösterilir. Görüntü bu turda alınmadı (yük ve doğrulama ekonomisi — ekran yürüyüşü ana oturumda); stil denetimi gerekmez (yeni denetim yok). Adımlar §19.

## 19. EKRAN YÜRÜYÜŞÜ İÇİN (ana oturum; NOW 05.01.2027, K 31.12.2026)
1. KDV: Aralık 2026'da 1.000 + 200 KDV satış → KDV Özeti › Aralık 2026'yı mahsup et → 28.12 tarihli 100 + 20 KDV satış → Yıl Sonu Devri ön izleme: DURDURUR, başlık "Mahsuptan Sonra Değişen KDV Ayı Var", ne oldu "… Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı)" (tutar mahsup anındaki Hesaplanan'a göre). Mahsup listesinde Aralık 2026 › Geri Al → yeniden mahsup → ön izleme temiz → devir TAMAM. Devir Raporu'nda da ileti.
2. (e)-iv: Müşteri F1 800 (vade 20.12), 30.12 POS tahsilatı (banka POS'u, Kapatılacak Fatura F1) bankaya 08.01'de geçecek → devir TAMAM (önce 'Devir Denetimi Tutmadı'); yeni yılda Mutabakat yeşil; cari kartında 20.01'de Gecikmiş 200; Açık Faturalar'da F1 yok.
3. KTA-IADE: tedarikçiden alış 120, 16.12'de alıştan iade 120 (açık) → devir → Rapor Merkezi › Açık Faturalar: 'Alacak (Alıştan İade)' 120 satırı; Açık Alacak = devirsiz eşi.
4. KTB: Borç Yaz 1.000 (20.10), Şüpheli Alacak 600 (20.12) → devir → Alacak Yaşlandırma: 61–90 Gün 1.000 (önce 1–30 600 + 61–90 400).

## 20. KULLANICIYA SORULMALI
1. **S-BRLD-1 — açık alıştan iadenin Alacak / Borç Yaşlandırma dilimi (KTA-IADE (b); para / yaşlandırma okuması — ders 43).** Veri: tedarikçiden alış, 16.12.2026'da alıştan iade 120 (açık), rapor 05.01.2027. Devirsiz Alacak Yaşlandırma iadeyi 'Vadesi Gelmemiş 120' gösteriyor (iade belgesi hareket sayılmıyor, rapor gününe düşüyor); aynı devirsiz cari kartı aynı 120'yi GECİKMİŞ gösteriyor; devirli dosya '1–30 Gün 120' (belge günü). Seçenekler: **A** belge günü (16.12 → 1–30 Gün; devirli bugünkü; devirsiz yaşlandırma değişir — kartla tutarlı); **B** devirsizdeki gibi 'Vadesi Gelmemiş' (devirli okuyucu değişir; kartla çelişki sürer); **C** Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — devirli 1–30, devirsiz Vadesi Gelmemiş. Öneri: **C** (bu sürümde; açık alıştan iade seyrek, toplamlar ve kart aynı), 2.5.3'te A. Yaygın programlarda iade belgesi kendi tarihinden yaşlanır (doğrulanmamış genel bilgi — dayanak değil).
2. **S-BRLD-2 — şüpheli pay birden çok kalemde (m12'nin verisi; §8).** Devirsiz 90+ 1.000 / 31–60 1.000 ↔ devirli 90+ 1.500 / 31–60 500 (Toplam, Toplam Gecikmiş, Şüpheli, kart aynı). **A** şüpheli satırını kalemlere bölerek yaz (devir satırı yapısı değişir — devir, Devir Raporu, Yenile; 2.5.3); **B** en eski gün (bugünkü); **C** Uç durum böyle kalsın (BİLİNEN SINIR). Öneri: **C** bu sürümde (yalnız dilim kayması, para yok), 2.5.3'te A.

## 21. BAŞ MİMAR KARARI GEREKİYOR
YOK (dosya sınırı dışına çıkılmadı).

## 22. SONRAKİ SÜRÜME (2.5.3) — bitiş çizgisinin süzgecinden geçmeyenler (yeniden üretildi)
- İptal ileti kodu farkı (§9): devirli 'pos-provision-expired' / 'devir-row' / 'devir-closed' ↔ devirsiz kilitli 'pos-settled' / 'period-locked' — ikisi de reddeder, durum aynı (ileti).
- s174a açılış dağılımı (§10): Cari Ekstre devir satırları ve 120 Ocak açılış fişi gösterimi (kapanışlar aynı).
- Şüpheli pay birden çok kalemde dilim kayması (§8 / S-BRLD-2).
- Aynı vadeli devir satırlarının sırası (Açık Faturalar'da aynı gün / tutarlı iki satırın sırası devirliyle devirsiz arasında farklı — görünüm).
- EK verisinde M satışının 'Fatura Tutarı' devirsiz 600 ↔ devirli 480 (önceden bilinen; Kalan aynı).

## 23. KÂHİN BAKIMINA GİRDİ (2.5.3)
- s174a: kâhinin K resmi kart [01.03, 01.04] ↔ programın (K'den sonra yazılmış iade dahil) [01.04] — 16 P satırı (taban = sen).
- Şüpheli satırı vadesi: kâhin modelinde şüpheli devir satırının asıl günü (BAŞ MİMAR KARARI B) ve birden çok kalem durumu.

## 24. DOĞRULANMADI / DENENMEYEN
- DENENMEYEN (görev metni (8) — ana oturum / CI): tam `npm test`, ci.yml e2e listesi, uzun mutabakat / güvenilirlik, muhasebe sürücüsünün tam koşusu (yalnız s188 / s174a senaryoları koşuldu), Windows.
- DOĞRULANMADI: ekran görüntüleri (§18); Windows (CI); birleşik ağacın tam `npm test`'i (yalnız etkileşen 19 dosya, §16).
- DENENEN: kâhin cari + defter iki TZ (§11), 15 mutant iki TZ (§12), hız iki sıra (§13), devirsiz bayt bayt (§14), komşu 171 dosya + ders 60 + tarayıcılar + kısa duman iki TZ (§15), kuru birleşim dört hedef + D+K birleşik ağacı iki TZ (§16). Eski kod kırmızısı: her yeni test tabanda (`/root/destek-ortam/birlesik-d/eski`) kırmızı görüldü, nedeni okundu (§4, §5, §7, §8, §9; m12 için §12).
- Ders uygulamaları: 2 (kanit.mjs sayıları), 7 (kırmızı + mutasyon), 10 / 58 / 60 (komşu + tarayıcı + mutabakat — p00 kırmızısını bu yakaladı), 13 (sahte saat NOW 05.01.2027), 15 / 52 (ölçüm `flock -x`, yük < 2), 19, 23 (eski kod ayrı worktree), 33 (dosya adları), 36, 44, 51, 55 (her parça `timeout 1790`, sarıcının İÇİNDE), 59 (KTB ikinci verisi m12'yi ayırt ediyor).
- Yük: ölçüm dışı koşular 1 dk yük 4'ün üstündeyken yapıldı (diğer ajanların yükü; sarıcı ölçüme yol verdi) — sonuç sayılarını etkilemez, süreleri ölçüm sayılmaz.

## 25. KILAVUZ ÖNERİSİ (kısa 'nasıl yapılır')
"Yıl Sonu Devri 'Mahsuptan Sonra Değişen KDV Ayı Var' diye durursa: Raporlar › KDV Özeti › KDV Mahsup Fişi penceresinde o ayın satırında Geri Al'ı seçin, ayı yeniden mahsup edin, sonra devri yeniden başlatın."

## 26. COMMIT LİSTESİ / DAL UCU / YENİDEN KOŞU KOMUTLARI
Commit'ler (t252-s7-d..dal ucu, eskiden yeniye):
- d4f845921 İş 0: tasarım notu iskeleti + (e)-iv ana oturum betiği
- 761b2f90d İş 0: tabanda yeniden üretim — (e)-iv, KDV olgusu (s188), s174a
- 09cfa263a İş 1: KDV olgusu plan-reader'da + uçtan uca test
- 21569996d İş 2: (e)-iv — POS iz bağı kesilir + arşiv başvurusu, Yenile taşır
- dee4d8380 İş 3: KTA-IADE (a)(c)
- f6089d2ed İş 4: KTB (a) şüpheli satırı asıl günüyle
- e37f1c04c İş 5: POS iptali DENE + kalıcı test (kod yok)
- 6f2eea27d İş 6: GİRDİ s174a DENE + SINIFLA (kod yok)
- 953652139 İş 9: mutasyon + m12 eksik testi
- 448704627 rapor taslağı · 45b1273fb İş 8 hız kanıtı · d7c992cb0 rapor (hız / bayt bayt)
- d00d3586d İş 2 eki: K6 statik izin satırı (komşu p00 kırmızısı)
- 6c14bebbd İş 7 kâhin kanıtı · bf2bf1362 rapor (kâhin)
- bu commit: komşu + birleşik ağaç kanıtı, rapor sonu
Dal ucu: `git ls-remote origin claude/ajan-252-birlesik-d` (son iletinin sonunda okunan değer yazılır).

Ana oturumun yeniden koşacağı komutlar (depo kökünde, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, iki TZ: `TZ=UTC` ve `TZ=Europe/Istanbul`):
1. Yeni / değişen testler: `node tools/kanit.mjs kos d-yeni -- node --test test/birlesik-d-kdv-olgu-252.test.mjs test/birlesik-d-eiv-pos-bag-252.test.mjs test/birlesik-d-ktaiade-252.test.mjs test/birlesik-d-ktb-supheli-252.test.mjs test/birlesik-d-pos-iptal-252.test.mjs test/devir-ktaiade-c-iade-kalemi.test.mjs test/devir-ktb-tur11-kabul.test.mjs test/banka-210-post-statik.test.mjs`
2. Eski kod kırmızısı: `git worktree add --detach <klasör> t252-s7-d`, yeni test dosyalarını oraya kopyala (değişen iki eski testin ESKİ hâli kalır — ders 51), aynı komut → beklenen kırmızılar: kdv-olgu bayat / alisiade 'durdurur []'; eiv 'Devir Denetimi Tutmadı'; ktaiade (a)(c); ktb vade '' ve dilimler (ikinci bölüm 2/6 kırmızı: vade '' ↔ 2026-08-20); pos-iptal tabanda da yeşil (DENE — davranış zaten doğru).
3. Kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter` — beklenen 136 senaryo / 30.721 denetim / 0 fark / 7 bilinen / 622 yapım aşaması; defter 187 / 0 fark (taban = sen).
4. Komşu: `bash /root/destek-ortam/birlesik-d/betik/komsu.sh "ders60 tarayici p00 p01 p02 p03 p04 p05 p06 p07 p08 p09 duman-mutabakat duman-guvenilirlik" "UTC Europe/Istanbul"` (kopyası `birlesik-d-10/komsu.sh.txt`; W değişkeni ajan ağacını gösterir — ana oturum kendi ağacına çevirir).
5. Mutasyon: `python3 -I /root/destek-ortam/birlesik-d/betik/mutasyon.py [m01 … m15]` (kopyası `birlesik-d-9`).
6. Hız: `birlesik-d-8/hiz.sh.txt` + `olc-birlesik-d.mjs.txt` (`flock -x` ölçüm kilidi, temiz-100k taze kopya; parola bellekte üretilir).
7. Birleşik ağaç: `birlesik-d-birlesim/birlesik-kos.sh.txt` (D + K yerel birleşimi; K dalı ilerlerse yeniden `git merge-tree`).
