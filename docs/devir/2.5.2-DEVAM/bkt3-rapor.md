# BKT-3 küçük tur (2.5.2): rapor

SÜREN KOŞU (04.12 03:35 UTC): ikinci sıralı sürücü `scratchpad/bkt3/surucu2.sh` — e2e1 (senaryo-bkt3-canli-yukleme-252, yeni + taban × iki TZ) ölçüm kilidinde bekliyor (D4a tur 8'in ölçümü sürüyor); sonra kuru birleşim testi, e2e 2–4, mutasyonlar (üç parça). Kopmada yalnız yarım kalan parça yeniden koşulur (`surucu.log` hangi parçanın bittiğini yazar).

Taban: t252-bkt3-taban = 01c8a75d4. Taban kopyası `/dev/shm/bkt3-k/eski` (git archive; etiketten yeniden kurulur). Tasarım ve NASIL BOZULUR: docs/devir/2.5.2-DEVAM/bkt3-tasarim.md (d788a5b5b). Kanıt: docs/kanit/2026-12-04/bkt3-* (ham çıktılar), bkt3-ekran/ (önce / sonra görüntüleri), bkt3-betik/ (ölçüm, ekran, mutasyon betikleri).

## 1. Değişen gözlenebilir davranış (önce → sonra)

| Ekran | Örnek (BKT-2'nin örneği, Bugün: Excel Veli Önceden Ödenen 300 + karttan 200 nakit; Nakit Naci 100; Grupsuz Açılış Ayşe yalnız açılış 150) | Önce (taban) | Sonra |
|---|---|---|---|
| Cari Listesi — Tahsilat kartı (Tümü / Aktif) | kart | ₺300,00 · 2 cari | ₺750,00 · 3 cari |
| Cari Listesi — A Grubu süzgeci kartı | kart | ₺300,00 · 2 cari | ₺600,00 · 2 cari (= Grup Özeti A 600 = grup raporu 600 = Cari Bazında Tahsilat 600) |
| Cari Listesi — Tahsilat sütunu | Excel Veli / Açılış Ayşe | ₺200,00 / ₺0,00 (açılış alt satırda ayrı) | ₺500,00 / ₺150,00 (alt satırda kırılım: Nakit ₺200,00 · Önceden Ödenen (Açılış) ₺300,00) |
| Cari Listesi — Bu Dönemde Ödeme Yapanlar | satırlar | 2 (Veli, Naci) — Ayşe YOK | 3 (Veli, Naci, Ayşe) |
| Cari Listesi — kart ipucu | açılış | "(tahsilata dahil değil)" | "(tahsilata dahil)" |
| Cari Listesi PDF / Excel / Yazdır | TOPLAM, özet | Tahsilat 300 · 2 cari | Tahsilat 750 · 3 cari (Excel kırılım sütunlarının toplamı = Tahsilat) |
| Grup Özeti — işaretsiz | TOPLAM | ₺750,00 · 3 cari | ₺750,00 · 3 cari (değişmedi) |
| Grup Özeti — Bu Dönemde Ödeme Yapanlar işaretli (ORTA-2) | TOPLAM | ₺600,00 · 2 cari (Grupsuz satırı kayboluyordu) | ₺750,00 · 3 cari (= işaretsiz) |
| Grup Bazında Tahsilat ve Gecikme / Cari Bazında Tahsilat / Taksit Tahsilatları | A Grubu | 600 / 600 / 500 | 600 / 600 / 500 (DEĞİŞMEDİ) |
| Anlık Durum kartı (ORTA-1) | kopuklukta düşen yükleme + kaldığı yerden süren bağlanış | kart eski kalır (istek 0) | kart yeniden yüklenir (e2e K) |
| Cari Listesi / Rapor Merkezi / Kayıtlar tablosu (ORTA-1 aynı kalıp) | aynı | eski kalır | tazelenir (e2e L / R / T) |
| Sessiz ofis | planlı yenilemeler | istek 0 | istek 0 (BKT-2 F2 kazancı korundu, e2e Q) |
| Kılavuz (HTML + PDF) | Cari Listesi → Grup Özeti ve Tahsilat Dönemi maddeleri | "…(nakit, POS, havale / EFT, çek, senet) görünür." | "…senet ve Excel'den gelen önceden ödenen) görünür." + "Tahsilat, Excel'den gelen önceden ödenen tutarı da içerir; yalnız önceden ödemesi olan cari de Bu Dönemde Ödeme Yapanlar'da görünür." |

Devir açılışı (devir_run dolu) tahsilata GİRMEZ (S-UZ-1 = A) — `collectionsByAccount` değişmedi; devir-d4a1-modul (devirsiz = devirli Cari Listesi Tahsilat Dönemi) yeşil.

## 2. Değişen dosyalar
- server/lib/account-collections.mjs — YENİ `withOpening(collected)` (total + opening, kuruşla); mevcut işlevler aynen (`collectionsByAccount().total` açılış HARİÇ).
- server/routes/accounts.mjs — `list()`: carinin Tahsilat'ı `withOpening`; 'Bu Dönemde Ödeme Yapanlar' ve "N cari" aynı sayıdan; `groupSummary()`: yerel ikinci kural (BKT-2'nin `withOpening` sarmalaması + ayrı collectedCount) kalktı, Liste kartını aynen alır. PDF / Excel / Yazdır `item.collected.total`'ı okur (kod değişmedi, sayı değişti).
- client/assets/hof-accounts.js — kart ipucu tek kural ("tahsilata dahil"), yorum.
- client/assets/hof-core.js — `sendApi`: GET okumasının ağ hatası / yanıt kesilmesi / 5xx'i `HOF.live.loadFailed(yol)`, başarılısı `loadOk(yol)` (403 / 4xx / çağıranın iptali bildirilmez); `HOF.trackRowsRequest`: Kayıtlar tablosunun okuması (arayüz paketinin kendi fetch'i) aynı işaret (AbortError hariç).
- client/assets/hof-live.js — işaret kümesi (`stale`, anahtar: yolun "?" öncesi); hello'da işaret varsa küme boşaltılır ve TEK `live:resync`; işaret yoksa bugünkü gibi (resumed → eşitleme yok).
- docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html + client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf — yalnız iki madde (izinli).
- Testler: YENİ test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs, YENİ test/e2e/senaryo-bkt3-canli-yukleme-252.mjs; ders 28 ile beklentisi değişen test/mi2-grup-ozeti-251.test.mjs, test/bkt2-grup-tahsilat-acilis-252.test.mjs.
- DOSYA SINIRI YORUMU (ana oturum değerlendirsin): `hof-core.js` "istemci" kapsamında yorumlandı — işaret merkezi okuma yolunda (sendApi) konmadan "AYNI KALIBI kullanan HER ekran" tek yardımcıyla kapsanamıyordu (ekran başına ayrı yama 13 dosya olurdu); `server/lib/events.mjs` ve F2'nin sunucu imleci / 'resumed' anlamı DEĞİŞMEDİ.

