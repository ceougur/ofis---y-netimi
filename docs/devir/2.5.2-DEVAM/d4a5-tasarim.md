# D4a TUR 5 — İş 0: yeniden üretim, nasıl bozulur, kısa tasarım (koddan ÖNCE)

Taban: `t252-d4a5-taban` (7da725066). Eski kod kopyası `/dev/shm/d4a5-eski/eski` (`git archive t252-d4a5-taban` — ders 23). Ham çıktılar `docs/kanit/2026-12-03/d4a5-taban/`.

## (a) 100 bin sınıf tablosu — TABANDA yeniden çıkarıldı (temiz-100k kopyası, UTC, taslaklar API'yle silindi)

| Değişmez / sınıf | TUR 4 §7 "Bu tur" | Taban (bu turun ölçümü) | Aynı mı |
|---|---|---|---|
| devirli-devirsiz 102.00 / 108.00 | −3.989.613,41 / −55.832.433,27 | −398.961.341 / −5.583.243.327 kuruş | AYNI |
| devirli-devirsiz-bekleyen 120 (Şüpheli B T11) | −1.690,70 | −169.070 kuruş | AYNI |
| devirli-devirsiz-bekleyen 336.90 / 519 | +38.675.590,36 / +21.148.147,02 | +3.867.559.036 / +2.114.814.702 kuruş | AYNI |
| yeni-k-oncesi-madde | 2 (doubtful-take) | 2 (doubtful-take 15.09.2026, 03.10.2026) | AYNI |
| Mutabakat (yeni yıl) doubtful:balance / records / ledger:rule-diff | 1 / 2 / 2 (1.690,70) | 1 / 2 / 2 (1.690,70) | AYNI |
| stock:opening / opening:519 | 903 / −7,97 | 903 / −7,97 | AYNI |
| invoice:cheque | 5 | 5 | AYNI |
| cheque:collections | 8 (pending) | 8 (pending) | AYNI |
| Takas başlatma | 409 atanmamış banka | 409 atanmamış banka (aynı cümle) | AYNI |

Ön izleme 18,1 / 23,9 sn, kuru koşu 69,8 / 57,1 sn (yük 3,6–6,0 — başka ajanların yükü; süre bilgi, ölçüm değil). Zorla takas (tanı) 59,5 sn.
Not: ilk zorla koşusu kök diskte veri kopyası ~1,6 GB'a büyüyüp disk 5,0 GB'a inince DURDURULDU (kendi süreci); koşu kopyaları `/dev/shm/d4a5-veri/`'ye taşındı ve yeniden koşuldu.

## (b) Küçük senaryoda yeniden üretim + kök neden (betik `docs/kanit/2026-12-03/d4a5-taban/betik-yeniden-uret.mjs.txt`)

