# KTA-IADE — tasarım (0. adım; koddan ÖNCE)

Taban: `t252-kta2-taban` = 2b5262568. Görev metni `docs/devir/2.5.2-DEVAM/ktaiade-istem.txt`. Kararlar: S-KTAH-1 = A, S-DKD2-3 = A, D4a TUR 14 İş 3 (BM-SORU-21, BM-KTA3-0).

## (i) Tabanda yeniden üretim (iki TZ — sayılar AYNI)

Betik: `docs/kanit/2026-12-10/ktaiade-0/uret0.mjs.txt` (ROOT=<kod>, SEN=a,b,c,cs); ham çıktı aynı klasörde `taban-UTC.json`, `taban-Europe-Istanbul.json`.
Devirsiz eş = aynı veri + Dönem Kilidi 31.12.2026; devirli = takaslı devir (borç-alacak) + yeniden başlatma; NOW 05.01.2027 10:00 (+03).

| madde | devirsiz (K kilitli) | devirli (taban) | karar metniyle |
|---|---|---|---|
| (a) ≤K açık satış 1.200 + 05.01 açık alış 600 | Açık Alacak 1.200 / Açık Borç 600; satış Kalan 1.200 | Açık Alacak 600 / Açık Borç 600; devir satış kalemi Kalan 600 | AYNI (S-KTAH-1: 1.200/600 ↔ 600/600) |
| (b) 01.12 taksitli 3 × 300, Aralık tahsilatı 300, 04.01 1 adet iade | iade 200; bakiye 300; kart toplamı 900, kalan 300; Yaşlandırma Vadesi Gelmemiş 300 | iade arama listesi BOŞ (0 fatura); iade isteği **404 'Fatura bulunamadı.'**; bakiye 600; Yaşlandırma 600 | AYNI (karar metninin 150 / 450'si ek olarak 04.01 tahsilatı 150'yi içerir — o adım bu betikte yok; fark 150 iki dosyada aynı; Yaşlandırma 300 / 600 AYNEN) |
| (c) alış 240 peşin, 16.12 alıştan iade 120 açık | 'Alacak (Alıştan İade)' Kalan 120; Açık Alacak 120; Yaşlandırma Vadesi Gelmemiş 120 (faturasız) | satır YOK; Açık Alacak 0; Yaşlandırma 1–30 gün 120 (faturasız) | AYNI (d4a14 §6 tablosu) |
| (cs) satış 240 peşin, 16.12 satıştan iade 120 açık | 'Borç (Satıştan İade)' Kalan 120; Açık Borç 120 | satır YOK; Açık Borç 0 | AYNI |

Cari bakiyesi, gecikmiş ve Mutabakat (kırmızı yok) dört durumda iki dosyada aynı (b hariç — iade girilemediği için).

## (ii) Arşiv

