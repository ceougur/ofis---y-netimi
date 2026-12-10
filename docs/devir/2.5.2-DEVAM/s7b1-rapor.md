# S7-B1 KÖK NEDEN İNCELEMESİ — 'party:accounts-at-lock' (Kilit Günündeki Cari Bakiyeleri) beş kırmızı alt test

Ajan: S7-B1 (kod yazmaz; inceleme + yeniden üretim + öneri yaması). Taban: t252-s7-a = a81f6f6e9. Yedek dalı: claude/ajan-252-s7b1.
Kopyalar (diskte, /root/destek-ortam/s7b1/): s7 (a81f6f6e9), ktb-taban (a95d08a5f), ktb-uc (171c5ccf7; işi bitince kaldırıldı), v251 (v2.5.1 = 2525b2f98),
g1 (origin/claude/ajan-252-g1 ucu 9f92ac40f; tabanı a81f6f6e9), yama (a81f6f6e9 + üç öneri yaması).
Kanıt: docs/kanit/2026-12-10/s7b1-a, -b, -c (yeniden üretim, dört bakiye), -etki (kullanıcıya etki, gerçek istekler), -ters (B'nin sıfırdan yeniden üretimi), -oneri (yamalar + yamalı koşular),
-komsu (7. soru), -betik (bütün betikler).

## SÜREN KOŞU
- (14:12 UTC) Hazırlık bitti; sınıf (A) incelemesi başladı.
- (14:40 UTC) A / B / C yeniden üretim, etki, ters sıra yeniden üretimi, yamalı kopyada beş alt test + KTB testi iki TZ BİTTİ. Süren: yamalı kopyada (B) komşu testleri iki TZ; sonra 7. soru İstanbul koşusu (parçalı).
- (15:00 UTC) Yamalı kopyada (B) komşuları iki TZ 48 / 48; ters sıra + ölçüm yamayla farkli 0; 7. soru .test.mjs İstanbul beş parça BİTTİ (yalnız bilinen beş kırmızı). SÜREN: 7. soru e2e (42 dosya) parça 0 İstanbul (15:01 UTC başladı).
- (16:29 UTC) 7. soru e2e 42 dosya × iki TZ BİTTİ (84 / 84 çıkış 0). SÜREN KOŞU YOK — rapor son hâlinde.

## EN BAŞTA — HÜKÜMLER

- (A) banka-210 (v2.0.26 / v2.0.25 alt testleri) — HÜKÜM (ii): fark GERÇEK (kilitli 20.11.2026 tahsilatı testte programın dışından 70 → 75 yapıldı; Ana Defter −70, Cari Ekstresi / Cari Mizanı −75 / 75 Alacaklı, Hesap 120 70 Alacak), eski sürüm / kapı dışı yazım izi; aynı olayı `ledger:snapshot` ("Donmuş Dönemin Kaynağı Değişti", UYARI) ve `ledger:rule-diff` (UYARI, fark 5) zaten bildiriyor. Yeni denetim aynı olayı SAPMA ağırlığıyla ve "destek ekibine başvurun" öğüdüyle bildiriyor; oysa Kilidi Aç → Yeniden Kilitle farkı kapatıyor (etki koşusu). KULLANICIYA ETKİ: Mutabakat ekranı zaten kırmızıydı (2.5.1'de de, Donmuş Defter vb. ile); listeye bir ad daha girer; yazım, kilit, yedek, devir ön izlemesi etkilenmez (hepsi 200 / done).
- (B) s127 (vi, v alt testleri) — HÜKÜM (i): fark GERÇEK, PROGRAM HATASI: Excel / Sheets kartının Kayıt Tarihi yüklemeden SONRA ileri düzeltilince ("ters sıra") cari defter "Excel'de ödenmiş" 600'ü yükleme gününde (10.11.2025) bırakıyor, Ana Defter Kayıt Tarihi'nde (15.01.2026) yazıyor — 31.12.2025'te Ana Defter 0, Cari Ekstresi −600, Cari Mizanı 600 Alacaklı, Hesap 120 cari toplamından 600 fazla. 2.5.1'de de aynı fark VAR (denetim yoktu); bugünkü kodla SIFIRDAN da doğuyor (Excel yükle → Kayıt Tarihi'ni ileri düzelt → kilitle). Başka denetim bildirmiyor. G1 yaması farkı KAPATMIYOR. KULLANICIYA ETKİ: kilit konunca Mutabakat YEŞİLDEN KIRMIZIYA döner ("1 denetimde sapma var (Kilit Günündeki Cari Bakiyeleri …)"), tarama günlüğüne 'kapının görmediği yeni sapma' yazılır; Kilidi Aç → Yeniden Kilitle düzeltmez (öğüt "destek ekibine başvurun"); yazım, yedek, devir ön izlemesi etkilenmez.
- (C) t3hiz H3 '5 store dışı yazım' — HÜKÜM (iv): TEST BEKLENTİSİ. Hakem (karşılaştırma dökümü) yeni denetimden önceki kodla üretildi; store dışı yazım (kilitli dönemdeki tahsilat 100 → 90) gerçek bir fark üretiyor (Ana Defter 500 / Cari Ekstresi 510) ve yeni denetim onu tasarım gereği buluyor; aynı olayı `ledger:snapshot` (UYARI) ve `period-lock` zaten bildiriyor (A ile aynı sınıf). KULLANICIYA ETKİ: yok (test içi, program verisi değil); gerçek kullanıcıda karşılığı A sınıfı.

## SINIF TABLOSU

| Sınıf | Veri | TZ | Kilit günü | Farklı cari | Ana Defter | Cari Ekstresi | Cari Mizanı | Hesap 120 | 2.5.1'de | Aynı olayı bildiren öbür denetim (ağırlık) | Hüküm | Dayanak karar |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | banka-210: v2.0.26 ve v2.0.25'in GERÇEK koduyla yazılmış v20 dosyası, onarım; kilitli tahsilat test içinde elle 70 → 75 | UTC + İstanbul (aynı) | 30.11.2026 | 1 / 2 (Onarım Müşterisi) | −70 (SQL −70) | −75 | 75,00 Alacaklı | 70,00 Alacak | AYNI fark var (−70 / −75); denetim yok; Mutabakat zaten kırmızı (Donmuş Defter, POS, İşlem Başlığı) | ledger:snapshot (warning, "Kaynağı Değişti"); ledger:rule-diff (warning, fark 5) | (ii) | ledger:snapshot uyarı düzeyi: server/lib/ledger-snapshots.mjs:1143-1152 ("kapıda koşmaz, yeni işlemleri engellemez; çözümü kullanıcının elindedir (Kilidi Aç → Yeniden Kilitle)"); rule-diff sapmadan hariç: server/lib/integrity.mjs:1126-1130 (C3 §8, BAŞ MİMAR KARARI 12.11) |
| B | s127: v2.4.9'un GERÇEK koduyla üretilmiş Excel kartlı veri ("Ters Kart": yükleme 10.11.2025, Kayıt Tarihi 20.01.2026'da 15.01.2026'ya düzeltildi, Ödenen 600) | UTC + İstanbul (aynı) | 31.12.2025 | 1 / 7 (Ters Kart) | 0 (SQL 0) | −600 | 600,00 Alacaklı | vi 11.900 Borç (cari toplam 11.300) · v 11.400 Borç (cari toplam 10.800) | AYNI fark var (0 / −600; ayrıca Kart Bir 4.500–5.000 / 6.000 — S-SUR7-1 sınıfı, 2.5.2'de düzeldi); denetim yok, Mutabakat temiz | YOK (yalnız yeni denetim) | (i) | S-SUR7-1 = A ("ödenmiş kısım Kayıt Tarihi'nde yazılır — modül = defter"; iş listesi C satır 228) ve S-KD-3 = B (defter Kayıt Tarihi'nde); kod server/lib/accounts.mjs:169 `opened < entry.date` koşulu yalnız Kayıt < yükleme sırasını taşıyor (D4a TUR 10, fcb3909b6; tasarım d4a10-tasarim.md §1 madde 1 sırayı söylemiyor) |
| B' | Aynı olay BUGÜNKÜ kodla sıfırdan (ters.mjs): Excel yükle 10.11.2025 → 20.01.2026'da Kayıt Tarihi 15.01.2026 → 10.11.2026'da kilit 31.12.2025 | UTC + İstanbul (aynı) | 31.12.2025 | 1 / 1 | 0 | −600 | 600,00 Alacaklı | — (tek cari; 120 satırı yok = 0) | — | YOK | (i) | aynı |
| B'' | Aynı adımlar, önce kilit sonra Kayıt Tarihi düzeltmesi | UTC + İstanbul | 31.12.2025 | 0 | — | — | — | — | — | — | düzeltme 409 'period-locked' ("Bu kartın Kayıt Tarihi 10.11.2025 tarihli; 31.12.2025 ve öncesi kapatılmış…") — ters sıra kilitliyken doğmaz | — |
| C | t3hiz: H3 aşama 5, kilitli (23.05.2026) dönemdeki tahsilat satırı (31.12.2025) store dışında 100 → 90 | UTC + İstanbul (aynı) | 23.05.2026 | 1 (Şüpheli S168 001) | 500 | 510 | 510 Borçlu | 2.980 Borç | AYNI fark var; denetim yok; test 4 / 4 | ledger:snapshot (warning); period-lock (sapma); ledger:rule-diff (warning, fark 10); bank:event | (iv) | hakem 9c09f18d'nin dökümü (test/fixtures/t3hiz-esdegerlik-250-hakem.json); testin kendi 'BEKLENTİ BİLEREK DEĞİŞTİ' düzeni (test başı satır 23–26) |

Denetimin hesabı ekranla aynı mı: EVET — üç sınıfta da denetimin "cari ekstresi" değeri Cari Mizanı / Cari Ekstre ekranının (report-center mizan / cari-ekstre uçları) kilit günündeki bakiyesiyle, "defter" değeri Ana Defter SQL toplamıyla (ledger_snapshots ≤ kilit) ve Hesap Mizanı 120'nin cari dağılımıyla kuruşu kuruşuna aynı (incele.mjs; s7b1-a/b/c json'ları).

## AYNI OLAYI BİLDİREN DENETİMLER (2. soru)

| Sınıf | Kod | Ad | count | gateCount | severity | Tabanda mı (açılış) | Ağırlığı koyan karar (dosya:satır) |
|---|---|---|---|---|---|---|---|
| A | ledger:snapshot | Donmuş Defter (… Kaynağı Değişti) | 1 | — | warning | evet ('ledger:snapshot||1') | ledger-snapshots.mjs:1143 yorum + 1149 severity |
| A | ledger:rule-diff | Kural Değişikliği Farkı | 1 | — | warning | hayır (driftsOf'tan hariç) | integrity.mjs:1126-1130 (C3 §8, BAŞ MİMAR KARARI 12.11) |
| A | party:accounts-at-lock | Kilit Günündeki Cari Bakiyeleri | 1 | — | YOK (sapma) | evet ('party:accounts-at-lock|5|1') | integrity.mjs:644 (KTB 45beeecd2 — ağırlık kararı yazılı DEĞİL; opening:519 gibi tam tarama denetimlerinin düzeniyle aynı: severity yok) |
| A | bank:event:acc-on | — (eski sürümden kalan) | 1 | 0 | warning | evet | (bu incelemenin dışı) |
| A | pos:terminal:108.01 | POS Bekleyen Mutabakatı | — | — | — | evet (fark 80) | (bu incelemenin dışı; Kilidi Aç → Yeniden Kilitle'de zil olayı bu koddan) |
| A | money:event | İşlem Başlığı Olmayan Para Satırı | 2 | 0 | warning | evet | (dışı) |
| B | party:accounts-at-lock | aynı | 1 | — | YOK | evet ('party:accounts-at-lock|600|1'); kilidin konduğu taramada 'scan' günlüğü | aynı |
| C | ledger:snapshot / period-lock / ledger:rule-diff / bank:event / party:accounts-at-lock | — | — | bank:event 1 | snapshot + rule-diff warning | — | aynı |

Yönetim ekranının kuralı (client/assets/admin.js loadIntegrity ~1171-1205): notice ve ledger:rule-diff DIŞINDAKİ her başarısız denetim KIRMIZI "N denetimde sapma var (…)" cümlesine girer; severity'ye bakılmaz (ledger:snapshot da kırmızı listede). Yalnız legacy ≥ count olanlar sarı.
Kapı: yeni denetim yalnız tam taramada koşar (Mutabakat Testi, açılış, arka plan taraması) — COMMIT kapısında YOK, hiçbir yazımı engellemez (etki: iki yazım 200). familyOf('party:accounts-at-lock') = 'all' (integrity-scope.mjs:98-128) → tabanda sapma varken açılıştan sonraki İLK yazım tam kapıya düşer ('taban sapması (all)', 13–36 ms), sonrakiler kapsamlı.

## KULLANICIYA ETKİSİ TABLOSU (4. soru — gerçek istekler, üretim kipi, iki TZ aynı; s7b1-etki/*.json)

| Sınıf | Mutabakat Testi | Zil / Genel Bakış | Yazım | Kilit | Yedek | Devir ön denetimi |
|---|---|---|---|---|---|---|
| A (s7) | 200; KIRMIZI "Mutabakat: 5 denetimde sapma var (Donmuş Defter …, Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi), İşlem Başlığı … — eski sürümden kalan, POS Bekleyen Mutabakatı …, …)" — 2.5.1'de de kırmızıydı (bu ad olmadan) | Genel Bakış 200, Mutabakat / sapma geçmiyor; tarama yazımlardan sonra bulgu yok, zil yok (istemci integrity.alert'e abone değil — hof-live.js TYPES; koddan) | ilgisiz Kasa 200 (kapı full 'taban sapması (all)'); aynı cariye tahsilat 200 (scoped) | Kilidi Kaldır 200 / Yeniden Kilitle 200 → yeni denetim ve Donmuş Defter KALKAR; kalan bank:event, pos:terminal, money:event | 200 | K 31.12.2025 'done', DURDURUR yok; uyarılar Aralık mahsubu, yeniden başlatma |
| B (s7) | 200; KIRMIZI "Mutabakat: 1 denetimde sapma var (Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi))", öğüt "… destek ekibine başvurun." | Genel Bakış 200, geçmiyor; integrity_log'da kilidin konduğu taramadan 'scan' kaydı (zil olayı yayımlandı — sunucu; istemcide görünür zil yok) | ilgisiz Kasa 200 (full 'taban sapması (all)'); Ters Kart'a tahsilat 200 (scoped) | Kaldır 200 / Koy 200 → denetim KALMAYA devam eder (fark 600) | 200 | 'done', DURDURUR yok; uyarılar Aralık mahsubu, içe aktarma geri alınması kapanacak, yeniden başlatma |
| B (v2.5.1) | 200; temiz ("sapma yok") | Genel Bakış 200; zil yok | 200 / 200 (scoped) | 200 / 200, temiz | 200 | 'done', aynı uyarılar |
| C | — (test verisi; programın gerçek kullanıcısında A sınıfıyla aynı) | — | — | — | — | — |

## ÖNERİLER (6. soru)

Yamalar (.txt, git diff biçimi): docs/kanit/2026-12-10/s7b1-oneri/yama-a-agirlik.txt, yama-b-ters-sira.txt, yama-c-t3hiz-beklenti.txt. Üçü birlikte /root/destek-ortam/s7b1/yama (a81f6f6e9) kopyasına uygulandı (betik s7b1-betik/yama-uygula.py).
YAMALI KOPYADA: test/banka-210-onarim + test/s127-tek-kez-250 + test/t3hiz-esdegerlik-250 + test/devir-ktb-kilit-cari — UTC 18 / 18, İstanbul 18 / 18, fail 0, iptal 0, atlanan 0, çıkış 0 (s7b1-oneri/yama-bes-ktb-*.tap). Eski kodda (s7) aynı beş alt test kırmızı (ana oturumun parça koşuları + s7b1-a/b/c *.tap).

- (A) yama-a-agirlik.txt — BAŞ MİMAR KARARI GEREKİYOR (ağırlık / öğüt tasarımı): aynı taramada ledger:snapshot başarısızsa (donmuş dönemin kaynağı kapı dışı değişti — aynı olay) yeni denetim severity 'warning' alır ve öğüdü "yönetici kilidi açıp yeniden kilitleyince güncel veri donar" olur; ledger:snapshot başarısız değilse (B sınıfı — program içi ayrışma) bugünkü gibi sapma + "destek ekibine başvurun". Gerekçe: A'da Kilidi Aç → Yeniden Kilitle farkı gerçekten kapatıyor (etki), bugünkü öğüt yanlış yola gönderiyor; ağırlık ledger:snapshot'unkiyle (ledger-snapshots.mjs:1143) tutarlı olur. Not: yönetim ekranı severity'ye bakmadığı için ekrandaki kırmızı cümle DEĞİŞMEZ (A'da ekran zaten kırmızı); değişen öğüt, testlerin 'engelleyen' süzgeci ve olası bir ağırlık sayımı. ALTERNATİF A2 (yalnız test): banka-210'un süzgeci kapıda koşmayan tam tarama denetimlerini 'engelleyen' saymaz (BEKLENTİ BİLEREK DEĞİŞTİ) — program değişmez, öğüt yanlışlığı kalır. ÖNERİ: A1.
- (B) yama-b-ters-sira.txt — accounts.mjs:169 `opened < String(entry.date || "")` → `opened !== String(entry.date || "")` (pinnedOld koşulu AYNEN). Ödenmiş kısım her sırada Kayıt Tarihi'nde; Tahsilat raporları için collectedOn = yükleme günü (S-SUR7-2 = A AYNEN). Para / defter kuralı — aşağıda KULLANICIYA SORULMALI (S-SUR7-1 = A'nın genel metni bunu kapsıyor ama örneği ve kâhin modeli ters sırayı içermiyor; ders 40 / 43).
- (C) yama-c-t3hiz-beklenti.txt — testte 'BEKLENTİ BİLEREK DEĞİŞTİ': hakem karşılaştırmasından 'party:accounts-at-lock' süzülür; aşama başına varlığı ayrıca beklenir (yalnız '5 store dışı yazım'da VAR, öbür aşamalarda YOK — testin dişi korunur). Program değişmez.

## KULLANICIYA SORULMALI

- S7B1-B (para / Cari Mizanı tarihi; ders 43): Excel / Sheets'ten yüklenen taksit kartının Kayıt Tarihi yüklemeden SONRA ileri düzeltilirse ("ters sıra" — örnek: yükleme 10.11.2025, Ödenen 600, Kayıt Tarihi sonradan 15.01.2026) "Excel'de ödenmiş" kısım cari defterde hangi günde yazılsın? Bugün: cari defter 10.11.2025 (yükleme günü), Ana Defter 15.01.2026 (Kayıt Tarihi) → 31.12.2025'te Cari Mizanı 600,00 Alacaklı, Hesap 120'de 0; 2025 kilitlenince Mutabakat kırmızı ("Kilit Günündeki Cari Bakiyeleri"), Kilidi Aç → Yeniden Kilitle düzeltmez.
  A (ÖNERİ): Kayıt Tarihi'nde (15.01.2026) — S-SUR7-1 = A ('modül = defter') ters sırada da; 31.12.2025'te Cari Mizanı 0 = Hesap 120; Tahsilat raporları yükleme gününde kalır (S-SUR7-2 = A). Geçmiş ters kartlarda [yükleme, Kayıt) aralığındaki Cari Mizanı / Ekstre değişir, bugünkü bakiye değişmez.
  B: bugünkü gibi yükleme gününde — modül ≠ defter o aralıkta kalır; yeni Mutabakat denetimi bu dosyaları kilitte kırmızı gösterir (denetimin bu sınıfı tanıması ayrıca gerekir).
  C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — yalnız Kayıt Tarihi yüklemeden sonra ileri düzeltilen ve kilit günü iki tarihin arasına düşen kartta görünür; seyrek.
  Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz).

