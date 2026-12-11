# D4a TUR 10 — tasarım notu (İş 0: yeniden üretim + nasıl bozulur + kısa tasarım)

Taban: `t252-d4a10-taban` = e8d6fbd84 (D4a TUR 9 ürün kodu). Yeniden üretim sayıları tabanda koşulan kalıcı testlerin ham çıktısından (`docs/kanit/2026-12-04/d4a10-*`) — bu
not koşular biter bitmez güncellenir.

## §1 İş 1 — S-SUR7-2 = A'nın defter yarısı + 7a (koddan)

| okuma | tabanda okuduğu tarih (dosya / işlev) |
|---|---|
| Cari Ekstre, tarihli bakiye, Cari Mizanı, Vade Takip (tek borç sırası), Cari Bazında Tahsilat | `server/lib/accounts.mjs` accountLedger — açılış satırı `date: entry.date` (yükleme günü) |
| genel defter | `server/lib/general-ledger.mjs` journal() — yüklenen kartın tek maddesi Kayıt Tarihi'nde, tutar T − P (P maddesiz; S-KD-3 = B) |
| Taksit Tahsilatları, Cari ekranının Tahsilat'ı | `plan_entries.date` (yükleme günü) — değişmez |
| devrin tarih bölmesi | `server/lib/devir/apply.mjs` prepareArchive `DELETE FROM plan_entries WHERE date > K` (arşiv), pruneNewYear `date <= K` (yeni yıl); `plan-reader.mjs` cardsAt ödenen `e.date <= K` |

7a kök nedeni: K'den sonra yüklenen kartta açılış satırı (03.01.2027) arşivden budanıyor → arşivin genel defterinde kart maddesi T (12.000), canlının K bakiyesinde T − P (8.000) →
"Devir Denetimi Tutmadı" (120 / 519 beklenen 8.000, bulunan 12.000).

TASARIM (kararlar BM-D4A9-4 (2) ve (3) AYNEN):
1. accountLedger: yüklenen kart (import_id dolu, Mevcut Borcu Taksitlendir DEĞİL — genel defter kuralıyla aynı küme: S-SUR7-1 = A 'modül = defter') açılış satırı Kayıt Tarihi'nde,
   `collectedOn` = yükleme günü. Mevcut Borcu Taksitlendir kartının açılışı genel defterde kendi gününde ayrı madde → cari defterde de kendi gününde (DEĞİŞMEZ).
2. Cari Bazında Tahsilat (`routes/report-center.mjs`): satırın günü `collectedOn || date`; tutarı `credit` ya da devirli izde `izCredit`.
3. Devrin bölmesi: "K'den sonra yüklenmiş, Kayıt Tarihi ≤K yüklenen kartın Excel açılışı" (`plan-reader.mjs` excelLateSql) K'de ÖDENMİŞ sayılır — arşivde KALIR (K bakiyesi), yeni yılda
   satırı yükleme günüyle İZ olarak kalır (Taksit Tahsilatları / Cari ekranı `plan_entries` okuması AYNEN, devir_run boş); devrin kart açılışına GİRMEZ (kartın ödenmişi iki kez sayılmaz:
   açılış = ödenen − iz); devrin kalan / net hesabı izi ödenmiş sayar. accountLedger devir kartındaki izi cari defterde tutarsız yazar (`izCredit`), tek borç sırasının devir ödenmişine ekler.
4. Değişmezler: arşiv 'K sonrası satır yok' bu izi saymaz; tablo sayılarında arşiv beklentisi ≤K + iz.

## §2 İş 2 — DK B1
`server/lib/integrity.mjs` chequeDriftOf: `account:devir-cheque:<evrak>` (routes/ledger.mjs devir evrakı satırı) düzenli ifadeye eklenir. Kapı yolu testi `test/devir-d4a10-kapi.test.mjs`.

## §3 İş 3 — Cari Mizanı Devir sütunu
`server/lib/finance-report.mjs` trialBalance: `devir-<yıl>-` kimlikli satır `date <= to` ise Devir sütununa (TUR 9 öneri yaması). Test `test/devir-d4a10-cari-mizani.test.mjs`.

## §4 İş 4 — KDV durdurmasının yıl kapsamı (S-D4A8-2 = B)
Ön denetimin KDV maddesi devredilen yılın aylarıyla sınırlanır; önceki yılların mahsupsuz ayları UYARI ('Önceki Yıl KDV Mahsubu Yapılmamış') — ayrıntı kodlandıkça.

## §5 İş 5 — v2.5.1 zinciri (yapıldığı gibi)
Yeni üretici `test/fixtures/d4a10-v251/uret.mjs.txt` (TUR 6 fikstürünün yerine — 7a kartı, iki yıllı KDV durumu ve şüpheli / POS / evrak kalemleri gerektiği için): v2.5.1'in gerçek kodunda
(`git worktree add --detach /dev/shm/d4a10-v251 v2.5.1`) iki şirket × 24 ay (Ocak 2025 – Aralık 2026 + Ocak 2027 satırları), tohum 2510. Zincir `zincir.mjs.txt`: devirsiz ve devirli kopya,
göç, Mutabakat, 001 ön izlemesi (KDV durdur / uyar), Aralık mahsubu, her şirkette kuru koşu + takaslı devir + yeniden başlatma, öbür şirketin veri özeti, devirli = devirsiz (okumalar +
Hesap Mizanı bakiye denklemleri). Sonuç rapor §4.6.

## §6 Nasıl bozulur (İş 1 için)
| # | bozma | beklenen | test |
|---|---|---|---|
| 1 | kart önce / yükleme sonra (K'den sonra yükleme) | devir done, devirli = devirsiz | d4a10-sur7 7a |
| 2 | yükleme K'den önce (olağan) | devir done; açılış devrin kartına girer, iz yok | d4a10-sur7 olağan |
| 3 | araya başka borç | kart ödenmişi kartın taksitlerini kapatır, borç açık | d4a10-sur7 araya borç |
| 4 | Kayıt Tarihi kilitli dönemde | yükleme satırı açmaz (değişmez) | devir-d4a9-sur7 (komşu) |
| 5 | Mevcut Borcu Taksitlendir yüklemesi | açılış kendi gününde (değişmez) | komşu testler |
| 6 | iki şirket / v2.5.1 verisi | aynı kural | İş 5 |
| 7 | İstanbul ↔ UTC | tarih gün dizisi | iki TZ |
| 8 | aynı carinin iki kartı (biri K öncesi biri sonrası yüklenmiş) | iki kural ayrı ayrı | İş 5 |