### 2a — hesabı atanmamış 102.00 / 108.00
Senaryo: banka hesabı yok; A carisine hesapsız havale 700 (20.11.2026), B carisine hesapsız POS 300 (01.12.2026). Mizan: 102 = 700, 108 = 300.
Taban: kuru koşu devirli-devirsiz `102|102.00| beklenen 70000 bulunan 0`, `108|108.00| beklenen 30000 bulunan 0`; bekleyen 519 +100000; takas başlatma 409 `atanmamis-banka`.
Kök neden: `lib/devir/apply.mjs` writeOpenings — `(ny.banka).filter(row => !row.bankaHesabi && row.minor)` satırı yalnız `skipped.push({ tur: "banka-atanmamis", neden: "tur-2" })`; açılış yazılmıyor.
`routes/devir.mjs` startApply takas kipi bu satırlar için 409 `atanmamis-banka` veriyor (S-D4B2-1 = A'dan önceki geçici ret).

### 2b — şüpheli alacak ≤K
Senaryo: S carisi borç 1.000 (01.09.2026), Şüpheliye Al 600 (15.09.2026), karşılık 200 (01.10.2026), tahsilat 100 (01.11.2026). Devirsiz (K+5): 120 = 400, 128 = 500, 129 = −200; cari kartı bakiyesi 900, `doubtfulQueue` 500, `overdueDebt` 400.
Taban kuru koşu: yeni-k-oncesi-madde 2 (`doubtful-take` 15.09, `doubtful-provision` 01.10); bekleyen 128 0 (beklenen 500), 129 0 (beklenen −200), 519 +300, 644 −200, 654 +200; Mutabakat doubtful:records 2, ledger:rule-diff 2.
Zorla takas sonrası yeni yıl: cari satırları "Devir — Borç Toplamı" 600 / "Devir — Alacak Toplamı" 600 / "Devir: Borç Yaz (01.09.2026)" 400 → **cari kartı 400** (devirsiz 900; `doubtfulQueue` 0).
Kök nedenler (üç ayrı):
1. `lib/doubtful-gl.mjs` applyDoubtfulToJournal kaydın ≤K "Al" ve ≤K karşılık maddelerini kaydın ≤K tarihleriyle yine üretir; `devir_open_minor` / `devir_provision_minor` (apply.mjs adım 7 yazıyor) HİÇBİR okuyucuda yok (`git grep` — yalnız apply.mjs yazıyor).
2. Ayırıcı (allocateDoubtful; iki yükleyici) devrin K+1 cari satırlarındaki alacağı ("Alacak Toplamı" 600) yeni tahsilat sayıp önce 128'den düşüyor → 128 eksiye, karşılık 644'e çözülüyor.
3. Cari kartında 128 payı yok: plan M13'le CH satırlarını "128 hariç" yazıyor (D3-D4-TASARIM §3.5 / 6), ama değişmez "carinin bakiyesi (CH + 128) K = K+1" için 128 payını taşıyan cari satırı yazılmıyor. 100 bin verideki `doubtful:balance` kırmızısı ("120 = kart − açık şüpheli = −1.690,70") bunun sonucudur.

### 3 — invoice:cheque, 4 — cheque:collections pending
TUR 4 §7 / §13'te yeniden üretildi (100 bin: 5 / 8; tabanda aynı). Küçük senaryo bu işlerin kırmızı testinde (sıra: 1 → 2 → 3 → 4).

## (c) Nasıl bozulur listesi (testler buradan)
2a:
- Sıra değiştir: hesapsız satır önce / banka hesabı önce (açılışı satırdan önce ya da sonra — "açılışta sayılmış" sınırı); Ocak'ta yeni hesap açılır (açılış K+1 ya da Ocak ortası).
- Eksi bakiye (102.00 alacak yönde: çıkan havale > gelen) → açılış A 102.00 / B 519.
- Yalnız 102.00 ya da yalnız 108.00; 108.00 POS tanımına bağlı (pos-bekleyen — S-D4B2-1 kapsamı DIŞI, ret KALIR).
- Açılış satırı atanınca ne olur: devrin açılış satırı Banka Fişi satırıdır (hesabı atanmamış listesine girmez, "Bu Hesaba Ata" ile atanamaz); Ocak'taki hesapsız satır atanır / Bankaya Geçmiş Say / Kart Borcuna Aktar → devirsizle sayılar.
- Devri Geri Al → yeniden devir: açılış fişi devir izli (fin_events.devir_run) — Geri Al bulur.
- Eski sürüm verisi (2.5.1 / Devir Kapanışı olan şirket): Devir Kapanışı'ndan önceki satırlar "açılışta sayılmış" (519) — K'deki 102.00 bakiyesine girmez.
- Devirli ↔ devirsiz: Banka Genel Bakış "Hesabı Atanmamış", Alt Hesap Mizanı, Mutabakat banka denetimleri.
2b:
- Kayıt K'de açık / ≤K'de kapanmış (budanır) / K'den sonra kapanır (Şüpheliden Çıkar Ocak'ta) / Ocak'ta tahsilat (128'den düşer) / Ocak'ta Değersiz Yaz.
- Karşılık ≤K ve Ocak'ta ek karşılık; karşılık kalanı aşınca 644.
- Aynı caride iki kayıt; tedarikçi carisi (320 kontrol hesabı); devir "Borç ve Alacakları Aktar" ve "Bakiyeyi Aktar" seçenekleri.
- Ocak'ta aynı gün (K+1) yeni Şüpheliye Al: devrin K+1 alacak satırı ona düşmemeli.
- Devri Geri Al → yeniden devir: cari şüpheli satırı devir izli.

