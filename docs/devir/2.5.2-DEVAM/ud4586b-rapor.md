# UD #4586 düzeltme turu — DEVAM (ajan ud4586b; 11.12.2026) — rapor taslağı

SÜREN KOŞU: yok (bütün koşular bitti).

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

## İŞ 2 KALAN — sonuç (yeni UTC 29 / 29, Europe/Istanbul 29 / 29; taban UTC 11 / 29 — 18 kırmızı)
Kanıt: docs/kanit/2026-12-11/ud4586b-tam-{UTC,EuropeIstanbul,taban-UTC}.{json,log} (bütün dosya: çekirdek 13 + kalan 16). Taban = /root/destek-ortam/ud4586b/eski-taban
(t252-ud4586-taban, ayrı worktree; yalnız yeni test dosyası kopyalandı — düzeltme testin içinde değil, ders 51 gereği yeni test).

| Test | Yeni (beklenen = elle) | Taban (kırmızıysa neden) |
|---|---|---|
| (d1) B2 + nakit geri ödeme 200 | 900/900/0 · F 0 · D 900 · bakiye 900 · gecikmiş 900 | KIRMIZI: kart 800/300/500 (hayalet açık 500), D 400, gecikmiş 400 |
| (d2) B2 + geri ödeme 500 | 900/700/200 (01.04 açık 200) · F 200 · D 1.000 · 1.200 · 1.000 | KIRMIZI: kart 900/300/600, F 600, D 600, gecikmiş 600 (iade bağsız eski borca) |
| (f1) A (kart ödenmiş, iade 300) | 900/900/0 · F 0 · −300 · 0 | yeşil (değişmez) |
| (f2) K (iade 300, başka borç yok) | 900/600/300 · F 300 · 300 · 0 | yeşil (değişmez) |
| (h1) B2 Düzenle 3 → 2 | 900/900/0 · F 0 · D 1.000 · 1.000 · 1.000; işaret yerinde | KIRMIZI: kart 900/300/600, F 600, D 400, gecikmiş 400 |
| (h2) K2 Düzenle 1 → 3 | B2 (900/900/0 · 0 · 700 · 700 · 700) | KIRMIZI: 600/300/300, F 300, D 400, gecikmiş 400 |
| (h3) B2 İptal | 900/300/600 · F 600 · D 1.000 · 1.600 · 1.000 | yeşil (değişmez) |
| (h4) Sil (iptal + yeniden yaz) | B2 | KIRMIZI: taban B2 sayıları |
| (i) açılış onarımı B2 / d2 (kapat → aynı klasörle aç) | önce = sonra = beklenen | KIRMIZI (açılıştan önce zaten taban sayıları; onarımda değişiklik yok) |
| (p1) K + 12.01 kart tahsilatı iadeden ÖNCE | 900/900/0 · F 0 · bakiye 0 | yeşil |
| (p2) K + 12.01 kart tahsilatı iadeden SONRA | aynı (yazılış sırası sonucu değiştirmez) | yeşil |
| (p3) B + 12.01 kart tahsilatı iadeden ÖNCE | 900/900/0 · F 0 · −600 | KIRMIZI: kart 600/600/0 (küçülür) |
| (p4) B + iadeden SONRA 12.01 kart tahsilatı (kart kapalı) | program KABUL ediyor (200; tabanda da); 900/900/0 · F 0 · −600 (fazla avans) | KIRMIZI: kart 600/600/0 |
| (k) 2.5.1'in gerçek koduyla kurulmuş B2 verisi (iadesiz) → 2.5.2'de iade | işaretli; B2 sayıları | KIRMIZI: taban B2 sayıları (600/300/300 · F 300 · D 400) |
| (j) devirli = devirsiz — B (başka borç yok) | iki dosya 900/900/0 · −300 · 0 | KIRMIZI: devirsiz 600/600/0, devirli 900/900/0 (tabanda devirli ≠ devirsiz) |
Not (p4): kapanmış karta kart tahsilatının kabul edilmesi bu turun konusu değil (tabanda da kabul); para tutarlı (Ödenen + Kalan = Toplam, fazla carinin avansı). (g3) / (g4) kart taksit günü farkı: ANA YANIT bölümündeki not.
(k) 2.5.1'in yazdığı kilitli iade (işaretsiz) — (g5) — değişmez (çekirdekte; tabanda da yeşil).

