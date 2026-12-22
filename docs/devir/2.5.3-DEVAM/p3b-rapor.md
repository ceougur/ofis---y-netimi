ANA YANIT HAZIR: 954418f6f (17:10 UTC) — düzeltme 8f159804f + ekran senaryosu + kanıt; yedek dalı claude/ajan-253-p3b

# P3b — Dönem Kilidi iletileri — RAPOR (2.5.3; ajan p3b)

Taban: t253-p2-brl = 4b225c04b (`git log --oneline -1` ile doğrulandı). Kural (hangi gün, kim, neye izin) DEĞİŞMEDİ: her red yolunda yanıt kodu ve red
kararı eski = yeni (testle, aşağıda); defter / fark sayıları aynen; göç yok.

SÜREN KOŞU: yok (bütün koşular bitti; ajanın arka plan işi kalmadı).

## 1. Değişen gözlenebilir davranış (önce → sonra)

1. **Devredilmiş güne kayıt reddi** (409 devir-closed; ör. Kasa'da 31.12.2026 tarihli giriş, devir 31.12.2026):
   - Önce — Yapılacaklar: (1) Kaydı 01.01.2027 ya da sonraki bir tarihle girin. (2) 2026 yılında düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden Devri Yenile ile devri yeniden yapmalı.
   - Sonra — (1) aynı; (2) 2026 yılına ait geç gelen bir belge girilecekse yönetici Yıl Sonu Devri'nden Devri Yenile ile devri yeniden yapmalı. (3) Devrin kendisinde yapısal bir hata varsa yönetici Yıl Sonu Devri'nden Devri Geri Al'ı kullanmalı.
2. **Kilidi kaldırma / devir gününün altına alma reddi** (409 devir-base-lock; Yönetim › Sistem › Dönem Kilidi):
   - Önce — (1) Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 31.12.2026 ya da sonrasını yazın. (2) Devredilmiş yılda düzeltme gerekiyorsa Yönetim › Yıl Sonu Devri'nden Devri Geri Al'ı kullanın.
   - Sonra — (1) aynı; (2) geç gelen belge → Devri Yenile; (3) yapısal hata → Devri Geri Al (1. maddeyle AYNI iki cümle, tek tanım `devirDuzeltmeAdimlari`).
3. **Dönem Kilidi reddi** (409 period-locked — yeni yılda devir gününden ileri alınan kilit ve devirsiz dosyada her kilitli gün; ör. kilit 03.01.2027, 02.01.2027 kaydı):
   - Önce — "Hareket 02.01.2027 tarihli; 03.01.2027 ve öncesi kapatılmış (kilitli) dönemdir. Değişiklik için yönetici dönem kilidini açmalı." (tek cümle, gövdede ileti yok)
   - Sonra — dört alan + güvence: "Hareket 02.01.2027 tarihli; 03.01.2027 ve öncesi kapatılmış (kilitli) dönemdir. Kilitli dönemin kayıtları eklenemez, değiştirilemez, silinemez; o dönemin defteri ve raporları kilitlendiği hâliyle kalmalıdır. Yapılacaklar: (1) Kaydı 04.01.2027 ya da sonraki bir tarihle girin. (2) Kilitli dönemde değişiklik gerekiyorsa yönetici dönem kilidini açmalı: Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 01.01.2027 yazıp Kilitle'yi seçmeli; değişiklikten sonra kilidi yeniden 03.01.2027 gününe almalı. Gidilecek yer: Yönetim › Sistem › Dönem Kilidi. Verileriniz değişmedi." Gövdede `ileti` (baslik 'Kilitli Dönem Değiştirilemez'); `code` ve `lockedUntil` aynen.
   - Aynı kurucu: kilitli tahsilatın fatura bağı reddi (409 period-locked-bond; `date` alanı aynen) ve programın yazdığı fişin kilit reddi (ledger-vouchers 409 period-locked).
   - Fatura formunun numara / tarih uyarısı (sunucu metnini gösterir) bu uzun metni gösterir — devredilmiş günün (devir-closed) dört alanlı metni orada zaten böyle görünüyordu.
4. **Devir ön denetimi 'Nereye' yolu** (B 229): "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" → "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur" (ekrandan okundu: sol menü Raporlar → sekme Tüm Raporlar → FATURA bölümünde rapor adı 'KDV Özeti (Beyanname Hazırlığı)' → iş düğmesi 'KDV Mahsup Fişi Oluştur'). Aynı yol bu yolu kullanan bütün adım cümlelerinde (tek tanım DEVIR_TARGETS.kdvMahsup; preflight'taki iki ayrı yazılmış kopya da bundan / aynı ada).
5. **Kural Farkı Fişi Yeni Yılda** (devir ön denetimi, B 212 (4)): "Kural Farkı Düzeltme Fişi Fiş 2027-000001 (…) yeni yılın içinde yazılmış" → "Fiş 2027-000001 (…) numaralı Kural Farkı Düzeltme Fişi yeni yılın içinde yazılmış" (birden çoksa 'Fişleri').
6. **Stok izi reddi** (B 208; 409 devir-row, devir_role 'pos'): "Bu stok hareketi 31.12.2026 tarihli devir açılış satırıdır; değiştirilemez" → başlık 'Devirle Taşınan POS İzi', "… açılış satırı değil; kesim gününde bankaya geçmemiş bir POS kaydının yıl sonu devriyle yeni yılda bırakılan izidir; …" + neden cümlesi. Rolsüz devir satırının cümlesi AYNEN.
7. **Dönem Kilidi kartı** (Yönetim › Sistem): (a) ret yazısı görünürken Kilidi Kaldır'ın ayrı neden paragrafı gizlenir, ret yazısı tek paragrafta "Kilit 30.11.2025 gününe alınamadı (Kilidi Kaldır da aynı nedenle kullanılamıyor): …" der (önce iki uzun benzer paragraf alt alta); (d) başka türde hata (ör. gelecek tarih) gelince eski ret yazısı silinir, Kilidi Kaldır nedeni geri gelir (önce eski ret yazısı kalıyordu — ekranda YENİDEN ÜRETİLDİ, aşağıda); (c) / B 232 tarih kutusu 46,3 px → 44 px (sayfanın öbür form kutuları 44 / 44,3 px; yazı 14 px, aile / çerçeve / köşe aynı).
8. **Mutabakat 'Bilgi' satırı** (B 186 (b)): izinli geri almadan sonra "Kural Değişikliği Farkı (Kilitli Dönem: 31.01.2026 ve Öncesi) — Düzeltildi (Fiş 2026-000001)" → "… (Kilitli Dönem: 31.12.2025 ve Öncesi) — Düzeltildi (Fiş 2026-000001)" (fişin düzelttiği gün). ok / fark sayısı (9) / fark tutarı (22.300) aynen. Farklı günleri düzelten birden çok fişte: "Kural Değişikliği Farkı — Düzeltildi (Fiş A: gün ve Öncesi; Fiş B: …)".

## 2. Kilit reddi yolları (git grep — `git grep -n -E "period-locked|devir-base-lock|devir-closed|kapatılmış \(kilitli\)|kilitli dönem" -- server`)

| Yol | Bugünkü (taban) biçim | Yeni biçim |
|---|---|---|
| `server/lib/period.mjs` assertOpen → 409 period-locked (Kasa, Cari, Stok, Taksit, Fatura, Çek, Banka hareketleri, Silinenler'den geri yükleme) | kısa tek cümle | DÖRT ALANLI (periodLockedIletisi) |
| `server/lib/period.mjs` assertBondOpen → 409 period-locked-bond | kısa | DÖRT ALANLI |
| `server/lib/ledger-vouchers.mjs` write → 409 period-locked (programın fişi) | kısa | DÖRT ALANLI (aynı kurucu) |
| `server/lib/devir/kurallar.mjs` devirClosedIletisi → 409 devir-closed | dört alanlı; yalnız Devri Yenile | dört alanlı; Yenile → Geri Al |
| `server/routes/ledger.mjs` devirLockBlock → 409 devir-base-lock (PUT period-lock; GET kilit kartının nedeni) | dört alanlı; yalnız Devri Geri Al | dört alanlı; Yenile → Geri Al |
| `server/lib/lock-guide.mjs` unlock → 409 rule-diff-correction-active | dört alanlı | değişmedi |
| `server/routes/ledger.mjs` matchState (Açılış Eşleştirme fiş tarihi: period-locked / devir-closed) | kısa (pencerede tarih alanının nedeni) | değişmedi — SONRAKİ SÜRÜME |
| `server/routes/accounts.mjs:1055`, `plans.mjs:928/937/2126`, `plan-transfer.mjs:660`, `cheques.mjs:188–202/958`, `invoices.mjs:1184/4043`, `bank/*` | kısa, her biri kendi özel durumu (pasif düğme nedeni, toplu yükleme satır nedeni, kart / cari kuralı) | değişmedi — SONRAKİ SÜRÜME (accounts / invoices çakışma tablosunda başka paketlerin; görev metni yasakladı) |

Planın açık sorusu (satır 542): kilit iletileri İKİ yerde — devrin ret iletileri devir sözlüğünde (`server/lib/devir/iletiler.mjs` kurucusu devirIletisi; devir-closed / devir-row `devir/kurallar.mjs`'te), Kural Farkı Fişi engeli kilit rehberinde (`server/lib/lock-guide.mjs`), devir tabanı engeli `server/routes/ledger.mjs` devirLockBlock'ta, dönem kilidi reddi `server/lib/period.mjs`'te (yeni periodLockedIletisi; kurucu yine iletiler.mjs devirIletisi). Her değişiklik iletinin bulunduğu yerde yapıldı.

## 3. Değişen dosyalar
server/lib/period.mjs · server/lib/devir/kurallar.mjs · server/routes/ledger.mjs (yalnız devirLockBlock adımları + import) · server/lib/ledger-vouchers.mjs (yalnız kilit reddi) · server/lib/ledger-snapshots.mjs (yalnız Düzeltildi adı) · server/lib/devir/iletiler.mjs (yalnız kdvMahsup ekranı) · server/lib/devir/preflight.mjs (yalnız iki KDV yol cümlesi + 'Fişi Fiş') · server/routes/stock.mjs (yalnız rol okuma) · client/assets/admin.js (kilit kartı) · client/assets/admin.css (tarih kutusu) · test/kilit-iletileri-p3b-253.test.mjs (YENİ) · test/e2e/senaryo-kilit-iletileri-253.mjs (YENİ) · beklentisi bilerek değişen komşu testler: test/devir-d3-kural, devir-d3-plan, devir-d4a8-kdv-mahsup, devir-d4a9-kdv-ileti, devir-ktb-sirayla-mahsup, devir-p2-kdv-yil-siniri-253, devir-p2b-kdv-k2-253, devir-p2c-kdv-acilis-253, devir-son-o1-kdv-azalis-252, kta2-kdv-mahsup-sonrasi-252, fatura-244-numara-tarih-onay, silinenler-donem-kilidi-244, e2e/gg244-numara-tarih-onay.


Ek beklenti değişikliği (dar koşuda yakalandı): test/devir-d4a9-ileti.test.mjs — 'devirsiz dosyada kart aktarımı bugünkü kilit iletisi (DEĞİŞMEZ)' kısa metni bekliyordu; madde 1'in "eski kısa biçim kalmamalı" isteğiyle dört alanlı metne BİLEREK değişti (yorumla işaretli; yanıt kodu 409 ve ret kararı aynı). Commit 8beff74ae.

## 4. Madde tablosu

| Madde | Yapılan | Kanıt |
|---|---|---|
| 1 B 219 + B 230 (MM-2 / UX-9) | devir-closed ve devir-base-lock adımları tek tanımdan (devirDuzeltmeAdimlari): önce Devri Yenile (geç gelen belge), sonra Devri Geri Al (yapısal hata); period-locked / period-locked-bond / programın fişinin kilit reddi dört alanlı; kısa biçim bu üç yolda kalmadı | Y1–Y6 (test/kilit-iletileri-p3b-253.test.mjs); kilit yolları tablosu §2 |
| 2 B 229 (UX-8) | KDV Mahsup yolu "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur" (ekrandan okundu) | devir-d4a9-kdv-ileti ve 9 komşu KDV testi yeni yolla; eski kodda kırmızı (p3b-eski-kod-komsu-yol-fis-utc.txt) |
| 3 B 186 (a) | kartta ret yazısı + Kilidi Kaldır nedeni tek paragraf; ret görünürken ayrı neden paragrafı gizli | e2e senaryo-kilit-iletileri-253 (adım 'tek paragraf'); ekran 02 |
| 3 B 186 (b) | Bilgi satırında fişin düzelttiği gün (31.12.2025); fark sayısı 9 / tutar 22.300 / ok aynen | B186b birim testi + e2e adım 'Bilgi satırı'; ekran 01; mutant M3 |
| 3 B 186 (c) + 4 B 232 | Dönem Kilidi tarih kutusu 46,3 → 44 px (komşu form kutuları 44 / 44,3; yazı 14 px) | e2e hesaplanmış stil denetimi (ders 57 tablosu §6) |
| 5 B 212 (4) | "Kural Farkı Düzeltme Fişi Fiş …" → "Fiş … numaralı Kural Farkı Düzeltme Fişi" | devir-d3-kural (doesNotMatch /Fişi Fiş/); eski kodda kırmızı |
| 6 B 208 | stok POS izinde 'devir açılış satırıdır' yerine iz cümlesi + neden | B208 birim testi (eski kodda kırmızı) |
| 7 B 190 (d) | EKRANDA YENİDEN ÜRETİLDİ (eski kod: 400 'Gelecekteki bir dönem kilitlenemez' sonrası eski ret yazısı kaldı); düzeltildi: başka hata gelince ret yazısı temizlenir, Kilidi Kaldır nedeni geri gelir | e2e adım 'başka hata sonrası'; ekran 03 eski / yeni |
| 8 Plan sorusu | Yanıt §2 sonunda (iletiler iki yerde; her biri bulunduğu yerde değişti) | git grep komutları §8 |

## 5. Eski kod kırmızısı / yeni kod yeşili

Eski kopya: `git worktree add --detach /root/destek-ortam/p3b/eski-taban 4b225c04b` (ders 23), yeni testler yalnız kopyalandı (ders 51: komşu testlerin YENİ beklentisi eski koda verildi).

| Koşu | Sonuç | Kırmızının nedeni (okundu — ders 38) | Kanıt |
|---|---|---|---|
| Yeni birim testi, ESKİ kod, UTC | 8 test / 0 geçti / 8 kaldı | Y1 Devri Geri Al adımı yok; Y2 / Y3 Devri Yenile adımı yok; Y4 / Y5 gövdede ileti yok (kısa metin); Y6 başlık boş; B208 'devir açılış satırıdır' var; B186b ad 31.01.2026 (ok / sayı 9 / tutar 22300 aynı). Yanıt kodları (409 / kod) eski = yeni | docs/kanit/2026-12-13/p3b-eski-kod-yeni-test-utc.txt |
| Komşu yeni beklentiler (devir-d4a9-kdv-ileti, devir-d3-kural), ESKİ kod | 17 / 11 geçti / 6 kaldı | 'Fişi Fiş' var; KDV yolu eski kısa yol | p3b-eski-kod-komsu-yol-fis-utc.txt |
| e2e senaryo-kilit-iletileri-253, ESKİ kod | 24 / 16 geçti / 8 kaldı | Bilgi satırı 31.01.2026; iki paragraf; başka hatadan sonra eski ret yazısı kaldı (B 190 d); tarih kutusu 46,3 px | p3b-e2e-eski-kod.txt, p3b-ekran-eski/ |
| Yeni birim testi, YENİ kod, UTC / Europe/Istanbul | 8/8 · 8/8 | — | p3b-yeni-test-utc.txt, p3b-yeni-test-ist.txt |
| e2e senaryo-kilit-iletileri-253, YENİ kod, UTC / Europe/Istanbul | 24/24 · 24/24 | — | p3b-e2e-yeni-kod.txt, p3b-e2e-kilit-iletileri-ist.* |
| Dar koşu (28 dosya: yeni test + beklentisi değişen + kilit / devir ileti komşuları), iki TZ | 350 / 349 / 1 kaldı (her TZ) | kalan: devir-d4a9-ileti 'devirsiz kart' kısa metni bekliyordu → bilerek değişti (8beff74ae) | p3b-dar-utc.*, p3b-dar-ist.* |
| devir-d4a9-ileti yeniden, iki TZ | 4/4 · 4/4 | — | p3b-d4a9-utc.*, p3b-d4a9-ist.* |
| e2e gg244-numara-tarih-onay (beklentisi değişti — ders 28) | 40 geçti / 0 kaldı | — | p3b-e2e-gg244-numara-tarih-onay.* |
| e2e senaryo-acilis-duzeni-250 (Düzeltildi adını okuyor; fiş günü = kapsam olduğundan ad aynı kalmalı) | 27 / 0 başarısız | — | p3b-e2e-acilis-duzeni-250.* |
| Ders 58 kaynak tarayıcıları (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci), UTC | 78/78 | ci-kapi-listesi yeni e2e CI'da olmadan da yeşil | p3b-kaynak-tarayici.* |

## 6. DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?) ve ders 57 ölçüsü

| Test | Ayırt ettiği yanlış yol | Neden ayırt eder |
|---|---|---|
| Y1–Y3 sıra | adımlardan biri eksik / sıra ters / yalnız biri | index karşılaştırması iki adımın varlığını ve Yenile < Geri Al sırasını ister (M1, M2 öldü) |
| Y4 (kilit 03.01.2027, kayıt 02.01.2027) | adım gününü kilit+1 yerine devir günü+1 ya da kayıt günü ile yazan kod; 'kilidi açın' gününü kilit−1 yazan kod | beklenen günler 04.01.2027 (kilit+1) ve 01.01.2027 (kayıt−1) — devir günü 31.12.2026, kilit−1 02.01.2027 hepsi FARKLI |
| Y5 devirsiz | dört alanı yalnız devirli dosyada veren kod | devir ayarı yok |
| Y6 bond | bond yolunu kısa bırakan / 'Kaydı … girin' adımını bond'a da koyan kod | başlık + adım sayısı + date alanı |
| B208 | rolü okumadan bütün devir satırlarına iz cümlesi yazan kod | rolsüz devir satırının metni AYNEN beklenir (komşu kta testleri) + pos rollü satır iz cümlesi |
| B186b (kilit 31.12.2025, fiş 01.01.2026, kilit 31.03 → 31.01.2026) | adı şimdiki kilitle (31.01.2026), ilk kilitle değil fiş günüyle yazmayan, ya da fiş gününün kendisini (01.01.2026) yazan kod | doğru 31.12.2025; şimdiki kilit 31.01.2026; fiş günü 01.01.2026; ara kilit 31.03.2026 — dördü FARKLI (M3 öldü) |
| e2e B 190 (d) | ret yazısını yalnız başarıda temizleyen kod | arada 400 (gelecek tarih) hatası üretilir |

Ders 57 (Yönetim › Sistem, aynı satır / aynı kart; hesaplanmış stil, e2e'de tutulur): Dönem Kilidi tarih kutusu 44 px yükseklik / 14 px DM Sans · Kilitle düğmesi 40 / 13 · Ofis Adı kutusu 44,3 · Nakit Kasa seçimi 44. Önce tarih kutusu 46,3 px (kartın öbür kutularından yüksek). Çerçeve / köşe / aile aynı.

## 7. Mutant tablosu (kopyada `/root/destek-ortam/p3b/mut`, her mutant sonrası geri alındı)

| Mutant | Değişiklik | Sonuç | Kanıt |
|---|---|---|---|
| M1 | devirDuzeltmeAdimlari sırası ters | ÖLDÜ: Y1, Y2, Y3 kırmızı ('önce Devri Yenile, sonra Devri Geri Al') | docs/kanit/2026-12-13/p3b-mut1-sira.txt |
| M2 | devirLockBlock eski tek 'Devri Geri Al' adımına | ÖLDÜ: Y2, Y3 kırmızı | p3b-mut2-kilit-blok.txt |
| M3 | Düzeltildi adında gün = şimdiki kapsam | ÖLDÜ: B186b kırmızı (ad 31.01.2026) | p3b-mut3-gun.txt |
Kart (admin.js) ve CSS için mutant yerine eski kod e2e kırmızısı (aynı denetimler kırmızı).

## 8. KOMŞU LİSTESİ (ana oturumun koşması önerilen — ajan tam test / e2e yığını koşmadı)

Tarama komutları:
- `git grep -l -e "period-locked" -e "kapatılmış (kilitli)" -e "dönem kilidini açmalı" -- test` (kilit ileti metni okuyanlar; ör. s160-*, silinenler-donem-kilidi-244, fatura-244-numara-tarih-onay, cari-hareket-249, inceleme-226-2, e2e/senaryo-213, e2e/senaryo-donem-kilidi-ilerleme-250 — bu ikisi yalnız kod 'period-locked' ve /kilitli/ okuyor)
- `git grep -l -e "devir-closed" -e "devir-base-lock" -e "Devri Geri Al" -e "Devri Yenile" -- test` (e2e/senaryo-d5-devir-252, senaryo-d5t2-v251, senaryo-d5t2-yenile — ana oturum koşmalı)
- `git grep -l -e "KDV Mahsup Fişi Oluştur" -e "Raporlar ›" -- test` (bütün KDV mahsup testleri — dar koşuda 10'u koşuldu)
- `git grep -l -e "Kural Değişikliği Farkı" -e "Düzeltildi" -- test` (e2e/senaryo-acilis-duzeni-250 KOŞULDU yeşil; e2e/senaryo-c7b-kabul-250, senaryo-kilit-kural-farki-251 ana oturumda)
- `git grep -l -e "adm-period" -- test/e2e` (senaryo-213, 224, donem-kilidi-ilerleme-250, kilit-kural-farki-251, kilit4a-252, kilit4b1-252, kilit4b2-252 — kilit kartına dokunan e2e'ler; ana oturumda)
- `git grep -l -e "devir açılış satırıdır" -e "devir-row" -- test` (kta pos devir testleri; rolsüz metin değişmedi)
- Para çekirdeği komşusu (ders 60): ledger-snapshots yalnız denetim ADINI değiştirdi (sayı / ok / tutar aynı) — yine de `npm run test:kahin-defter`, `npm run test:kahin-cari`, mutabakat ve güvenilirlik testleri ana oturum kapısında.
- Şema kapısı / geri yükleme: dokunulmadı (göç yok, ayar / yedek yazımı yok).

## 9. Ekran görüntüleri
- Önce: docs/kanit/2026-12-13/p3b-ekran-eski/01-kart-bilgi-satiri.png, 02-ret-tek-paragraf.png, 03-baska-hata-sonrasi.png
- Sonra (UTC): docs/kanit/2026-12-13/p3b-ekran-yeni/ (aynı üç ad); Europe/Istanbul koşusunun görüntüleri depoya alınmadı (/root/destek-ortam/p3b/ekran-yeni-ist, temizlikte silindi; aynı içerik).

## 10. KULLANICIYA SORULMALI
Yok (para / kapama / defter kuralı değişmedi; yalnız ileti ve görünüm).

## 11. BAŞ MİMAR KARARI GEREKİYOR (değerlendir)
1. Dört alanlı kilit reddinin 1. adımı "Kaydı <kilit+1> ya da sonraki bir tarihle girin" BÜTÜN assertOpen yollarında görünür — var olan kaydı düzeltme / silme / kart aktarımı yollarında da (devredilmiş günün iletisi devir-closed tabanda zaten aynı kalıbı kullanıyordu; tutarlılık için aynı bırakıldı). İstenirse 'Bu …' ile başlayan (var olan kayda dokunan) yollarda 1. adım düşürülebilir — öneri: bu sürümde böyle kalsın, kullanıcı geri bildirimiyle.
2. Fatura formunun numara / tarih uyarısı artık uzun dört alanlı metni gösterir (gg244 e2e yeşil; görünüm sığıyor). Kısaltma istenirse istemcide yalnız neOldu gösterilebilir — SONRAKİ SÜRÜME önerisi.

## 12. SONRAKİ SÜRÜME
- Kısa biçimli kilit iletileri: accounts.mjs:1055, plans.mjs, plan-transfer.mjs, cheques.mjs, invoices.mjs (yasak dosya), bank/*, ledger.mjs matchState (Açılış Eşleştirme tarih nedeni).
- Açılış Eşleştirme penceresinin tarih kutusu da 46,3 px (kapsam dışı bırakıldı).
- Yerel tarih kutusunun gün / ay sırası tarayıcı diline bağlı (program genelinde; bu paket dokunmadı).
- Cari / kayıt POS izleri (account_entries / payments, devir_role 'pos') hâlâ 'devir açılış satırıdır' diyor — yalnız stok izi yapıldı (görev metni B 208 yalnız stok).
- "(Fiş …)" parantezli öbür biçimler.
- Kâhin (test/bagimsiz) eski KDV yolunu içerebilir — görev metni gereği okunmadı / değiştirilmedi; kâhin ↔ program adımında görülür.

## 13. DOĞRULANMADI
- Ana oturumun koşacağı tam npm test, ci.yml e2e yığını (özellikle §8'deki kilit kartı ve devir e2e'leri), kâhin karşılaştırması, Windows.
- Kilit kartı görünümü yalnız masaüstü genişliğinde (1366) ölçüldü; dar ekran ölçülmedi.

## 14. DENENMEYEN
- Ders 12 (insan hızı / klavye) kilit kartında elle denenmedi — e2e gerçek tıklama + doldurma ile.
- Eski sürüm verisiyle (gerçek etiket) yalnız fikstür s127 (surum-2.4.9) koşuldu.

## 15. CI listesine eklenecek
- `test/e2e/senaryo-kilit-iletileri-253.mjs` — package.json'a "test:senaryo-kilit-iletileri-253": "node --disable-warning=ExperimentalWarning test/e2e/senaryo-kilit-iletileri-253.mjs" ve ci.yml e2e işine `node tools/kanit.mjs kos e2e-senaryo-kilit-iletileri-253 npm run test:senaryo-kilit-iletileri-253` + Doğrulama Kapısı `--beklenen` listesine `e2e-senaryo-kilit-iletileri-253` (ajan package.json / .github'a dokunmadı — yasak). ci-kapi-listesi testi şu an yeşil (eksiklik onu kırmıyor).
- Birim testi test/kilit-iletileri-p3b-253.test.mjs `npm test` kalıbına girer (ek iş yok).

## 16. Kılavuz metin önerisi (kılavuza dokunulmadı)
"Dönem Kilidi: kilitli bir güne kayıt girilemez, değiştirilemez. Program size kaydı hangi tarihle girebileceğinizi ve kilidi hangi güne alırsanız değişiklik yapabileceğinizi yazar; değişiklikten sonra kilidi yeniden eski gününe alın. Yıl sonu devri yapılmış yılda geç gelen bir belge için Yıl Sonu Devri › Devri Yenile, devrin kendisinde bir hata varsa Devri Geri Al kullanılır."

## 17. Commit listesi (taban 4b225c04b üzerine)
a5e28145a (ara) · 8f159804f (düzeltme + test) · e35514334 (e2e) · 954418f6f (kanıt) · 36d427377 (rapor taslağı) · 8beff74ae (d4a9 beklentisi + dar koşu kanıtı) · bu rapor commit'i (son; yedek dalının ucu aşağıda).

## 18. Ana oturumun yeniden koşacağı komutlar
```
cd <sınama ağacı>
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test test/kilit-iletileri-p3b-253.test.mjs test/devir-d4a9-ileti.test.mjs test/devir-d3-kural.test.mjs test/devir-d4a9-kdv-ileti.test.mjs; done
PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 node --disable-warning=ExperimentalWarning test/e2e/senaryo-kilit-iletileri-253.mjs
# eski kod kırmızısı: git worktree add --detach <yeni klasör> 4b225c04b; yeni test + e2e dosyasını kopyala; aynı komutlar (8/8 ve 8/24 kırmızı beklenir)
# dar koşu betiği: docs/kanit/2026-12-13/p3b-kos.sh.txt; mutant / e2e betiği: p3b-kos2.sh.txt
```