## 3. TARAMA tablosu — ORTA-1 (ekran × 'başarısız yükleme + resumed yeniden bağlanma')
`git grep -n "live:hello\|live:resync" client/` (13 modül). İşaret merkezi okuma yolunda konduğu için her ekranın GET'i kapsanır; eşitleme her modülün kendi `live:resync` dinleyicisiyle olur.

| Modül / ekran | Tazeleme dinleyicisi | Önce (taban) | Sonra | Kanıt |
|---|---|---|---|---|
| hof-overview (Anlık Durum kartı) | live:resync → reloadSoon; live:hello resumed → yalnız çizim | ESKİ kalır | tazelenir | e2e K (sayı aşağıda) |
| hof-workspace (Cari Listesi, HOF.onLedger) | live:resync (onLedger fire) | ESKİ | tazelenir | e2e L |
| hof-insight (Rapor Merkezi ön izleme) | live:resync | ESKİ | tazelenir | e2e R |
| hof-boot (Kayıtlar tablosu; paket fetch'i) | live:resync → refreshData | ESKİ | tazelenir (trackRowsRequest işareti) | e2e T |
| hof-promises (Takvim / zil) | live:resync → liveSoon; hello !resumed | ESKİ | tazelenir (merkezi işaret) | kod okuması — ekranda DENENMEDİ |
| hof-chat, hof-companies, hof-documents, hof-getting-started, hof-license, hof-sessions, hof-sources | live:resync | ESKİ | tazelenir (merkezi işaret) | kod okuması — ekranda DENENMEDİ |
| hof-core (HOF.onLedger ortak) | live:resync → fire({}) | — | — | ortak tetik |
| hof-documents dosya indirme, hof-reports dışa aktarma (doğrudan fetch) | kullanıcı eylemi (ekran yüklemesi değil) | — | kapsam dışı | kod okuması |

## 4. Testler — kırmızı nedeni + yeşil (iki TZ: UTC, Europe/Istanbul)
| Test | Yeni | Taban | Taban kırmızısının NEDENİ (okundu) |
|---|---|---|---|
| bkt3-cari-listesi-tahsilat-acilis-252 (12) | 12/12 iki TZ | 2/12 iki TZ | "Liste A Grubu kartı: … (taban: 300)" 600 ≠ 300; 'Ödeme Yapanlar'da 'Açılış Ayşe' yok; ORTA-2 "Excel&paid=1 · 600 !== 1255", API işaretli ≠ işaretsiz; kılavuz cümlesi yok |
| mi2-grup-ozeti-251 (14; ders 28) | 14/14 iki TZ | 7/14 | yalnız değişen beklentiler: Excel Velisi 0 ≠ 300, 1.680 ≠ 1.980, Grup Özeti ≠ Liste kartı, Excel TOPLAM, Diğer 1.975 |
| bkt2-grup-tahsilat-acilis-252 (8; ders 28) | 8/8 iki TZ | 7/8 | yalnız Liste [300, 450, 2] ≠ [750, 450, 3] |
| senaryo-bkt3-canli-yukleme-252 (e2e) | (koşu sürüyor) | | |

## 5. Komşular (ders 10; parça tablosu, yeni kod iki TZ)
| Parça | Testler | Sonuç |
|---|---|---|
| A | mi2d-grup-raporu-252 19/19, devir-d4a1-uzman 8/8, devir-d4a1-modul 9/9 (+ yukarıdaki üç test) | GEÇTİ |
| B | rapor-tablodaki-kisiler-f1 8/8, reports 6/6, raporlar-224 53/53, tablo-raporlari-u3-244 10/10, cheques-overview 22/22, banka-210-kapi 10/10, banka-210-tek-kaynak 9/9, supheli-230-ayni-gun-degersiz 2/2, tyk-kapanis-dis-250 5/5, mi2-tek-numara-251 12/12, acilis-isareti-246 6/6 | GEÇTİ |
| Kılavuz | kilavuz-pdf-surum 2/2, kilavuz-metin-denetle 7/7, kilavuz-surum 2/2, yazim-duzeni 6/6; pdf-denetle 39/39 | GEÇTİ |
| e2e | (koşu sürüyor) | |

## 6. Kâhin (iş 5)
`npm run test:kahin-cari`: yeni = taban — "121 senaryo, 29718 denetim, 0 fark (BULGU 0), 7 bilinen sınır, 385 yapım aşaması, 0 okuma hatası, 0 yakalanmayan mutasyon, 12 atlanan senaryo" (iki çıktı arasında yalnız ham çıktı klasörünün adı farklı). `npm run test:kahin-defter`: yeni = taban — "187 denetim, 0 fark, 0 atlanan olay, 0 reddedilen olay, 0 yakalanmayan mutasyon". Kâhin değiştirilmedi.

## 7. Hız (iş 6) — temiz-100k (1.484 cari, 102.295 cari satırı, 8.162 kart satırı), ölçüm kilidinde, iki tur (ABBA + BAAB), her koşu 7 tekrar, taze kopya
Her koşunun ortancası; satırda dört koşunun ortancası. Başta yük: 1. tur 1,89 → 1,18; 2. tur 1,57 → 1,18 (hepsi ≤ 2). Ham: bkt3-hiz-abba-1.log, bkt3-hiz-abba-2.log (ilk deneme `bkt3-hiz-abba-GECERSIZ-donem-adi.log` GEÇERSİZ: dönem adı 'thisYear' listede yok — Liste dönemsiz ölçüldü, yük > 2).

| Yol | Taban (ms) | Yeni (ms) | Oran |
|---|---|---|---|
| Cari Listesi, Tarih Aralığı = Bu Yıl | 701,8 | 671,2 | 0,96 |
| Cari Listesi, Bu Yıl + Bu Dönemde Ödeme Yapanlar | 673,0 | 670,3 | 1,00 |
| Grup Özeti, Bu Yıl | 728,0 | 651,6 | 0,90 |
| Grup Özeti, Bu Yıl + Ödeme Yapanlar | 698,8 | 643,1 | 0,92 |

Kötüleşen yok (1. turda Liste Bu Yıl tek başına 1,06 idi — aynı list()'i içeren Grup Özeti 1,00; 2. tur 0,91 → gürültü). Sınır: temiz-100k'da Excel açılışı 0 satır (withOpening cari başına sabit iş). Anlık Durum istek sayısı: e2e Q (sessiz ofis, ≥ 3 planlı yenileme) — aşağıda.

## 8. Kuru birleşimler (geçici ağaç /dev/shm/bkt3-k/kuru; `merge --no-commit --no-ff`)
| Etiket (uç) | Çakışma | Ortak dosya | Geçici birleşimde test |
|---|---|---|---|
| t252-d4a7-uc (5eb8ca81b) | YOK (otomatik) | server/routes/accounts.mjs (list() devir kartı satırları, tür denetimi — benim bölgemle bitişik, çakışmasız) | (koşu sürüyor) |
| t252-d4a2345-sinama1 (f4cc65fa4) | YOK | server/routes/accounts.mjs | — |
| t252-se2-sinama1 (04cd95816) | YOK | server/routes/accounts.mjs | — |
| t252-kc35-uc (bea847516) | YOK (se2'nin içinde: se2 üstüne "Already up to date") | — | — |
| t252-c6on-uc (575ebee66) | YOK | server/routes/accounts.mjs | — |

## 9. Ekran görüntüleri (bakıldı; docs/kanit/2026-12-04/bkt3-ekran/{once,sonra}/)
01 Liste Bugün masaüstü, 02 Liste + Ödeme Yapanlar, 03 Grup Özeti işaretsiz, 04 Grup Özeti işaretli, 05 Liste 390 px, 06 Grup Özeti 390 px; sayılar `ekran-sayilari.txt`'de (ekrandan okunur + veri tabanı: bugün Excel açılışı 450, karttan 200, cari 100). Görülen: Sonra'da Tahsilat kartı ₺750,00 · 3 cari, Excel Veli satırı ₺500,00 (altında Nakit ₺200,00 / Önceden Ödenen (Açılış) ₺300,00), Açılış Ayşe ₺150,00; Önce'de ₺300,00 · 2 cari, Ayşe ₺0,00. Grup Özeti işaretli Sonra'da Grupsuz satırı görünür, TOPLAM ₺750,00 · 3 cari (Önce ₺600,00 · 2 cari). 390 px: yatay taşma 0 px; Tahsilat kartı ekranın altında (görüntüde kart dizisi kaydırma gerektiriyor — sayı DOM'dan okundu: Liste ₺750,00 · 3 cari). DERS 57: değişen denetim yok (yalnız sayı / ipucu); Tahsilat kartının hesaplanmış stili komşu kartla AYNI (DM Sans, 20px, 700, yükseklik 82, çerçeve 1px — önce ve sonra). Anlık Durum kartının kopukluktan sonraki görüntüsü e2e'nin ekran klasöründe (aşağıda).
