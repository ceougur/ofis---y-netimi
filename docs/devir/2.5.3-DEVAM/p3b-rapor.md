ANA YANIT HAZIR: 954418f6f (17:10 UTC) — düzeltme 8f159804f + ekran senaryosu + kanıt; yedek dalı claude/ajan-253-p3b

# P3b — Dönem Kilidi iletileri — RAPOR (2.5.3; ajan p3b)

Taban: t253-p2-brl = 4b225c04b (`git log --oneline -1` ile doğrulandı). Kural (hangi gün, kim, neye izin) DEĞİŞMEDİ: her red yolunda yanıt kodu ve red
kararı eski = yeni (testle, aşağıda); defter / fark sayıları aynen; göç yok.

SÜREN KOŞU: p3b-dar-utc + p3b-dar-ist (değişen alanın testleri + komşu ileti testleri, 28 dosya, iki TZ; `/root/destek-ortam/p3b/kos.sh`; başlangıç 17:08 UTC; kanıt docs/kanit/2026-12-13/p3b-dar-*)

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

(Devamı: madde tablosu, testler, DERS 59 tablosu, komşu listesi — aşağıdaki bölümler koşu bitince eklenir.)