## BAŞ MİMAR KARARI GEREKİYOR

- A sınıfı: yeni denetimin ağırlığı ve öğüdü (yama-a A1 ya da yalnız test A2). Ayrıca: yeni denetimin hiçbir ağırlık kararı yazılı değil (KTB raporu / BM-KTB-R'de yok) — tam tarama denetimlerinin düzeni (opening:519) mi, ledger:snapshot gibi uyarı mı, ikisinin birleşimi mi (A1) karar ister.
- familyOf('party:accounts-at-lock') = 'all': tabanda bu sapma varken açılıştan sonraki ilk yazım tam kapıya düşer (ölçülen 13–36 ms küçük veride; büyük veride ölçülmedi — DOĞRULANMADI). 'party' ailesi ya da null önerisi kapı tasarımıdır.

## KOMŞU TARAMASI (7. soru)

KOMUT (s7 = a81f6f6e9): `git grep -l -E "party:accounts|failures|gateCount|ledger/integrity|accounts-at-lock" -- test` → 303 dosya: 176 `*.test.mjs` (liste s7b1-komsu/komsu-liste.txt), 42 `test/e2e/*` (s7b1-komsu/e2e-liste.txt), kalanı yardımcı / kâhin / fikstür (testlerin içinden koşar).
EK GREP (açık bulundu): t3hiz bu ad kümesine HİÇ takılmıyor — denetimi `integrity.scan().findings` ile okuyor. `git grep -l -E "integrity\.(scan|run|check)|\.findings|scanInBackground"` 6 ek `*.test.mjs` verdi (s7b1-komsu/ek-liste-genis-grep.txt: banka-210-post-kesinti, devir-d3-damga, devir-ktb-o2-iki-sirket, ice-aktarma-istek-kimligi-248, reasoning, t3hiz-esdegerlik-250).

İSTANBUL KOŞUSU (s7, `--test-concurrency=1`, her parça ≤ 13 dk; s7b1-komsu/p0*-europe-istanbul.tap; UTC tarafı ana oturumun 7. adım tam testi — üç parça, beşi dışında kırmızı yok):

| Parça | Dosya | tests | pass | fail | iptal | atlanan | çıkış | Kırmızı (neden okundu) |
|---|---|---|---|---|---|---|---|---|
| p00 | 46 | 469 | 467 | 2 | 0 | 0 | 1 | banka-210-onarim v2.0.26 / v2.0.25 — 'engelleyen sapma' listesinde party:accounts-at-lock (A) |
| p01 | 45 | 291 | 291 | 0 | 0 | 0 | 0 | — |
| p02 | 45 | 505 | 505 | 0 | 0 | 0 | 0 | — |
| p03 | 40 | 715 | 713 | 2 | 0 | 0 | 1 | s127 vi + v — failures ['party:accounts-at-lock'] (B) |
| p04 (ek grep) | 6 | 42 | 41 | 1 | 0 | 0 | 1 | t3hiz H3 '5 store dışı yazım' — + 'party:accounts-at-lock ' (C) |
| TOPLAM | 182 | 2.022 | 2.017 | 5 | 0 | 0 | — | YALNIZ bilinen beş; BAŞKA KIRMIZI YOK |

E2E (42 dosya, s7, iki TZ; her parça ≤ 20 dk; s7b1-komsu/e2e-p{0,1,2}-{istanbul,utc}/ozet.txt + dosya başına günlük; betik s7b1-betik/kos-e2e.sh):

| Parça | Dosya | İstanbul | UTC |
|---|---|---|---|
| e2e-p0 (banka-210-saat … senaryo-degersiz-iptal-m2t2-251) | 15 | 15 / 15 çıkış 0 | 15 / 15 çıkış 0 |
| e2e-p1 (senaryo-degersiz-siniri-m2-251 … senaryo-kilit4b2-252) | 14 | 14 / 14 çıkış 0 | 14 / 14 çıkış 0 |
| e2e-p2 (senaryo-kta-x-pos-devir-252 … yuruyus-s229-250) | 13 | 13 / 13 çıkış 0 | 13 / 13 çıkış 0 |

Not: yuruyus-s229-250 ROOT / OUT ortam değişkeni ister (dosya başı 'Kullanım'); İstanbul'daki ilk koşu bu değişkenler verilmediği için 'ERR_INVALID_ARG_TYPE' ile çıkış 1 verdi (kullanım hatası — ürün değil), ROOT / OUT verilerek yeniden koşuldu: çıkış 0, 'BEKLENEN DEĞİL: 0'. UTC'de baştan ROOT / OUT ile.
E2E SONUCU: yeni denetim hiçbir e2e senaryosunda kırmızı üretmedi (senaryolar kapı dışı kilitli dönem değişikliği / ters sıra Excel kartı kurmuyor).

KTB'NİN ÖLÇÜM AÇIĞI — NEDEN (KTB raporu docs/devir/2.5.2-DEVAM/ktb-rapor.md satır 36-58 ve 138-151 okundu):
1. Yanlış alarm ölçümünün verisi yalnız SAĞLIKLI dosyalardı (v2.5.1 gerçek verisi kilitsiz / kilitli / devirli, O1 (a) / (b), 100 bin). Üç veri türü yoktu: (A) eski sürümün (v2.0.25 / 26) kilitli döneme yazdığı v20 dosyası + kapı dışı düzeltme, (B) v2.4.9'un Excel kartlı kilitli verisi (s127 fikstürü — Ters Kart'ı içeren TEK depo verisi), (C) store dışı yazım. Üçü de depoda fikstür / test olarak hazırdı; ölçüm 'yanlış alarm' sorusuna (sağlıklı veride kırmızı var mı) yanıt verdi, 'hangi dosyalarda gerçek fark var / hangi eski testin beklentisini değiştirir' sorusunu sormadı. Ders 17 (eski sürümlerin gerçek verisi) ve ders 10 (komşu listesi taramayla) burada eksik uygulandı.
2. Komşu listesi (P1–P6) değişen DOSYALARIN konusuna göre elle seçildi (mutabakat / güvenilirlik, kaynak tarayıcılar, Nakit Akış, KDV, sıfırlama / donmuş defter, yaşlandırma) — yeni denetimin ÜRETTİĞİ adı (Mutabakat sonucunu okuyan testler: `failures`, `ledger/integrity`, `integrity.scan`) arayan bir `git grep` yapılmadı. Bu tarama banka-210-onarim ve s127'yi doğrudan verirdi; t3hiz yalnız `integrity.scan|findings` taramasıyla çıkar.
3. ÖNERİ (süreç; BAŞ MİMAR KARARI): Mutabakat'a denetim ekleyen / değiştiren her turun komşu listesi, ders 60'a ek olarak, `git grep -l -E "ledger/integrity|failures|gateCount|integrity\.(scan|run)|\.findings"` taramasının bütün `*.test.mjs` dosyalarını içerir (bu incelemede 182 dosya, İstanbul'da ~28 dk).

## DOĞRULANMADI / DENENMEYEN

- Ekran: Mutabakat ekranının kırmızı cümlesi bu incelemede EKRANDAN okunmadı — client/assets/admin.js loadIntegrity kuralı API yanıtına uygulandı (etki.mjs). Ekran görüntüsü yok.
- Zil: sunucu 'integrity.alert' yayımlıyor (B'de kilidin konduğu taramada 'scan' günlüğü); istemcinin buna abone OLMADIĞI yalnız koddan (client/assets/hof-live.js TYPES) — ekranda bakılmadı.
- Kapı süresi: familyOf 'all' yüzünden tabanda bu sapma varken ilk yazımın tam kapıya düşmesi küçük veride 13–36 ms; 100 bin veride ölçülmedi.
- Yama-b: cari kâhini, muhasebe kâhini / sürücüsü, test:mutabakat ve test:guvenilirlik yamalı kopyada KOŞULMADI (ders 60 — düzeltme turu koşar). Muhasebe kâhini ters sırayı modellemiyor: senaryo hijyeni G-4 "yükleme günü Kayıt Tarihi'nden önce olamaz" (test/bagimsiz/muhasebe/model.py:1307-1309) — ters sıra kâhin dışında; cari kâhininde Excel kartı dilde yok (KARARLAR.md §47 1.7).
- Yama-b'nin devir etkisi: ters kartta devrin bölmesi (excelLateSql — "K'den sonra yüklenmiş, Kayıt Tarihi ≤K") ters sırayı (yükleme ≤K, Kayıt >K) kapsamıyor; yamayla cari defterde ödenmiş kısım K'den sonraya geçer, devrin arşiv / yeni yıl bölmesinde nasıl göründüğü DENENMEDİ (B verisinde devir ön izlemesi 'done', uygulama koşulmadı).
- Yama-a (A1) ile alternatif A2 (yalnız test) karşılaştırmalı koşulmadı; A2'nin yaması yazılmadı.
- G1 ucu (9f92ac40f) yalnız s127 iki TZ'de koşuldu (7 / 9; aynı iki kırmızı) — G1 yalnız pinnedOld kartları değiştiriyor, Ters Kart pinnedOld değil.

## COMMIT LİSTESİ (t252-s7-a..; yalnız docs/kanit/2026-12-10/s7b1-* ve bu rapor; ürün / test kodu değişmedi)
f96efa3f6 iskelet · 7d5d505b1 (A) yeniden üretim · facaeff96 (B) / (C) yeniden üretim + A / B etki + betikler · 61749b23f (B) etki v2.5.1 · f0758abd2 ters sıra sıfırdan + üç yama ·
fdac7b262 rapor taslağı + yamalı koşular · d4bb589c3 yama-b etkisi (ters + ölçüm) · 6475a8e8d / 6e8bd789c / c42511bdf komşu İstanbul · dec9b91fd rapor komşu ·
3c945a144 / 3e1fc8739 / b19c7a764 e2e İstanbul · 418b54847 rapor DOĞRULANMADI · 78b0a32ce / 81ae98a21 / d7f7a2c79 e2e UTC + rapor · (bu commit) rapor son hâli.
