# KİLİT TUR 4a — tasarım notu ve NASIL BOZULUR listesi (S-KLDK-1 = A)

Taban: t252-f-sinama1 (18b0a947). Karar: S-KLDK-1 = A (kullanıcı 03.12.2026 03:57 UTC, BM-SORU-1, AYNEN: "sorularına önerini uygula") — Kural Farkı Düzeltme Fişi varken
kilidin geri alınması YALNIZ fişin düzelttiği günün ÖNCESİNE inişte reddedilir; o güne kadar serbest, fiş yerinde kalır, ikinci fiş açılmaz; ileti üç adımı ve fişin düzelttiği
dönemi yazar (2.5.1'deki gibi). Kapsam: yalnız Dönem Kilidi'nin geri alma kuralı, iletisi ve ekrandaki ileti / düğme durumu. Tek borç sırası, devir, fiş yazımı / tutarı, Ters
Kaydet'in tarih kuralı DEĞİŞMEZ.

## 1. "Fişin düzelttiği gün" programda nereden okunur

Saklı ayrı bir alan YOK (ledger_vouchers sütunları: id, year, no, date, type, journal_class, description, source, request_key, reversal_of, line_count, total_minor,
created_by, created_at — göç 46). Üç aday okuma vardı:

| Okuma | Kaynak | Değerlendirme |
|---|---|---|
| (a) fiş tarihinin bir önceki günü | `ledger_vouchers.date` − 1 gün | SEÇİLDİ |
| (b) açıklamadaki "Kilitli Dönem: GG.AA.YYYY ve Öncesi" | `description` metni | metin ayrıştırma; kırılgan |
| (c) kilit izinin fişin yazıldığı andaki kapsamı | `ledger_snapshot_runs` / `audit_events` | eski veride iz eksik olabilir; gereksiz karmaşık |

KODDAN: Kural Farkı Düzeltme Fişi'ni yazan TEK yol `POST /api/admin/ledger/rule-diff-correction` (`git grep "rule-diff-correction"` — başka yazıcı yok; devir kopyası fişi
yalnız budar / taşır). Fişin tarihi `correctionView().date = nextDayOf(lock)`; yazım `lock` donmuş kapsama eşitken (`cover === lock`, yoksa `rule-diff-freezing`) ve
ön izleme ile `vouchers.post` arasında `await` olmadan (olay döngüsüne sıra verilmeden) yapılır; fiş değişmez (tetikleyiciler). Bu yüzden her fiş için
tarih − 1 = yazıldığı andaki kilit = açıklamadaki gün = o anki donmuş kapsam.

GERÇEK VERİDEN (programın ürettiği v2.4.9 fikstürü surum-2.4.9-s127; ham çıktı docs/kanit/2026-12-03/kilit4a-olcum/):

| Sıra | Fiş | Tarih | Açıklama | Yazıldığı andaki kilit / kapsam |
|---|---|---|---|---|
| fiş (kilit 31.12.2025) | 2026-000001 | 01.01.2026 | Kilitli Dönem: 31.12.2025 ve Öncesi | 31.12.2025 / koşu 1 freeze 31.12.2025 |
| kilit 30.11.2025 → fiş | 2025-000001 | 01.12.2025 | Kilitli Dönem: 30.11.2025 ve Öncesi | 30.11.2025 / koşu 2 thaw 30.11.2025 |
| (2.5.1 kodu) fiş → 31.10.2025 → fiş | 2025-000001 | 01.11.2025 | Kilitli Dönem: 31.10.2025 ve Öncesi | 31.10.2025 / koşu 3 thaw 31.10.2025 |

Üç okuma her sırada aynı günü veriyor; (a) fişin kendi değişmez alanından okunur, tarih aritmetiği UTC'de (saat diliminden bağımsız).

BUGÜNKÜ YANLIŞ (BULGU 1'in iletisi): ileti dönemi şimdiki kilitten (`previous`) yazıyor; kilit ileri alındıysa fişin düzelttiği dönem değil (örnek: "31.03.2026 ve öncesi"; doğrusu
"31.12.2025 ve öncesi"). Ayrıca ma-taban ölçümünde (kilit 30.11.2025 → fiş 01.12.2025 → kilit 31.12.2025): ileti "31.12.2025 ve öncesi" diyor, fiş 30.11.2025'i düzeltiyor.

