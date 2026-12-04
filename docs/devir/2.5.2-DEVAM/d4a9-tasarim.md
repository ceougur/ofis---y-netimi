# D4a TUR 9 — tasarım notu (İş 0: yeniden üretim + nasıl bozulur + kısa tasarım)

Taban `t252-d4a9-taban` = 634d859e5 (D4a TUR 8 ucu). Yedek dalı `claude/ajan-252-d4a9`.

## §1 BULGU-2 / KG-17 (İş 0 (a), İş 1)

### Metin (AYNEN)
- DEVIR-PLANI G14 (1): "Borç ve Alacakları Aktar": ekstrede iki satır, DEFTERDE cari başına NET tek madde (KG-17; yeni yıl mizanında önceki yılın cirosu taşınmaz).
- DEVIR-PLANI G14 (3): ekstre: "Borç Toplamı" / "Alacak Toplamı" (açık kalemler düşülmüş) + açık kalemler …
- D3-D4-TASARIM G2 satırı: "G2 cari net açılış (iki satır / tek satır), defterde tek net madde (KG-17 / M3) | … | Satır türü HAZIR; "devir satırları defterde cari başına tek net madde" kuralı YOK → D4 (defter kuralı, `routes/ledger.mjs:313` build)".

### Yeniden üretim (tabanda; küçük senaryo `test/devir-d4a9-kg17.test.mjs` — iki TZ aynı; ham `docs/kanit/2026-12-04/d4a9-is1/taban-kg17-utc.txt`)
Senaryo (K = 31.12.2026): A çok satırlı borçlu müşteri (borç 1.000 + 2.000 + 3.000, tahsilat 800 + 1.700 + 1.000 → 2.500 borçlu; açık kalem Borç Yaz 01.09 2.500), B alacaklı müşteri
(borç 300, tahsilat 500 → 200 alacaklı), T tedarikçi (Alacak Yaz 1.500, ödeme 600 → 900 alacaklı; açık kalem 900), O Diğer / 336 (borç 400, tahsilat 100 → 300; açık kalem 300),
S şüpheli müşteri (borç 1.000, 600'ü Şüpheliye Al → 128; kalan açık kalem 400), Z kapanmış (borç 500, tahsilat 500 → satır yok). Kasa açılışı 50.000.

| | taban (D4a TUR 8 ucu) | bu tur |
|---|---|---|
| 01.01.2027 Yevmiye Defteri madde sayısı | 18 (36 satır) | 8 (16 satır) |
| cari devir maddeleri | 15 — her devir satırı ayrı madde: Borç Toplamı, Alacak Toplamı, her açık kalem, şüpheli satırı ("Cari (borç yaz)" / "Cari (alacak yaz)") | 5 — cari başına tek "Cari (devir açılışı)" · "Devir Açılışı (Net)" |
| şüpheli devir açılışı | B 128 600 / A 120 600 (+ ayrıca şüpheli cari satırı B 120 600 / A 519 600) | B 128 600 / A 519 600 (120'den geçmez) |
| 2027 Hesap Planı Mizanı 120 borç / alacak / bakiye | 7.900 / 5.200 / 2.700 | 2.900 / 200 / 2.700 |
| 320 | 600 / 1.500 / −900 | 0 / 900 / −900 |
| 336 | 400 / 100 / 300 | 300 / 0 / 300 |
| 128 | 600 / 0 / 600 | aynı |
| 519 | 12.900 / 62.900 / −50.000 | 7.800 / 57.800 / −50.000 (bakiye aynı) |
| Cari Mizanı 01.01–31.12.2027, A (Devir / Borç / Alacak / Bakiye) | 0 / 6.000 / 3.500 / 2.500 | AYNI (öneri yamasıyla 2.500 / 0 / 0 / 2.500 — §1.3) |
| A'nın ekstresi | 01.01 Borç Toplamı 3.500 · Alacak Toplamı 3.500 · Devir: Borç Yaz (01.09.2026) 2.500 | AYNI (G14 (3)) |
| yeni yıl Mutabakat | yeşil | yeşil |

### Defterde nerede (koddan)
- Devir satırları `account_entries` (devir_run dolu; `server/lib/devir/apply.mjs` ~426 insertEntry; şüpheli payı ~580 `devir-<yıl>-supheli-<kayıt>`).
- `server/routes/ledger.mjs` rows() (~150): devir satırını `isOpening = 1`, `devir = 1` işaretler, in/out → credit/debt.
- `server/lib/general-ledger.mjs` journal() cari döngüsü (~548 tabanda): her satır `post(account:<id>, … "Cari (borç yaz)" / "Cari (alacak yaz)", CH / 519)` — SATIR BAŞINA MADDE (BULGU-2'nin kökü).
- Şüpheli: `server/lib/doubtful-gl.mjs` ~364 "Şüpheli Alacak Devir Açılışı" B 128 / A kontrol.

### Tasarım (İş 1 — `server/lib/general-ledger.mjs` journal(); başka dosya yok)
1. Cari döngüsünde `row.devir === 1` (evrak dalı hariç) satır madde üretmez; cari + kontrol hesabı başına yön işaretli kuruş toplamı tutulur (en küçük yazım sırası, en erken gün, ilk satırın kimliği).
2. Döngüden sonra her grup için TEK madde: net > 0 → B CH / A 519, net < 0 → B 519 / A CH, net = 0 → madde yok; açılış sınıfı (`opened`). Kimlik `account:<carinin ilk devir satırı>` (sınıf 'account';
   şüpheli ayırıcısının DEVIR_CREDIT_REF'i `account:devir-<yıl>-` kimlikli alacağı tahsilat saymaz — davranış aynı).
3. Şüpheli payı satırı (`devir-<yıl>-supheli-<kayıt>`) nete girmez; ayırıcıdan sonra o kaydın "Şüpheli Alacak Devir Açılışı" maddesinin kontrol hesabı alacağı 519 olur (B 128 / A 519).
   Neti tabanla aynı (taban: B 120 / A 519 + B 128 / A 120). Süzgeçli yüklemede şüpheli satırı görülmeyen kaydın maddesi bugünkü gibi kalır.
4. Değişmeyenler: account_entries satırları, ekstre (iki satır + açık kalemler), tek borç sırası, bakiye, kart, Mutabakat, 519 bakiyesi. Devirsiz dosyada `row.devir` hiç yok → yevmiye bayt bayt aynı.
5. Kural sürümü (LEDGER_RULE_VERSION) ARTIRILMADI: devirsiz dosyada türetme aynı; devirli dosya henüz kullanıcıya açık değil (D5) — donmuş devirli dönem yok.

### §1.3 Cari Mizanı Devir sütunu — BAŞ MİMAR KARARI GEREKİYOR (dosya sınırı)
Cari Mizanı (ekran `GET /api/workspace/overview/mizan`, Rapor Merkezi `mizan` aynı işlevi çağırır) hesabı `server/lib/finance-report.mjs` trialBalance'ta: satır `date < from` ise Devir,
değilse dönem. `server/routes/accounts.mjs` yalnız satırları (allLedgers) verir; aynı satırlar Tüm Cari Hareketleri, Cari Bazında Tahsilat ve fatura kapama (invoices.mjs) tarafından
da okunur — satırın tarihi / biçimi değiştirilemez. En küçük değişiklik finance-report.mjs'te 1 koşul (yama `docs/kanit/2026-12-04/d4a9-is1/cari-mizani-oneri.patch`; deney: küçük senaryoda
6 / 6 yeşil, A 2.500 / 0 / 0 / 2.500, Ocak 3'te 100 borç sonrası 04.01'den başlayan dönemde Devir 2.600 = devirsiz; öneri testi `devir-d4a9-cari-mizani-oneri.test.mjs.txt`).
Kod bu turda GİRMEDİ (görev metni: dosya sınırı dışında kalırsa kodlama).

## §2 BULGU-1 (İş 0 (b), İş 2) — bkz. rapor BULGU-1 TABLOSU

## §3 S-SUR7-2 (İş 0 (c), İş 3)

Örnek (d4a6-rapor §6 ile aynı): Excel'den yüklenen kart, Kayıt Tarihi 15.06.2026, 12.000,00 (3 taksit, ilk vade 15.07.2026), Excel'de ödenmiş 4.000,00, yükleme 03.12.2026. Ölçüm
`test/devir-d4a9-sur7.test.mjs` (iki TZ aynı; ham `docs/kanit/2026-12-04/d4a9-is3/`).

| okuma | hangi tarihi okuyor (koddan) | taban (ölçüldü) | A'dan sonra (öneri yamasıyla ölçüldü) |
|---|---|---|---|
| Cari Ekstre | `lib/accounts.mjs` accountLedger satırı `date: entry.date` (detail) | ödenmiş satırı 03.12.2026 | 15.06.2026 |
| tarihli bakiye (ekstre 01.01–30.11) | aynı satır | Dönem Sonu 12.000,00 | 8.000,00 |
| Cari Mizanı | `routes/overview.mjs` mizan → `allLedgers()` → aynı satır → `finance-report.mjs` trialBalance | 01.01–30.11: 12.000 / 0 / 12.000; Aralık Devir 12.000, Alacak 4.000 | 12.000 / 4.000 / 8.000; Aralık Devir 8.000, Alacak 0 |
| Vade Takip | `lib/obligation-input.mjs` → aynı satırlar → tek borç sırası | açık 15.08 4.000, 15.09 4.000 | AYNI (başka borç yok; arada borç olan carinin olay sırası DENENMEDİ) |
| Cari Bazında Tahsilat | `routes/report-center.mjs` cari-tahsilat → `allLedgers()` → AYNI satır `line.date` | Aralık Açılış 4.000, Haziran yok | yama olmadan Haziran'a KAYARDI; yamayla (`line.collectedOn`) Aralık 4.000 AYNI |
| Taksit Tahsilatları | kendi sorgusu `plan_entries.date` | Aralık 4.000 | AYNI (satır değişmez) |
| Cari ekranının Tahsilat'ı | `lib/account-collections.mjs` `plan_entries.date` (BKT-3 `t252-bkt3-sinama1` de `e.date` — yükleme günü; açılışı Tahsilat'a katar) | Aralık Önceden Ödenen 4.000 | AYNI — BKT-3 ile AYRIŞMA YOK |

SONUÇ — BAŞ MİMAR KARARI GEREKİYOR (dosya sınırı): Cari Mizanı ve Cari Bazında Tahsilat aynı `accounts().allLedgers()` çağrısını, aynı satırı, aynı `line.date` alanını okuyor; satırın tarihi
izinli dosyada (`lib/accounts.mjs`) Kayıt Tarihi'ne alınınca Cari Bazında Tahsilat da Haziran'a kayar (A'ya aykırı). En küçük değişiklik `routes/report-center.mjs` cari-tahsilat'ta 2 satır
(`const day = line.collectedOn || line.date` — dönem süzgeci ve Son Tahsilat) — YAZILMAZ listesinde. Yama `docs/kanit/2026-12-04/d4a9-is3/sur7-oneri.patch` (lib/accounts.mjs: Excel açılışı
(devirle gelen değil) Kayıt Tarihi'nde + `collectedOn` = yükleme günü; `plan_entries.date` değişmez). Öneri testi devirsiz bölümde 5 / 5 yeşil, iki TZ; tabanda 2 BEKLENEN NEDENLE kırmızı
(ekstre 03.12 ≠ 15.06; Cari Mizanı 0 ≠ 4.000). Kod bu turda GİRMEDİ (yarım kodlama Cari Bazında Tahsilat'ı Haziran'a kaydırırdı).

Kilitli döneme düşen Kayıt Tarihi (kilit 30.06.2026, Kayıt Tarihi 15.06.2026): yükleme bugün de kartı AÇMIYOR — satır atlanır, ileti AYNEN: "Kartın Kayıt Tarihi (15.06.2026; ilk vade ya da
kayıt günü) kapatılmış (kilitli) dönemde (30.06.2026 ve öncesi); kart açılmadı. Yönetici dönem kilidini açarsa yeniden aktarın." → A kilitli dönemi değiştirmez; alt durum yok.

YENİ BULGU (tabanda, A'dan BAĞIMSIZ — YÜKSEK önerisi): devirsiz dosyada K'den SONRA (03.01.2027) yüklenen, Kayıt Tarihi K'den ÖNCE (15.06.2026), ödenmiş kısmı olan Excel kartı varken
devir DURUYOR (kuru koşu): genel defter ödenmiş kısmı Kayıt Tarihi'nde (S-KD-3 = B), cari defter yükleme gününde okuyor → K'deki 120 / cari / 519 bakiyeleri ayrışıyor. Programın cümlesi AYNEN:
başlık "Devir Denetimi Tutmadı"; ne oldu "Hazırlanan kopyalarda devrin denetimi tutmadı: … İlk 3 fark: 120 Alıcılar (Müşteri Carileri) (cari): beklenen borç yönünde 8.000,00 TL, bulunan
borç yönünde 12.000,00 TL; 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 8.000,00 TL, bulunan alacak yönünde 12.000,00 TL; …"; neden "Denetimi tutmayan devir arşivin ve
yeni yılın bakiyelerini bozar; devir uygulanmadı. Canlı dosyanızın Mutabakat Testi yeşil; fark devrin hesabında."; ne yapmalı "Ön İzleme'yi yeniden başlatıp Devir Raporu'nu inceleyin." /
"Devir Raporu'nu (PDF) destek ekibine iletin; verilerinizde düzeltilecek kayıt görünmüyor." Ocak'ta geçen yılın kartlarını Excel'den yükleyen müşteride (1 Şubat devri) olası. Öneri
yamasıyla da duruyor (cari defter artık Kayıt Tarihi'nde, ama devrin bölmesi `plan_entries.date`'e bakıyor — satır yeni yılda kalıyor). TASARIM ÖNERİSİ (A yaması kabul edilirse, sonraki
devir turu, `lib/devir/*` izinli): devrin tarih bölmesi Excel açılışını (opening = 1, devir_run boş) kartın Kayıt Tarihi'yle sınıflar — tutar devrin cari NET satırına girer; yeni yıl
dosyasında `plan_entries` satırı (03.01.2027) Taksit Tahsilatları / Cari Bazında Tahsilat / Cari ekranı için KALIR ama cari defterde tutarsız iz olur (devir kartının açılışı gibi —
`devirOpening`); böylece devirli = devirsiz her okumada (Tahsilat Ocak 4.000, bakiye 8.000). Öneri testinin devirli bölümü bunu sınar (bugün iptal — devir duruyor).

## §4 NASIL BOZULUR (İş 0 (d))
| # | bozma | beklenen (KG-17 sonrası) | test |
|---|---|---|---|
| 1 | sıra değiştir (cari önce / satır önce; aynı gün iki satır) | madde tutarı yön işaretli toplam — sıradan bağımsız | kg17 (A'nın altı satırı) |
| 2 | cari adı / kodu değiştir (devirden sonra) | madde kimliği cari kimliğinden; ad değişmez | DENENMEDİ (ad maddede yok) |
| 3 | cari türü değiştir (devirli) | ret (İş 2) — 120 / 320 açılışı türle tutarlı kalır | devir-d4a9-ileti |
| 4 | sil + aynı adla yeniden aç | silinen carinin satırları yüklenmez (rows: silinmiş cari) — yeni carinin devri yok | DENENMEDİ |
| 5 | v2.5.1 verisi | göç yok; türetme kuralı | İş 6 (zincir) |
| 6 | yarıda kesilen devir / yedekten geri yükleme / Geri Al → yeniden devir | satırlar aynı → madde aynı (türetme, saklı değil) | D4c TUR 2 |
| 7 | devirli ↔ devirsiz | bakiyeler aynı, borç / alacak sütunu netleşir (kabul edilen fark — karar) | kg17 + 100 bin |
| 8 | iki şirket | türetme şirket dosyasına bağlı | İş 6 |
| 9 | gece yarısı İstanbul ↔ UTC | tarihler gün dizisi — iki TZ aynı | kg17 iki TZ |
| 10 | K günü / K+1 günü kayıt | K+1 olağan kayıt kendi maddesi (devir değil) | kg17 öneri testi (Ocak 3) |
| 11 | yeni yılda devirli cariye ilk hareket | ayrı madde; net devir maddesi değişmez | öneri testi |
| 12 | net bakiyesi sıfır cari (açık kalem + avans eşit) | net 0 → madde YOK; ekstrede satırlar durur | Z (satırsız); açık kalem + avans DENENMEDİ |
| 13 | bakiyesi tamamı şüpheliye ayrılmış cari | 120 maddesi yok; B 128 / A 519 | S'nin 400'ü kontrol hesabında — tamamı ayrılmış DENENMEDİ |
| 14 | süzgeçli (kapı) yükleme — carinin yalnız bazı devir satırları | grup yalnız yüklenen satırlarla; cari süzgeci bütün satırları yükler | kapı testleri (komşu) |
