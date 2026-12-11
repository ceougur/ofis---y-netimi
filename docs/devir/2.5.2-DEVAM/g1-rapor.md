# 2.5.2 DEVİR TURU G1 — rapor (S-DKA611-1 = A'nın 'ikisi de içeride' alt sınıfı; BM-G1-0)

Taban `t252-g1-taban` = a81f6f6e9. Yedek dalı `claude/ajan-252-g1`. Tasarım notu `docs/devir/2.5.2-DEVAM/g1-tasarim.md` (koddan önce). Kanıt `docs/kanit/2026-12-10/g1/`.
SÜREN KOŞU: YOK (bütün koşular bitti; kopyalar ve geçici klasörler silindi — 14:35 UTC).

## 0. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞLAR (yalnız bunlar)
1. 2.5.0'dan ÖNCE (2.4.9 kuralıyla) kilitlenmiş dönemde Kayıt Tarihi VE yükleme günü kilidin İÇİNDE olan Excel taksit kartında ('ikisi de içeride' — G1 sınıfı) "Excel'de ödenmiş"
   kısım cari tarafta yükleme gününde gösterilir (2.5.1'deki gibi, Ana Defter'in donmuş dönemde gösterdiği yer). G1 dosyası, iki TZ:
   - Cari Mizanı 01.01–30.06: taban 2.400 / 600 / 1.800 → **2.400 / 0 / 2.400** (= Hesap 120 30.06 2.400 / 0 / 2.400 = v2.5.1).
   - Cari Ekstre (Ayrıntılı) açılış satırı ("Açılış (devir) · 1. taksit" 600): taban 15.06.2026 → **20.11.2026** (= v2.5.1).
   - cari kartında açılış satırının günü: taban 2026-06-15 → **2026-11-20** (= v2.5.1).
2. Başka gözlenebilir değişiklik YOK (iki TZ, dört sınıf dosyası, okuma matrisi + kalıcı test):
   - (a) Kayıt Tarihi içeride / yükleme dışarıda, (b) 2.5.1'de kilitlenmiş, kilitsiz dosya: taban ile AYNI (cari tarafı ve Ana Defter).
   - Ana Defter, yevmiye, Hesap Planı Mizanı (bütün satırlar 30.06 / 30.11 / 31.12), Hesap 120, Mutabakat (Kural Değişikliği Farkı 2.400), Kural Farkı Düzeltme ön izlemesinin
     satırları VE 'hangi kayıttan' listesi: dört dosyada taban ile bayt bayt AYNI.
   - bakiye (1.800), Cari Listesi, Alacak Yaşlandırma, Açık Faturalar, plan kartının kendi satırları (20.11 'in' 600), Taksit Tahsilatları: AYNI.
   - Devirli hâl (iki seçenek × iki TZ): devri durduran ileti, Kural Farkı Düzeltme Fişi, ön izleme / kuru koşu / takas ve devirli ↔ devirsiz sayılar taban ile AYNI (yalnız fiş kimliği
     rastgele).
   - 30.11 ve 31.12 kesitlerinde bütün sınıflarda sayı değişmez (fark yalnız 15.06 ↔ 20.11 arasındaki kesitlerde).