## 2. Kural

- AÇMA = hedef boş (Kilidi Kaldır) ya da hedef < şimdiki kilit. İleri almak ve aynı güne yeniden kaydetmek açma değildir — hiç denetlenmez (bugünkü gibi).
- Açmada her ETKİN fiş (ters kaydı olmayan; `postedRuleDiffCorrections().active` — Kural Farkı ekranının listesiyle aynı tanım) için: hedef boş ya da hedef < fişin düzelttiği gün
  → o fiş ENGELLER. Engelleyen fiş varsa 409 `rule-diff-correction-active`; yoksa geri alma serbest (fiş yerinde kalır).
- Birden çok etkin fiş: kural her fişe ayrı (her fiş kendi düzelttiği günü korur). Kilidin fiş yerinde kalarak inebileceği en erken gün = etkin fişlerin düzelttiği günlerin en geçi
  (`enErken`; GET kilit yanıtında ve 409 gövdesinde).
- İleti (DEVİR NEDEN DURDU dört alanı + nereye): ne oldu = engelleyen fiş(ler) + DÜZELTTİĞİ dönem; neden = hedef gün (ya da kaldırma) + fark iki kez sayılır + "en erken X'e
  geri alınabilir"; ne yapmalı = engelleyen fişler düzelttiği güne göre EN GEÇTEN başlayarak: (kilit o günden sonraysa) "kilidi o güne al" → "fişi Ters Kaydet (kendi tarihiyle)" →
  … → "kilidi istenen güne al / Kilidi Kaldır; o dönemde fark hâlâ varsa program yeni fişi önerir"; nereye = Kural Farkı Düzeltme Fişi ekranı. Aynı gün düzelten fişler tek adımda.
- Ekran: Kilidi Kaldır etkin fiş varken pasif (kaldırmak her zaman fişin gününün öncesidir), altında yeni ileti; Son Kapalı Gün (Dahil) + Kilitle izinli aralıkta çalışır; reddedilen
  hedefte sunucunun iletisi bildirimde. Kural Farkı ekranında Ters Kaydet onay metni "bugünün tarihiyle" diyordu, sunucu fişin KENDİ tarihiyle yazıyor (ledger-vouchers reverse:
  tarih verilmezse asıl fişin tarihi) — metin düzeltilir; fiş kilitli dönemdeyse (fiş tarihi ≤ kilit) Ters Kaydet pasif ve nedeni görünür ("önce kilidi düzelttiği güne alın").

## 3. İKİ ETKİN FİŞ programda oluşuyor mu (ölçüldü — önce)

- Yeni kodda (taban) bir göçten gelen eski kurallı fark tek fişle düzeltilir; kilit ileri alınınca yeni dönem güncel kuralla donar → ikinci fark yok (ma-taban: geri 30.11.2025 →
  fiş 01.12.2025 22.300 → ileri 31.12.2025 → "Fişle düzeltilebilen fark kalmadı"). Fiş varken düzelttiği günün öncesine inmek tabanda zaten reddediliyor.
- 2.5.1 kodunda (t252-dv-birlesim; kilit kuralı YOK) OLUŞUYOR (mb-eski): kilit 31.12.2025 → fiş 2026-000001 (01.01.2026, 22.300) → kilit 30.11.2025 (fark yok) → kilit 31.10.2025
  → fark 1.100,00 → fiş 2025-000001 (01.11.2025, 1.100) → kilit 31.12.2025: İKİ etkin fiş (düzelttikleri günler 31.12.2025 ve 31.10.2025), defter karma ↔ baştan 0 fark.
  → Müşterinin 2.5.1 verisinde olabilir; kural her fişe ayrı uygulanır. Testte bu durum eski sürümün kilit yoluyla kurulur (test/fixtures/eski-kilit-yolu.mjs).
