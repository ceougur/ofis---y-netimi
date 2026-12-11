# UD #4586 düzeltme turu — rapor (ajan ud4586; 11.12.2026)

SÜREN KOŞU: yok (bütün koşular bitti).

## EN BAŞTA — değişen gözlenebilir davranış
- Birleşecek program değişikliği YOK. Program kodu (server/routes/invoices.mjs) yalnız TASLAK commit'te (313dd8902, birleştirilmez); taslağın davranışı aşağıdaki tabloda (B: Taksit Kartı Toplam 600 → 900; B2: Taksit Kartı 600/300/300 → 900/300/600, Açık Faturalar'da F 300 → 600, eski borç 400 → 100, Gecikmiş Borç 400 → 100 — KÖTÜLEŞME, bu yüzden durdum).
- İş 6 (test düzeni): senaryo-d5t3-b5'in (A) bölümü alış / iadeden sonra Aralık 2026 mahsubunu Geri Al + yeniden mahsup ile yeniler — program değişmez; UTC 27 / 27 GEÇTİ ((A), (K1), (C) bölümlerinin hepsi; (K1) ve (C) yeni kodda ilk kez koştu, kırmızı yok).

## ANA YANIT — DURDU: BAŞ MİMAR KARARI GEREKİYOR (İş 1 kodlaması ve İş 2 testleri yazılmadı)

Kısaca: kartın Toplam'ı yalnız `server/routes/invoices.mjs` ile kurala getirilebiliyor (tohum 4 / 5 / 6 / 7'nin dördü de modelin sayısını veriyor),
ama B2'nin açık kalem beklentisi (fatura açığı 0, eski borç 700, gecikmiş 700) YASAK dosyadaki tek borç sırasını
(`server/lib/obligation-queue.mjs`) değiştirmeden SAĞLANAMIYOR — taslak kodla B2 tabandan da kötüleşiyor (gecikmiş 100). Ayrıca aynı kökten,
TABANDA zaten var olan ikinci bir 2.5.1 gerilemesi bulundu (K2: açığın İÇİNDE kalan iade + müşterinin daha eski açık borcu). Görev metni
("Gerekiyorsa DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'") gereği durdum; kod yalnız TASLAK commit'te (birleştirilmez).

### Sayılar (TZ=UTC; 2.5.1 = etiket v2.5.1'in GERÇEK kodu, bootVersion; taban = t252-ud4586-taban ayrı kopyada; taslak = 313dd8902)
Kurgu (ana oturumun betiği + iki ek kurgu): F 01.12.2026 900 = kendi kartı 3 × 300 (01.02 / 01.03 / 01.04.2027); 10.12 kart tahsilatı 300; kilit 31.12; 10.01.2027 F'ye bağlı iade;
bugün 15.01.2027. "Eski borç" = 01.11.2026 tarihli açık hesap satış faturası (vadesi geçmiş). Kart Toplam / Ödenen / Kalan · fatura (F) açığı · eski borç açığı · bakiye · gecikmiş.

| Kurgu | 2.5.1 | Taban | Taslak (routes) | KURAL (S-KS35-2 = A + K1) |
|---|---|---|---|---|
| B (açık 600, iade 900, başka borç yok) | 300/300/0 · 0 · – · −300 · 0 | 600/600/0 · 0 · – · −300 · 0 | **900/900/0 · 0 · – · −300 · 0** | 900/900/0 · 0 · – · −300 · 0 |
| B2 (B + eski borç 1.000) | 300/300/0 · 0 · 700 · 700 · 700 | 600/300/300 · 300 · 400 · 700 · 400 | 900/300/600 · **600** · **100** · 700 · **100** | 900/900/0 · 0 · 700 · 700 · 700 |
| B3 (B + eski borç 200) | 300/300/0 · 0 · 0 · −100 · 0 | 600/600/0 · 0 · 0 · −100 · 0 | 900/900/0 · 0 · 0 · −100 · 0 | 900/900/0 · 0 · 0 · −100 · 0 |
| A (kart tamamen ödenmiş, iade 300) | 900/900/0 · 0 | 900/900/0 · 0 | 900/900/0 · 0 | aynı |
| K (açık 600, iade 300) | 600/300/300 · 300 · – · 300 · 0 | 900/600/300 · 300 · – · 300 · 0 | 900/600/300 · 300 | 900/600/300 · 300 |
| **K2 (K + eski borç 1.000)** — YENİ | 600/300/300 · **300 · 1.000** · 1.300 · **1.000** | 900/300/600 · **600 · 700** · 1.300 · **700** | aynı (taban) | 900/600/300 · 300 · 1.000 · 1.300 · 1.000 |

