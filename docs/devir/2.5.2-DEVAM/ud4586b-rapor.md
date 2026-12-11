# UD #4586 düzeltme turu — DEVAM (ajan ud4586b; 11.12.2026) — rapor taslağı

SÜREN KOŞU: İş 2 kalanı (yeni kod UTC) — ölçüm kilidini bekliyor (ana oturumun 1 milyon satır devir ölçümü); sonra İş 3 ve İş 4 (mutasyon).

## ANA YANIT (commit ddd2cab8c kod + test, 76543aef6 kanıt; yedek dalı claude/ajan-252-ud4586b)

Değişen dosyalar (t252-ud4586-taban'a göre, program): `server/routes/invoices.mjs` (önceki ajanın taslağı 313dd8902 — AYNEN korundu; taslak → son farkı YOK),
`server/lib/obligation-queue.mjs` (YALNIZ sıra 4 uzantısı: `ownReturnLinks` + `invoiceLinks` içinde tek çağrı satırı). Yeni test: `test/ud4586b-iade-kart-252.test.mjs`.

Tek borç sırasındaki değişiklik (bir paragraf): `queueOnce` → `invoiceLinks(4)` (iadenin asıl faturaya mahsubu, kart tahsilatlarından SONRA, bağsız dağılımdan ÖNCE). İade bağı
faturanın kalemini (taksitli faturada peşin kısmı) bugünkü gibi kapattıktan sonra, YALNIZ kuralına giren iadede (bağın mevcut kilit dalı: `lock && target.date <= lock` + işaretli
iade — `returnBondGate` işaret 1 → `writeLock` yok; ikinci kopya yazılmadı) iadenin kalan parası faturanın KENDİ kartının (`kind === "own"`, aynı fatura) açık taksitlerini S2 sırasıyla
(vade ↑ — en eski taksit) kapatır ("linked"). Her taksit AYRI kilit duyarlı bağdır (1c'deki kart tahsilatı taksit bağının düzeni): ilk geçişte kartın bütün taksitleri ölçüme yazılır,
sınırlı geçişte bağ `linkCap` (taksitin kilit anındaki açığı) kadar alır — kilit anında bağsız tahsilatın kapattığı taksit yerinde kalır; sınırla kesilen pay `lockFreed` ile bağsız
dağılır. Artan bağsız (K1). Kapsayan Mevcut Borç kartına / carinin başka kartına uzanmaz; işaretsiz, kilitsiz yazılmış, kilidi kalkmış iadede ve alış iadesinde çalışmaz.

Hedef formülü (kartın Toplam'ı — routes ownTarget): taslakla AYNI (`max(0, açık + kapatılan + iadeden gelen fazla − fazla)`; ayrıntı ud4586-tasarim.md). Tohum 4 / 5 / 6 / 7'nin kart Toplam'ı:
572,51 / 1.888,39 / 8.297 / 6.979,49 — taslakla aynı (önceki ajanın İş 0 (b) bileşen tablosu; formül değişmedi, yeniden gösterilmedi).

### Değişen gözlenebilir davranış (önce = taban t252-ud4586-taban → sonra; UTC ve İstanbul aynı)
Kart Toplam / Ödenen / Kalan · F açığı · eski borç D açığı · bakiye · gecikmiş (taban sayıları kendi testimin taban koşusundan — ud4586b-cekirdek-taban-UTC.log).

| Kurgu | Taban | Yeni | Beklenen |
|---|---|---|---|
| B (açık 600, iade 900) | 600/600/0 · 0 · – · −300 · 0 | 900/900/0 · 0 · – · −300 · 0 | aynı |
| B2 (+ D 1.000) | 600/300/300 · 300 · 400 · 700 · 400 | 900/900/0 · 0 · 700 · 700 · 700 | aynı |
| B3 (+ D 200) | 600/600/0 · 0 · 0 · −100 · 0 | 900/900/0 · 0 · 0 · −100 · 0 | aynı |
| K2 (iade 300, + D 1.000) | 900/300/600 · 600 · 700 · 1.300 · 700 | 900/600/300 (01.04 açık) · 300 · 1.000 · 1.300 · 1.000 | aynı |
| Alacak Yaşlandırma (K2) | Vadesi Gelmemiş 600 · 61–90 Gün 700 | Vadesi Gelmemiş 300 · 61–90 Gün 1.000 · Toplam 1.300 | — |
| tür b (F 4 × 300, açık 900, iade 1.200, D 500) | 900/700/200 · 200 · 0 · 200 · 0 | 1.200/1.200/0 · 0 · 200 · 200 · 200 | aynı (elle) |
| önceden ödenmiş kart (+ bağsız 600, G 400) | 600/600/0 · 0 · G 0 · −500 · 0 | 900/900/0 · 0 · G 0 · −500 · 0 | aynı (elle) |
| (o) kilit anında bağsızla kapanmış taksit (G 300) | 900/300/600 · 600 · G 0 · 600 · 0 | 900/600/300 · 300 · G 300 · 600 · 300 | aynı (elle) |
Yan etki (gösterim): kuralına giren iadenin taksiti kapatışı önceden bağsız ("Otomatik") kapanıştı; şimdi bağlı — faturanın Kapatanlar listesinde iade satırının rozeti, kuyruğun iç alanı
`byAccount` / kart satırının `accountPaid`'i (iade artık "kart seçilmeden alınan tahsilat" payında sayılmaz). Taksit satırının Ödenen / İade gösterimi ve bütün tutarlar aynı.

### Çekirdek testler (iki TZ YEŞİL; tabanda beklenen nedenle KIRMIZI)
`node tools/kanit.mjs kos` — yeni UTC 13 / 13 GEÇTİ, Europe/Istanbul 13 / 13 GEÇTİ; taban (ayrı kopya /root/destek-ortam/ud4586b/eski-taban, yalnız yeni test dosyası) UTC 6 / 13 — 7 kırmızı:
(a) B2 kart 600 / F 300 / D 400 / gecikmiş 400; (b) B kart 600; (c) tür b kart 900 / F 200 / D 0; (e) kart 600; (l) K2 F 600 / D 700 / gecikmiş 700 (01.03 ve 01.04 açık);
(m) B3 kart 600; (o) iade bağsız dağılıp G'yi kapatıyor (F 600, G 0, gecikmiş 0) — hepsi beklenen neden (kart küçülüyor ya da iade kendi kartına bağlanmıyor). Tabanda YEŞİL: (n) d79 ve
(g1)–(g5) (değişmeyenler) — beklendiği gibi. (o) tabanda "yalnız uzantının beklenen nedeniyle kırmızı".
Kanıt: docs/kanit/2026-12-11/ud4586b-cekirdek-UTC.*, -EuropeIstanbul.*, -taban-UTC.*.

## İŞ 5 — HIZ (akıl yürütmeyle; ölçüm yok — ana oturumda)
- Sıra (obligation-queue): ek iş YALNIZ kuralına giren iade bağında (sıra 4, `lock && target.date <= lock && writeLock yok`): faturanın kendi kartının taksitleri bir kez sıralanır (taksit sayısı n,
  O(n log n)) ve bir döngüyle kapatılır; ilk geçişte taksit başına bir kilit bağı kaydı (n kayıt), sınırlı geçişte taksit başına `linkCap` (sabit iş). Veri tabanı okuması YOK (kart ve taksitler
  kuyruğun girdisinde zaten var). Kuralına girmeyen her bağda tek koşul denetimi. Kilitsiz şirkette ve işaretsiz iadede ek iş sıfır.
- Yol (routes/invoices.mjs — taslak 313dd8902, değişmedi): `lockKeptOf` kuralına giren her iade için bir `settledFor` (iadenin kendi durumu) + bir SQL okur; yalnız iadesi kuralına giren
  faturanın kart güncellemesinde (iade kaydı / Düzenle / İptal / kart tahsilatı) ve açılış onarımında geri ödemeli + kuralına giren aday için (toplu durum yerine cari başına yol). Bu
  adaylar sayıca küçük (kilitten sonra kilitli döneme düşen taksitli faturaya geri ödemeli iade); toplu açılış yolu diğer adaylarda değişmedi.
- Beklenen etki: kuralına giren iadesi olmayan veride ölçülebilir fark yok; olanda cari başına küçük sabit artış. Ölçülmesi önerilen (ana oturum, ders 53): iade kaydı (B2 kurgusu) ve
  açılış onarımı (geri ödemeli kuralına giren iade içeren büyük veri) önce / sonra.