### BULGU — devirli dosyada aynı kök (yeni kodda DÜZELMEDİ; bu turun dosya sınırı dışında) → BAŞ MİMAR KARARI GEREKİYOR
Yoklama (ayrı betik, test dosyasında değil — kırmızı test CI'yi kırar): docs/kanit/2026-12-11/ud4586b-devirli-yoklama.mjs.txt + -yeni-UTC.log / -taban-UTC.log. Kurgu: 2026'da D 1.000 (01.11) +
F 900 (01.12, 3 taksit Şubat'tan) + kart tahsilatı 300; programın takaslı devri (kesim 31.12); devirsiz dosyada Dönem Kilidi 31.12; iki dosyada iade 10.01.
| Kurgu | Devirsiz (yeni) | Devirli (yeni = taban) | Devirsiz (taban) |
|---|---|---|---|
| B2 (iade 900) | 900/900/0 · bakiye 700 · gecikmiş 700 | 900/300/600 (01.03, 01.04 açık) · 700 · gecikmiş 100 | 600/300/300 · 700 · 400 |
| K2 (iade 300) | 900/600/300 · 1.300 · 1.000 | 900/300/600 · 1.300 · 700 | 900/300/600 · 1.300 · 700 |
Neden (gözlem, kod okunarak): devirlide asıl taksitli fatura arşivde; iadenin bağı '' + arşiv başvurusu ("taksitli faturada kalemsiz — kart taşır", KTA-IADE b). Sırada bağ olmadığından
uzantı çalışmıyor; iade bağsız dağılıp en eski borcu (D'nin devir kalemi) kapatıyor, faturanın kartında hayalet açık taksit kalıyor. Bakiye doğru; gecikmiş eksik, açık taksit fazla. Tabanda da
devirli aynı (yeni kod devirli yolu değiştirmedi); ama tabanda K2'de devirli = devirsiz (ikisi de yanlış) iken yenide devirsiz düzeldi, devirli kaldı — devirli ↔ devirsiz karşılaştıran kâhin /
mutabakat senaryoları (iade + daha eski açık borç) artık AYRIŞIR. Başka borç yoksa (B) yenide devirli = devirsiz (test (j); tabanda ayrışıyordu).
Beklenen sayı kullanıcı kararından belli (S-DKD2-3 = A "devirli = devirsiz K kilitli eş", S-UD4586-1 = A) — yeni para kuralı değil; ama düzeltme devir yolunda (arşivdeki taksitli faturaya iade
bağı / sırada arşiv başvurusundan kartı bulma) — bu turda YASAK dosya. Seçenekler: A) aynı turun ardından küçük devir turu (sırada `original_id ''` + arşiv başvurusu olan işaretli iade için
kartın `invoiceId`'si üzerinden aynı uzantı; tahmini 2–3 saat + dar kontrol); B) BİLİNEN SINIR, 2.5.3 (devirli dosyada eski açık borcu olan müşteride devirden sonra geçen yılın taksitli
faturasına iade); C) uç durum. ÖNERİ: A (UD #4586 kullanıcıca 'devirli her dosyada açılabilir' diye düzeltmeye alındı; devirli dosyada aynı hata kalırsa düzeltmenin yarısı yapılmış olur).
Not: S-BITIS-1 = A'ya göre para sayısı yanlışı → kod turu açılabilir; kararı ana oturum / kullanıcı verir.

## İŞ 3 — mevcut etkilenen testler (UTC)
Tarama (komutlar görev metnindeki git grep'ler; çıktı):
| Liste | Dosyalar |
|---|---|
| L1 lockAwareReturn / lockKept / S-KS35-2 / S-K4B3-2 | devir-ktaiade-b-iade, kilit-mutasyon-251 (araç), kilit4b3-iade-kart-252, kilit4b4-iade-kart-252, kta2-d81-iade-bag-252, t3hiz-esdegerlik-250, (yeni dosya) |
| L2 ownCutItems / coverCuts / ownTarget | b2-249/ek-hazirla, fixtures/tyk-kilit-tohum6-250.json, iade-kesinti-tarama-249, r2-249/* (araç), t3hiz-esdegerlik-250, (yeni) |
| L3 repairOwnCards | acilis-onarimi-hiz-250, acilis-onarimi-savunma-250, donmus-defter-* (ölçüm aracı), guvenilirlik/onarim-* (araç), (yeni) |
| L4 obligation-queue/buildObligations ∩ sale_return | server: account-lines, bank/doubtful, cover-scope, devir/open-items, devir/plan, obligation-input, obligation-queue, routes/accounts, routes/invoices; test: fixtures/kilit-siniflar (→ kilit-s-kd3-1-251, kilit-s-t4-1-251, kilit2-bag-izi-251, kilit2-devir-sonradan-kilit-251, kilit2-s-sur-1-251, kilit2-s-t4-1-k-251), kilit2-pos-olcum (araç), kta2-d81, obligation-input-250 |
Koşulan (15 test dosyası, tek koşu): devir-ktaiade-b-iade, kilit4b3, kilit4b4, kta2-d81, t3hiz-esdegerlik-250, iade-kesinti-tarama-249, acilis-onarimi-hiz-250, acilis-onarimi-savunma-250,
obligation-input-250, kilit-s-kd3-1-251, kilit-s-t4-1-251, kilit2-bag-izi-251, kilit2-devir-sonradan-kilit-251, kilit2-s-sur-1-251, kilit2-s-t4-1-k-251 → GEÇTİ 113 / 113 (0 atlanan).
Kaynak tarayıcılar (ders 58): lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci → GEÇTİ 73 / 73.
Kanıt: docs/kanit/2026-12-11/ud4586b-is3-{komsu,tarayici}-UTC.*. Koşulmayan (araç / ölçüm / tohum / e2e): kilit-mutasyon-251, r2-249/*, b2-249/*, donmus-defter-*, guvenilirlik/*, kilit2-pos-olcum, mutabakat / güvenilirlik / bağımsız — ana oturum / CI.

## İŞ 4 — mutasyon (UTC; ayrı kopya /root/destek-ortam/ud4586b/mut; önce yeni test dosyası, yaşarsa İş 3'ün kilit iade dosyaları)
| Mutant | Sonuç | Öldüren |
|---|---|---|
| m1 artan yeniden düşülür (ownTarget) | ÖLDÜ | (a)(b)(c)(e)(m)(d1)(h2)(h4)(i)(p3)(p4)(k)(j) |
| m2 kural işaretsiz / kilitsiz iadeye (yol + sıra) | ÖLDÜ | (g2) |
| m3 artan faturada kalır (borca dağılmaz) | ÖLDÜ | (a)(c)(e)(m)(n)(d1)(h2)(h4)(i)(p1–p4)(k) |
| m4 geri ödeme artandan düşülmez (lockKeptOf) | YAŞADI | — |
| m5 açılış onarımı işaretli iadeyi bilmez | YAŞADI | — |
| m6 kilit kalkınca / geri alınınca kural sürer | ÖLDÜ | (g3)(g4) |
| m7 uzantı bağ sınırını yok sayar | ÖLDÜ | (e)(o) |
| m8 uzantı başka karta / kapsayan karta | ÖLDÜ | (n) |
| m9 taksitler en yeniden kapanır | ÖLDÜ | (l)(o)(d2)(f2)(i d2) |
| m10 uzantı kurala girmeyen iadeye (koşul yok) | YAŞADI | — |
| m11 uzantı yok | ÖLDÜ | (a)(c)(l)(o)(d1)(d2)(h1)… |
Yaşayanların gerekçesi:
- m10 — EŞDEĞER: kural dışı iadede (işaretsiz, kilitsiz yazılmış, kilidi kalkmış / geri alınmış, asıl fatura kilitten sonra, alış iadesi) yol kartı iade kadar küçültür (lockKeptReturns boş);
  faturanın kalemi (satır − kart) iadeyi alır, kartta iadeye kalan açık taksit olmaz — uzantı çalışsa da kapatacak bir şey bulmaz. Sıradaki koşul yol ile sıra ayrışırsa (gelecekte) savunmadır.
- m5 — bu turun verisinde EŞDEĞER: onarım yalnız kartın kalanı hedeften büyükse keser; uzantıdan sonra kartın kalanı faturanın açığına eşit (d2: kalan 200 = açık 200), hedef işaretli iadeyle
  ya da onsuz kalandan küçük değil → onarım işlemsiz. Onarımdaki `kept` dalı taslaktan (313dd8902) geldi, bu turda değişmedi; ayrıştığı tek yol kartın kalanının açıktan büyük olduğu bozuk
  veri (onarımın asıl işi) — o kurgu yazılmadı: DOĞRULANMADI / SONRAKİ SÜRÜME.
- m4 — gözlenmedi (tam eşdeğer DEĞİL): artan payı `min(faturanın fazlası, iadenin artanı)` ile sınırlı; faturanın fazlası yalnız kuralına giren iadelerden geliyorsa toplam artana eşit,
  geri ödemeyi artana katmak sonucu değiştirmez (d1: 100 = 100). Ayrışma koşulu: faturada iadeden GELMEYEN bir fazla + geri ödemeli kuralına giren iade birlikte. Bu kurgu yazılmadı → DOĞRULANMADI,
  eksik test SONRAKİ SÜRÜME (2.5.3).
Kanıt: docs/kanit/2026-12-11/ud4586b-mutasyon-{sonuc.txt,mutant.py.txt,kos.sh.txt,yasayanlar.txt}.

## Ders 59 — hangi yanlış kod bu testleri geçerdi? (kalan testler; çekirdeğinki test dosyasının başında)
| Test | Ayırt ettiği yanlış yol |
|---|---|
| (d1) / (d2) | geri ödemeyi faturaya düşen paraya katan (d2: kart 900/900/0, D 700 olurdu) ya da geri ödemeden önce kartı kapatan; geri ödemeyi artandan düşmeyen (m4) — ayırt EDİLMEDİ (yukarıda) |
| (f1) / (f2) | kilit anındaki açığı aşan bağ (A'da iade ödenmiş kartı yeniden kapatırdı); K'de uzantının sırası (01.03 kapanır, 01.04 açık) |
| (h1) | Düzenle'de işareti düşüren (kart 600'e iner — tabanın davranışı) |
| (h2) | Düzenle'de eski tutarla kalan kart (K2 → B2 geçişi) |
| (h3) | iptalde kesimi geri yüklemeyen (kart 600 kalırdı) |
| (h4) | iptal edilmiş iadenin bağını sayan / yeniden yazılanı işaretlemeyen |
| (i) | açılışta kartı yeniden kesen (B2'de 600) — m5 bu verilerde ayırt EDİLMEDİ (yukarıda) |
| (p1)–(p4) | yazılış sırasına bağlı sonuç; kart tahsilatı varken kartı küçülten (p3: 600) |
| (k) | 2.5.2'de 2.5.1 verisine yazılan iadeyi işaretlemeyen |
| (j) | yalnız bir dosyada kartı küçülten (taban: devirsiz 600, devirli 900) |

## Etkilenebilecek kâhin / mutabakat senaryo türleri
- kilit + satış iadesi (kilitten sonra yazılmış, işaretli) + taksitli faturanın KENDİ kartı: kartın Toplam'ı (değişmedi — taslak), açık taksitler, faturanın açığı, carinin gecikmiş borcu,
  Alacak Yaşlandırma dilimleri (K2: Vadesi Gelmemiş 600 → 300, 61–90 Gün 700 → 1.000) — özellikle müşterinin daha eski açık borcu ya da geri ödemesi varsa.
- Kapanış KİPİ: iadenin taksiti kapatışı "linked" (önceden bağsız / "auto") → Kapatanlar rozeti ve kart satırının `accountPaid`'i (bağsız tahsilat payı) değişir; tutarlar aynı. Kapatan kipini
  karşılaştıran kâhin / sürücü adımları ayrışabilir.
- Kapsayan Mevcut Borç kartı (S-KLDK-2): DEĞİŞMEZ ((n) d79).
- Devir: devirsiz düzeldi, devirli değişmedi → devirli ↔ devirsiz karşılaştırması iade + eski borç kurgusunda AYRIŞIR (BULGU); başka borç yoksa artık eşit.
- Bakiye, Ana Defter, KDV, kasa: değişmez (yalnız kapama sırası).

## KULLANICIYA SORULMALI
- Yok (para kuralı ayrışması bulunmadı; beklenen sayıların hepsi S-UD4586-1 = A / S-KS35-2 = A / S-T4-1 = A / S-KLDK-2 = A'dan).

## BAŞ MİMAR KARARI GEREKİYOR
1. Devirli dosyada aynı kök (yukarıdaki BULGU; öneri A — devir yolunda küçük tur). Para kuralı açık (S-DKD2-3 = A); karar kapsam / tur kararıdır.
2. Kapanış kipi "linked" (gösterim): faturanın Kapatanlar listesinde iade satırının rozeti ve kart satırının bağsız tahsilat payı değişti. Öneri: kabul (iade asıl faturaya bağlı belgedir; "linked"
   doğru kip). Ekran yürüyüşünde rozet okunmalı.

## SONRAKİ SÜRÜME (2.5.3)
- m4'ün ayrışma kurgusu (faturada iadeden gelmeyen fazla + geri ödemeli kuralına giren iade) için test; m5 için bozuk kartlı açılış onarımı kurgusu.
- Kapanmış taksit kartına kart tahsilatının kabul edilmesi ((p4); tabanda da) — ayrı ürün sorusu, bu turun konusu değil.
- (g3) / (g4) kural düştükten sonra kartın kalan taksit GÜNÜ geçmişe bağlı (tabanda 01.04, yenide 01.03; ikisi de ödenmiş) — para farkı yok.
- Bankadan / POS ile geri ödemeli iade ((d) yalnız nakitle denendi).

## DOĞRULANMADI
- m4 / m5'in ayrıştığı kurgular (yukarıda). Kilit kaldırıldıktan sonra kart yeniden hesaplanMAdan (tetik olmadan) okunan kartın durumu (yalnız (g3) / (g4)'te bir kart tahsilatı düzenlemesiyle).
- Devirli dosyada geri ödemeli / Düzenle / İptal yolları (devirli yalnız B, B2, K2 iade kaydıyla).

## DENENMEYEN
- Ana oturum / CI'nin işleri (görev metni gereği): tam npm test, e2e, geniş komşu taraması, mevcut testlerin ikinci TZ'si, mutabakat / güvenilirlik tohumları, kâhin / sürücü karşılaştırması,
  gerçek veri, hız ölçümü, ekran yürüyüşü.
- Banka / POS geri ödemeli iade; alış iadesi (kural dışı — m10 gerekçesi akıl yürütmeyle); 2+ iadenin aynı faturada karışık (işaretli + işaretsiz) olduğu kurgu.

## CI listesine eklenecek
- `test/ud4586b-iade-kart-252.test.mjs` (yeni; 29 test, ~20 sn; v2.5.1 etiketi yoksa (g5) / (k) atlanır — CI'de etiket olmalı, yoksa "atlanan" kapıyı kırar: ana oturum ci-kapi-listesi ile denetlesin).

## Kılavuz metni önerisi
- Yok (davranış kullanıcının onayladığı kuralın düzeltilmesi; ekranda yeni ad / düğme yok). İstenirse "Dönem Kilidi'nden sonra yazılan iade" maddesine tek cümle: "Kilitli döneme ait taksitli
  faturaya iade, önce o faturanın açık taksitlerini en eski vadeden kapatır; artan kısım müşterinin en eski açık borcuna düşer."

## Commit listesi (claude/ajan-252-ud4586b)
1de2a9542 İş 0 tasarım · ddd2cab8c İş 1 + İş 2 çekirdek · 76543aef6 Kanıt çekirdek · f95ce6a19 rapor ANA YANIT · 7c02f57c0 rapor İş 5 · 029fedca4 İş 2 kalan (taslak) ·
9cc643c07 İş 2 kalan son (p4, j) · e26d8bc7d Kanıt devirli yoklaması · c93072fa0 Kanıt tam dosya + İş 3 · 4ae1dfbc4 Kanıt mutasyon · (bu rapor commit'i).
Not: tasarım notundaki (ud4586b-tasarim.md) ders 59 plan tablosunun (c) ve (e) tahmini sayıları son testlerden farklı — yetkili sayılar test dosyasında.

## Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç>; git fetch origin claude/ajan-252-ud4586b && git checkout --detach FETCH_HEAD
TMPDIR=<benzersiz> HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos <ad>-UTC -- node --test test/ud4586b-iade-kart-252.test.mjs
TZ=Europe/Istanbul … aynı komut
# eski kod kırmızısı: git worktree add --detach <yol> t252-ud4586-taban; yeni test dosyasını kopyala; aynı komut (beklenen 11 / 29, 18 kırmızı — tablo yukarıda)
# devirli bulgusu: ROOT=<kod kökü> node --test docs/kanit/2026-12-11/ud4586b-devirli-yoklama.mjs.txt (.mjs uzantılı kopyayla)
# mutasyon: python3 -I ud4586b-mutasyon-mutant.py.txt <kopya> <mN> (ayrı kopyada)
git ls-remote origin claude/ajan-252-ud4586b
```
