# UD #4586 düzeltme turu — rapor (ajan ud4586; 11.12.2026; taslak)

SÜREN KOŞU: yok (İş 6 — senaryo-d5t3-b5 düzenlemesi sırada).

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