Kanıt: docs/kanit/2026-12-11/ud4586-ek-taban-ve-251-UTC.out, ud4586-ek-taslak-UTC.out (betik ud4586-surum-karsilastir-ek.mjs.txt).

### Kök neden (kod okuması; YASAK dosya — yalnız okundu)
- Kart / bağ defteri (invoice-settle) ve kartın hedefi (routes/invoices.mjs ownTarget): BM-UD4586-YU'daki gibi — iadenin açığı aşan artanı faturanın
  excess'ine girip hedeften düşülüyordu. Taslak bunu düzeltiyor (lockKept: kuralına giren iadenin kapattığı + artanı hedefte tutulur; artan payı
  faturanın excess'iyle sınırlı).
- Tek borç sırası (lib/obligation-queue.mjs; açık kalemler, fatura açığı, Gecikmiş Borç, kartın Ödenen'i buradan): taksitli faturanın kalemi YALNIZ peşin
  kısmıdır (`item.amount -= consumed` — satır ~736; kart kısmı kartın taksitleridir). İadenin asıl faturaya mahsubu (sıra 4, `invoiceLinks(4)`) yalnız bu
  kalemi kapatabilir; kartın taksitlerine bağ YOK. 2.5.1'de ve tabanda iade kartı KÜÇÜLTTÜĞÜ için faturanın kart dışı kalemi büyüyor ve iade onu
  doğrudan kapatıyordu. Kart küçülmeyince (kural) iadenin tamamı kaleme sığmıyor, "bağsız para gibi" en eski açık borca gidiyor: müşterinin
  faturadan DAHA ESKİ açık borcu varsa önce o kapanıyor, faturanın taksitleri açık kalıyor. Başka borç yokken (B, K) en eski borç faturanın kendi
  taksiti olduğu için sonuç kurala denk geliyor — kilit 4b-3 / 4b-4 testleri yalnız bu durumu deniyor (ders 59 açığı).
- Sonuç: K2 (tabanda, açığın İÇİNDE kalan iade) 2.5.1'e göre GERİLEME — gecikmiş 1.000 → 700, F açığı 300 → 600 (bakiye aynı). UD #4586'nın kart Toplam'ı
  sınıfından AYRI ama aynı kök (kilit 4b-3'ten beri). Taslak B2'yi K2 durumuna sokuyor (gecikmiş 400 → 100) — bu yüzden taslak birleştirilmemeli.
- Tohumlar: tohum 4 / 5 / 6 / 7'nin kart Toplam'ı taslakta modelin sayısı (572,51 / 1.888,39 / 8.297 / 6.979,49 — tasarım notu İş 0 (b) tablosu).
  Tohumlardaki faturaların açık kalemi müşterinin daha eski açık borcu olup olmadığına bağlı — ölçülmedi (motor koşusu ana oturumda).

### BAŞ MİMAR KARARI GEREKİYOR — BM-UD4586-AJ-1
Seçenekler (her birinde B2 ve K2 sayıları; bakiye, Ana Defter, KDV hepsinde aynı):
- **A (öneri) — bu turun dosya sınırına `server/lib/obligation-queue.mjs` eklenir:** sıra 4'te kuralına giren (işaretli, asıl fatura ≤ L, güncel kilit
  kapsıyor) iade, faturanın kalemi kapandıktan sonra faturanın KENDİ kartının açık taksitlerini en eskiden kapatır (kilit anındaki açık sınırıyla —
  mevcut linkCap ölçüsü); artanı bağsız (K1). Taslağın routes değişikliğiyle birlikte: B2 → 900/900/0 · F 0 · eski 700 · gecikmiş 700; K2 → 900/600/300 ·
  F 300 · eski 1.000 · gecikmiş 1.000 (2.5.1 ve kural ile aynı açık kalemler). Bedel: tek borç sırası çekirdeğine değişiklik (kilit sınırı / iki geçiş
  ölçümü ile etkileşimi var); kâhin cari / mutabakat modeli bu durumda ne bekliyor — ana oturum kâhin karşılaştırmasıyla görür; tahmini +2–3 saat
  ajan + ana oturum yeniden koşusu, dar kontrol, aday kapısı (S-UD4586-1'in ~10 saatlik bedelinin içinde sayılabilir).
- **B — yalnız routes (taslak) birleşir:** kart Toplam'ı kurala uyar (UD tohumlarının kart kırmızısı kapanır), B / B3 doğru; ama B2 açık kalemleri
  tabandan da kötü (F 600, eski 100, gecikmiş 100 — kural 0 / 700 / 700), K2 tabandaki gibi yanlış (gecikmiş 700 — kural 1.000). ÖNERİLMEZ (para sayısı
  — gecikmiş — kötüleşir; S-BITIS-1 (2) sınıfı).
- **C — bu yolda 2.5.1 davranışı (S-UD4586-1'in C seçeneği; kullanıcıya sorulmalı — S-KS35-2 = A'dan sapma, ders 43):** kart küçülür (B2 kart 300),
  açık kalemler 2.5.1 ile aynı (B2 F 0 / eski 700 / gecikmiş 700; K2 F 300 / eski 1.000 / gecikmiş 1.000 — K2 için kilit 4b-3'ün kart kuralı da geri
  alınmalı). Mutabakat modeli değişir.
K2 bulgusu S-UD4586-1'den ayrı bir para sayısı gerilemesidir (taban = son aday): seçenek ne olursa olsun karar gerektirir (A'da aynı değişiklikle kapanır).

## Değişen dosyalar
- server/routes/invoices.mjs — TASLAK (313dd8902; birleştirilmez): lockKept / lockKeptAmount / lockKeptExcess, ownTarget, repairOwnCards'ın hedef kararı.
- docs/devir/2.5.2-DEVAM/ud4586-tasarim.md, ud4586-rapor.md; docs/kanit/2026-12-11/ud4586-*.

## TARAMA (ders 10 — git grep; koşu yalnız taslağın bilgisi için, UTC)
| Komut | Dosyalar | Taslakta UTC |
|---|---|---|
| `git grep -l -E "lockAwareReturn\|lockKept\|S-KS35-2\|S-K4B3-2" -- test ':!test/bagimsiz' ':!test/mutabakat' ':!test/guvenilirlik' ':!test/e2e'` | devir-ktaiade-b-iade, kilit-mutasyon-251 (araç), kilit4b3-iade-kart-252, kilit4b4-iade-kart-252, kta2-d81-iade-bag-252, t3hiz-esdegerlik-250 | 4 test dosyası koşuldu — yeşil (t3hiz KOŞULMADI) |
| `git grep -l -E "ownCutItems\|coverCuts\|ownTarget" -- test ...` | b2-249/ek-hazirla, fixtures/tyk-kilit-tohum6-250.json, iade-kesinti-tarama-249, r2-249/* (araç), t3hiz-esdegerlik-250 | iade-kesinti-tarama-249 yeşil |
| `git grep -l -E "repairOwnCards" -- test ':!test/e2e'` | acilis-onarimi-hiz-250, acilis-onarimi-savunma-250, donmus-defter-* (ölçüm), guvenilirlik/onarim-* | acilis-onarimi-hiz / -savunma yeşil |
Toplam: 7 dosya, 59 / 59 GEÇTİ (docs/kanit/2026-12-11/ud4586-is3-taslak-utc.*). Kaynak tarayıcılar (lisans / platform / yazım / kanıt aracı) 69 / 69 (ud4586-tarayicilar.*).
Komşular (netleştirme 3; yalnız listelendi, koşulmadı): açılış onarımı (taslakta hedef ownTarget ile aynı), iade Düzenle / İptal / Sil (retarget → ownCard; taslak yalnız hedefi değiştirir), devirli dosyada yeni yılda geçen yılın faturasına iade (S-DKD2-3 yolu — aynı ownTarget), Açık Kalemler / Cari Ekstre / Ödeme Hatırlatma / Alacak Yaşlandırma (tek borç sırası — B2 / K2 sayıları bunlarda yanlış), Mahsup Et (artan alacak).
Mutasyon aracı: test/kilit-mutasyon-251.mjs W11 mutantının metni ("(state?.open ?? 0) + lockKeptAmount(state) - ") taslakta KORUNDU (mutant geçerli kalır).

## Yeni / değişen testler
- YENİ TEST YOK (İş 2 yazılmadı — karar bekliyor). Değişen: test/e2e/senaryo-d5t3-b5.mjs (İş 6). Eski hâlinin bu kodda kırmızısı CI #1172 ve ana oturumca görüldü ('kdv-mahsup-sonrasi-degisti'; görev metni gereği yeniden koşulmadı). Yeni hâli UTC 27 / 27 (taslak kodla; senaryonun verisinde kilit ve satıştan iade yok — taslağın değiştirdiği yol bu senaryoya girmez). İkinci TZ ana oturumda (ders 28).
- Ders 59 tablosu: yeni kabul testi olmadığından yok; B2 / K2 / B3 kurguları ayırt edici veri olarak önerilir (B2: 'artanı hedeften düşen' yanlış yol kart 600, 'iadeyi bağsız dağıtan' yanlış yol eski borç 100 — kural 900 / 700; K2: 'iadeyi bağsız dağıtan' yol eski borç 700 — kural 1.000; B3: eski borç küçük — iki yolun ikisinde de 0, ayırt etmez).

## Kabul
- ANA YANIT: KARŞILANMADI — İş 0 (a) (b) tasarım notunda (tohum 4 / 5 / 6 / 7'nin kart Toplam'ı taslak formülde modelin sayısı); İş 2 çekirdek testleri yazılmadı (B2 beklentisi YASAK dosyasız sağlanamıyor).
- İş 6: senaryo-d5t3-b5 UTC 27 / 27 GEÇTİ.
- `git diff t252-ud4586-taban --stat`: invoices.mjs (taslak), senaryo-d5t3-b5.mjs, docs/devir/2.5.2-DEVAM/ud4586-*, docs/kanit/2026-12-11/ud4586-* — dosya sınırı içinde.

## Mutant tablosu: YOK (İş 4 koşulmadı — test yok). ## Hız: ölçüm yok; taslak ek okuma yalnız kuralına giren iadesi olan faturada (iade başına bir account_entries sorgusu + iadenin carisinin kapaması — işlem içinde bir kez daha kurulur; açılış onarımında aday başına bir lockKeptReturns sorgusu).
## Ekran görüntüleri: /root/destek-ortam/ud4586/is6/ekran/ (senaryo-d5t3-b5, 13 PNG; a2-devirli-acik-faturalar.png'ye bakıldı — Açık Faturalar devirli, 3 satır, toplamlar 800 / 840; program ekranı değişmedi).

## KULLANICIYA SORULMALI
- Yok (karar önce baş mimarda: BM-UD4586-AJ-1). C seçilecekse S-KS35-2 = A'dan sapma olduğundan kullanıcıya sorulur (ders 43).

## SONRAKİ SÜRÜME (2.5.3)
- tohum 4 kopyasında kilit kaldırıldıktan sonra açılış onarımının başka bir kartı (FIS2026000000052) kesmesi — kural kilitle düşer (bugünkü davranış); yalnız kayıt.

## DOĞRULANMADI
- Taslakla UD tohumlarının (4 / 5 / 6 / 7 / 8 / 10) motor koşusu (kart Toplam'ı bileşenden hesaplandı, motor koşulmadı); tohumların faturalarında müşterinin daha eski açık borcu olup olmadığı (B2 / K2 sınıfının tohumlarda görünüp görünmeyeceği).
- Kâhin cari / mutabakat modelinin B2 / K2'de beklediği açık kalemler (model okunmadı — yasak).

## DENENMEYEN
- İş 1'in tamamı (karar bekliyor), İş 2 (a)–(k), İş 3'ün t3hiz-esdegerlik-250'si, İş 4 (mutasyon), Europe/Istanbul koşuları, İş 6'nın ikinci TZ'si (ana oturum).

## CI listesine eklenecek: yok (yeni e2e dosyası yok).
## Kılavuz metni önerisi: yok (davranış değişmedi).

## Commit listesi (yedek dalı claude/ajan-252-ud4586)
3ace73a4f İş 0 · 313dd8902 TASLAK (birleştirilmez) · ade8b65d8 kanıt · c25c4a8e9 rapor taslağı · 4a904ee5f İş 6 · f5af1a560 kanıt · fb3bb84b2 kanıt · (bu rapor commit'i).

## Ana oturumun yeniden koşacağı komutlar
- İş 6 (ders 28, iki TZ): `TZ=<tz> LANG=tr_TR.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node test/e2e/senaryo-d5t3-b5.mjs` (ağaç 4a904ee5f; senaryo program kodundan bağımsız — tabana tek başına alınabilir: `git cherry-pick 4a904ee5f`).
- Sayılar: `node docs/kanit/2026-12-11/ud4586-surum-karsilastir-ek.mjs.txt` (uzantı .mjs'e çevrilerek; argüman kod ağacı; SURUMLER=v2.5.1,guncel) — B / B2 / A / K / K2 / B3.
- Karar A seçilirse yeni ajanın girdisi: bu rapor + tasarım notu + taslak 313dd8902 (routes kısmı hazır; tek borç sırasında sıra 4 iadesi taksitli faturanın kendi kartının taksitlerine).
