# KİLİT TUR 4b-3 — rapor (taslak; adım adım)

SÜREN KOŞU: komşu zinciri (d4 İstanbul + k) ve hız (ÖZEL kilit bekliyor — 04:51:33'ten beri; d4c2'nin tam npm test'i paylaşılan kilidi tutuyor); ham çıktı not defteri kilit4b3/komsu, kilit4b3/hiz

## 1. BM 1 — devirli dosyada Mahsup Et (S-K4B2-4 = A) — YAPILDI
- Kod: server/lib/obligation-queue.mjs (Mahsup Et 0. adımı: devir kalemi / arşivdeki karşı belge için tek taraflı kural; `offsetShares` sayılmayan alanı), server/lib/devir/plan-reader.mjs
  (offsetReservations: pay ≤K belgenin KENDİ kapanışından). Fikstür test/fixtures/devir-d3-esdeger.mjs: devrin yazdığı kalem kimliği + mahsup bağları apply.mjs 9. adımı gibi.
- devir-d3-bag / tarih / mahsup: 19/19 UTC, 19/19 İstanbul (docs/kanit/2026-12-05/kilit4b3-devir3-utc.*, -ist.*).
- Değişen elle beklentiler (hepsi BM-SORU-15 (4) / S-K3-1 = A / S-KS35-6 = A / S-K4B2-1 = A — kullanıcı kararı; ders 40):
  - devir-d3-mahsup: M1 01.01 400 → 250 (29.01 = 400, 01.02 = 550 aynı); açık kalemler M1 / M3 / M5 / M7 (≤K alış / Alacak Yaz K'de satışı netlemiş kalır — ayrılmaz);
    ayırım listesi M1 / M3 / M5 ×2 / M7 düştü; bu mahsupların ≤K bağı arşiv başvurusu. M2 / M6 / M9 / M10 / 002 AYNI.
  - devir-d3-bag: B2 FB4 bağı açık kalem → arşiv başvurusu; B2 açık kalemi FB5 250 (önce FB4 −150 + FB5 400); S-T2-1 örneği 01.01 400 → 250, 01.02 550 aynı.
  - devir-d3-tarih (a): program 17.01 400 → 250 (kesilen 150 vadesi 17.01 — o gün gecikmiş değil), ayırım hiç yok, geriye dönük 400 ×4 → 250 · 250 · 250 · 400 · 550.
    (b): Kasım satışı K'de kapanmış → ayırım yok, K satırı yok (önce 150 ayırım + iki seçenekte satırlar); bakiye −150 ve devirli = devirsiz AYNI.
  - devir-d3-sifir-pay (komşu taramasında KIRMIZI göründü — d2 parçası, iki TZ; görev metninin 6 testinin DIŞINDA): plan (elle) Z1 ayrılan 400 → 300, Z2 250 → 200, Z3 satış 400 → 300 +
    Kasım K'de 200 → 300; net −100 / −50 / 0 → 0 / 0 / 0; ayırım 400 / 250 / 400 → 300 / 200 / 300. GEREKÇE kullanıcı kararı: S-K4B2-4 = A (BM-SORU-15 (4): ≤K belgenin K'deki kapanışı yerinde
    kalır) + S-K3-1 = A (kilitten sonraki Mahsup Et kilitli belgeden yalnız K anındaki açığını alır — burada bağlı tahsilattan sonra 300 / 200 / 300). Sayılar ELLE bu kuraldan hesaplandı, program
    aynısını verdi; testin DEVİRSİZ EŞDEĞER bölümü (yeni yıl günlerinde Z1 / Z2 gecikmiş 0, Z3 200) DEĞİŞMEDİ ve yeşil — devirli = devirsiz. Taban: beklenen nedenle kırmızı (Z1 40000 ≠ 30000);
    yeni: 3 / 3 UTC + İstanbul (d6e3390fb).

## 6. Komşular (İş 8) — tarama ve parçalar
TARAMA (`git grep`): offsetReservations → yalnız plan-reader.mjs (planın okuyucusu; devir ön izlemesi / Devri Uygula / Devri Yenile / Devir Raporu aynı planı okur — plan.mjs `offsetReservations`
alanı); offsetShares → plan-reader + obligation-queue. ownTarget ← ownCard ← retarget (iade kaydı / Düzenle — writeIssued), undoReturnCuts (iade iptali / düzenleme geri alması: `restore` /
`ownWithoutRecord`), syncOwnCard ← routes/plans.mjs (kart tahsilatı kaydı / düzenleme / silme). Test komşuları: `test/devir-*` (96 dosya, dört parça), iade ↔ kart testleri (`sale_return` +
taksit / kart geçen 39 dosya), `test/kilit*` (18), şema kapısı + geri yükleme (sema-kapisi-bs7, banka-210-gg-geri-yukle, yedek-220, sirketler-217 — retarget iade belgesinin ödeme alanına
yazar), kuyruk alan bekçisi (supheli-kuyruk-defter-250, mi2-kuyruk-girdisi-251, obligation-input-250), kaynak tarayıcılar (ders 58).
| Parça | Kapsam | UTC | İstanbul |
|---|---|---|---|
| d1 | test/devir-* 1–24 | 164 / 164 | 164 / 164 |
| d2 | test/devir-* 25–48 | 149 / 150 (devir-d3-sifir-pay — yukarıda; beklenti kullanıcı kararıyla güncellendi) | 149 / 150 (aynı) |
| d3 | test/devir-* 49–72 | 147 / 147 | 147 / 147 |
| d4 | test/devir-* 73–96 | 246 / 246 | (sürüyor) |
| k | iade / kart / kilit / şema / geri yükleme / tarayıcılar | (sırada) | (sırada) |
d2 güncel kodla yeniden koşulacak (son kabul koşusuna girer).

## 7. Ekran (İş 11) — test/e2e/senaryo-kilit4b3-252.mjs, TZ=Europe/Istanbul
Veri: F 01.12.2026 900 (3 × 300) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 iade 300; bugün 15.01.2027. Görüntüler (bakıldı): taksit kartı — Toplam Tutar ₺900,00, Tahsil Edilen ₺600,00 (%67),
Kalan ₺300,00, Geciken ₺0,00; taksitler 01.02 Ödendi · 01.03 Ödendi · 01.04 (76 gün kaldı) ₺300,00 Bekliyor; Hareketler: yalnız 10.12 Tahsilat ₺300,00. Fatura kartı ₺900,00; Faturalar listesi
"Taksitte ₺900,00 ₺300,00"; cari kartı bakiye 300,00, gecikmiş 0; Vade Takip (API, açık) 01.04.2027 300,00 — ekranda varsayılan 30 günlük aralık taksit 3'ü göstermiyor (vade 01.04), senaryo
'Tüm Açık'a tıklar.
GÖZLEM (sayılar doğru, görünüm): taksit 2'yi kapatan iadedir, ama kartta 'Ödenen ₺300,00' ve üstte 'Tahsil Edilen ₺600,00' yazar; Hareketler'de iade satırı yok (yalnız tahsilat 300).
Kilitten önce yazılan iadede kart küçüldüğü için bu görünüm hiç oluşmuyordu; S-KS35-2 = A ile ilk kez oluşuyor → KULLANICIYA SORULMALI / K1–K5 birleşik tur (aşağıda).

## 2. BM 2 — kilitten sonraki iade kilitli faturanın kartını küçültmez (S-KS35-2 = A + S-K4B2-3 = A) — YAPILDI (bd3368d)
- Kod: server/routes/invoices.mjs — iade belgesine `lockAwareReturn` işareti (payment_json; şema değişmez); ownTarget kilit kuralına giren iadenin
  kapattığını açığa geri ekler; retarget işaretli + kilitli iade için kapsayan kartı küçültmez. 2.5.1'in yazdığı iade (işaretsiz) olduğu gibi.
- Testler: test/kilit4b3-iade-kart-252.test.mjs (9 hücre; 2.5.1 fark bloğu), test/kilit4b3-devir-mahsup-252.test.mjs (5 hücre; S-K4B2-1 / -2 / -4, ikinci veri KISMI, satış yönü).

## 3. Kabul A — taban kırmızısı / yeni yeşili (iki saat dilimi)
- Taban (t252-k4b3-taban, ayrı kopya /dev/shm/kilit4b3-eski; yalnız yeni test dosyaları + güncel devir-d3 testleri + yeni fikstür — ders 51):
  UTC 16/33 (17 başarısız), İstanbul 16/33 (17 başarısız) — docs/kanit/2026-12-05/kilit4b3-taban-utc.*, -ist.*.
  Nedenler (günlükten okundu): devir-d3-bag / -mahsup / -tarih: devirli 01.01 400 ≠ 250, açık kalemde ≤K alış payı ayrılıyor, ayırım listesinde M1 / M3 / M5 / M7 var,
  bağ açık kaleme gidiyor (arşiv başvurusu değil), tarih (b) K satırı + 150 ayırım; kilit4b3-devir-mahsup: S-K4B2-4 01.01 400, KISMI ayırım 10000 ≠ 5000 ayrı kalem,
  satış yönü fatura durumu MHA / MHF3 1.000.000 açık; kilit4b3-iade-kart: tabanda kilitli iade kartı 900 → 600'e küçültüyor (taksit 300 · 300; bakiye 300 her ikisinde aynı), tahsilat düzenlemesinde de 600,
  iade Düzenle (1 → 2) kartı 300'e (tek taksit) indiriyor.
  Tabanda YEŞİL kalanlar (beklenen): kilitten önce / kilit gününde iade, kilit kaldırılınca, 2.5.1 fark bloğu, S-K4B2-1 550, S-K4B2-2.
- Yeni (bd3368d): UTC 14/14, İstanbul 14/14 — docs/kanit/2026-12-05/kilit4b3-yeni-utc.*, -ist.*.

## 4. Ek kabul hücreleri (ders 59) — iade-kart testi 11 hücre
- 'fatura KİLİT GÜNÜNDE (31.12; tahsilat 31.12)': kart 900, bakiye 300 (fatura ≤ L kural içinde). Taban: kart 600 (kırmızı, UTC; beklenen neden). ≤ ↔ < (faturanın günü) mutantını ayırt eder.
- 'kapsayan Mevcut Borç kartı' (S-KLDK-2 = A): açık hesap F 01.12 900 · kapsayan kart 05.12 900 · ayrı açık hesap G 10.12 300 · kilit 31.12 · 10.01 iade 300 → kart 900, bakiye 900.
  Taban: kart 600 (kırmızı, beklenen neden). G, trimCovers'ın (carinin borcundan büyük kart — ayrı kural, AYNEN) karışmaması için.
- Yeni: iki hücre UTC + İstanbul yeşil (tek tek koşu; tam dosya komşu parçasında yeniden).

## 5. Mutasyon (test/kilit-mutasyon-251.mjs; her parça kendi `--kur` kopyası, TZ=UTC)
| Parça | Kapsam | Sonuç | Kanıt |
|---|---|---|---|
| p1 | W1–W11 (ilk sürüm) | 10 / 11 YAKALANDI; W2 YAŞADI (0 / 24) → EŞDEĞER, araçtan çıkarıldı (aşağıda) | docs/kanit/2026-12-05/kilit4b3-mutasyon-p1.* |
| p2 | V1–V12 (4b-2) | 10 / 12; V3 / V4 GEÇERSİZ (kaynakta 2 kez — bu turun devirli bloğu aynı satırları taşıyor) → bağlamla tekilleştirildi | kilit4b3-mutasyon-p2.* |
| p3 | V3, V4 (tekil), W12, W13, P3, T10, T11 | 7 / 7 YAKALANDI | kilit4b3-mutasyon-p3.* |
| p4 | eski 41 (M1–M12, N1–N8, P1, P2, P4, R1–R9, T1–T9) | 41 / 41 YAKALANDI | kilit4b3-mutasyon-p4.* |

Yeni mutantlar (kırmızı test / koşulan test):
| Mutant | Kırmızı |
|---|---|
| W1 devir planı ≤K belgeye mahsubun TAMAMINI ayırsın (4b-2'nin okuması) | 14 / 24 |
| W3 devirli ≤K taraf mahsubun tamamını alsın (K'deki açığıyla sınırsız) | 1 / 24 |
| W4 arşivdeki karşı belge atlansın (tek taraflı kural yalnız iki taraf kuyruktayken) | 6 / 24 |
| W5 alış yönü atlansın | 6 / 24 |
| W6 iade kuralı kilit sınırına bakmasın | 3 / 11 |
| W7 kilit GÜNÜNDEKİ fatura kural dışı (≤ → <) | 1 / 11 |
| W8 işaret yok sayılsın (2.5.1'in iadesi de kartı korur) | 2 / 11 |
| W9 iade Düzenle'de işaret düşsün | 1 / 11 |
| W10 kapsayan Mevcut Borç kartı kesilsin | 1 / 11 |
| W11 kendi kartının hedefi iadenin kapattığını geri eklemesin | 4 / 11 |
| W12 devirli kesilen kısım bağsız kalem olmasın | 8 / 24 |
| W13 devirli kesilen kalem yanlış yönde | 1 / 24 |
W2 "payı olmayan ≤K belgeye de ayır (iki tarafa aynı tutar)" EŞDEĞER: iki belgesi ≤K mahsupta tek borç sırası iki tarafa HEP aynı tutarı yazar (iki taraf kilitliyken 0. adımın iki
taraflı yolu close(a, take) + close(b, take)); tek ≤K belgede take = o belgenin payı. Gözlenebilir fark üretecek geçerli veri yok — araçta yorumla duruyor, koşulmuyor.
4b-2'de 'UYGULANAMAYAN' iki mutant (kart küçültme, devirli dalda K'yi kilit sayma) bu turda W6–W11 ve W1–W5 olarak koşuldu. Toplam: yeni 12 / 12, 4b-2 15 / 15 (V1–V12, P3, T10, T11), eski 41 / 41.