- Yer: `<şirket veri klasörü>/arsiv/<yıl>/destekofis.sqlite` (`archiveFileOf`); kayıt defteri `companies.archivesOf(şirket)` (yıl, cutoff, runId, sha256 …).
- Salt okunur açılış: `openDatabase(file, { readOnly: true })` (node:sqlite `readOnly`) — DELETE günlük kipindeki arşivde yan dosya oluşmaz; yazma YOK. Arşiv görünümünün (ortak katman
  openArchive) göç / bütünlük işi `server/app.mjs`'te (YAZILMAZ); iade yolu onu çağırmaz — yalnız fatura, kalem ve ≤K iade satırlarını okur (bu tablolar ve okunan kolonlar arşiv
  göçlerinde değişmedi). Göç gerektiren eski şemalı arşivde de bu kolonlar var (2.0.15'ten beri).
- Okunan: `invoices` (asıl fatura; tür, durum, tarih, numara, cari, para birimi, kur, KDV dahil, iskonto, stopaj, plan), `invoice_lines` (kalemler), ≤K iadelerin `invoice_lines.origin_line_id`
  toplamı (iade edilebilir miktar = arşivdeki miktar − arşivdeki iadeler − yeni yıldaki iadeler).
- Bütünlük: dosya iadeden önce / sonra bayt bayt aynı (özet karşılaştırması kalıcı testte).
- Hız: arama listesi carinin arşiv faturalarından en çok 2.000'i (canlı arama ile aynı sınır), istek başına bir açılış; 100 bin veride ölçülür (5. adım).

## (iii) İade yolunun bugünkü akışı ve arşiv faturasının girişi

Bugün: `documentInput` → `invoiceRow(originalId)` (yalnız canlı dosya; yoksa 404 'Fatura bulunamadı.') → `linesInput` (asıl kalemler + `returnedQty`) → `writeIssued`: belge
(`original_id`), kalemler (`origin_line_id`), cari satırı, stok girişi, defter (genel defter fatura kuralı: satıştan iade 610 / 191 ↔ 120; alıştan iade 320 ↔ 153 / 391), KDV dönemi
= iade ayı, `retarget` (asıl faturanın kartı / kapsayan kartlar — `coverState`). Tek borç sırası iadeyi `original_id` üzerinden asıl faturaya bağlar (`ret:` bağı, sıra 4, kilit duyarlı).

Devirden ÖNCE yazılmış K sonrası iadeyi devir şöyle yeni yıla taşır (plan-reader `linksAfter`, apply.mjs 9 / 9b): asıl fatura K'de açıksa `original_id` = devir kalemi
(`devir-<yıl>-kalem-inv:<fatura>`), kapanmışsa `''` + arşiv başvurusu (`archive_refs`: src_table 'invoices', field 'original_id', yıl, belge no, tarih, archive_id = asıl fatura).
Bu biçim bugün devirli = devirsiz veriyor (DALGA 2 B3: devirden önceki üç iade varyasyonu eşit).

TASARIM (b) — devirden SONRA yazılan iade AYNI biçimde yazılır (ikinci kural yok):
1. Arama (`/invoices/returnable`): canlı sonuçlardan sonra, carinin arşiv faturaları ayrı grup ('<yıl> (Devredilmiş Yıl)'); kimlik `arsiv:<yıl>:<fatura>` (salt okunur başvuru).
2. Ayrıntı (`GET /invoices/arsiv:<yıl>:<fatura>`): arşivdeki fatura + kalemler + iade edilebilir miktar (salt okunur; düzenleme / iptal / gönderme yok).
3. Kayıt: `documentInput` `arsiv:` kimliğini arşivden okur (`original` nesnesi aynı biçim, `archived` alanıyla); kalemler ve miktar denetimi aynı kural; iade tarihi ≤ K → kilit reddi
   (devirsizdeki cümle — `period.assertOpen`); kalanı aşan iade → aynı 'en çok … iade edilebilir' reddi (arşiv + yeni yıl iadeleri birlikte).
4. Yazım: `original_id` = devir kalemi (varsa) ya da `''`; `archive_refs` satırı (devrin çalışma kimliğiyle, devrin kendi biçiminde — Devri Yenile / Geri Al aynı satırları tanır);
   `coverState` / `retarget` arşiv faturasında ÇALIŞMAZ (fatura yeni yılda yok; kartı devirli dosyada K'de donmuş — S-KS35-2 = A devirsiz kilitli eşte de kartı küçültmez);
   `lockAwareReturn: true` (iade K kilidi varken yazıldı). Defter / KDV / stok: normal fatura kuralı (iade ayı, yeni yıl) — DEĞİŞMEZ.
5. Gösterim: belge ayrıntısında 'Asıl Fatura' = arşivdeki numara ve tarih (başvurudan); asıl fatura bağlantısı arşiv görünümüne değil, salt okunur bilgi.
6. e-Belge: asıl belge başvurusu (BillingReference) arşivdeki numara / tarihten — iade e-Belge yolu `doc.original.number` / tarih okur; arşiv `original` nesnesi bunları taşır.
7. Düzenle: iadenin asıl faturası başvurudan yeniden kurulur (asıl fatura değişmez kuralı AYNEN).

Tek borç sırası: `original_id` devir kalemiyse bağ (sıra 4) kaleme gider (kalem kuyrukta `inv:<kalem>` anahtarlı — withDevir (3)); `''` ise bağsız (devirsizde K'de kapanmış faturanın
iadesi de bağsız dağılır: hedefin açığı 0). Taksitli fatura (kart devirde ayrı kart): devirsizde bağın hedefi kartça tutulduğu için iade bağsız dağılır (en eski açık taksit), devirlide
de bağsız — aynı sonuç beklenir (ölçülecek).

TASARIM (a) — devir fatura kaleminin Kalan'ı tek borç sırasının FATURA DURUMU geçişinden ('side' — devirsiz faturanın açığını veren geçiş) okunur: kuyruk sonucuna devir kalemleri için
sayılmayan (enumerable olmayan) bir harita eklenir (lib/obligation-queue.mjs, yalnız devir kalemi anahtarları); routes/invoices.mjs `allEntryStates()` haritasına aynı biçimde sayılmayan
`devirSide` bağlanır (öbür okuyucular `get` ile okur, değişmez); `open-items.mjs` önce onu okur. İkinci formül yok.

TASARIM (c) — devir planının açık iade kalemi açıklaması belge numarası + türüyle: 'Devir: <no> Alıştan İade (<gün>)' (plan.mjs itemText; yalnız açıklama — tutar, rol, vade aynı);
`open-items.mjs` bu kalemi (kalem-line, iade açıklamalı) 'Alacak (Alıştan İade)' satırı olarak verir, Kalan fatura durumu geçişinden. Satıştan iade (net satıra giren alacak) için ayrı
kalem plan satırı = yeni cari satırı demek (apply.mjs yazar; net satır değişir) → bu turda KODLANMAZ, 'BAŞ MİMAR KARARI GEREKİYOR' (rapor).

## (iv) NASIL BOZULUR

1. Sıra: iade → tahsilat / tahsilat → iade (yeni yılda). 2. Cari sil + aynı adla yeniden aç (arşiv faturası eski carinin kimliğinde; yeni cari aramada görünmez). 3. Aynı faturaya
iki iade (arşivde bir + yeni yılda bir; yeni yılda iki). 4. Kalanı aşan iade. 5. Kısmi iade. 6. Taksitli fatura (kart devirde). 7. Mevcut Borç kartlı fatura. 8. İade günü K'den
önce (kilit reddi) / tam K / K+1. 9. Gece yarısı İstanbul ↔ UTC (iki TZ). 10. İki şirket (002'nin arşivi 001'in faturasını vermez). 11. Devri Geri Al'dan sonra (iade yeni yılla gider),
Devri Yenile'den sonra (başvuru korunur — kod KTA-2'nin; birleşik sınamada). 12. v2.5.1 verisi (fatura 2.5.1'de). 13. İki devir seçeneği (borç-alacak / sadece-bakiye). 14. e-Fatura /
e-Arşiv / kâğıt. 15. Arşiv dosyası yok / bozuk (açık Türkçe ileti). 16. Arşiv iadeden sonra değişmemeli (özet). 17. Satıştan / alıştan (yön).

## (v) DERS 59 — her kalıcı kabul testinde 'hangi yanlış kod bu testi geçerdi?' testin başında yorum + raporda tablo.
