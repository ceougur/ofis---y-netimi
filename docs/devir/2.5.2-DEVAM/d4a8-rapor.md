# D4a TUR 8 — RAPOR (TASLAK — adım adım yazılıyor)

Taban `t252-d4a8-taban` = 5eb8ca81b. Yedek dalı `claude/ajan-252-d4a8`. İş 0 (yeniden üretim, nasıl bozulur, kısa tasarım): `d4a8-tasarim.md`.

SÜREN KOŞU: `kuyruk1.sh kdv` + `kuyruk1.sh komsu` (başlangıç 04.12 02:09 UTC; ölçüm kilidini bekliyor; kanıt `docs/kanit/2026-12-04/d4a8-is2/`).

## 1. Değişen gözlenebilir davranış (önce → sonra)

- Devir › Ön İzleme: K (31.12.2026) ve öncesinde dönemi kapanmış, KDV mahsubu yapılmamış ay varsa ön denetim artık DURDURUR (önce: yalnız Aralık için UYARIR "Önce Aralık Mahsubunu Yapın",
  devir yapılabiliyordu ve devirli Ocak KDV Özeti "Ödenecek KDV 80,00" çıkıyordu — devirsiz dosyada "Önceki Dönemden Devreden KDV 400,00 / Sonraki Döneme Devreden KDV 320,00").
  Kuru koşu ve takaslı devir aynı nedenle 409. Mahsuptan sonra devir sürer, devirli = devirsiz (400,00 / 320,00).
- POS (İş 1): DEĞİŞMEDİ — 'Bankaya Geçmemiş POS Tahsilatı Var' durması AYNEN (BAŞ MİMAR KARARI GEREKİYOR, §BAŞ MİMAR).

## BAŞ MİMAR KARARI GEREKİYOR

### BM-D4A8-1 — POS açılışı (İş 1) dosya sınırı içinde yapılamıyor
NEDEN: devirli dosyada ≤K POS satışının kaynak cari olayı (fin_events) budanır. Programın her şirket açılışında koşan açılış onarımı (`server/app.mjs:614` → `server/lib/bank/repair.mjs`
`repairBank`, adım "c + d) kaynak satırı silinmiş POS satışları", satır ~163: `SELECT … FROM pos_sales WHERE kind = 'sale' AND status = 'active'` + `eventRows(...)` boşsa) bu satışı
"kaynağı silinmiş" sayar: bütün kalemleri bekliyorsa satışı 'void' yapar. Sınır içindeki kod (komisyon sorgusunun devir tabanı + K+1 108.NN açılışı + durmanın kaldırılması) yazıldığında
ön izleme / kuru koşu / takas 'done' oldu, ama programın yeniden başlatılmasından sonra 30.12 satışı 'void': Banka › POS bekleyen 0, Ocak aktarımı 0 kalem, 108 = 780 kalıcı, Mutabakat
kırmızı `pos:terminal:108.01` fark 780 (kanıt `docs/kanit/2026-12-04/d4a8-is1-oneri/yeni-pos-temel-UTC-repair-oncesi.txt`). Denetim izinde 'bank.pos.voided' YOK (onarımın doğrudan
UPDATE'i) — kullanıcı nedenini göremez.
İKİNCİ AÇIK (aynı kök): `server/lib/bank/pos.mjs` `origins()` (~640) ve `originOf` (~687, ~549) `JOIN fin_events e ON e.id = s.event_id` — budanmış ≤K satış yeni yılda POS İadesi formunun
"Asıl POS İşlemi" listesinde GÖRÜNMEZ (K'de satılıp Ocak'ta iade alt durumu; yalnız satış kimliğiyle yapılan iade çalışır).
EN KÜÇÜK ÖNERİ: (1) `repair.mjs` (c + d) sorgusuna devir tabanı koşulu — tek satır + içe aktarma (`docs/kanit/2026-12-04/d4a8-is1-oneri/repair-oneri.patch`); devirsiz dosyada taban NULL,
sonuç aynen. (2) pos.mjs'in iki sorgusu `LEFT JOIN` + devir tabanı (≤K satışta olay yoksa da listele) — iade akışının carisi ≤K olayda tutulduğundan ayrıca KULLANICIYA SORULMALI (aşağıda).
(3) Bu ikisi kabul edilince `pos-acilis.patch` aynen uygulanır. Kod bu turda GERİ ALINDI; öneri yaması ve deney çıktıları `docs/kanit/2026-12-04/d4a8-is1-oneri/`.
