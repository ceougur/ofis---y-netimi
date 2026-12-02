# D4a TUR 1 — kısa tasarım ve "Nasıl bozulur?" (2.5.2, devir yeri)

Görev metni: `docs/devir/2.5.2-DEVAM/d4a1-istem.txt`. Taban: `t252-d4a-taban` (9f560d9f). Dosya sınırı: `obligation-queue.mjs`, `obligation-input.mjs`, `routes/ledger.mjs`,
`doubtful-gl.mjs`, `devir/plan*.mjs`, `preflight.mjs`, `report.mjs` YALNIZ OKUNUR (BM-T6-1 için `report.mjs` dar izin). Ölçüt her yerde DEVİRLİ = DEVİRSİZ.

## 1. Göçler (55–59 izni) — son numaralar

| No | İş | Biçim | Neden böyle |
|---|---|---|---|
| 55 | G-1 `cheque_events.kind` CHECK'ine `'devir'` | Tablo YENİDEN KURULUR: yeni tablo aynı sütunlarla (sonradan eklenenler dahil, PRAGMA table_info sırasıyla), satırlar `rowid` AYNEN korunarak kopyalanır (`INSERT … (rowid, …) SELECT rowid, …`), eski tablo düşer, yeni ad verilir, var olan indeksler `sqlite_master`'daki metinleriyle yeniden kurulur | CHECK SQLite'ta değiştirilemez. Satır sırası (`ORDER BY rowid` okuyan TYK girdisi, kart geçmişi, dondurma `seq`) değişmemeli. Tetikleyici / görünüm yok (taramayla doğrulandı). Satıra değer yazılmaz. |
| 56 | G-2 devir satırını tanıyan alan (B-3) | `devir_run TEXT NOT NULL DEFAULT ''` + kısmi dizin `WHERE devir_run <> ''` — `account_entries`, `cash_entries`, `stock_moves`, `plan_entries`, `fin_events`, `cheque_events` | Tek biçim (D4b her tabloya aynı yolla yazar, Devri Yenile `devir_run = ?` ile yalnız kendi satırlarını bulur). `account_entries.source` başka anlam taşıdığı (stok / fatura / çek kaynağı) için 'devir' öneki yerine ayrı sütun — kullanıcının kendi açılışı (`is_opening`, Excel açılışı) ayrı kalır. Kısmi dizin boş değerde yer tutmaz (ders 47). |
| 57 | G-5 şüpheli kaydın ve taksit kartının devir açılış tutarı | `doubtful_receivables`: `devir_run`, `devir_open_minor` (K'de kalan, 128), `devir_provision_minor` (K'de karşılık, 129); `plans`: `devir_run`, `devir_open_minor` (K'de kalan) | Kayıt / kart ≤K tarihiyle KALIR (G3 "kart kalır"); K+1 açılışı ayrı tutar ister; ≤K maddesinin bastırılması (TUR 2) ve kartın tek açılışı bu alanlardan okur. Yalnız ekleyici. |
| 58, 59 | G-3 (KDV açılışının dönem boyutu — B-4) ve G-4 (arşiv başvurusu) | BU TURDA YAZILMADI — BAŞ MİMAR KARARI GEREKİYOR (aşağıda §1.1) | |

Kural: bir göç gerekmezse numara atlanmaz, kalanlar 55'ten kayar → G-5 57'yi aldı; 58 / 59 G-3 / G-4'e ayrılmış kalır.

### 1.1 G-3 / G-4 neden bu turda yok (BAŞ MİMAR DEĞERLENDİRSİN)
İkisi de YENİ TABLO ister (G-3: dönem boyutlu KDV açılış alt defteri — fiş alt defter hesabına yazamaz (K6), faturalar budanır; G-4: tasarım §4.3 "tek ek tablo birçok tabloya sütun eklemekten
güvenli"). Şemadaki her tablo devir planının tablo sınıflamasında (`plan-reader.mjs` DEVIR_TABLE_CLASSES) olmak ZORUNDA — olmayan tablo planda `siniflandirilmamis-tablo` sorunu → ön denetim
devri HER ŞİRKETTE DURDURUR. `plan-reader.mjs` bu turda DEĞİŞTİRİLEMEZ. İki seçenek:
- A (ÖNERİ): TUR 2'de (plan dosyalarına dokunan tur) göç 58 / 59 + sınıflama satırları (`vat_openings` B — açılış satırı bir sonraki devirde ≤K budanır; `archive_refs` D) birlikte.
- B: bu tura sınıflama satırları için dar izin (iki satır) verilir, göçler burada yazılır.
Sütun seçeneği (yeni tablo yerine var olan tabloya sütun) G-3 için anlamlı yer bulunmadığından (KDV'nin alt defteri fatura satırları ve mahsup kayıtları; ikisi de budanır) önerilmez.

## 2. Devir tabanı (tasarım §4.4 madde 1; B-6)
- Okuyucu TEK yer: `period.mjs` — `devirBase()` = `devir.years` ayarındaki en büyük `cutoff` (yoksa ""). `devir.years`'ı yalnız D4b yazar; okuma `devir/archives.mjs devirYearsOfSetting` (aynı ayrıştırıcı).
- `assertOpen(date)`: tarih ≤ taban → 409 `devir-closed`, ileti DEVİR NEDEN DURDU düzeninde (iletiler.mjs `devirIletisi`; `metin` HttpError iletisi, dört alan gövdede) — kilit kontrolünden ÖNCE (kilit kaldırılsa da taban durur). `movementDate`, `restoreDate` (Silinenler'den geri alma), `assertBondOpen` aynı yolu kullanır.
- Kilidi doğrudan okuyan yazıcılar (`ledger-vouchers.mjs write` fiş yazımı; banka fişinin Ters Kaydet / Düzelt tarih seçimi `bank/vouchers.mjs`): fiş yazımı tabana da bakar (≤taban 409); banka Düzelt / Ters Kaydet ≤taban olaya dokunmaz (olay zaten yok — budanır; açılış olayı devir satırı korumasıyla kapalı).
- Şirket Verisini Sıfırla: `devir.*` ayarları KEEP_SETTINGS'te (app.mjs) — taban sıfırlamadan sonra da geçerli (B-6). Test ölçer.
- Kilidi Aç'ın tabanın altına inmemesi (defter rotası `routes/ledger.mjs`) → TUR 2.

## 3. Devir satırı koruması (G-2; tasarım §4.4 madde 3)
- Yardımcı TEK yer: `server/lib/devir/satir-korumasi.mjs` — `assertNotDevirRow(row, { what })` → 409 `devir-row` (DEVİR NEDEN DURDU düzeni: ne oldu / neden / ne yapmalı "Devri Yenile ya da Devri Geri Al" / nereye "Yıl Sonu Devri").
- Yazım yolları (bu turun dosyaları): cari hareketi düzelt / sil (`routes/accounts.mjs`), kasa düzelt / sil (`routes/cash.mjs`), stok hareketi düzelt / sil (`routes/stock.mjs`), taksit tahsilatı
  düzelt / sil (`routes/plans.mjs`), çek / senet olay geri al / evrak sil (`routes/cheques.mjs`), banka olayı Ters Kaydet / Düzelt + hesap açılışı düzelt / hesap sil (`bank/vouchers.mjs`,
  `bank/accounts.mjs`). Toplu silme ve Silinenler yolları aynı satır okuyucuyla.
- Yasak dosyalardaki yollar (`routes/ledger.mjs`) → TUR 2 listesi.

## 4. Çek / senet 'devir' olayı (G-1)
- Açık evrakın ≤K olayları yeni yılda TEK `devir` olayına (K+1; `from_status` '' → `to_status` = K'deki durum; `devir_run`). Evrakın durumu (`cheques.status`) DEĞİŞMEZ.
- Ekranlar: olay listesinde "Devir" etiketi; durum ve "Geri Al" son olaydan — `devir` olayı geri alınamaz (koruma). Sınıflar: alınan × (portföy, bankada tahsilde, ciro, karşılıksız) ve verilen × (ödenecek, karşılıksız).

## 5. Banka hesabı açılış tarihi (tasarım §1.3)
- Devirde var olan hesap: `opening_date` = K+1, açılış olayı `fin_events type='opening'` K+1 (`devir_run`). Açılışı Düzelt / hesap silme devir açılışında 409 `devir-row`. Devirden SONRA açılan hesabın
  kendi açılışı (devir_run boş) korunur ve düzeltilebilir.

## 6. S-UZ-1 = A (raporlar)
- Devir açılış satırları (`account_entries.devir_run`, `plan_entries.devir_run`, `cheque_events.devir_run`) satış / tahsilat / ödeme raporlarına GİRMEZ: Cari Bazında Tahsilat, Taksit Tahsilatları,
  Cari Listesi'nin Tahsilat Dönemi. Açılış bakiyede (ekstre, cari kartı) "Devir" satırında görünür. 03.10 kuralı (Excel'den gelen açılış tahsilat toplamına dahil) AYNEN — Excel açılışı
  `devir_run` boş.
- Okuma: rapor başına TEK sorgu ile devir satırı kimlik kümesi (ders 47); tek borç sırası değişmez.

## 7. Test yardımcısı (D4b'nin YERİNE GEÇMEZ)
`test/fixtures/devir-d4a-yeni-yil.mjs`: devirsiz şirketi kurar → ön izleme planını alır → veri klasörünü KOPYALAR → kopyada ≤K budar ve plan satırlarını SIRAYLA yazar (BM-T2-2: vade,
belge tarihi), `devir_run` ile işaretler, `ledger.lockedUntil` = K ve `devir.years` yazar → kopyayla ikinci sunucuyu açar. Ürün koduna girmez; budamanın kuralları (bağ yönlendirme,
şablon taslağı, N-13 fişi, donmuş defter budaması) YOK → bunlar D4b.

## 8. Nasıl bozulur? (testler buradan)
1. Sıra: açılış satırı K sonrası kullanıcı satırından ÖNCE/SONRA yazılmış (rowid) — rapor toplamı değişmemeli.
2. Sil + aynı adla yeniden aç: devirli cari silinip aynı adla yeni cari açılır — yeni carinin satırı devir satırı sayılmamalı.
3. İki şirket: 001 devirli, 002 devirsiz — 002'de taban yok, devir satırı yok.
4. K günü / K+1: K tarihli yazım reddi, K+1 serbest; saat dilimi (TZ=UTC / Europe/Istanbul) gün sınırı.
5. Kilitli / kilitsiz: kilit kaldırılsa da taban reddi; kilit > taban iken kilidin iletisi.
6. Yedek geri yükleme: devirli dosyanın yedeği geri yüklenince taban ve devir satırları aynen.
7. Eski sürüm verisi: v2.5.0'ın gerçek koduyla üretilmiş dosya → 55–57 göçü → evrak olayları aynı sırada, yeni alanlar boş, devir yok sayılır.
8. Şirket Verisini Sıfırla: taban korunur.
9. Silinenler'den ≤K geri alma reddi; >K geri alma serbest.
10. Devir satırının her yazım yolu (düzelt, sil, toplu sil, Ters Kaydet, olay geri al, açılış düzelt).
11. Çek devir olayının geri alınması / evrak silme → 409.
12. Excel açılışı (devir_run boş) tahsilat toplamına DAHİL kalır (03.10) — devir açılışı DAHİL DEĞİL.

## 9. TUR 2'YE (bu turda kodlanmayan; ayrıntı raporda)
Netleşme, kart → net pay, ≤K bastırma, açık kalem 519, KG-5, BM-6, BM-T4-1, BM-T2-1 (arşiv başvurusunun TYK'ya tutunması), Kilidi Aç'ın tabana inmemesi, G-3 / G-4 göçleri (§1.1).
