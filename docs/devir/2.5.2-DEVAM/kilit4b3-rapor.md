# KİLİT TUR 4b-3 — rapor

SÜREN KOŞU: yok (bütün koşular bitti — 06:49 UTC).

Taban t252-k4b3-taban (3905bf94b). Dal claude/ajan-252-kilit4b3. Kod commit'leri d928c3399 (BM 1), bd3368dfb (BM 2), 961214aba (hız: tembel pay haritası). Kanıt docs/kanit/2026-12-05/kilit4b3-*.

## 0. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)
Ortak örnek (S-KS35-2): satış faturası F 01.12.2026 900 TL, kendi taksit kartı 3 × 300 (01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · Dönem Kilidi 31.12.2026 · 10.01.2027 F'ye bağlı iade 300 · bugün 15.01.2027.
1. **Taksit kartı penceresi** (fatura F'nin kendi kartı):
   - iade kaydedilince: Toplam Tutar 600 → **900**; taksitler 2 (01.02 Ödendi · 01.04 300 Bekliyor) → **3** (01.02 Ödendi · 01.03 Ödendi · 01.04 300 Bekliyor); Tahsil Edilen 300 (%50) → **600 (%67)**; Kalan 300 → 300.
   - aynı veride kilitten sonra kart tahsilatı girilip düzenlenince (12.01 100 → 150): kart 600 → **900** (Kalan 150 her ikisinde).
   - iade Düzenle (1 → 2 adet, iade 600): kart 300 (tek taksit) → **900** (iade 01.03 ve 01.04'ü kapatır); Kalan 0 her ikisinde.
   - fatura kilit GÜNÜNDE (31.12) kesilmişse: kart 600 → **900**.
   - kapsayan **Mevcut Borç kartı** (açık hesap F 900 + kart 900 + ayrı açık hesap G 300): iade kartı 600'e kesiyordu → **900 kalır**.
   - DEĞİŞMEYEN: iade kilitten ÖNCE ya da kilit günü yazılmışsa, kilit kaldırılınca, 2.5.1'in yazdığı iade (kart 600 kalır), iade iptali (kart 900).
2. **Cari kartı / Vade Takip / Faturalar listesi** (aynı örnek): bakiye 300, Gecikmiş 0, Vade Takip 01.04.2027 300, Faturalar "Taksitte 900 · 300" — önce ve sonra AYNI (yalnız kartın biçimi değişti; para hareketi, defter, kasa değişmez).
3. **Devirli dosyada yeni yılda girilen Mahsup Et** (bir belgesi ≤K — devir kalemi ya da arşivde), devirli = devirsiz (S-K4B2-4 = A):
   - cari kartı Gecikmiş Borç / Vade Takip: S-T2-1 = B örneği (M1, alış yönü) 01.01: 400 → **250** (29.01 = 400, 01.02 = 550 AYNI). devir-d3-tarih (a): 17.01 400 → **250**, geriye dönük 400 · 400 · 400 · 400 · 550 → **250 · 250 · 250 · 400 · 550**.
   - **Devir ön izlemesi / Devir Raporu'nun mahsup ayırımı satırları**: K'de kapanmış belgeye ayırım satırı artık YOK (M1, M3, M5 ×2, M7 düştü; bağ arşiv başvurusu); ayrılan tutar belgenin K anındaki açığı: devir-d3-sifir-pay Z1 400 → **300**, Z2 250 → **200**, Z3 400 → **300** (Kasım K'de 200 → **300**); K satırının net'i −100 / −50 → **0 / 0**. Bakiyesi 0 cari (tarih (b)): 150 ayırım + iki seçenekte satır → **satır yok**.
   - Devirsiz dosyada (devir izi yok) hiçbir ekran değişmez.

## 0b. 2.5.1 ESKİ ↔ YENİ (S-K4B2-3 = A — 2.5.1'in GERÇEK koduyla, etiket v2.5.1, yazılmış veri; test/kilit4b3-iade-kart-252.test.mjs son blok; t.diagnostic, iki TZ)
Kurulum 2.5.1 (F 900, 10.12 tahsilat 300, kilit 31.12, 10.01 iade 300 — 2.5.1'de yazıldı): kart 600 (01.02 300 ödendi · 01.04 300 açık), fatura açığı 300, bakiye 300, gecikmiş 0.
| 2.5.2'de yapılan | 2.5.1 kodu (eski) | 2.5.2 kodu (yeni) |
|---|---|---|
| 12.01 kart tahsilatı 100 girilir, 150'ye düzenlenir | kart 600 · ödenen 450 · kalan 150 · fatura açığı 150 · bakiye 150 · gecikmiş 0 | AYNI (kart 600 — geri büyümez) |
| 2.5.1'in iadesi Düzenle (1 → 2 adet) | kart 300 (tek taksit, ödendi) · kalan 0 · bakiye 0 | AYNI (işaretsiz kalır) |

## 1. Değişen dosyalar
- server/lib/obligation-queue.mjs — Mahsup Et 0. adımı: devir kalemi / arşivdeki karşı belge için tek taraflı kural (`offset-cut:<id>` bağsız kalem); `offsetShares` (sayılmayan, TEMBEL — yalnız okununca kurulur).
- server/lib/devir/plan-reader.mjs — offsetReservations: ≤K belgenin payı KENDİ kapanışından (`offsetShares`); payı 0 → ayırım yok.
- server/routes/invoices.mjs — `lockAwareReturn` işareti (iade belgesinin payment_json'u; şema değişmez), lockKeptReturns / lockKeptAmount, ownTarget, retarget (kapsayan kartı kesmez), writeIssued çağrısı.
- test: kilit4b3-iade-kart-252 (yeni, 11 + 2 hücre), kilit4b3-devir-mahsup-252 (yeni, 5), devir-d3-bag / -tarih / -mahsup / -sifir-pay (beklenti — kullanıcı kararı), fixtures/devir-d3-esdeger (kalem kimliği + bağlar apply.mjs 9. adım gibi), kilit-mutasyon-251 (W1–W13, V3 / V4 tekil), e2e/senaryo-kilit4b3-252 (yeni), bagimsiz/muhasebe-surucu/siniflama.json (s137d 6 kimlik → S-K3-1 = A).
- Tasarım notu (koddan önce): docs/devir/2.5.2-DEVAM/kilit4b3-tasarim.md (NASIL BOZULUR 17 madde).

## 2. TARAMA (İş 8) ve komşu parçaları
`git grep`: offsetReservations → yalnız plan-reader.mjs (ön izleme / Devri Uygula / Devri Yenile / Devir Raporu aynı planı okur); offsetShares → plan-reader + obligation-queue. ownTarget ← ownCard ← retarget (iade kaydı / Düzenle), undoReturnCuts (iptal: restore / ownWithoutRecord), syncOwnCard ← routes/plans.mjs (kart tahsilatı kaydı / düzenleme / silme). Test komşuları: test/devir-* 96 dosya (d1–d4), iade ↔ kart (39), test/kilit* (18), şema kapısı + geri yükleme (sema-kapisi-bs7, banka-210-gg-geri-yukle, yedek-220, sirketler-217), kuyruk alan bekçisi (supheli-kuyruk-defter-250, mi2-kuyruk-girdisi-251, obligation-input-250), kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci — ders 58).
| Parça | Kapsam | UTC | İstanbul | Kod |
|---|---|---|---|---|
| d1 | test/devir-* 1–24 | 164 / 164 | 164 / 164 | d6e3390 öncesi (BM 1 + BM 2) |
| d2 | test/devir-* 25–48 | 149 / 150 → (sifir-pay beklentisi) **150 / 150** | 149 / 150 → **150 / 150** | yeniden: 961214a |
| d3 | test/devir-* 49–72 | 147 / 147 | 147 / 147 | 5738740 |
| d4 | test/devir-* 73–96 | 246 / 246 | 246 / 246 | 5738740 / 0010e1f |
| k | iade / kart / kilit / şema / geri yükleme / tarayıcılar (65 dosya) | 932 / 932 | 932 / 932 | 961214a / 32db711 |
Kanıt: kilit4b3-komsu-*, kilit4b3-son-komsu-d2-*. d1 ve d3 / d4 tembel pay haritasından (961214a) ÖNCE koşuldu — o commit yalnız haritanın kurulma anını değiştirir (davranış aynı; d2 + k + kabul o koddan sonra yeşil).

## 3. Testler — taban kırmızısı (nedeni okundu) / yeni yeşili (iki TZ)
| Test | Taban (3905bf9, ayrı kopya, yalnız yeni test — ders 51) | Yeni (961214a) |
|---|---|---|
| kilit4b3-iade-kart-252 (9 + 2 hücre) | 5 kırmızı UTC + İstanbul: kart 60000 ≠ 90000 (iki taksit — 01.03 kesilmiş), tahsilat düzenlemesinde 600, iade Düzenle'de 300, kilit günü faturada 600, kapsayan kart 600. Yeşil kalan (beklenen): iptal, kilitten önce / kilit günü iade, kilit kaldırılınca, 2.5.1 fark bloğu (2) | 11 / 11 UTC + İstanbul |
| kilit4b3-devir-mahsup-252 (5) | 3 kırmızı: S-K4B2-4 devirli 01.01 40000 ≠ 25000; KISMI ayırım 10000 ≠ 0 (ayrı kalem); satış yönü MHF3 açık. Yeşil (beklenen): S-K4B2-1 550 (4b-2'nin kuralı), S-K4B2-2 (bugünkü) | 5 / 5 |
| devir-d3-bag / -tarih / -mahsup (19) | 6 kırmızı (önceki kabul A koşusu): 01.01 400 ≠ 250, ≤K alış payı ayrılıyor, M1 / M3 / M5 / M7 ayırımda, bağ açık kaleme, tarih (b) K satırı + 150 | 19 / 19 |
| devir-d3-sifir-pay (3) | 1 kırmızı: Z1 40000 ≠ 30000 | 3 / 3 |
| e2e senaryo-kilit4b3-252 (İstanbul) | 9 / 14 — 5 başarısız: "veri tabanı: kart 900 (600 · [01.02 300, 01.04 300])", işaret yok, ekranda iki taksit, taksit 3 yok, kart penceresinde 900 yok | 14 / 14 |
Son koşular: kilit4b3-son-yeni-utc / -ist 38 / 38, kilit4b3-son-taban-utc / -ist 8 / 16 (8 başarısız — yukarıdaki nedenler; günlükten okundu). İlk kabul A: kilit4b3-taban-* 16 / 33, kilit4b3-yeni-* 14 / 14.

## 4. Kabul sayıları
- A: yukarıda (iki TZ). B: devir testleri d1–d4 yeşil (iki TZ). C: §0b. E: §6. F: devirli = devirsiz — kilit4b3-devir-mahsup (alış + satış, iki giriş sayfası, kısmi), devir-d3-* DEVİRSİZ EŞDEĞER bölümleri, sifir-pay yeni-yıl günleri (Z1 / Z2 0, Z3 200) yeşil. G: §8. H: §7. I: §9.
- BM 1 sayıları: S-K4B2-1 = A 01.02 Gecikmiş 550, bakiye 550, açık kalemler S1 250 · kesilen 150 (vade 17.01) · S2 150; S-T2-1 = B 01.01 250 / 29.01 400 / 01.02 550; KISMI bakiye 250, 01.02 gecikmiş 250 (A1'in K'deki 50'si ayrılır); satış yönü MHA 0, MHF3 0, Borç Yaz 10.000 açık, bakiye 10.000.
- BM 2 sayıları: kart 900 (3 × 300), taksit 3 (01.04) 300 açık, bakiye 300, gecikmiş 0; tahsilat düzenlemesi sonrası kart 900, kalan 150; iade 600 sonrası kart 900, kalan 0.

## 5. Mutasyon (test/kilit-mutasyon-251.mjs; parça başına kendi `--kur` kopyası, TZ=UTC)
| Parça | Kapsam | Sonuç | Kanıt |
|---|---|---|---|
| p1 | W1–W11 (ilk sürüm) | 10 / 11; W2 YAŞADI → EŞDEĞER, araçtan çıkarıldı (gerekçe aşağıda) | kilit4b3-mutasyon-p1.* |
| p2 | V1–V12 (4b-2) | 10 / 12; V3 / V4 GEÇERSİZ (kaynakta 2 kez — bu turun devirli bloğu aynı satırları taşıyor) → bağlamla tekilleştirildi | kilit4b3-mutasyon-p2.* |
| p3 | V3, V4 (tekil), W12, W13, P3, T10, T11 | 7 / 7 | kilit4b3-mutasyon-p3.* |
| p4 | eski 41 (M1–M12, N1–N8, P1, P2, P4, R1–R9, T1–T9) | 41 / 41 | kilit4b3-mutasyon-p4.* |
| Mutant | Kırmızı test / koşulan |
|---|---|
| W1 devir planı ≤K belgeye mahsubun TAMAMINI ayırsın (4b-2'nin okuması) | 14 / 24 |
| W3 devirli ≤K taraf mahsubun tamamını alsın | 1 / 24 |
| W4 arşivdeki karşı belge atlansın | 6 / 24 |
| W5 alış yönü atlansın | 6 / 24 |
| W6 iade kuralı kilit sınırına bakmasın | 3 / 11 |
| W7 kilit GÜNÜNDEKİ fatura kural dışı (≤ → <) | 1 / 11 |
| W8 işaret yok sayılsın (2.5.1'in iadesi de kartı korur) | 2 / 11 |
| W9 iade Düzenle'de işaret düşsün | 1 / 11 |
| W10 kapsayan Mevcut Borç kartı kesilsin | 1 / 11 |
| W11 kendi kartının hedefi iadenin kapattığını geri eklemesin | 4 / 11 |
| W12 devirli kesilen kısım bağsız kalem olmasın | 8 / 24 |
| W13 devirli kesilen kalem yanlış yönde | 1 / 24 |
W2 ("payı olmayan ≤K belgeye de ayır — iki tarafa aynı tutar") EŞDEĞER: iki belgesi ≤K mahsupta tek borç sırası iki tarafa HEP aynı tutarı yazar (0. adımın iki taraflı yolu close(a, take) + close(b, take)); tek ≤K belgede take = o belgenin payı — gözlenebilir fark üretecek geçerli veri yok. Toplam: yeni 12 / 12, 4b-2 15 / 15, eski 41 / 41. Mutasyon 961214a'dan (tembel harita) ÖNCE koşuldu; o commit mutantların satırlarına dokunmaz.

## 6. Kâhin (İş 9) ve yapım aşaması listesi (İş 7)
- **Yapım aşaması listesi (İş 7)**: `test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz` (UTC; kanıt kilit4b3-yapim-yaz.*, fark dökümü kilit4b3-yapim-fark.txt). Eski 611 kayıt → yeni 611 kayıt: YENİ 0, KAPANAN 0, DEĞERİ
  DEĞİŞEN 0; PAKETİ DEĞİŞEN 2 (d64-c5c-s260-yeni-kart-siniri SA / SD gecikmiş — üreticinin bilinen kusuru: kural metnindeki S92 / S93 yüzünden 'Ç5-B tur 2' verir; SE2'nin elle 'Ç5-C' etiketi ve notu
  GERİ KONDU, program değeri 70000 / 60000 aynı). Etiketler geri konunca dosya commit'tekiyle bayt bayt AYNI → dosya değişmedi, commit yok. AYRIŞTIRILMADI 0. 'KİLİT TUR 4b-2' ve 'Kilit paketi'
  paketli kayıt: eskide de yenide de 0 (paket adları listede tanımlı, kaydı yok) — kapanacak / nedenlenecek kayıt yok. Üreticinin çıkışı 1 (karşılaştırma farkları — listenin kendisi; kanit 'özet yok').
- **Kâhin ↔ program** (`npm run test:kahin-cari`, `npm run test:kahin-defter`): cari 29.806 / 29.806 UTC + İstanbul; defter 187 / 187 UTC + İstanbul (kanıt kilit4b3-kahin-*). Yapım listesiyle
  karşılaştırma uyumlu (liste değişmedi). YENİ FARK YOK → PROGRAM BULGUSU / KÂHİN ŞÜPHESİ ayrıştırması gerekmedi.
- **Muhasebe sürücüsü** (test/bagimsiz/muhasebe-surucu/kos.mjs, iki parça: p1 `s1*` 84 senaryo, p2 kalan 98 senaryo; her parça UTC + İstanbul; aynı parçalar TABANDA `--program /dev/shm/kilit4b3-eski`;
  sürücü + sınıflama ikisinde de bu ağacınki). Özet (ozet.json `say`):
| | p1 yeni | p1 taban | p2 yeni | p2 taban |
|---|---|---|---|---|
| AYNI | 8.020 | 7.998 | 11.300 | 11.300 |
| U | 170 | 170 | 842 | 842 |
| P | 6 | 6 | 12 | 12 |
| K | 94 | 94 | 0 | 0 |
| R | **2** | **24** | 0 | 0 |
| SINIFLANMADI | 0 | 0 | 4 | 4 |
| ÖLÇÜLEMEDİ | 22 | 22 | 396 | 396 |
| SUSMA | 2 | 2 | 20 | 20 |
  Sınıflı fark satırları (kilit4b3-surucu-taban-karsilastirma.txt; betik -karsilastir.py.txt): taban 156 → yeni 134. YENİDE AÇILAN 0. KAPANAN 22: s137d-kd2-mahsup-kilit-K-iken-yazildi (iki TZ, iki
  seçenek — C1 açık kalem program 400 + (−150) → kâhin 250; ekstre satırları / açıklama / sayısı) — BM 1'in beklenen sonucu (S-K4B2-4 = A: devirli = devirsiz, ≤K belgenin K'deki netleşmesi
  yerinde); bu turda sınıflamada S-K3-1 = A'ya bağlanan altı R kimliği yeni kodda artık hiç eşleşmiyor (tabanda eşleşiyor). İKİSİNDE AYNI kalanlar (bu turun kapsamı dışında, sınıfları değişmedi):
  s138a / s149a / s149b K (Mahsup Et ret kodu `offset-exceeds-open` — ret kodu görev metninde DEĞİŞMEZ; kâhin bakımı KC-36), s159 K 4, s141 R 2, s82 P 2, s87 / s92 ÖLÇÜLEMEDİ, s04 / s23 / s67 / s72 /
  s130 / s138b / s144 / s149c / rastgele-7 SINIFLANMADI (RED sınıfı satırları — aynı). → Yeni fark yok; PROGRAM BULGUSU / KÂHİN ŞÜPHESİ ayrıştırması gerekmedi.

## 7. Hız (İş 10) — temiz-100k (1.484 cari, 102.295 cari satırı, 33.602 fatura, 13.992 kart), K 31.12.2026, bugün 10.01.2027; ABBA, ÖZEL ölçüm kilidi
Ölçüm betiği docs/kanit/2026-12-05/kilit4b3-hiz-olc-k4b3.mjs.txt (taban kopyası ve yeni ağaç aynı hazır verinin TAZE kopyasında; hazırlık: hiz20'nin devir-hiz-hazirlik betiği — taslak sil + KDV mahsubu; ölçüm `flock -x` özel kilit; satırın 1 dk yükü > 2 ise GEÇERSİZ). Değişen yollar: Açık Faturalar (tek borç sırası), taksit / fatura / cari kartı (kart hedefi + kuyruk), kilitli YAZIM bağlı iade (retarget / ownTarget — yeni sorgular), kilitli YAZIM kart tahsilatı düzenle (syncOwnCard → ownTarget), devir ön izlemesi / Devri Uygula (plan okuyucusu), devirli okumalar (Vade Takip, takvim / zil, cari kartı).
Üç ABBA ölçümü (ısınmış = tur 2+ ortancası, ms):
| Yol | Ölçüm 1 (pay haritası HER kuyrukta; 05:01–05:11, 4 koşu geçerli) taban → yeni | Ölçüm 2 (tembel; 05:35–05:40, yalnız 3 ↔ 4 geçerli) taban → yeni | Ölçüm 3 (tembel, 8 tur; 05:55–06:00, 2–4 geçerli) taban(4) → yeni(2 · 3) |
|---|---|---|---|
| kilitsiz Açık Faturalar | 375 → 432 (+15 %) | 465 → 472 (+1 %) | 422 → 417 · 516 |
| kilitsiz cari kartı | 134 → 152 (+14 %) | 181 → 177 (−2 %) | 158 → 139 · 180 |
| kilitsiz taksit / fatura kartı | 1,7 / 13,6 → 2,0 / 15,6 | 2,3 / 17,5 → 2,3 / 16,9 | 2,2 / 16,6 → 1,8 · 2,4 / 13,0 · 17,1 |
| kilitli Açık Faturalar (tur 1 — kilit sonrası ilk hesap) | 8.000 / 8.144 → 8.362 / 8.174 | 9.541 → 9.579 | 9.278 → 8.916 / 8.812 |
| kilitli Açık Faturalar (ısınmış) | 445 → 466 (+5 %) | 406 → 449 (+11 %) | 432 → 392 · 380 |
| kilitli cari kartı | 160 → 151 | 149 → 154 | 166 → 140 · 129 |
| kilitli YAZIM bağlı iade | 180 → 182 (+1 %) | 160 → 181 (+13 %) | 173 → 161 · 150 |
| kilitli YAZIM kart tahsilatı düzenle | 815 → 757 (−7 %) | 804 → 800 | 797 → 781 · 744 |
| devir ön izleme (devirsiz veri, borç-alacak) | 12.682 / 14.482 → 13.463 / 13.243 | 14.861 → 14.959 | 14.586 → 15.882 / 16.218 (+10 %) |
| Devri Uygula toplam (takaslı) | 57.246 / 54.552 → 57.142 / 55.358 | — | — |
| devirli Vade Takip | 779 → 725 | — | — |
| devirli takvim / zil (ısınmış) | 236 → 219 | — | — |
| devirli Açık Faturalar / cari kartı | 3,1 / 15,6 → 2,5 / 12,4 | — | — |
OKUMA: ölçüm 1'de kilitsiz Açık Faturalar ve cari kartı ~%15 yavaş → neden: pay haritası (offsetShares) her carinin kuyruğunda kuruluyordu → TEMBEL yapıldı (961214aba; yalnız devir planı okuyunca). Ölçüm 2–3'te bu iki yolun farkı aynı kodun iki koşusu arasındaki oynamanın içinde (ölçüm 3'te yeni 417 ↔ 516, aynı kod). Kilitli yollarda yeni çoğunlukla hızlı ya da eşit; işareti ölçümden ölçüme değişiyor. Olay döngüsü en çok: hiçbir yolda yeni ↔ taban farkı yok (ilk tur ısınması her iki kodda aynı).
DİKKAT (ders 53): devir ön izlemesi ölçüm 3'te yeni iki koşuda +1,3–1,6 sn (ölçüm 1: −0,2 sn, ölçüm 2: +0,1 sn; aynı kodda koşudan koşuya ~1,8 sn oynama — ölçüm 1 taban 12,7 ↔ 14,5). Önizlemede yeni çalışan kod: ≤K belge başına pay haritası (her carinin kuyruğunda BİR kez — ölçüm 1'deki eager sürümle aynı iş) ve Mahsup Et başına bir düzenli ifade sınaması. Kalıcı bir yavaşlama GÖSTERİLEMEDİ ama dışlanamadı da: ölçüm ortamında başka ajanların kilitsiz yükü vardı (1 dk yükü 1,2–1,8; ölçümün kendisi ~1). Ana oturumun kabul ölçümü (aynı kopya, sessiz ortam) devir ön izlemesini ve Açık Faturalar'ı ayrıca ölçmeli → §13 DOĞRULANMADI.
'devirli cari ekstre' 404 (ölçüm betiğinin yolu yanlış — ürün değil; §12). Kanıt: kilit4b3-hiz-1.txt (+ -devir-*.json), kilit4b3-hiz-2.txt (kilit beklerken durdurulan ilk deneme: -2-durdurulan.txt), kilit4b3-hiz-3.txt.

## 8. Ekran (İş 11) — TZ=Europe/Istanbul
- test/e2e/senaryo-kilit4b3-252.mjs (yeni 14 / 14, taban 9 / 14 — beklenen nedenle). Görüntüler (bakıldı): docs/kanit/2026-12-05/kilit4b3-ekran-yeni-01-taksit-karti.png … -05-vade-takip.png ve kilit4b3-ekran-taban-01 … 05.
  Yeni: taksit kartı Toplam Tutar ₺900,00, Tahsil Edilen ₺600,00 (%67), Kalan ₺300,00, Geciken ₺0,00; taksitler 01.02 Ödendi · 01.03 Ödendi · 01.04 (76 gün kaldı) ₺300,00 Bekliyor; Hareketler: yalnız 10.12 Tahsilat ₺300,00. Fatura kartı ₺900,00; Faturalar "Taksitte ₺900,00 ₺300,00"; cari kartı bakiye ₺300,00, gecikmiş 0; Vade Takip (Tüm Açık) 01.04.2027 3. taksit ₺300,00, Tahsil Edilecek ₺300,00.
  Taban: Toplam Tutar ₺600,00, Tahsil Edilen ₺300,00 (%50), 2 taksit (01.02 Ödendi · 01.04 ₺300,00 Bekliyor); Vade Takip ve cari aynı.
  Vade Takip'in varsayılan 30 günlük aralığı taksit 3'ü (01.04) göstermiyor — senaryo 'Tüm Açık'a tıklar (bugünkü davranış).
- test/e2e/senaryo-kilit4b2-252.mjs (İstanbul): 63 / 63 (kilit4b3-son-e2e-k4b2; görüntüler kilit4b3-ekran-k4b2-*.png — Kural Farkı Düzeltme penceresi dört kilit yerinde).
- GÖZLEM (sayılar doğru, görünüm): taksit 2'yi kapatan iadedir, ama kartta 'Ödenen ₺300,00' ve üstte 'Tahsil Edilen ₺600,00' yazar; Hareketler'de iade satırı yok. Kilitten önceki iadede kart küçüldüğü için bu görünüm oluşmuyordu; S-KS35-2 = A ile ilk kez oluşuyor → §10 S-K4B3-1.

## 9. Kuru birleşim (Kabul I) — `git merge-tree --write-tree HEAD <uç>` (önce 6225e7f, sonra 3cd6956)
| Uç | Sonuç |
|---|---|
| claude/epic-thompson-w0lc2l 8298dc174 | çakışmasız (ağaç b04df0370) |
| claude/ajan-252-hiz20 a00fc426a | çakışmasız (ağaç c21fd7943) |
| claude/ajan-252-d4c2 c41ad4973 (görev metnindeki ef49b8534'ün torunu — dal ilerlemiş) | çakışmasız (ağaç 5a88be1fb) |
YENİDEN (06:50 UTC, HEAD 3cd6956b2 — rapor / kanıt commit'lerinden sonra; uçlar ilerlemişti):
| Uç | Sonuç |
|---|---|
| claude/epic-thompson-w0lc2l 35c7f3236 | çakışmasız (ağaç 89a63de30) |
| claude/ajan-252-hiz20 a00fc426a | çakışmasız (ağaç 059e901e7) |
| claude/ajan-252-d4c2 90ff61890 | çakışmasız (ağaç 607257b56) |

## 10. KULLANICIYA SORULMALI
- **S-K4B3-1 (görünüm; para değişmez)**: kilitten sonraki iade kilitli faturanın kartını küçültmeyince kartta iadenin kapattığı taksit 'Ödendi', üstte 'Tahsil Edilen ₺600,00' görünür; Hareketler'de iade satırı yok (örnek: tahsilat 300 + iade 300).
  A) Böyle kalsın (sayılar doğru; Kalan / Geciken / bakiye doğru). B) Kartta iadenin kapattığı kısım ayrı görünsün: taksitte 'İade ile kapandı' küçük yazısı, Hareketler'de iade satırı (Ödeme / İade sütununda değil, ayrı türle), 'Tahsil Edilen' yalnız parayı sayar (₺300,00), 'İade ile Kapanan ₺300,00' ayrı gösterge.
  ÖNERİ: B — K1–K5 birleşik turda (istemci + kart okuması; para kuralı değişmez). Yaygın programlarda iade cari ekstrede ayrı satırdır; kart / taksit ekranında nasıl gösterildiği DOĞRULANMADI (belgesi okunmadı).
- **S-K4B3-2 (NASIL BOZULUR #17 — kilit iadeden SONRA konur; uç durum)**: sonda (kalıcı değil; İstanbul, yeni + taban; ham çıktı docs/kanit/2026-12-05/kilit4b3-sonda17.txt): iade 10.01 kilitsizken yazılır (2.5.2 işaretler; kart 600'e küçülür, 01.03 taksiti silinir), sonra kilit 31.12 konur. Kilidin konması kartı yeniden hesaplamaz (kart 600). Sonra kart tahsilatı girilip düzenlenince: YENİ kart **900'e büyür ama 2 taksit: 01.02 300 · 01.04 600** (silinen 01.03 geri gelmez, büyüme son taksite eklenir), kalan 150; TABAN kart 600 kalır, kalan 150. Bakiye 150 / gecikmiş 0 ikisinde AYNI.
  A) Bugünkü yeni davranış kalsın (kural iadenin tarihine + güncel kilide bakar — tek borç sırasıyla aynı ölçü; kart sonraki yeniden hesapta büyür, son taksit 600). B) Kural yalnız iade KİLİT VARKEN yazıldıysa uygulansın (işaret yazılırken kural o an geçerli değilse işaret konmaz; kilit sonradan konursa kart iadenin küçülttüğü gibi kalır — 2.5.1 iadesi gibi). C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
  ÖNERİ: B (kartın beklenmedik biçimde 'tek büyük taksit'le büyümesini önler; S-K4B2-3 = A'nın 'küçülttüğü kart olduğu gibi kalır' çizgisiyle aynı). Kod değişmedi (para / kart kuralı — ders 43).

## 11. BAŞ MİMAR KARARI GEREKİYOR
- offsetShares TEMBEL (961214aba): ölçüm 1'de kilitsiz Açık Faturalar / cari kartı ~%15 yavaş göründü (her carinin kuyruğunda pay haritası kuruluyordu); harita yalnız devir planı okuyunca kurulur hâle getirildi, ölçüm 2–3'te fark kalktı (§7). Davranış aynı — onay istenir.
- devir-d3-sifir-pay'ın plan beklentisi görev metninin altı testinin DIŞINDA değişti (kullanıcı kararlarından elle hesaplandı: S-K4B2-4 = A + S-K3-1 = A); devirsiz eşdeğer bölüm değişmedi. Değerlendir.

## 12. SONRAKİ SÜRÜME
- devir-d3-tarih (b) senaryosu artık 'iki yönlü kalem' üretmiyor (Kasım satışı K'de kapandığı için ayırım yok) — testin adı / başlığı kâhin okuması (b)'yi anlatıyor; başlık güncellemesi iç bakım (program davranışı değişmez — 20.11 kuralı).
- olc-k4b3.mjs'teki 'devirli cari ekstre' ölçümü 404 (ölçüm betiğinin yolu yanlış; ürün değil) — ölçüm betiği iç bakımı.

## 13. DOĞRULANMADI
- HIZ: devir ön izlemesinde ölçüm 3'teki +%10 (§7) ne doğrulandı ne dışlandı — ana oturumun kabul ölçümü gerekli.
- Windows / CI: koşulmadı (çalışma dalına gönderilmedi; ajan göndermez). Dosyaya dokunan yeni test yok (ders 48).
- Komşu ve son koşuların bir kısmı başka ajanların yükü altında koştu (yük 4–10; d1 04:3x yük 4,71 beklemeden başladı; son koşular 05:25–05:30 yük 4–10): işlev testleri — sonuç etkilenmez, süre ölçümü sayılmaz.
- Yaygın programların iade ↔ taksit kartı gösterimi (S-K4B3-1) belgesiyle doğrulanmadı.

## 14. DENENMEYEN
- Tam npm test (görev metni: yok). Ders 37 aday e2e listesi (aday değil). Windows. 30 eşzamanlı kullanıcı / 1M satır.
- Mutasyon 961214a üzerinde yeniden koşulmadı (o commit mutant satırlarına dokunmaz).
- NASIL BOZULUR #16 (iki şirket): ayrı kalıcı hücre yok — k parçasındaki sirketler-217 ve devir-mahsup'un 002 hücresi komşu; #14 (sil + yeniden gir) iade Düzenle / iptal hücreleriyle kapsandı, ayrı hücre yok.

## 15. CI listesine eklenecek
- test/e2e/senaryo-kilit4b3-252.mjs (İstanbul; ~20 sn). Yeni birim testleri (test/kilit4b3-*.test.mjs) `npm test` deseniyle zaten koşar.

## 16. Kılavuz metni önerisi (kılavuza dokunulmadı)
"Dönem kilidinden sonra, kilitli döneme ait taksitli satış faturasına iade yazarsanız taksit kartı küçülmez: iade, kartın en eski açık taksitlerini kapatır; kalan taksitler vadesinde beklenir. Kilitten önce yazılan iadelerde kart eskisi gibi küçülür."

## 17. DERS 59 TABLOSU — hangi yanlış kod bu testi geçerdi?
| Test / veri | Ayırt ettiği yanlış yol | Kanıt |
|---|---|---|
| iade-kart: kilitli 31.12 → 10.01 iade, kart 900 + taksit 3 açık | iade kartı küçültür (taban); iade SON taksiti öder (açık vade 01.03 olurdu) | taban kırmızı; W6 / W11 |
| iade-kart: kart tahsilatı düzenlenir | yalnız iade kaydında koru, syncOwnCard'da küçült | W11 (4 / 11) |
| iade-kart: iade Düzenle 1 → 2 | Düzenle'de işaret / kural düşer | W9 |
| iade-kart: fatura kilit GÜNÜNDE | faturanın gününde < (≤ yerine) | W7 (yalnız bu hücre) |
| iade-kart: kilitten ÖNCE / kilit GÜNÜNDE iade, kilit kaldırılınca | kilit duyarlılığı yok (her iade korur) | W6 |
| iade-kart: kapsayan Mevcut Borç kartı (+ ayrı G 300) | kapsayan kartı kes; trimCovers ile karışma (G olmadan carinin borcu kartı keserdi) | W10 |
| iade-kart: 2.5.1 fark bloğu | işaret yok sayılır (2.5.1 iadesi de kartı korur → kart 900'e büyür) | W8 |
| devir-mahsup: S-T2-1 = B 01.01 250 | payı girildiği faturanın kapatanından oku (400) | W1 (14 / 24) |
| devir-mahsup: KISMI (A1 K'de 50 açık) | 'pay = 0' ↔ 'pay = tam' (ikisi de farklı sayı verir) | W3 / W12 |
| devir-mahsup: alış ve satış yönü ayrı veri | bir yönü atla | W4 / W5 / W13 |
| devir-d3-sifir-pay: Z3 (başka açık borç) | kesilen kısmın yönü / hangi borcu kapattığı | W12 / W13 |

## 18. Commit listesi (taban..dal)
- 3cd6956b2 Kanıt: KİLİT TUR 4b-3 muhasebe sürücüsü (yeni + taban, iki parça, iki TZ; R 24 → 2, yeni fark yok); rapor bölümü
- 05c37facd Kanıt: KİLİT TUR 4b-3 yapım aşaması listesi (değişmedi) ve kâhin cari / defter iki TZ; rapor bölümü
- ad79c98d0 KİLİT TUR 4b-3: hız ölçümleri 2–3 (tembel pay haritası) ve raporun hız bölümü
- 71d72fce9 KİLİT TUR 4b-3 rapor: davranış değişiklikleri, 2.5.1 eski ↔ yeni, testler, komşular, ekran, kuru birleşim, sorular (kâhin / hız bölümleri sürüyor)
- 6225e7f14 Kanıt: KİLİT TUR 4b-3 komşu parçası k (iade / kart / kilit / şema / geri yükleme / tarayıcılar) iki TZ 932 / 932
- 32db711a8 Kanıt: KİLİT TUR 4b-3 son koşular — kabul yeni / taban iki TZ, komşu d2 yeniden, e2e kilit4b3 yeni + taban, e2e kilit4b2 (İstanbul) + ekran görüntüleri
- 961214aba KİLİT TUR 4b-3: offsetShares tembel (yalnız devir planı okuyunca kurulur) — hız ölçümü 1'de Açık Faturalar yavaş göründü
- ce3a7bfae Kanıt: KİLİT TUR 4b-3 komşu parçaları d1–d4 (iki TZ) + hız ölçümü 1 (ABBA)
- 0010e1f33 KİLİT TUR 4b-3 rapor taslağı: sifir-pay beklentisi, komşu taraması, ekran
- 9747391e2 KİLİT TUR 4b-3: ekran senaryosu (taksit kartı, fatura kartı, Faturalar, cari kartı, Vade Takip — S-KS35-2 örneği)
- 573874095 KİLİT TUR 4b-3: 2.5.1 fark hücreleri sayıları TAP çıktısına yazar (eski ↔ yeni tablosu)
- d6e3390fb KİLİT TUR 4b-3: devir-d3-sifir-pay plan beklentisi BM-SORU-15 (4) ile (ayrılan pay ≤K belgenin K anındaki açığı; devirli = devirsiz aynı)
- 74285ad18 KİLİT TUR 4b-3 rapor taslağı: ek hücreler ve mutasyon tablosu
- 41f20c189 Kanıt: KİLİT TUR 4b-3 mutasyon p3 (V3 / V4 / W12 / W13 / P3 / T10 / T11) ve p4 (eski 41)
- 301e68ea4 KİLİT TUR 4b-3: mutasyon aracı — V3 / V4 tekil (bağlamla), W2 eşdeğer (nedeniyle), W12 / W13; sürücü s137d kimliği S-K3-1 = A
- 1661d84d2 Kanıt: KİLİT TUR 4b-3 mutasyon p1 (W1–W11) ve p2 (V1–V12)
- 67325e4f2 KİLİT TUR 4b-3: kapsayan Mevcut Borç kartı hücresi (S-KLDK-2) ve W1–W11 mutantları
- 9b8658d33 KİLİT TUR 4b-3: iade-kart testine 'fatura kilit gününde' hücresi (ders 59 — ≤ ↔ < ayırt edici)
- 150fec79e KİLİT TUR 4b-3 rapor taslağı: BM 2 ve kabul A
- b4cd80811 Kanıt: KİLİT TUR 4b-3 kabul A — taban kırmızısı (17/33, iki saat dilimi) ve yeni yeşil (14/14, iki saat dilimi)
- bd3368dfb KİLİT 4b-3 BM 2: kilitten sonra yazılan iade kilitli faturanın kartını küçültmez (S-KS35-2 = A yazma yolu; S-K4B2-3 = A: yalnız 2.5.2'nin işaretli iadesi)
- 2ffee63de KİLİT 4b-3: rapor taslağı (BM 1 bölümü)
- 338a9bac7 Kanıt: KİLİT 4b-3 BM 1 — devir-d3-bag / tarih / mahsup iki TZ (19/19, 19/19)
- d928c3399 KİLİT 4b-3 BM 1: devirli dosyada Mahsup Et (S-K4B2-4 = A) — plan okuyucusu ≤K belgenin payını kendi kapanışından okur, arşivdeki / devir kalemindeki karşı belge için tek taraflı kural
- 393542fe4 KİLİT 4b-3: tasarım notu ve NASIL BOZULUR listesi (koddan önce)
- (+ bu rapor commit'i)

## 19. Ana oturumun yeniden koşacağı komutlar
```
git fetch origin claude/ajan-252-kilit4b3 && git worktree add --detach /dev/shm/ana-k4b3 FETCH_HEAD
cd /dev/shm/ana-k4b3 && npm ci   # ya da node_modules bağlantısı (ders 29)
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos ana-k4b3-$tz -- node --test test/kilit4b3-iade-kart-252.test.mjs test/kilit4b3-devir-mahsup-252.test.mjs test/devir-d3-bag.test.mjs test/devir-d3-tarih.test.mjs test/devir-d3-mahsup.test.mjs test/devir-d3-sifir-pay.test.mjs; done
# taban kırmızısı: git worktree add --detach /dev/shm/ana-k4b3-taban t252-k4b3-taban; yalnız test/kilit4b3-*.test.mjs kopyalanır (ders 51); aynı komut iki test dosyasıyla — beklenen 8 / 16 (kart 60000 ≠ 90000; 01.01 40000 ≠ 25000)
TZ=Europe/Istanbul PLAYWRIGHT_BROWSERS_PATH=<pw-1194> node test/e2e/senaryo-kilit4b3-252.mjs   # 14 / 14; DEPO=<taban kopyası> ile 9 / 14
node tools/kanit.mjs kos ana-k4b3-mut -- node test/kilit-mutasyon-251.mjs --kopya /dev/shm/ana-k4b3-mut --kur --secim W1,W3,W4,W5,W6,W7,W8,W9,W10,W11,W12,W13   # 12 / 12 (TZ=UTC; gerekirse ikiye böl)
npm run test:kahin-cari && npm run test:kahin-defter   # iki TZ
```