## Kısa tasarım
### 2a (S-D4B2-1 = A)
- `apply.mjs` writeOpenings, banka bloğunda: hesabı atanmamış satır (`atanmamis` — sahibi yok, POS tanımı yok) için `bank.voucher({ type: "opening", date: K+1, bankRef: "", origin: "devir", originKey: kimlik })`,
  satırlar: para `{ role: bank|pos, gl: 102|108, sub: 102.00|108.00, ref: "" }` + `{ role: "opening", gl: "500" }` (defterde 519 — voucher.mjs effectiveGl), yön işaretten. Başlık `fin_events.devir_run`.
  `written.bankaAtanmamis` sayısı; `skipped` kaydı kalkar (POS tanımlı bekleyen AYNEN yazılmadı listesinde).
- `routes/devir.mjs` takas başlatma: yalnız `atanmamis-banka` reddi kalkar (`pos-bekleyen` KALIR). İleti şablonu yerinde (ileti testleri).
- Devir Raporu: banka satırları planın listesinden zaten görünüyor; "yazıldı" sayısı rapora eklenir.
- Sınır (BİLİNEN — dosya sınırı dışı): açılış satırı Banka Fişi kaynağıdır; Hesabı Atanmamış listesi (`lib/bank/accounts.mjs` legacyLines) ve Bankaya Geçmiş Say / Kart Borcuna Aktar havuzu Banka Fişi satırlarını DIŞARIDA bırakır; "açılışta sayılmış" kuralı (`lib/bank/opening-cover.mjs`) Banka Fişi satırını yalnız Devir Kapanışı sınırıyla kapsar. Testte ölçülür; ayrışma çıkarsa BAŞ MİMAR KARARI GEREKİYOR (öneriyle).
### 2b
- Devir kaydı (devir_run dolu): ayırıcıda "Al" K+1'de `devir_open_minor` tutarıyla, karşılık durumu K+1'de `devir_provision_minor` ile başlar; kaydın ≤K karşılık satırları sayılmaz.
- Yevmiye: ≤K "Al" / karşılık maddesi YOK; K+1'de "Şüpheli Alacak Devir Açılışı" B 128 / A CH (kalan) ve karşılık açılışı B 519 / A 129.
- Cari kartı: devir kaydı başına K+1 cari satırı (borç, kalan; kimlik planın `devir-<yıl>-supheli-<kayıt>`, açılış, devir izli) → defterde B CH / A 519; "Al" açılışıyla netinde B 128 / A 519. Kart = CH + 128 (devirsizle aynı).
- Ayırıcı devrin cari ve taksit açılış satırlarını (kimlik `devir-…`) alacak saymaz (iki yükleyicide aynı kural).
- 519 beklenen (`ledger-opening.mjs`): karşılık açılışı parçası (+Σ devir_provision_minor).
- Mutabakat doubtful:records: devir kaydının ≤K başlıkları arşivde (yeni yılda budanmış) — başlık denetimi devir kaydında arşive bırakılır.
- Kayıt görünümü: tahsil edilen = alınan − devir açılışı (≤K tahsilat ve Değersiz birlikte; ayrımı arşivde) — sınır, raporda.
- Kuyruk (`lib/obligation-queue.mjs` — dosya sınırı dışı): yeni cari satırı kuyrukta ayrı borç kalemi olur; `doubtfulQueue` / gecikmiş sayıları testte ölçülür, ayrışma raporda.
