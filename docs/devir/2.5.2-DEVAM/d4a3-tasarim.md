# 2.5.2 D4a TUR 3 — kısa tasarım notu ve "nasıl bozulur" listesi (koddan ÖNCE)

Taban: `t252-d4a3-taban` (601615818). Görev metni: `docs/devir/2.5.2-DEVAM/d4a3-istem.txt`. Dal: `claude/ajan-252-d4a3`.

## §0 İş 0 — ölçüm (BM-DKMB-1 (4)), koddan önce

Betik: `docs/kanit/2026-12-03/d4a3/olc0.mjs.txt` (programın KENDİ API'si; aynı senaryo iki ayrı sunucuda — biri devirsiz, öbüründe ön izleme → kuru koşu → TAKASLI devir
(ölçüm şartı yalnız bu ölçümde test kancasıyla atlandı) → yeniden açılış; ayrıca projenin yardımcısıyla (`devirliKur`) kurulan dosya). Ham çıktı `olc0-utc.*`, `olc0-istanbul.*`
(iki TZ, satır satır AYNI). Bugün (sahte saat) 05.01.2027.

Grup senaryosu: üç grup (A, A'nın alt grubu, B) + grupsuz; dört müşteri, her birinde 1.200 TL 3 taksitli kart (ilk vade 01.12.2026), 10.12.2026'da 400 tahsilat, 03.01.2027'de 111 / 222 / 333 / 44
tahsilat; Aslı'da ayrıca 15.11.2026 Borç Yaz 500.

| Ölçü | Devirsiz | Programın devri (takaslı) | Yardımcı (devirliKur) |
|---|---|---|---|
| Cari Listesi bakiye (Aslı / Ali / Bora / Nur) | 1.189 / 578 / 467 / 756 | 1.989 / 1.378 / 1.267 / 1.556 | aynı (program) |
| Grup Özeti toplam bakiye | 2.990 | 6.190 | 6.190 |
| Taksitten Kalan (toplam) | 2.490 | 4.800 | 4.800 |
| Gecikmiş (toplam) | 1.390 | 2.990 | 2.990 |
| Geciken Taksit (adet) | 4 | 0 | 0 |
| Geciken Taksitler raporu | 4 satır, Tutar 1.600 / Ödenen 710 / Kalan 890 | 0 satır | 0 satır |
| Cari kartı bakiyesi | 1.189 / 578 / 467 / 756 | AYNI (doğru) | AYNI |
| Kuru koşu değişmezleri | — | mutabakat-yeni-yil KIRMIZI: gl:120 2.990 / 6.190, party:accounts 4 cari, opening:519 0 / 2.100 | — |

Ortak senaryo (D4a TUR 2'ninki): Evrak Müşterisi Cari Listesi −3.478 (devirsiz) / −2.678 (devirli), Taksitten Kalan 0 / 1.200; cari kartı −3.478 ikisinde; Grup Özeti 4.622 / 5.422;
kuru koşu kırmızısı gl:120 1.522 / 2.322, party:accounts, opening:519 −50.000 / −38.500.

SONUÇ: yardımcının yapaylığı DEĞİL — programın kendi takaslı devri yardımcıyla bayt bayt aynı sayıları veriyor. Fark iki ürün açığından: (1) Cari Listesi / Grup Özeti devir kartının
toplamını (planDebit) ve açılışını (planCredit) normal kart gibi sayıyor (+800 / kart — §2); (2) tek borç sırası devir kartını tutarsız iz olarak görüyor (kart satırı ve açılışı 0) →
taksit kalemi doğmuyor: Taksitten Kalan = kart tutarı, Geciken Taksit 0, kartın kalanı devrin NET satırında vadesi K+1 olarak tek parça gecikmiş (Aslı 1.189 / devirsiz 789) — §1.
İkisi de §15.1 / §15.2 işiyle kapanır; kapanış `test/devir-d4a3-kuyruk.test.mjs` ve `test/devir-d4a3-liste.test.mjs`'e bağlanır (bu tablonun sayıları beklenen olarak — kâhin: devirsiz
dosyanın programın kendi sayıları, ayrı sunucuda). Kapanmayan ürün kuralı yok (KULLANICIYA SORULMALI yok).

## §1 Tek borç sırası ön geçişi (`server/lib/obligation-queue.mjs` — `withDevir`)

Yer: `buildObligations` içinde `withPosRefunds(withEditCuts(given))`'ın ÇIKTISINA uygulanan saf ön geçiş (girdinin kopyası; cari defteri / ekstre satırları DEĞİŞMEZ). Hızlı çıkış:
satırların hiçbiri devir izi taşımıyorsa (kimliği `devir-<yıl>-` ile başlamıyor ve `devirCard` yok) girdi AYNEN döner → devirsiz dosyada kuyruk girdisi nesne olarak aynı, sonucu
DEĞİŞMEZ (fark testi: eski kodla, büyük veride — `test/devir-d4a3-kuyruk.test.mjs` + İş 11 ölçümü).

1. Netleşme: `devir-<yıl>-cari-<cari>-(borc-toplami|alacak-toplami|devir-bakiyesi)` satırları TEK net satırda (ilk satırın kimliği, n = Σborç − Σalacak; öbürleri tutarsız). Devirsiz eşi:
   K'deki netleşmemiş kalemler K'de netleşmişti (plan `kuyrugaGirenMinor`).
2. Kart → net pay: devir kartı (açılışı `devir-<yıl>-kart-<kart>`) ayrı kart olur — satırının borcu = kart tutarı (taksitler `plan_items`'tan), açılışı kart ÖDEMESİ. Kartın K'deki
   kalanı devrin net satırındadır (plan); ön geçiş net satırdan kartlara geri taşır: her kartın kalan taksit parçaları (taksit planı; K'de ödenen kısım en eski vadeden düşülür; K'de
   kapanmış kartta 0) vade sırasıyla dizilir, R = max(0, min(n, Σ kalan)) en GEÇ vadeden geriye tutulur; kartın açılış ödemesi = tutar − tuttuğu, net satır = n − R. Toplam bakiye
   değişmez (tutar − açılış + net' = n). Devirsiz eşi: n'nin kart dışı kısmı (K'deki bağsız alacak artığı) en eski kart parçalarını kapatmıştı → kalan parçalar en geçlerdir.
   BİLİNEN SINIR (DOĞRULANMADI): ≤K'de "Hangi Taksite" bağıyla GEÇ taksite yazılmış ödeme (en eskiden düşme varsayımı tutmaz) — taksit dağılımı farklı, toplam aynı.
3. BM-T2-1 = (b): `devir-<yıl>-kalem-inv:<fatura>` satırının kuyruk anahtarı `inv:<satır kimliği>` (faturanın kendi kalemi gibi). Devrin yeniden hedeflediği bağ (`invoice_id` /
   evrak bağı = `devir-<yıl>-kalem-inv:<fatura>`) `inv:<bağ>` ile bu kaleme tutunur; Mahsup Et (`invoice_offsets.invoice_id` / karşı fatura) da. Satır kimliği / tablo değişmez.
   D5'in Kapatılacak Fatura / Mahsup Et seçicisinin okuyacağı alanlar: devir kalemi kimliği (`account_entries.id`), eski faturanın numarası ve tarihi (satır açıklaması
   "Devir: <no> (<gg.aa.yyyy>)"; kaynak `devir-<yıl>-kalem-inv:<fatura>` → arşivdeki fatura kimliği), kalanı (tek borç sırasının bu kalem için `remaining`'i — `inv:<satır kimliği>`).
4. BM-T4-1: iki tarafı da ≤K belgeye yönelen Mahsup Et (her iki bağ değeri devir kalemi ya da '' — plan 'k-de-kapandi') yeni yılda YENİDEN uygulanmaz (ön geçiş düşürür);
   bir tarafı yeni yıl belgesi olan ('yeni-yila-ayrildi') devir kalemine tutunur (madde 3).
5. BM-T2-2: devir kalemleri aynı gün (K+1), aynı an (gün başı) yazılır; kuyruğun sırası (vade → belge günü → an → yazım sırası) yazım sırasına düşer; plan kalemleri vade → belge günü →
   an → kuyruk sırasıyla yazar → devirsiz sıra korunur. Kod değişmez; kalıcı testle tutulur (aynı vadeli iki kalem).
6. BM-6 (ödeme rolündeki açık kalem): planın `rol` alanı yeni yıl dosyasına YAZILMIYOR (apply borç / alacak yazar). Kuyruk bunu satırdan ayırt EDEMEZ (kimlik `line:<satır>` hem Borç
   Yaz'ı hem bağsız ödemeyi kapsar; açıklama kullanıcıya açık metin). Yazım biçimi seçimi (kind in / out → Tahsilat / Ödeme raporları, kasa / banka okuyucuları devir satırını Ocak hareketi
   sayar; ayrı işaret sütunu → GÖÇ) bu turun sınırında değil → 'BAŞ MİMAR KARARI GEREKİYOR' (raporda iki seçenek + öneri + ölçülen fark).

## §2 Cari Listesi / Grup Özeti / Geciken Taksit

`server/routes/accounts.mjs` list: devir kartının (açılış izi olan kart) planDebit'i 0, planCredit'i = kartın ödenen toplamı − devir açılışı (açılış zaten net satırda); K'den önce
kapanmış kartta vazgeçme (waived) satırı yok (accountLedger ile aynı kural). Grup Özeti list satırlarından toplar → kendiliğinden. Geciken Taksit / Takvim tek borç sırasından okur → §1
ile kapanır (okuyucu kodu gerekirse yalnız devir kartını tanıma). Mİ-2 grup süzgeci DEĞİŞMEZ.

## §3 519 beklenen tutarı (`server/lib/ledger-opening.mjs openingCounterpart`)

Devir_run'lı cari satırları (açık kalem dahil), canlı devir evrak olayları ve `vat_openings` 519 karşılığına sayılır; devir kartı açılışı (`devir-<yıl>-kart-`) sayılmaz. Devirsiz dosyada
bu satırların hiçbiri yok → değişmez.

## §4 KDV Özeti Aralık faturası / Ocak dönemi, §5 dört soru, §6–§9

Görev metnindeki sırayla; her birinin kuralı ve yeri rapora (d4a3-rapor.md) yazılır. S-SUR7-1 = A'nın etki listesi kodlamadan önce `git grep` ile çıkarılır; Tahsilat raporları toplamı
değişecekse o rapor KODLANMAZ (KULLANICIYA SORULMALI).

## §7 Nasıl bozulur (testler bu listeden)

| # | Bozma | Beklenen | Test |
|---|---|---|---|
| B1 | Devirsiz dosya (hiç devir izi yok) | kuyruk sonucu eski kodla aynı (anahtar anahtar) | kuyruk: devirsiz fark testi (eski kod kopyası) |
| B2 | Sıra: kart önce / tahsilat önce / Borç Yaz önce (K'den önce) | devirli = devirsiz | kuyruk: sıra seçenekleri |
| B3 | Bağsız cari tahsilatı kart taksitlerini kapatmış (n < Σ kalan) | devirli taksit kalanları = devirsiz | kuyruk |
| B4 | Alacaklı cari (n < 0) + açık kart | kart kalanı tam, net alacak | kuyruk |
| B5 | K'de kapanmış kart (Borçta Kalsın / eski kural) | kart kapalı, kalan devir kalemi / düşülmüş | kuyruk + liste |
| B6 | Aynı vadeli iki açık kalem (ders 31) | sıra yazım sırası, devirsiz ile aynı | kuyruk (BM-T2-2) |
| B7 | Ocak'ta eski faturaya Kapatılacak Fatura / Mahsup Et | devir kalemi kapanır, devirli = devirsiz | kuyruk (BM-T2-1, BM-T4-1) |
| B8 | İki tarafı ≤K belge olan K sonrası mahsup | yeniden uygulanmaz | kuyruk (BM-T4-1) |
| B9 | K günü / K+1 günü aynı gün satırları | sıra korunur | mevcut d4a1 / d4b1 testleri |
| B10 | İki TZ (UTC / İstanbul), gece yarısı | aynı sayılar | her test iki TZ |
| B11 | Kilitli / kilitsiz dönem | kuyruk sonucu aynı | kuyruk (kilit sınırı = devir günü) |
| B12 | Geri Al → yeniden devir, yedek geri yükleme, Şirket Verisini Sıfırla | devir satırları yoksa devirsiz davranış | DENENMEYEN (D4c TUR 2) — rapor |
| B13 | Sil + aynı adla yeniden aç (cari) | yeni cari devir izi taşımaz | kuyruk (kimlik cari kimliğine bağlı, ada değil) |
| B14 | İki şirket | şirket başına ayrı dosya | takas testi (002) |
| B15 | Eski sürüm verisi (v2.5.1 gerçek kodu) | zincirleme göç | İş 9 |
| B16 | İki kişi aynı anda | devir işi tek kilitle (mevcut) | DENENMEYEN (bu turda kod yok) |