## 1. DEĞİŞEN DOSYALAR (dosya sınırı içinde)
| dosya | değişiklik |
|---|---|
| server/lib/ledger-opening.mjs | oldRulePinnedPlans'a `frozenInside` seçeneği (varsayılan false): 'iki yerleşim de bölgede' (eski maddelerin HEPSİ bölgede) kartı, eski maddelerinden biri donmuş satırlarda GERÇEKTEN varsa bağlı (+ JSDoc). Öbür dallar ve öbür işlevler DEĞİŞMEDİ. |
| server/lib/account-lines.mjs | YALNIZ iki çağrı (ledgerPlansByAccount, ledgerPlansOf) `frozenInside: true` verir; POS / iz kollarına dokunulmadı. |
| server/routes/plans.mjs | YALNIZ forAccount çağrısı `frozenInside: true` verir. |
| test/kta2-g1-252.test.mjs | YENİ kalıcı test (9 test; dört sınıf birlikte + Ana Defter + yeniden kilit + devirli hâl). |
| server/lib/accounts.mjs | DEĞİŞMEDİ (excelPaid pinnedOld'u zaten okuyor). |
| server/routes/ledger.mjs (Ana Defter çağrısı) | DEĞİŞMEDİ (yazılmaz listesinde). |
Göç YOK; client YOK; ci.yml YOK.

## 2. TARAMA (OKUYUCU TABLOSU — `git grep -n "oldRulePinnedPlans\|pinnedOld\|excelPaid\|ledgerPlansByAccount\|ledgerPlansOf\|forAccount(\|allLedgers\|createAccountLines\|createObligationInput" -- server`)
| okuyucu | dosya:satır | seçeneği alıyor mu | sınama |
|---|---|---|---|
| Ana Defter / yevmiye / Hesap Planı Mizanı / Mutabakat'ın Kural Değişikliği Farkı / Kural Farkı Düzeltme ön izlemesi | routes/ledger.mjs:228 | HAYIR | kalıcı test: Hesap Planı Mizanı + yevmiye + fişin satırları + 'hangi kayıttan' listesi = taban |
| Cari kart haritası (bütün cariler): Cari Mizanı, Cari Listesi, Cari Hareketleri, Cari Tahsilat, Açık Faturalar (allLedgers), Genel Bakış, Mutabakat 'Kilit Günündeki Cari Bakiyeleri', Tek Yükümlülük Kuyruğu / Alacak Yaşlandırma, devir ön izleme / uygulama (plan-reader) | lib/account-lines.mjs:143 (ledgerPlansByAccount) | EVET | Cari Mizanı 3 kesit, Cari Listesi, Alacak Yaşlandırma, Açık Faturalar (matris), Mutabakat, devirli hâl |
| Cari kart haritası (verilen cariler): şüpheli ↔ kuyruk kesiti, carinin defter bakiyesi (bank/doubtful.mjs) | lib/account-lines.mjs:179 (ledgerPlansOf) | EVET | eşdeğerlik iddiası: ledgerPlansOf([cari]) = ledgerPlansByAccount'un o carisi (pinnedOld dahil) |
| Cari kartı (detay), WhatsApp önizlemesi (waFacts), cari satırı düzenleme denetimi | routes/plans.mjs:1907 (forAccount) | EVET | cari kartı açılış günü + bakiye |
| Cari Ekstre (Ayrıntılı) | routes/report-center.mjs → allLedgers → account-lines | EVET (haritadan) | Cari Ekstre açılış satırı |
| excelPaid (cari satırının günü) | lib/accounts.mjs:169 | okur (değişmez) | yukarıdakilerin hepsi |
| journal() pinnedOld (Ana Defter'in madde yapısı) | lib/general-ledger.mjs:609 | Ana Defter'in kendi işaretini okur (değişmez) | Ana Defter iddiaları |
| plan kartı (kartın kendi satırları) | routes/plans.mjs detail | pinnedOld'a bakmaz (üç kodda 20.11) | plan kartı satırı |

## 3. YENİ TEST — KIRMIZI NEDENİ + YEŞİL (iki TZ; `kanit.mjs kos`)
| koşu | sonuç | kanıt |
|---|---|---|
| sen UTC | GEÇTİ 9/9 | g1-sen-test2-UTC.{json,log} (commit 49a13bd ağacı) |
| sen Europe/Istanbul | GEÇTİ 9/9 | g1-sen-test2-Europe-Istanbul.{json,log} |
| taban UTC (YENİ test taban kopyasında) | BAŞARISIZ 8/9 — yalnız "'ikisi de içeride' (G1)" | g1-taban-test2-UTC.{json,log}; ham g1-test2-ham.txt |
| taban Europe/Istanbul | BAŞARISIZ 8/9 — aynı test | g1-taban-test2-Europe-Istanbul.{json,log} |
KIRMIZININ NEDENİ (iletide okundu, iki TZ aynı): 30.06 Cari Mizanı `+ '600,00 TL', '1.800,00 TL'` ↔ beklenen `'0,00 TL', '2.400,00 TL'` (Hesap 120 2.400 / 0 / 2.400); cari kartı açılış günü
`'2026-06-15'` ↔ `'2026-11-20'`; Cari Ekstre satırı `15.06.2026` ↔ `20.11.2026`. Tabanda Ana Defter testi (fişin satırları + 'hangi kayıttan' listesi dahil), yeniden kilit testi ve üç devirli
test GEÇTİ (bunlar 'değişmez' iddiaları — tabanla aynı olmaları beklenir).
(İlk test sürümü — commit 258b37ed8: sen 9/9 iki TZ, taban 8/9 iki TZ, aynı neden; g1-{sen,taban}-test-*.)

## 4. KABUL SAYILARI (görev metninin hedefleri)
| hedef | sonuç (iki TZ) |
|---|---|
| G1 30.06 Cari Mizanı 2.400 / 0 / 2.400 = Hesap 120 | 2.400 / 0 / 2.400 ✔ (Hesap 120 2.400 / 0 / 2.400) |
| Cari Ekstre satırı 20.11 | 20.11.2026 ✔ |
| (a), (b), kilitsiz, 2.5.0'dan sonra kilitlenmiş = taban | AYNI ✔ ((b) 2.5.1'de kilitlenmiş sınıftır; 'kilitsiz' dosyada kilit yok; yeniden kilitli G1 = (b) ✔) |
| Ana Defter / yevmiye / mizan / Hesap 120 / Mutabakat kural farkı bayt bayt taban | AYNI ✔ (matris özetleri + kalıcı test satır satır) |

## 5. G1 TABLOSU (devirsiz; iki TZ'de AYNI — matris-{v251,taban,sen}-{UTC,Europe-Istanbul}.txt, karsilastir-sen.txt; kalıcı test)
| sınıf | Cari Mizanı 30.06 B / A / Bakiye — 2.5.1 · taban · sen | Hesap 120 30.06 | Cari Ekstre açılış satırı — 2.5.1 · taban · sen | plan kartı | cari bakiye | Alacak Yaşlandırma |
|---|---|---|---|---|---|---|
| G1 'ikisi de içeride' | 2.400/0/2.400 · 2.400/600/1.800 · **2.400/0/2.400** | 2.400/0/2.400 | 20.11 · 15.06 · **20.11** | 20.11 'in' 600 (üçü) | 1.800 (üçü) | aynı (üçü; toplam 1.800) |
| (a) Kayıt Tarihi içeride, yükleme 03.12 | 2.400/0/2.400 (üçü) | 2.400/0/2.400 | yok (01.01–30.11) (üçü) | 03.12 (üçü) | 1.800 | aynı |
| (b) 2.5.1'de kilitlenmiş | 2.400/0/2.400 · 2.400/600/1.800 · 2.400/600/1.800 (S-SUR7-2 = A — 2.5.1 farkı beklenen) | 1.800/0/1.800 (net aynı) | yok · 15.06 · 15.06 | 03.12 | 1.800 | aynı |
| kilitsiz | 2.400/0/2.400 · 2.400/600/1.800 · 2.400/600/1.800 (beklenen) | 1.800/0/1.800 | 20.11 · 15.06 · 15.06 | 20.11 | 1.800 | aynı |
DEVİRLİ (iki TZ × iki seçenek — §8): G1, (b), kilitsiz devirli = devirsiz (bakiye 1.800, kart 1.800, Cari Mizanı 2027-01 1.800 Borçlu, Cari Ekstre son bakiye 1.800 B, Alacak Yaşlandırma
aynı, Mutabakat temiz); taban = sen.

## 6. OKUYUCU TABLOSU — bkz. §2 (her okuyucunun sınaması kalıcı testte ya da matriste).

## 7. ANA DEFTER DEĞİŞMEZ
- Okuma matrisi: dört dosyada iki TZ'de Hesap Planı Mizanı'nın bütün satırlarının özeti (30.06 / 30.11 / 31.12), yevmiye özeti + satır sayısı, Hesap 120, Mutabakat → taban = sen = v2.5.1
  (karsilastir-sen.txt "ANA DEFTER taban = sen: True" ×8).
- Kalıcı test (G1 dosyası): Hesap Planı Mizanı satır satır (30.06 / 30.11 / 31.12), yevmiye satır satır, Kural Farkı Düzeltme ön izlemesinin günü (01.12.2026), satırları (500 A 600,
  519 A 1.800, 602 B 2.400) ve 'hangi kayıttan' listesi (15.06 kart maddesi: 120 −600 / 602 +2.400 / 519 −1.800; 20.11 açılış satırı yalnız donmuş defterde: 500 −600 / 120 +600) —
  taban okumasıyla AYNI; tabanda da yeşil.
- MUTASYON M1 (seçenek Ana Defter çağrısına da verilir) ilk koşuda YAŞADI: Ana Defter satırları, Mutabakat toplamı ve fişin hesap / yıl toplamları aynı kalıyor (donmuş dönem donmuş
  satırlardan; güncel türetmenin değişen kart yapısı yalnız kayıt başına dağılımda görünüyor — m1-sonda-*.txt: M1'de kart maddesi 602 +2.400 / 519 −2.400, açılış satırı güncel türetmede de
  var). 'hangi kayıttan' listesi iddiası eklendi (commit 73ec3c564) → ikinci koşuda M1 iki TZ'de ÖLDÜ. Not: M1'in kullanıcıya görünen tek etkisi Kural Farkı Düzeltme ön izlemesinin kayıt
  dökümü olurdu (fiş tutarları aynı).

## 8. DEVİRLİ HÂL (borc-alacak + sadece-bakiye × UTC + İstanbul; taban ve sen — devir-{taban,sen}-v249-g1-251-*.txt; kalıcı test 7–9)
| adım | sonuç (taban = sen, dört koşuda aynı) |
|---|---|
| ön izleme 1 | done |
| devir denemesi (fişsiz) | 409 — ön denetim, TEK neden `kural-farki` |
| ileti AYNEN (neOldu) | "Kilitli dönemde (30.11.2026 ve öncesi) 2 kayıtta düzeltilmemiş Kural Değişikliği Farkı var; Kural Farkı Düzeltme Fişi'nin yazacağı tutar 2.400,00 TL (500 Sermaye alacak 600,00 TL, 519 Eşleştirilecek Açılış Bakiyeleri alacak 1.800,00 TL ve 602 Diğer Gelirler (...) borç 2.400,00 TL)." |
| dört alan | ne oldu (yukarıda) · neden "Kilitli dönemin defteri eski kuralla donmuş; fark düzeltilmeden devredilirse arşivin kapanışı güncel kuralla tutmaz." · ne yapmalı (3 adım, fiş tarihi 01.12.2026) · nereye "Yönetim › Sistem › Kural Farkı Düzeltme Fişi" — iç kod / İngilizce yok |
| Kural Farkı Düzeltme Fişi | 200 — Fiş 2026-000001, 01.12.2026, satırlar 500 A 600 / 519 A 1.800 / 602 B 2.400 |
| fişten sonra ön izleme / kuru koşu / takas | done / done (nedenler yok) / done — D4a TUR 13'ün 'Devir Denetimi Tutmadı' bulgusu bu dosyada YENİDEN ÜRETİLMEDİ |
| devirli = devirsiz | EVET: bakiye 1.800, kart 1.800, Cari Mizanı 2027-01 "1.800,00 TL Borçlu", Cari Ekstre son bakiye "1.800,00 TL B", Alacak Yaşlandırma aynı, Mutabakat temiz |
Not: Cari Ekstre'nin devirli / devirsiz ilk satır ETİKETİ farklı ("Açılış (devir) / Devir Açılışı" ↔ "Devir / Dönem başı bakiye") — bakiye aynı; taban ile aynı (bu turun değişikliği değil).

## 9. 100 BİN BAYT BAYT
Temiz 100 bin verinin taze kopyasında yedi okuma (Cari Listesi, cari kartı — en çok satırlı cari, Cari Ekstre — aynı cari 2026, Cari Mizanı 2026, plan kartı — en çok satırlı kart, Alacak
Yaşlandırma, Mutabakat tam tarama) eski ↔ yeni, 8 koşunun HEPSİNDE yanıt özeti AYNI (zaman alanları hariç sha256 ilk 16): Cari Listesi 34f888a6208b3833, cari kartı 824dcc8a4e93a23e,
Cari Ekstre 8ea013ffa995d337, Cari Mizanı 7c33b5b4b0bf3286, plan kartı 278bc42648f878a9, Alacak Yaşlandırma 20320c71be81f300, Mutabakat b301a0f7c382b913 (hiz/hiz-s{1,2}.log).
Not: bu veride Excel'den yüklenmiş kart 0, 2.4.9 kurallı bölge 0 (olc-g1 'veri' satırı) — değişen dal hiç çalışmıyor; aynılık beklenen.

## 10. DERS 59 (hangi yanlış kod bu testi geçerdi?) ve MUTANT TABLOSU (iki TZ; kopya /root/destek-ortam/g1/mut; betik g1-mutasyon.py; ham mutasyon/ ve mutasyon-ilk/)
| mutant | ilk koşu (test 258b37ed8) | son koşu (test 73ec3c564) | yakalayan iddia |
|---|---|---|---|
| M1 seçenek Ana Defter çağrısına da verilir | YAŞADI (UTC, İst) | ÖLDÜ (UTC, İst) | Ana Defter testi: Kural Farkı Düzeltme 'hangi kayıttan' listesi |
| M2 'GERÇEKTEN var' koşulu atlanır | YAŞADI | YAŞADI | — ULAŞILAMAZ DURUM (aşağıda) |
| M3 'hepsi bölgede' → 'biri bölgede' | YAŞADI | YAŞADI | — ULAŞILAMAZ DURUM (aşağıda) |
| M4a ledgerPlansByAccount seçeneksiz | ÖLDÜ | ÖLDÜ | G1: 30.06 Cari Mizanı (Alacak 600 / Bakiye 1.800) |
| M4b ledgerPlansOf seçeneksiz | ÖLDÜ | ÖLDÜ | G1: harita eşdeğerliği (pinnedOld 1 ↔ yok) |
| M4c forAccount seçeneksiz | ÖLDÜ | ÖLDÜ | G1: cari kartı açılış günü 2026-06-15 ↔ 2026-11-20 |
| M5 seçenek her kartta, bölge denetimi olmadan | ÖLDÜ (6 başarısız) | ÖLDÜ | (b), kilitsiz, D4a TUR 13 O1 testi (b) sınıfı |
M2 / M3 neden ulaşılamaz (sonda-UTC.txt — mine ve taban): kilitli döneme Kayıt Tarihi düşen kart Excel'den YÜKLENMEZ (200, created 0, neden "Kartın Kayıt Tarihi (10.06.2026; …) kapatılmış
(kilitli) dönemde … kart açılmadı."); G1 kartı SİLİNEMEZ (409 period-locked); Silinenler'den geri alma kilitli dönemde reddedilir; kilit kaldırılınca (200) eski kurallı bölge silinir, yeniden
kilit 2.5.x kuralıyla (bölge değil — kalıcı testte). M2 yalnız 'iki yerleşim de bölgede ama eski maddelerin HİÇBİRİ donmuş satırlarda yok' kartta ayrışır. M3 yalnız 'Kayıt Tarihi
bölgede, eski maddelerden biri bölge DIŞINDA' kartta (sınıf (a)) ayrışır ve orada da yalnız eski maddelerin hiçbiri donmuş satırlarda YOKSA (varsa iki kod da 'bağlı' der — (a) kartı
donmuş satırlarda var, (a) testi M3'te de geçer). İki durumun ortak ön koşulu 'kilitli dönemde kayıtlı ama donmuş defterde maddesi olmayan kart' — program yoluyla kurulamıyor.
Eksik test sayılmaz; SONRAKİ SÜRÜME (2.5.1'E BIRAK kuralı — yaşayan mutantın gösterdiği eksik test): veritabanına doğrudan yazılmış birim düzeyinde test (yalnız oldRulePinnedPlans).

## 11. HIZ (100 bin temiz veri; `flock -x -w 3600 /root/destek-ortam/olcum.lock bash hiz.sh UTC "<sıra>" <etiket>`; her koşu taze kopya; okuma başına 3 tekrar)
İki sıra: s1 = eski yeni yeni eski (13:33–13:36 UTC), s2 = yeni eski eski yeni (13:59–14:02 UTC). Koşu başındaki 1 dk yük > 2 → GEÇERSİZ (s1'in 1., s2'nin 1. koşusu); geçerli 3 + 3.
| yol | eski medyan (ms; döngü en çok) | yeni medyan (ms; döngü en çok) | hüküm |
|---|---|---|---|
| Cari Listesi | 508 (1.272) | 498 (1.274) | aynı |
| cari kartı | 118 (131) | 119 (130) | aynı |
| Cari Ekstre | 117 (115) | 117 (0) | aynı |
| Cari Mizanı | 1.158 (1.164) | 1.148 (1.242) | aynı |
| plan kartı | 2 (0) | 2 (0) | aynı |
| Alacak Yaşlandırma | 1.580 (1.463) | 1.434 (0) | aynı (gürültü) |
| Mutabakat tam tarama | 5.447 (5.583) | 5.145 (5.847) | aynı (gürültü) |
Koşu koşu tablo hiz/hiz-tablo.txt (betik hiz-tablo.py). s1'de yeni koşular cari kartı / Cari Ekstre'de ~20 ms yavaş göründü; s2'de sıra ters çevrilince eski de aynı düzeye çıktı (118 / 117)
— sıra / ısınma etkisi, kod etkisi değil. Değişen dal bu veride çalışmıyor (§9); yük 5 dk ortalaması 1,8–3,4 (başka ajanlar). Kötüleşme YOK.

## 12. KÂHİN / SÜRÜCÜ (taban kopyası ↔ sen; `kanit.mjs kos` ile; betik kahin.sh / kahin-hepsi.sh; kâhin dosyaları DEĞİŞMEDİ; ham kahin/)
| komut | TZ | taban | sen | karşılaştırma |
|---|---|---|---|---|
| test:kahin-cari | UTC | 29.876 / 29.888 (12 başarısız) | 29.876 / 29.888 (12 başarısız) | başarısız liste AYNI, ham çıktı (süre / geçici yol hariç) 719 satır AYNI |
| test:kahin-cari | İstanbul | aynı | aynı | AYNI |
| test:kahin-defter | UTC | 187 / 187 GEÇTİ | 187 / 187 GEÇTİ | ham çıktı AYNI |
| test:kahin-defter | İstanbul | 187 / 187 | 187 / 187 | AYNI |
| test:surucu-muhasebe (iki TZ içinde) | UTC kabuk | 22.142 geçti, 494 başarısız, 432 atlanan | 22.146 geçti, **490** başarısız, 432 atlanan | yalnız s181a / s181b ayrışır (aşağıda) |
| test:surucu-muhasebe | İstanbul kabuk | 22.142 / 494 | 22.146 / 490 | aynı ayrışma |
Kâhin cari'nin 12 başarısızı (d81 kart gösterimi 9, d82 fazla ödeme taksitli fatura iadesi 3 — 'SINIF DIŞI' / 'YAPIM AŞAMASI KAPANDI') TABANDA da aynı: bu turun değil (KTA-2 / KC-38 ailesi).
SÜRÜCÜ AYRIŞMASI — kodu görmeyen muhasebe kâhini sen'i DOĞRULUYOR: s181a (Excel kartları tek dosya, devirli) ve s181b (devirsiz), iki TZ, rapor mz31 (mizan, canlı dosya) satırı
'cari C2': kâhin 2.400, taban 1.800 (SINIFLANMADI), sen 2.400 (AYNI) → 4 başarısız eksildi (2 senaryo × 2 TZ). Aynı raporun 519 (kâhin −2.400 / program 0) ve 602 (kâhin 0 / program
−2.400) satırları taban = sen (SINIFLANMADI kalır — Ana Defter tarafı, bu turun kapsamı dışında; ayrıntı kahin/s181/fark-taban-sen.txt). Sürücünün öbür bütün satırları sırasız karşılaştırmada
AYNI (surucu-fark-*.txt; s165-b16-kdv-sirayla-mahsup 'KOŞU HATASI' iki kodda da var — kâhin modelinin kendi hatası, bu turun değil).

## 13. KOMŞU (ders 10 / 58 / 60; sen kodu, dosya dosya `node --test`, yük kilidiyle; liste komsu-liste.py → komsu/komsu-*.txt; ham komsu/<parça>/)
Liste (ders 10 taraması — değişen işlevleri ve okuyucularını kullanan / adı geçen testler): tarama 9, devir 136, kilit-dondurma 41, kural-farkı 17, hız eşdeğerlik 7, cari okuyucular 61,
mutabakat + güvenilirlik 10 (ders 60), kaynak tarayıcılar 5 (ders 58) = 270 dosya (tekil).
| koşu | dosya | test | sonuç |
|---|---|---|---|
| UTC (8 parça, utc-00…07) | 270 | 2.295 | 2.294 geçti, 1 başarısız: t3hiz-esdegerlik-250 H3 (aşağıda) |
| Europe/Istanbul (para / kilit / devir / mutabakat alt kümesi 86 dosya, ist-00…02) | 86 | 824 (+8 yeniden) | t3hiz-esdegerlik-250 H3 aynı; c6h-bilanco-uc çıkış 124 = süre sınırı YÜK KİLİDİ BEKLERKEN doldu (çıktı 0 bayt, hız ölçümünün özel kilidi) → yalnız o dosya yeniden: 8/8 GEÇTİ (ist-yeniden/) |
t3hiz-esdegerlik-250 H3 adım 5 ("store dışı yazım: düzeltmeden önceki kodun hakemiyle farklı"; fazladan 'party:accounts-at-lock' önbellek anahtarı): TABAN kopyasında da AYNI iletiyle kırmızı,
iki TZ (komsu/t3hiz-taban-UTC.out, t3hiz-taban-Europe-Istanbul.out ↔ t3hiz-sen-UTC-2.out, utc-01/, ist-02/) → bu turun değişikliği değil; ana oturum tabanın / çalışma dalının CI'sinde
okusun (ders 4: CI'deki durumu OKUNMADI).
DERS 60 SATIRLARI (mutabakat + güvenilirlik, iki TZ, hepsi GEÇTİ): banka-210-mutabakat-araci 5/5, guvenilirlik-221-ariza 19/19, -bulgular 3/3, -goc 7/7, -rastgele 3/3, -tatbikat 6/6,
mutabakat-213 8/8, mutabakat-araci-uyari-250 2/2, mutabakat-cekirdek 5/5, mutabakat-yil-donumu 2/2.
DERS 58 SATIRLARI (kaynak tarayıcılar, iki TZ, GEÇTİ): lisans-servisi-izolasyonu 5/5, platform-tasinabilirlik 8/8, yazim-duzeni 6/6, ci-kapi-listesi 4/4, kanit-araci 50/50 (son kanıt
commit'lerinden sonra yeniden: §15).

## 14. KURU BİRLEŞİM (zorunlu; `git merge-tree --write-tree`)
| hedef | uç | sonuç |
|---|---|---|
| claude/epic-thompson-w0lc2l | 995ad0e3d | ÇAKIŞMASIZ (ağaç bde9f2acc) — taban sonrası server değişikliği yok |
| origin/claude/ajan-252-ktapos2 | b039297c7 | ÇAKIŞMASIZ (ağaç 32d917c04) — routes/ledger.mjs (POS izi, payments / stock_moves), devir/plan-reader.mjs; oldRulePinnedPlans / ledgerPlans* dokunulmamış |
| origin/claude/ajan-252-kc38 | 9a9ec7db0 | ÇAKIŞMASIZ (ağaç d264ec314) — yalnız test/bagimsiz/** (kâhin) |
| dördü birlikte | 8789ca9dc (yerel, gönderilmedi) | ÇAKIŞMASIZ |
BİRLEŞİK AĞAÇTA ETKİLEŞEN TESTLER (8789ca9dc; kta2-g1-252 + devir-d4a13-o1 + devir-ktapos2 + devir-ktapos2-goc; `kanit.mjs kos`, betik birlesik.sh): UTC GEÇTİ 56/56, Europe/Istanbul
GEÇTİ 56/56 (g1-birlesik-{UTC,Europe-Istanbul}.{json,log}).

## 15. DOĞRULANMADI / SÜREN
SÜREN koşu YOK. DOĞRULANMADI:
1. t3hiz-esdegerlik-250 H3'ün CI'deki durumu (tabanda ve sende yerelde aynı iletiyle kırmızı, iki TZ — §13); CI okunmadı (ajan CI'ye erişmiyor / dalı CI'de koşmuyor).
2. Windows ve tam `npm test` (görev gereği koşulmadı — §26).
3. Hız ölçümünde 5 dk yük ortalaması 1,8–3,4 (başka ajanlar); 1 dk yük kuralıyla 6 koşu GEÇERLİ, 2 koşu GEÇERSİZ sayıldı. Değişen dal bu veride çalışmadığından (§9) hüküm 'kötüleşme
   yok'; G1 sınıfı kart içeren büyük veride ölçüm YAPILMADI (böyle bir veri yok — 2.4.9 kurallı bölge ancak 2.4.9'dan güncellenen dosyada doğar).
Kaynak tarayıcılar (ders 58) son kanıt commit'inden (0abc639d5) sonra yeniden koşuldu: 5/5 dosya, 73/73 test GEÇTİ (komsu/tarayici-son/).

## 17. EKRAN GÖRÜNTÜLERİ (G1 fikstürü; taban ↔ sen × UTC / İstanbul; betik ekran/ekran-g1.mjs + ekran.sh; ham ekran/<kod>-<TZ>/; 4 koşu çıkış 0, sayfa hatası 0)
| ekran (dosya) | taban (iki TZ) | sen (iki TZ) |
|---|---|---|
| Cari Mizanı 30.06.2026 (01) — ekran / PDF / Excel | Borç 2.400 · Alacak 600 · Bakiye 1.800 Borçlu | Borç 2.400 · Alacak 0 · Bakiye 2.400 Borçlu |
| Cari Mizanı 30.11.2026 (02) | 2.400 / 600 / 1.800 | 2.400 / 600 / 1.800 (aynı) |
| Cari Mizanı 31.12.2026 (03) | 2.400 / 600 / 1.800 | 2.400 / 600 / 1.800 (aynı) |
| Hesap Mizanı 30.06.2026, 120 (04) | 2.400 / 0 / 2.400 | 2.400 / 0 / 2.400 (aynı) → sen'de Cari Mizanı = Hesap 120 |
| Cari Ekstre 01.01–30.11 (05) — 'Açılış (devir) · 1. taksit / Excel'de ödenmiş (açılış)' satırı | 15.06.2026 (Excel tarih hücresi 46188) | 20.11.2026 (Excel 46346); TOPLAM 2.400 / 600 her ikisinde |
| Cari kartı (06) — açılış satırı | 15.06.2026 | 20.11.2026 |
PDF / Excel indirmeleri 200; PDF metni ve Excel hücreleri ekranla aynı sayıları taşıyor (ekran/*/…pdf.txt, excel-hucreler.txt). Görünüm: yalnız sayı / tarih değişti, yeni denetim yok (ders 57 uygulanmaz).

## 18. EKRAN YÜRÜYÜŞÜ İÇİN (ana oturuma)
G1 fikstürüyle (test/fixtures/… v2.4.9 → v2.5.1 G1) sunucuyu aç → Raporlar → Cari Mizanı tarih 30.06.2026 → 'Haziran Öğrencisi' satırı Alacak 0, Bakiye 2.400 Borçlu (2.5.1 ile aynı);
Hesap Mizanı 30.06.2026 → 120 Bakiye 2.400 (aynı); Cari Ekstre 01.01–30.11 → 'Excel'de ödenmiş (açılış)' satırı 20.11.2026; 30.11 ve 31.12 Cari Mizanı 2.400 / 600 / 1.800 (değişmez).
Devirli hâl: Devir sihirbazı ilk denemede tek neden 'Kural Farkı' ile durur (iletisi §8'de AYNEN) — taban ile aynı; fişten sonra devir tamam, devirli bakiye 1.800.

## 19. CI LİSTESİ ('CI listesine eklenecek')
- `test/kta2-g1-252.test.mjs` — ci.yml'de ek satır GEREKMEZ: `npm test` deseni `test/**/*.test.mjs` onu kendiliğinden alır (package.json). Yeni e2e YOK (ekran yürüyüşü betiği
  kanıtta: ekran/ekran-g1.mjs — CI'ye girmez).

## 20. KILAVUZ
Kılavuza değişiklik ÖNERİLMEZ: davranış 2.5.1'deki hâline döndü (2.5.1 kılavuzu bu durumu ayrıca anlatmıyor); yeni düğme / ekran / ileti yok.

## 21. KULLANICIYA SORULMALI
YOK. (Para / kapama kuralı ayrışması görülmedi: değişiklik S-DKA611-1 = A'nın metnine göre yalnız 'ikisi de içeride' sınıfında cari tarafın yerini 2.5.1'e ve Ana Defter'e eşitliyor;
öbür sınıflar ve defter bayt bayt aynı.)

## 22. BAŞ MİMAR KARARI GEREKİYOR
YOK (dosya sınırı dışına ihtiyaç doğmadı; routes/ledger.mjs, general-ledger.mjs, devir/**, accounts.mjs değişmedi).

## 23. SONRAKİ SÜRÜME (2.5.1'E BIRAK kuralı — programı / kullanıcıyı etkilemeyen)
1. M2 / M3 yaşayan mutantlarının gösterdiği eksik test: 'kilitli dönemde kayıtlı ama donmuş defterde maddesi olmayan kart' program yoluyla kurulamıyor (§10); yalnız
   oldRulePinnedPlans'ı veritabanına doğrudan yazılmış veriyle sınayan birim düzeyinde test.
2. `test/t3hiz-esdegerlik-250.test.mjs` H3 adım 5 ('store dışı yazım: düzeltmeden önceki kodun hakemiyle farklı' — fazladan 'party:accounts-at-lock' önbellek anahtarı): TABANDA DA AYNI
   iletiyle kırmızı (t3hiz-taban-UTC.out ↔ t3hiz-sen-UTC-2.out, komsu/); bu turun değişikliği değil — ana oturum CI'deki durumunu okusun (bkz. §15).

## 24. BİRLEŞİK DÜZELTME TURUNA
YOK (bu tur kendi bulgusunu bırakmadı). Kuru birleşimde (§14) ktapos2 ile aynı dosyada (account-lines.mjs) ayrı satırlar — birleşik turda çakışma beklenmez.

## 25. KÂHİN BAKIMINA GİRDİ
Cümle (kâhin cari tarafı için; kodsuz): "2.5.0'dan önce (2.4.9 kuralıyla) kilitlenmiş dönemde hem Kayıt Tarihi hem yükleme günü kilit içinde olan Excel taksit kartında, Excel'de ödenmiş
kısım cari tarafta (Cari Mizanı, Cari Ekstre, cari kartı) YÜKLEME gününde görünür — Ana Defter'in donmuş dönemde gösterdiği yer (2.5.1 ile aynı). Kayıt Tarihi içeride / yükleme dışarıda
olan kart ve 2.5.0'dan sonra kilitlenmiş dönemdeki kart bu kuralın DIŞINDA (eski kararlarındaki gibi)." (S-DKA611-1 = A'nın alt sınıfı; G1 sayıları §5.)

## 26. DENENMEYEN
- Tam `npm test` (görev gereği koşulmadı); CI (ajan dalı CI'de koşmaz — ana oturum birleşimde).
- Windows (yalnız Linux; dosya / yol değişikliği yok).
- 2.4.9 kuralıyla kilitli ve İKİ şirketli dosya (G1 fikstürü tek şirket).
- 100 bin veride G1 sınıfı kart: temiz-100k'da Excel'den yüklenmiş kart ve 2.4.9 kurallı bölge YOK — değişen dal bu veride hiç çalışmıyor (hız ölçümü yalnız 'erken çıkış' maliyetini ölçer).

## 16. YENİDEN ÜRETİM (görev (5))
G1 ve kilitsiz fikstürleri v2.4.9 (ccf0b0cab) → v2.5.1 (2525b2f98) GERÇEK koduyla, uretim.json komutları AYNEN (TZ=UTC) bir kez yeniden üretildi; sen kodunda okuma (g1-oku) depodaki
fikstürle 18 alanın 18'inde AYNI (Ana Defter özetleri dahil). Kanıt yeniden-uretim/ (uret.sh, uret.log, oku-*, sha256.txt, karsilastirma.txt).

## 27. COMMIT LİSTESİ (taban a81f6f6e9 → dal ucu; hepsi claude/ajan-252-g1'e gönderildi; zorla gönderme yok)
KOD + TEST: 46aa96f4d (tasarım notu) · ffb8adb27 (ledger-opening.mjs) · ec1a64120 (account-lines.mjs) · 854c93ef1 (plans.mjs) · 258b37ed8 (kalıcı test) · 73ec3c564 (test güçlendirme — M1).
KANIT / RAPOR: 65130f3d4 · b527d7dd2 · 1eb043bdd · db0f17305 · 49a13bd05 · 0c498b56c · fab941a1e · 6c40aa6a4 · 3657a038e · a84bbf7bd · f66ebb668 · 2f1501994 · 9f92ac40f · 0f2ed612c ·
69d0bd88d · 0abc639d5 · (bu raporun son commit'i). Kod commit'leri dışında yalnız docs/devir/2.5.2-DEVAM/g1-*.md ve docs/kanit/2026-12-10/g1/** değişti.
Birleşik ağaç commit'i 8789ca9dc YEREL sınama içindi, GÖNDERİLMEDİ (kopyası silindi).

## 28. DAL UCU
`git ls-remote origin claude/ajan-252-g1` → son iletideki değer (bu raporun son commit'i).

## 29. ANA OTURUM İÇİN YENİDEN KOŞU KOMUTLARI (kendi benzersiz kopyasında; ders 23 / 25 / 30)
- Yeni test, iki TZ: `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos g1-test-UTC -- node --test test/kta2-g1-252.test.mjs` ve aynı `TZ=Europe/Istanbul` ile
  (beklenen 9/9; taban a81f6f6e9 kopyasına YALNIZ bu test dosyası kopyalanınca (fikstürler tabanda zaten var) 8/9, yalnız "'ikisi de içeride' (G1)" testi, §3'teki nedenle).
- Kâhin / sürücü: `npm run -s test:kahin-cari`, `test:kahin-defter`, `test:surucu-muhasebe` (beklenen: §12 sayıları; sürücüde taban 494 ↔ sen 490, fark yalnız s181a / s181b mz31 'cari C2').
  Yalnız ayrışan senaryo: `node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo s181a-b17-excel-kartlari-tek-dosya-devirli,s181b-b17-excel-kartlari-tek-dosya-devirsiz --cikti <klasör>`.
- Mutasyon: docs/kanit/2026-12-10/g1/g1-mutasyon.py (kopyada; M1, M4a–c, M5 ÖLDÜ; M2 / M3 ulaşılamaz — §10).
- Ekran: docs/kanit/2026-12-10/g1/ekran/ekran.sh (taban ve sen kodu, iki TZ; beklenen §17).
- Hız: docs/kanit/2026-12-10/g1/hiz/hiz.sh (`flock -x -w 3600 <ölçüm kilidi>`; iki sıra).
- Komşu: docs/kanit/2026-12-10/g1/komsu/komsu.sh + komsu-parca-0*.txt / komsu-ist-0*.txt.