- Aynı gün iki etkin fiş (fişten sonra aday kararı farkı değiştirince) olabilir → düzelttiği gün aynı, tek grup.

## 4. Sıra × durum (beklenen; testler bundan)

Örnek: fiş F1 01.01.2026 (düzelttiği 31.12.2025), F2 01.11.2025 (düzelttiği 31.10.2025).

| Durum | Şimdiki kilit | Hedef | Beklenen |
|---|---|---|---|
| fiş yok | 31.03.2026 | herhangi / kaldır | 200 (denetim yok) |
| F1 etkin | 31.03.2026 | 31.01.2026 | 200, fiş yerinde, ikinci fiş yok |
| F1 etkin | 31.03.2026 | 31.12.2025 (düzelttiği gün) | 200 |
| F1 etkin | 31.03.2026 | 30.12.2025 (bir gün önce) | 409, ileti 31.12.2025 ve öncesi, adımlar: kilit 31.12.2025 → Ters Kaydet → kilit 30.12.2025 |
| F1 etkin | 31.12.2025 | 30.11.2025 | 409, adımlar: Ters Kaydet → kilit 30.11.2025 (kilit zaten düzelttiği günde — ilk adım yok) |
| F1 etkin | 31.03.2026 | kaldır | 409, adımlar: kilit 31.12.2025 → Ters Kaydet → Kilidi Kaldır |
| F1 etkin | 31.03.2026 | 31.03.2026 (aynı gün) / 30.04.2026 (ileri) | 200 |
| F1 ters kaydedilmiş | 31.12.2025 | 30.11.2025 / kaldır | 200 |
| F1 + F2 etkin | 31.12.2025 | 30.11.2025 | 409 yalnız F1 engeller |
| F1 + F2 etkin | 31.12.2025 | 31.10.2025 | 409 yalnız F1 (F2'nin günü) |
| F1 + F2 etkin | 31.12.2025 | 30.09.2025 | 409 ikisi; adımlar: Ters Kaydet F1 → kilit 31.10.2025 → Ters Kaydet F2 → kilit 30.09.2025 |
| F1 ters, F2 etkin | 31.12.2025 | 30.11.2025 | 200 |
| F1 ters, F2 etkin | 30.11.2025 | 30.09.2025 | 409 yalnız F2 |
| GET kilit (F1 etkin) | — | — | unlock.allowed false, enErken 31.12.2025, neden kaldırma iletisi |

## 5. NASIL BOZULUR (testler bu listeden)

1. Sınır: hedef = düzelttiği gün reddedilir (< yerine ≤) → 2.5.1'deki izinli geri alma kapanır.
2. Düzelttiği gün yanlış kaynaktan: fişin tarihi (bir gün kayar → düzelttiği gün reddedilir) ya da şimdiki kilit (BULGU 1'in kendisi).
3. Ters kaydedilmiş fiş etkin sayılır → ters kayıttan sonra da geri alınamaz (çıkışsız).
4. İki fişte yalnız biri denetlenir (ilk / son) → erken fiş varken çok geriye inilir → fark iki kez.
5. Kaldırma (boş hedef) serbest kalır → fişin dönemi yeniden donar, ikinci fiş.
6. İleti dönemi yine şimdiki kilitten yazılır; adımlarda "kilidi düzelttiği güne al" düşer (çıkışsız — Ters Kaydet kilitli günde reddedilir).
7. İki kişi aynı anda: biri fiş yazarken öbürü geri alır — karar yazımla aynı işlemde yeniden denetlenir (bugünkü gibi; değişmez).
8. Eski sürümden gelen veri: kilit zaten fişin gününün altında (2.5.1'de indirilmiş) → daha da geri alma reddedilir, ileri alma serbest; iki etkin fiş.
9. Saat dilimi: tarih aritmetiği UTC'de; testler TZ=UTC ve TZ=Europe/Istanbul.
10. Komşular: devir kopyası kilidi `period.setLock` ile doğrudan çeker (uç kuralından geçmez); ön denetim / alt defter iletisi "önce Ters Kaydet" adımı — bu kuralla çelişiyor mu
    (yalnız okunur).
