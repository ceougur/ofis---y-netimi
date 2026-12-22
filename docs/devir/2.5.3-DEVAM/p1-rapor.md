ANA YANIT HAZIR: e370fbe29 (çekirdek + hücreler) · 5cf9b5941 (v2.5.1 karşılaştırma + P0 uyarlaması) · kanıt a1098f39a, 6ae4e0b53 (08:06 UTC)
SON DURUM (09:50 UTC): bütün maddeler commit + yedek dalında (aşağıda "Commit listesi" ve "Yedek dalı").

# 2.5.3 P1 — İadenin Kestiği Taksit Kaydı — rapor (p1)

SÜREN KOŞU: yok. (Not: ~09:00–09:35 UTC arası ölçüm kilidinde özel kilit bekleyen vardı; iki koşu kilit beklerken 590 sn'de kesildi — test başlamadı, sonra yeniden koşuldu.)

## 1. Gözlenebilir davranış (önce → sonra)

Kurgu (hayalet7): taksitli satış F 900 TL (01.12.2026; 3 × 300, vade t1 01.02 / t2 01.03 / t3 01.04.2027), eski borç D 1.000 TL, Dönem Kilidi 31.12.2026; 10.01 R1 (1 adet = 300), 20.01 R2 (1 adet), sonra R1 iptal. Bugün 15.02.2027.

| Ekran / sayı | 2.5.2 (t253-d3d) | 2.5.3 P1 | Dayanak |
|---|---|---|---|
| Cari kartı → Gecikmiş Borç (15.02) | 1.000 | **1.300** (= 2.5.1'in gerçek kodu) | S-DKUD4586E-1 öneri A, S-FARK251-1 = B |
| Taksit kartı → açık taksitler | 01.03 + 01.04 | **01.02 + 01.04** (R2 yazıldığı anda t1 R1'le kapalıydı → R2 t2'yi kapatır, R1 iptali bunu değiştirmez) | aynı |
| Kilit kaldırılınca kart Toplam | 600, en eski açıktan kesilir | 600, **kayıttaki taksitten** (t2) kesilir; yeniden 31.12 → 900 | KB-1 "SÜRÜCÜ İÇİN" |
| k41-02 SA (kart tahsilatı 05.01, iade 10.01, tahsilat silinir) 02.02 gecikmiş | 0 | **300** (t1 açık; iade t2'de kalır) | S-FARK251-1 = B (1) |
| k41-03 KR (tahsilat, iade, kaldır, tahsilat sil, yeniden 31.12) 02.02 gecikmiş | 0 | **300** | S-FARK251-1 = B (2) |
| Devirli dosyada (asıl fatura arşivde) aynı kurgular | K8 uygulanmıyor (kalanı aşan 600 kabul, bakiye 700); kayıt yok (gecikmiş 1.000) | **devirsizle aynı**: 600 'Kalanı Aşan Tutar' reddi, 300 kabul, bakiye 1.000; hayalet7 / SA gecikmiş 1.300 | B 261, BM-UD4586-DVR-1 = A |
| Kilit altında Otomatik Dağıt (kaydın taksiti silinir) | iade en eski açığı kapatır (01.03 + 01.04 açık) | **aynı** (kaydın taksiti kartta yoksa o pay en eski açıktan — 2.5.2 ile aynı; yeni gerileme yok) | S-KS35-2 = A |
| Kilit kalkıkken yeniden dağıtılan kartta kilit yeniden konunca | geri gelen taksit başka taksitle **aynı Sıra No** (01.02 #1, 01.03 #1) | **çift Sıra No yok** (geri gelen taksit en büyük + 1) | B 263 (BAŞ MİMAR KARARI dk-ud4586e B-4) |
| Cari Listesi → kart kalanı (planOwnRemaining) kilit altında 300 iade | 900 (planRemaining 600 ile ayrışık) | **600** (= planRemaining) | B 259, BM-UD4586E-K8 |
| Mutabakat motoru K8 dalı (test aracı) | kilitli kartta Toplam − ödenen | kartın **kendi kalanı** (Toplam − tutulan iade payı − ödenen) | B 269, S-UD4932-2 = A |
| 2.5.2 verisi (göç 68) | — | işaretli iadelerin kaydı işlem geçmişinden; okunamayanda B + **Mutabakat Günlüğü → "Açılış Onarımı"** satırında Türkçe cümle (bir kez) | F-5 = A |
| 2.5.1 verisi | — | göç hiçbir şey yazmaz (işaretli iade yok); sayılar 2.5.1'deki gibi | S-KTA2-1 = B |

Cümle örneği (G6 hücresi, ekrandaki metin AYNEN): "P1 Goc Okunamayan carisinin FIS2026000000002 numaralı 01.12.2026 tarihli satış faturasına 20.01.2027 günü yazılmış IAD2027000000002 numaralı iadenin kestiği taksitler 2.5.3 güncellemesinde işlem geçmişinden yeniden kurulamadı, çünkü … İade güncelleme anında kapattığı taksitlerde (01.02.2027 vadeli 300,00 TL) bırakıldı. Taksit kartını açıp taksitleri denetleyin; iadenin başka bir taksiti kapatması gerekiyorsa iadeyi iptal edip yeniden yazın."

## 2. Değişen dosyalar (t253-d3d..HEAD)

| Dosya | Ne | Alan içi mi |
|---|---|---|
| server/routes/invoices.mjs | captureHeld (yazım anında kayıt, aynı store.tx), heldOf / heldStale, relockOwnCards girdisi, ownCardHeld + **archivedCardHeld** (devirli K8), **captureArchivedHeld** (arşivli asıl faturaya yazılan iade), keptPlanIds, settleLegacyHeld (göç 68'in açılış tamamlaması + Türkçe cümle) | evet |
| server/lib/migrations.mjs | YALNIZ sürüm 68 (+ held-replay içe aktarımı); LATEST_VERSION 68 | evet (yalnız 68) |
| server/lib/held-replay.mjs (YENİ) | göç 68'in olay sırasından yeniden kurma çekirdeği (toplu SQL) | göçün parçası |
| server/lib/obligation-queue.mjs | kayıtlı iadenin ön geçişi (kayıttaki taksitlere, kart tahsilatından önce), heldMissing (kaydın taksiti kartta yoksa o kısım en eski açıktan) | **ALAN DIŞI** — çekirdek kuralın yeri burası (kuyruk); başka yolu yok |
| server/lib/obligation-input.mjs | heldCuts sütunu (girdi) | **ALAN DIŞI** — aynı gerekçe |
| server/routes/plans.mjs | shrinkListed (kilit kalkınca kayıttan küçülme), heldLedger'in kayıt okuması, B 263 (growForInvoice sıra no), heldOwnRemaining (B 259) | alan ("kartın kendi hesabı kesim kaydını okuyacaksa") |
| server/routes/accounts.mjs | B 259: planOwnRemaining kartın kendi kalanı | **ALAN DIŞI** (B 259'un yeri) |
| server/app.mjs | açılış onarımlarında settleLegacyHeld (relockOwnCards'tan önce) | **ALAN DIŞI** (açılışta tamamlama için tek yer) |
| test/mutabakat/motor.mjs | B 269 k8Left | evet |
| server/lib/devir/archive-invoices.mjs | DEĞİŞMEDİ — B 261 arşiv bağı invoices.mjs'te (arşiv başvurusundan kart / iade okuması) çözüldü | — |
| test: p1-iade-kesim-kaydi, p1-v251-karsilastirma, p1-goc68, p1-motor-k8, p1-devirli, p1-komsu-hucre (YENİ); p0-kilit-artimli-253 (uyarlandı); 9 dosyada BEKLENTİ BİLEREK DEĞİŞTİ (son göç 68: devir-d4a1-goc, devir-d4a2-goc, devir-d4a6-v251-zincir, devir-d4c3-v251, devir-ktapos2-goc, donmus-defter-250, donmus-defter-yasam-250, kural-farki-kapi-disi-250; t3hiz-esdegerlik-250 hakemine heldCuts sütunu) | | |

ORTAK ALANA YAZIM (ders 10 — ana oturum şema kapısı + geri yükleme koşar): (1) faturanın `payment_json` alanına `heldCutItems` / geçici `heldLegacy` anahtarları (yedekle birlikte taşınır; şema değişmedi, yeni sütun / tablo YOK); (2) açılışta `integrity_log` ('repair') ve `audit_events` ('invoice.held.legacy') satırı (yalnız okunamayan 2.5.2 iadesi varsa); (3) göç 68 öncesi otomatik yedek (göç düzeninin kendisi — `pre-migration-v68`).

## 3. Madde tablosu

| Madde / B | Yapılan | Test | Durum |
|---|---|---|---|
| 1 ÇEKİRDEK (B 260, B 267) | yazım anında kayıt; kuyruk kayıtlı iadeyi önce; iptal / tahsilat silme / kilit kaldır-koy / geri al-ileri al kaydı değiştirmez; kilit kalkınca kayıttan küçülme; kilitsiz iadenin fazlası carinin avansı (S-D82-1 = A — 2.5.2 yolu splitCuts aynen) | p1-iade-kesim-kaydi H1–H4, p1-v251-karsilastirma V1–V4 | YEŞİL (iki TZ) |
| 2 GÖÇ 68 (F-5 = A) | olay sırasından yeniden kurma; okunamayanda B + Türkçe cümle (Mutabakat Günlüğü); tek seferlik, yarıda kesilirse açılışta tamamlanır (heldLegacy → settleLegacyHeld); 2.5.1 dosyasında iş yok | p1-goc68 G1–G7 | YEŞİL |
| 3 B 261 devirli K8 + arşiv bağı | archivedCardHeld / captureArchivedHeld | p1-devirli DV1–DV3 | YEŞİL |
| 4 B 263 | geri gelen taksit sıra no çakışırsa en büyük + 1 (sunucu verisiyle — client'a dokunulmadı) | p1-komsu-hucre KH2 | YEŞİL |
| 5 B 259 | Cari Listesi planOwnRemaining kartın kendi kalanı | KH3 | YEŞİL |
| 6 B 264 | iki iadeli kurgu kalıcı hücre (ilkinin iptali; kilit dururken ve kaldırılıp) | H1, H2, V1, V2, G1, G2, DV2 | YEŞİL |
| 6 B 257 | alış iadesi + kilit; alışın kendi kartı API'de AÇILAMAZ ("Taksitlendirme yalnız satışta") → n3 mutantının ön koşulu kurulamaz, n3 EŞDEĞER (aşağıda) | KH4 | YEŞİL (davranış sabitleme) |
| 6 B 254 (4) banka geri ödemeli iade | nakit ↔ banka (havale) geri ödemeli iade aynı kayıt (t1 100) ve sayılar (kart 900 / 100 / 800, gecikmiş 1.200, bakiye 1.800; kaldır → 800) | KH5 | YEŞİL (iki TZ) |
| 6 B 254 (2) kapanmış karta kart tahsilatı | 2.5.3'te kilitli tam iadeli kartta K8 'plan-paid' reddi (artık kabul edilmiyor) | p1-motor-k8 (program ↔ motor: tam iadeli kart 100 TL 'plan-paid') | YEŞİL |
| 6 B 254 m4 | — | — | DENENMEYEN (bkz.) |
| 6 B 213 | alış iadesine işaret / kayıt yazılmaz (KH4); arşiv iadesinde işaret ÖLÇÜLDÜ: 2.5.2 kodu arşivli asıl faturaya yazılan iadeyi işaretliyor (UD4586 DVR-1); boş olan KAYITtı → captureArchivedHeld ile kapandı | KH4, DV2, DV3 | YEŞİL |
| 7 B 269 | motor k8Left | p1-motor-k8 | YEŞİL |
| KS41-1…5 | KODLANMADI (2.5.2 davranışı) | — | YANIT BEKLİYOR (bölüm 9) |

## 4. Eski kod kırmızısı ve yeni kod yeşili

| Test dosyası | t253-d3d (eski) | ara kod | yeni kod UTC | yeni kod Europe/Istanbul |
|---|---|---|---|---|
| p1-iade-kesim-kaydi (H1–H4) + p1-v251 (V1–V4) | 0/8 — neden: kayıt yok, iade iptal / tahsilat silme sonrası en eski açığa yeniden dağılıyor (gecikmiş 1.000 / 0); v2.5.1'in gerçek kodunda V1–V4 YEŞİL | — | 8/8 | 8/8 |
| p1-goc68 (G1–G7) | G1–G6 kırmızı — neden: göç 68 yok, kayıt null; G7 yeşil (2.5.1 dosyası değişmez — beklenen) | — | 7/7 | 7/7 |
| p1-motor-k8 | (motor eski) mutant e ile kırmızı | — | 2/2 | 2/2 |
| p1-devirli (DV1–DV3) | 0/3 — DV1: devirli ["kabul","plan-paid"] ↔ devirsiz ["plan-overpay","kabul"], bakiye 700 ↔ 1.000; DV2 / DV3: devirli kayıt null, açık 01.03 + 01.04, gecikmiş 1.000 | 7872caf'te 0/3 (aynı nedenler) | 3/3 | 3/3 |
| p1-komsu-hucre KH1–KH5 | KH5 kırmızı (kayıt boş; sayılar 2.5.2'de de aynı — fark yalnız kayıt), KH1 YEŞİL (2.5.2 de en eski açık — KH1 P1'in kendi gerilemesini tutar), KH2 kırmızı ("kartta aynı sıra no iki taksitte: 2027-02-01#1 2027-03-01#1" — '1×2'), KH3 kırmızı (planOwnRemaining 900), KH4 yeşil (davranış sabitleme) | 7872caf'te KH1 kırmızı (dağıtımdan sonra iade hiç düşmüyor: açık 3 taksit, Kalan 900), KH2, KH3 kırmızı | 5/5 | 5/5 |

Kanıt (docs/kanit/2026-12-12/): p1-kirmizi-eski-d3d, p1-kirmizi-v251, p1-goc68-1, p1-goc68-kirmizi-eski-d3d, p1-motor-k8-1, p1-devirli-1, p1-komsu-1, p1-komsu-5 (+ -Europe-Istanbul), p1-komsu-kirmizi-7872caf, p1-komsu-kirmizi-eski-d3d, p1-komsu5-kirmizi-eski-d3d, p1-yeni-testler-UTC, p1-yeni-testler-Europe-Istanbul (6 dosya, 24/24 her TZ).

KABUL HEDEFLERİ (girdi §10; kâhin ↔ program karşılaştırması ANA OTURUMUN — `npm run test:kahin-cari`, iki TZ):
| Kayıt | kâhin | t253-d3d program | P1 hücresindeki karşılığı |
|---|---|---|---|
| k40-22 PK3 15.02 gecikmiş | 130000 | 100000 | H1 / V1 / G1: 130000 |
| k40-23 PK2 15.03 gecikmiş | 130000 | 100000 | doğrudan hücre YOK (PK2 kurgusu: 10.12 bağsız 300 + D 11.12) — ana oturumun kâhin adımı |
| k41-01 A3 k1 / k2 / k3 (02.02) | 130000 × 3 | 100000 × 3 | H1 (kilit dururken iptal → kaldır → 31.12; 15.02'de) aynı yol; 02.02 günü doğrudan hücre YOK |
| k41-02 SA 02.02 | 30000 | 0 | H3 / V3 / G4: 30000 |
| k41-03 KR k3 02.02 | 30000 | 0 | H4 / V4 / G5: 30000 |

## 5. DERS 59 tablosu

| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| H1 / V1 hayalet7 | açık 01.02 + 01.04, gecikmiş 1.300 | iptalde yeniden dağıtan (01.03 + 01.04, 1.000); kaydı güncel durumdan okuyan (aynı 1.000); kayıt yerine son taksitten kesen (01.02 + 01.03); vade yerine belge tarihi | — |
| H2 / V2 | her adımda 1.300; kaldır → Toplam 600 | kilit değişiminde kaydı yeniden yazan; kilit kalkınca en eski açıktan küçülen (01.03 + 01.04) | — |
| H3 SA / SB / SC | SA kayıt t2 · 300; SB kayıt t1; SC 1.300 / 1.000 | tahsilat silmede kaydı değiştiren (SA 0); tahsilatı kayıttan önce dağıtan (SB t2) | — |
| H4 / V4 KR | kart 900, açık t1 + t3, 300 | kaldır-koy arasında silinen tahsilatla kaydı yeniden kuran (0) | — |
| G1–G7 göç | G1 1.300; G3 1.000 (R1 R2'den önce iptal) | iptalleri görmeyen göç (G1 1.000); iptal anını yok sayan (G3 1.300); yalnız yürürlükteki iadeleri kuran (G1, G2); okunamayanda sessiz kalan (G6 satır yok); 2.5.1 dosyasına yazan (G7) | göçün hız sınırı (ana oturum ölçer) |
| DV1 | ["plan-overpay","kabul"], bakiye 1.000 | arşivde K8'i atlayan (["kabul","plan-paid"], 700) | — |
| DV2 / DV3 | 1.300, kayıt t2 | arşivli iadeye kayıt yazmayan (1.000) | — |
| KH1 | dağıtım sonrası 01.03 + 01.04, kaldır 600, 31.12 900 | kaydı tek kaynak sayıp taksit yokken iadeyi düşüren (Kalan 900); kaldırınca küçülmeyen (900) | kayıttaki taksit dağıtımla AYNI vadeye yeniden yazılırsa kayıt kimlik kaybeder ama sonuç aynı (en eski açık = kayıttaki) — bu veri ayıramaz |
| KH2 | sıra no tekil; t1 geri gelir | eski no ile yazan ('1×2'); son taksite yazan | — |
| KH3 | 600 / 600 | payı düşmeyen liste (900) | — |
| KH4 | 400 (alışta taksit), işaret / kayıt yok, −600, kaldır-koy değişmez | alışa taksit açtıran; alış iadesine işaret yazan | n3 (EŞDEĞER: alışın kendi kartı kurulamaz) |
| KH5 | kayıt t1 100, kart 900 / 100 / 800, gecikmiş 1.200, bakiye 1.800; kaldır 800 | geri ödemeyi düşmeyen (t1 300, 1.000); yalnız nakdi düşen (banka carisi farklı); kayıttan küçülmeyen (900) | POS geri ödemesi (banka kurgusu yerine; aynı refundOf yolu — her yöntemin 'out' satırı) |
| motor-k8 | 600 kabul, 700 overpay; tam iadeli 'plan-paid' | payı düşmeyen motor (700 kabul) | — |

## 6. Mutant tablosu (son kodda; kanıt p1-mutant-*.log, betik p1-mutant-uygula.py)

| Mutant | Öldüren | İleti / sonuç |
|---|---|---|
| a kesim yazılış anı yerine güncel durumdan | H1–H4, V1–V4 | 0/8 (097ee1e'de yeniden koşuldu) |
| b iptal kaydı yeniden dağıtır | H1, H2, V1, V2 | 4/8 |
| c tahsilat silme kaydı değiştirir | H3, H4, V3, V4 | 4/8 |
| d1 göç yalnız yürürlükteki iadeleri görür | G1, G2 | d123b86a8'de (held-replay o tarihten beri değişmedi) |
| d2 göçte iptal anı yok sayılır | G3 | aynı |
| e motor K8 tutulan payı düşmez | p1-motor-k8 0/2 | 7872caf |
| f heldMissing yok (kayıt tek kaynak) | KH1 | 3/4 (KH5 eklenmeden önce koşuldu) |
| g B 263 eski sıra no | KH2 | 3/4 |
| h B 259 pay düşülmez | KH3 | 3/4 |
| n3 (B 257) uzantıda yazım kilidi koşulu düşer | — YAŞADI (p1-komsu, kilit4b3, kilit4b4: 25/25) | EŞDEĞER: koşul yalnız işaretsiz alış iadesinde (writeLock tanımlı) anlam taşır; alış faturası kendi taksit kartını açamaz (400 payment.rest) → ownCardOf null → ownReturnLinks hiç çalışmaz. Dişli test ancak elle yazılmış veriyle (alışa bağlı kart) kurulabilir — test kuralı gereği yapılmadı |

## 7. KOMŞU LİSTESİ (ana oturum koşar)
Komut:
`git grep -l -E "lockAwareReturn|heldCutItems|ownCardHeld|relockOwnCards|heldLedger|planOwnRemaining|ownCutItems|kilit4b|ud4586|LATEST_VERSION|migrations\.mjs|plans/[^\"]*/distribute|k8Left|runReconciliation" -- 'test/*.test.mjs' 'test/**/*.test.mjs'` (91 dosya + P1'in 6 dosyası; liste docs/kanit/2026-12-12/p1-komsu2-liste.txt) + `git grep -lE "user_version|LATEST_VERSION|MIGRATIONS" -- test` (göç zinciri; e2e/sema-kapisi-bs7 dahil) + ders 60: bütün mutabakat / güvenilirlik koşuları + `npm run test:kahin-cari` / `test:kahin-defter`.
Bilgi için ajanın kendi koşusu (zorunlu değildi): 91 dosyada 911/921 — 10 kırmızının hepsi son göç 67 beklentisi ve t3hiz hakem sütunu (P1'in doğrudan sonucu) → 9 dosyada BEKLENTİ BİLEREK DEĞİŞTİ (097ee1e70), yeniden 210/212 (kalan iki: devir-d4c3-v251 '67' ve t3hiz sütun) → düzeltildi, 8/8. Göç tablosundaki öbür 10 test dosyası da koşuldu (komsu3). Ders 58 tarayıcıları 78/78.

## 8. Ekran görüntüleri
YOK — client'a dokunulmadı. Ekranın okuduğu hesap değişti (Gecikmiş Borç, kart açık taksitleri, Cari Listesi kart kalanı, Mutabakat Günlüğü "Açılış Onarımı" cümlesi) → ana oturumun EKRAN YÜRÜYÜŞÜ gerekir (hayalet7 + 2.5.2 dosyasından güncelleme ile cümlenin okunması).

## 9. KS41 YANITI BEKLİYOR (KODLANMADI — 2.5.2 davranışı korunur)

| Dal | Bugünkü davranış (program) | Seçenekler ne değiştirir | Kodda nereye (P1b) |
|---|---|---|---|
| KS41-1 kilit varken taksitli fatura iadesinin kilit günü açığını aşan kısmı (F 900, D 200, 300 tahsil, 10.01 tam iade → 100 artar) | sınırla kesilen pay bağsız dağılır (lockFreed) — artan önce D'yi kapatır; kalan 100'ün iade belgesinde açık / avans gösterimi P1'de ÖLÇÜLMEDİ (bkz. DOĞRULANMADI). Bakiye her okumada −100 | A: iade belgesinde açık 100; B (ÖNERİ): carinin avansı (belge açık 0); C: uç | lib/obligation-queue.mjs ownReturnLinks / lockFreed → bağsız dağıtım; iade belgesi açık gösterimi routes/invoices.mjs paymentStates (sale_return) |
| KS41-2 Mevcut Borç kartı + kilitli iade 300 + karttan 700 | girdiye göre program = C (2.5.1): kart 600'e küçülür, 700 ret; bakiye 600, 15.03 gecikmiş 300. P1 bu yolu değiştirmedi (ownCardOf kapsayan kartta null) | A: kart 900 / Kalan 600, 700 kabul, bakiye −100; B (ÖNERİ): kart 900 / Kalan 600, 700 'Kalanı Aşan Tutar'; C: bugünkü | routes/plans.mjs trimCovers + assertRoom (K8 için heldLedger'in kapsayan karta açılması); invoices.mjs coverState |
| KS41-3 kilit yokken iade küçültmesi kartın açığını aşar (F 900, 300 tahsil, D 1.000, tam iade) | girdiye göre program = B: kart 0 / 0 / 0; 300 bağsız → D. Bakiye 700 | A (ÖNERİ): kart 300 / 300 / 0; B: bugünkü | routes/invoices.mjs syncOwnCard / splitCuts; routes/plans.mjs shrinkPlan |
| KS41-4 kendi karta kalanı aşan tahsilatta "Fazlasını Avans Yaz" | assertRoom overpay yolu (2.5.2); kilitli kartta sınır kartın kendi kalanı (BM-UD4586E-K8) — sayılar P1'de ölçülmedi | A (ÖNERİ): kalan kadarı kart, artan avans; B: kart eksiye | routes/plans.mjs assertRoom (overpay) + entries POST |
| KS41-5 Kartı Kapat / Düzenle görmüş karta Taksit Tahsilatı | 2.5.2 yolu (ölçülmedi) | A (ÖNERİ): kapalıya girilemez, düzenlenmişte düzenlenmiş tutar; B: ilk tutar | routes/plans.mjs assertRoom (status / FREEZE_CLOSE) |

Çekirdeğin kalan kısmı bu dalları ETKİLEMEDİ: kayıt yalnız faturanın KENDİ kartında (kapsayan kart — KS41-2 — kural dışı kaldı), kilitsiz iade yolu (KS41-3) aynen, assertRoom'un overpay / kapalı dalı (KS41-4 / 5) değişmedi.

## 10. KULLANICIYA SORULMALI
YOK (yeni para kuralı ayrışması çıkmadı; KS41 zaten soruldu).

## 11. BAŞ MİMAR KARARI GEREKİYOR (uygulanan okumalar — onay ya da değişiklik)
1. Göçte "B" = güncelleme anında 2.5.3'ün kendi dağıtımı (o anki en eski açık; işaretli ve hâlâ yürürlükteki iade için kuyruk anlık görüntüsünden, yoksa ownCutItems'tan); okunamayan HER iade için o faturanın bütün bekleyen iadeleri B'ye düşer.
2. Okunamaz sayılanlar (koddan): denetim kaydı yok / eksik (G6 — geri yüklenmiş yedek), iade Düzenle görmüş (invoice.edited), kart sonradan değişmiş (Otomatik Dağıt / taksit ekle-sil-düzenle / Toplam değişimi), yeniden kurulan taksitler ilk kart toplamını tutmuyor, peşin / çek / ciro dışı ödeme, geri ödemeli iade, tahsilat geçmişi okunamıyor, havuz eksiye düşüyor, asıl fatura arşivde (devirli — "asil-fatura-yok"). Bunlarda TAM yeniden oynatma yerine B seçildi (dar ve güvenli; 2.5.2 ~1 gün yayında).
3. Bildirim yeri: Mutabakat Günlüğü → "Açılış Onarımı" (var olan düzen; pasif — kullanıcı raporu açınca görür). Açılışta etkin uyarı istenirse SONRAKİ SÜRÜME (öz eleştiri (4)).
4. Devirli kartlar keptPlanIds'te yok → Cari Listesi planOwnRemaining devirli kartta 2.5.2 hesabı (B 259 yalnız devirsiz). Bilinen sınır.
5. (c) olağan kilit kaldırma yolunun denetim kaydı: göç kilit geçmişine DAYANMIYOR (yalnız iade yazılış / iptal / tahsilat olayları), bu yüzden okunabilirliği etkilemiyor.

## 12. SONRAKİ SÜRÜME
- n3 için elle veriyle dişli test (alışa bağlı kart kurgusu) — program davranışı değişmez.
- B 254 m4 (aşağıda DENENMEYEN).
- Açılışta etkin bildirim (Mutabakat Günlüğü yerine açılış penceresi) — yeni özellik.
- held-replay'in audit_events tür taraması (type sütununda dizin yok) — hız ana oturumun 100 bin ölçümüne bağlı; kötüyse dizin / sorgu daraltma.
- Mutant betiğindeki yolların merkezi yardımcıya alınması (test aracı).

## 13. DOĞRULANMADI
- KS41-1 / -4 / -5'in program sayıları (ölçüm kilidi doluyken koşu yapılamadı; P1 bu yolları değiştirmedi).
- İade Düzenle'den sonra kaydın taşınması (Düzenle undoReturnCuts + yeni kayıt; hücre testi yok).
- İki kullanıcı aynı anda (iade yazılırken tahsilat silme) — kayıt iade ile AYNI store.tx'te yazılıyor (yapı gereği), yarış testi yok.
- Göçün büyük veride hızı (ana oturum ölçer — ders 47 / 53).
- k40-23 PK2 ve k41-01'in 02.02 günü için doğrudan hücre yok (kâhin adımı ana oturumda).

## 14. DENENMEYEN
- B 254 m4 ("iadeden gelmeyen fazla + geri ödemeli iade" kurgusu): mutantın tanımı (UD4586 raporu) bu görevin girdisinde yok; kurgu yazılmadı.
- POS geri ödemeli iade (KH5 banka havalesiyle; aynı refundOf yolu).
- Yedekten geri yükleme (kayıt payment_json'da — yapı gereği taşınır; ayrı tatbikat yok), yarıda kesilen göç (heldLegacy açılış tamamlaması G6'nın üçüncü açılışıyla "bir kez" denendi; göçün kendisinin kesintisi denenmedi).
- Ekran / e2e (client değişmedi); tam npm test, e2e yığını, tohum / mutabakat, kâhin karşılaştırması, hız — ana oturumun.

## 15. CI listesine eklenecek
Yok — yeni dosyalar `test/**/*.test.mjs` deseniyle npm test'e girer (ci-kapi-listesi 78/78 içinde yeşil); yeni e2e yok.

## 16. Kılavuz metni önerisi
"Güncellemeden sonra Mutabakat Günlüğü'nde 'Açılış Onarımı' satırı görürseniz: satırdaki iade için taksit kartını açın, iadenin kapattığı taksiti denetleyin; başka bir taksiti kapatması gerekiyorsa iadeyi iptal edip yeniden yazın."

## 17. Commit listesi (t253-d3d..)
e370fbe29 çekirdek · 5cf9b5941 v2.5.1 karşılaştırma + P0 uyarlaması · a1098f39a / 6ae4e0b53 kanıt · 22d13c822 taslak · 3a1f17d25 göç 68 · d123b86a8 kanıt · 7872caf6c B 269 · ee444dab8 devirli + heldMissing + B 263 + B 259 · 7560ee786 komşu hücreler · 097ee1e70 BEKLENTİ BİLEREK DEĞİŞTİ (göç 68, t3hiz) · 7d35be965 kanıt · a55a4c04e rapor · 32dc36167 KH5 (B 254 (4)) · 9f9aa1e20 kanıt · (son rapor commit'i)

## 18. Yedek dalı
`git ls-remote origin claude/ajan-253-p1` → bu rapor commit'inden sonra okunan uç teslim iletisinde.

## 19. Ana oturumun yeniden koşacağı komutlar
```
cd <sınama ağacı @ yedek dalı ucu>
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p1-yeni-$tz -- node --test test/p1-devirli-253.test.mjs test/p1-goc68-253.test.mjs test/p1-iade-kesim-kaydi-253.test.mjs test/p1-komsu-hucre-253.test.mjs test/p1-motor-k8-253.test.mjs test/p1-v251-karsilastirma-253.test.mjs; done
# eski kod kırmızısı: git worktree add --detach <yol> t253-d3d; yalnız yeni test dosyalarını kopyala; aynı komut
# mutantlar: python3 -I docs/kanit/2026-12-12/p1-mutant-uygula.py <kopya> <a|b|c|d1|d2|e|f|g|h|n3>
npm run test:kahin-cari   # iki TZ; §10'daki 7 kayıt kapanmalı
# komşu: bölüm 7'deki git grep listesi + göç zinciri + mutabakat / güvenilirlik
```
