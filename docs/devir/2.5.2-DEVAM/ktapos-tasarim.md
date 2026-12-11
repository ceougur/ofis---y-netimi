# KTA-POS — tasarım notu (S-KTAX-1 = A; 2.5.2 devir kod turu A'nın kalanı)

Taban: `t252-kta2-taban` (2b5262568). Yazan: KTA-POS kod ajanı. Bu not kodlamadan ÖNCE yazıldı (adım 0); uygulama sırasında değişen
karar varsa ilgili bölümde "UYGULAMADA" diye eklenir.

## 0. Tabanda yeniden üretim (iki TZ, banka POS'u + ödeme kuruluşu)

Dünya: K = 31.12.2026, saat 05.01.2027 10:00 (sahte). Banka POS'u "Ziraat POS" (%2,5 tek çekim, %3,5 üç taksit, BSMV dahil — komisyon
satış gününde) ya da ödeme kuruluşu (KDV hariç — komisyon aktarımda). Betik: `docs/kanit/2026-12-10/ktapos-taban-yeniden-uretim/kesif-*.txt`.

| Alt durum | Veri | Taban sonucu (UTC = Europe/Istanbul) |
| --- | --- | --- |
| (1) fatura peşini | 30.12 satış faturası 600 TL (KDV 0), 600 TL kartla peşin, valör 04.01 | ön izleme DURDURUR `pos-bekleyen-kismi` — "…600,00 TL tahsilat bir faturanın peşin tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor"; kuru koşu 409 `on-denetim` |
| (2) kısmi aktarım | 15.10 cari tahsilatı 1.200 TL 3 taksit; 16.11 ve 15.12 taksitleri bankaya geçti, 15.01.2027 taksiti bekliyor | aynı madde — "…taksitli ve taksitlerinin bir kısmı son işlem tarihinde ya da öncesinde bankaya geçmiş"; 409 |
| (3) kayıt tahsilatı | 30.12 DOSYA-K1 kaydına 500 TL kartla (eski yol; 2.4.5'ten beri kapalı, yalnız eski veride) | aynı madde — "…bir kayıt (dosya) tahsilatı olarak alınmış…"; 409 |
| (4) stok satışı | 30.12 Toner 2 Adet × 150 = 300 TL peşin kartla | aynı madde — "…bir stok satışında alınmış…"; 409 |

Durdurma kaldırılırsa (keşif anahtarı, yalnız not defterinde) ne bozulur: (1) Mutabakat 108 alt defter ↔ Ana Defter "beklenen 600, bulunan 0"
(para satırı okuyucusu fatura peşini satırını FATURASIYLA okur — ≤K fatura budanınca iz görünmez); (2) ön denetim yine durur (K bakiyesi 386 ≠
kaydın bütün taksitlerinden hesaplanan net); (3) / (4) "Devir Denetimi Tutmadı" 108.01 beklenen 0, bulunan alacak 487,50 / 292,50 (modül satırı
budanır, işlem başlığı ve POS kaydı kalır).

İletilerin tabandaki "ne yapmalı" kısmı yanıltıcı: kısmi aktarım ve fatura peşini için "devri bekletin" — bekleyen küme K günündeki duruma göre
seçilir (satış ≤K ve taksiti bekleyen YA DA bankaya geçişi K'den sonra), beklemek kümeyi DEĞİŞTİRMEZ; devir hiçbir zaman açılmaz.

## 1. Kurallar (S-D4A11-2 = A — her alt durumda aynı)

Yeni yıl açılışı: POS alt hesabı B BRÜT / A 519 + ≤K'de yazılmış satış günü komisyonunun ters satırı (B 519 / A 108.POS); ödeme kuruluşunda
ters satır 0. ≤K iz satırı yeni yılda devir izi taşır, okuyucular onu İZ sayar (tutarı 0); çift sayım yok; devirli = devirsiz (Ocak bankaya geçişi,
102 / 108 / 653, Banka › POS bekleyen net, cari bakiye, kart, Cari Ekstre, Alacak Yaşlandırma, Kasa tahsilat raporu, Mutabakat).

### (1) Fatura peşini — göçsüz
≤K fatura yeni yıl kopyasında budanır (açık kısmı cari / fatura açılışına). Fatura peşininin iz satırı (`account_entries` kaynak `invoice`) yeni
yıl kopyasında **cari tahsilatı izine** çevrilir: kaynak `''` (kaynak kimliği — eski faturanın kimliği — bilgi olarak kalır), işlem başlığının türü
satırdan yeniden türetilir (`invoice_cash` → `party_in` / `party_out`; olay kopyası kuralı `lib/bank/event-copy.mjs` COPY_SQL ile aynı). Böylece
KTA-X'in kanıtlanmış cari tahsilatı yolu (para satırı kaynak 3, `pos:source`, defterin devir POS maddesi, cari okuyucularının iz kuralı) AYNEN
işler; `server/routes/invoices.mjs` ve `lib/bank/money-lines.mjs` DEĞİŞMEZ. Arşiv ve canlı dosya değişmez. Yer: `apply.mjs` keepPosTrace.

### (2) Kısmi aktarım — göçsüz
≤K bankaya geçmiş taksitler eski yılda kalır (arşivde AYNEN; gün fişleri ≤K budanır). Yeni yıl kopyasında bu taksitler silinir; kaydın başlığı
(brüt / komisyon / vergi / net), iz satırının tutarı ve işlem başlığının tutarı kalan (bekleyen) taksitlerin toplamına çekilir. Bekleyen
taksitlerin brüt / komisyon / valör / sırası DEĞİŞMEZ (taksit başına tablo devirsizle aynı). Plan okuyucusu (`plan-reader.mjs` posCarryOf) kaydın
tutarını ve ≤K komisyonunu yalnız bu taksitlerden hesaplar (ön denetimin K bakiyesi karşılaştırması). Kendi iadesi olan ya da kendisi iade olan
kısmi kayıt durdurmaya DEVAM eder (yeni neden `kismi-iade`; iade kalemleri asıl satışın taksit sırasına bağlı — yeniden yazım güvenli değil).
Bilinen görünür fark: yeni yılın POS İşlemleri'nde kaydın brütü yalnız taşınan kısım (devirsizde bütün kayıt); yeni yılda bu kayda yapılacak
iadenin üst sınırı taşınan kısım (→ §7 ölçümü; fark varsa KULLANICIYA SORULMALI).

### (3) Kayıt tahsilatı, (4) stok satışı
Modül satırı yeni yılda İZ olarak kalır (budamadan ayrılır); iz tanımı göçsüz: `stock_moves.devir_run` dolu + `is_opening = 0` (stok);
kayıt tahsilatında işlem başlığının `devir_run`'ı. Okuyucular izi dışarıda bırakır, defter onu K+1 devir POS açılışına çevirir. OKUYUCULAR (iz
okuması eklenecek dosyalar — yalnız iz süzgeci):
- stok: `lib/stock-valuation.mjs` (değerleme hareketleri), `routes/stock.mjs` (hareket listesi, miktar listesi), `routes/report-center.mjs`
  (Stok Hareketleri / stok özeti sorguları), `lib/integrity.mjs` ve `lib/integrity-scope.mjs` (stok miktarı karşılaştırması — iki taraf aynı
  süzgeçle), `routes/ledger.mjs` (stok hareketi → devir POS maddesi; 600 / 621 / 153 yazılmaz), `lib/bank/pos-commission.mjs` (devirPosTraceOf).
- kayıt: `lib/insight/case-collections.mjs`, `routes/workspace.mjs`, `routes/reports.mjs`, `routes/report-center.mjs`, `lib/profile.mjs`,
  `routes/dues.mjs`, `routes/plan-transfer.mjs`, `routes/trash.mjs`, `lib/dataset-bonds.mjs`, `lib/integrity.mjs`, `routes/ledger.mjs`
  (336 beklenen + devir POS maddesi), `lib/bank/pos-commission.mjs`.
SIRA: stok (bugünkü yol) kayıttan ÖNCE yapılır — kayıt tahsilatı 2.4.5'ten beri kapalı, yalnız eski veride. Yetişmeyen 'SONRAKİ DEVİR TURUNA'.

### (5) Durdurmaya devam eden uç durumlar — iletiler DÜRÜST
Kalan nedenler: `onarim` (Onarım Bekliyor), `banka-fisi` (Banka Fişi'nden POS satırı), `kaynaksiz` (asıl işlemi bulunamayan), `kismi-iade`,
(3) / (4) yapılmadıysa `kayit-tahsilati` / `stok-satisi`, nedensiz bakiye farkı ('bakiye tutmuyor'). Hiçbirinde "devri bekletin" yazılmaz
(beklemek K kümesini değiştirmez). Onarım ve Banka Fişi kullanıcının yapabileceği düzeltme; öbürlerinde tek çıkış destek — cümle nedenini söyler.

### (6) Devir Raporu
Yeni bölüm "Yeni Yıla Taşınan Bekleyen POS Tahsilatları": POS başına Brüt / Komisyon / Net, satır başına tarih, tür (Cari Tahsilatı / Fatura
Peşini / Taksit Kartı Tahsilatı / Stok Satışı / Kayıt Tahsilatı / İade), valör (bekleyen taksitlerin en erkeni – en geçi); alt TOPLAM; ekran = PDF
= Excel (aynı satır kaynağı); yazım düzeni.

## 2. S1 OKUYUCU TABLOSU

| Okuyucu (dosya) | Satır | İz nasıl sayılır | Test |
| --- | --- | --- | --- |
| Para satırı okuyucusu (`lib/bank/money-lines.mjs` kaynak 3 / 6 / 7 / 1) | iz satırı | 108.POS'a SAYILIR (POS kaydının karşılığı), cari / Kasa raporlarında iz kuralı ayrı | devirli Mutabakat yeşil; Alt Hesap Mizanı = devirsiz |
| Ana Defter (`routes/ledger.mjs` rows) | iz satırı | K+1 tek açılış maddesi B 108.POS brüt / A 519 + ≤K komisyon ters satırı | Ocak 108 borç / alacak, 519 = 0 |
| Cari okuyucuları (`lib/accounts.mjs`, `lib/account-lines.mjs`, `routes/accounts.mjs`, `lib/receivable-aging.mjs`) | `devir_role = 'pos'` | 0 (bakiye carinin devir açılışında) | Cari Listesi, cari kartı, Cari Ekstre, Alacak Yaşlandırma devirli = devirsiz |
| Taksit kartı (`apply.mjs` posIzOfCard) | plan_entries iz | kartın ödenmişine girer, açılış iz kadar az | kart Ödenen / Kalan devirli = devirsiz |
| POS denetimi (`lib/bank/pos.mjs` — DEĞİŞMEZ) | iz + kayıt | `pos:source` iz tutarı = kayıt brütü; `pos:schedule` kalemler = brüt | Mutabakat yeşil |
| Alt Hesap Mizanı / 519 beklenen (`lib/bank/pos-commission.mjs` devirPosTraceOf, `lib/integrity.mjs`) | iz | brüt − ≤K komisyon | Mutabakat 519 yeşil |
| Plan okuyucusu (`plan-reader.mjs` posCarryOf) | kayıt + kalemler | taşınan kısım (kısmi: yalnız bekleyen taksitler) | ön denetim K bakiyesi = taşınan net |
| Stok okuyucuları (§1 (4) listesi) | stok izi | DIŞARIDA (miktar / değer stok açılışında) | Stok Listesi miktar / değer devirli = devirsiz |
| Kayıt okuyucuları (§1 (3) listesi) | kayıt izi | DIŞARIDA (≤K kayıt tahsilatları budanır) | kayıt toplamı devirli = budanmış öbür ≤K tahsilatlarla tutarlı |

## 3. NASIL BOZULUR (testler buradan)

1. Sıra değiştir: önce fatura sonra peşin / önce kısmi taksit aktarımı sonra yeni satış — küme K gününe göre seçilir.
2. Valör K'den önce / tam K günü / K'den sonra: K günü valörlü ve aynı gün bankaya geçen taksit eski yılda kalır; K günü valörlü ama geçişi
   K'den sonra işlenen taksit taşınır.
3. Gece yarısı İstanbul ↔ UTC: bütün koşular TZ=UTC ve TZ=Europe/Istanbul.
4. İki devir seçeneği (borç-alacak / sadece bakiye): her ikisinde aynı sayılar.
5. Devri Geri Al → yeniden devir: iz iki kez taşınmaz, eski yıl veri özeti AYNEN.
6. v2.5.1'den gelen veri: dünya v2.5.1'in gerçek koduyla üretilip bu sürümle devredilir.
7. Aynı faturada iki POS tahsilatı (biri bekleyen, biri bankaya geçmiş): yalnız bekleyen taşınır.
8. Kısmi iade (≤K): kısmi kayıt + iade → durdurma (`kismi-iade`), ileti dürüst.
9. Komisyon KDV'li (ödeme kuruluşu): ters satır 0, komisyon aktarımda.
10. Fatura peşini + kalanı açık: açık kısım cari açılışında, peşin iz 0 — Açık Faturalar / Alacak Yaşlandırma devirli = devirsiz.

## 4. DERS 59 — hangi yanlış kod bu testi geçerdi?

| Test | Yanlış kod | Neden ayırt edilir |
| --- | --- | --- |
| peşin: devirli Ocak 108 borç 600, bakiye = devirsiz | iz satırı faturasıyla kalsa (kaynak `invoice`) | Mutabakat 108 beklenen 600 / bulunan 0 → kırmızı |
| peşin + kalan açık: cari 400 = devirsiz | iz satırı cari okuyucularında sayılsa | cari −200 (400 − 600) çıkardı |
| kısmi: Ocak 108 borç 400, alacak 14 | bütün kayıt taşınsa | borç 1.200, ön denetim / Mutabakat farkı 814 |
| kısmi: alacak 14 (yalnız bekleyen taksitin komisyonu) | komisyon kaydın tamamından | alacak 42 |
| kısmi: taksit tablosu (brüt 400, komisyon 14, valör 15.01.2027) = devirsiz | taksitler yeniden bölünse | brüt / valör farklı |
| durdurma: 'beklemek devri açmaz' cümlesi, 'bekletin' YOK | eski ileti | 'devri bekletin' metni |
