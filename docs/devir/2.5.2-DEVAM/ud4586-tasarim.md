# UD #4586 düzeltme turu — tasarım notu (koddan ÖNCE; 11.12.2026)

Taban: t252-ud4586-taban (93335e958; program kodu son aday 1289379b6 ile aynı). Kanıt: docs/kanit/2026-12-11/ud4586-is0-*.

## İş 0 (a) — 2.5.1 ↔ taban yeniden üretimi (TZ=UTC)
Ana oturumun surum-karsilastir.mjs betiği (kendi kopyamda) tabanda koşuldu: çıktı `ud4586-is0-surum-karsilastir-taban-UTC.out`, ana oturumun
sk-UTC.out'u ile BAYT BAYT AYNI (diff boş). Yani B / B2 / A / K sayıları BM-UD4586-SK (2) ile aynı:
- B: 2.5.1 kart 300 · taban 600 (600 / 600 / 0) · kural 900; fatura açığı üçünde 0; bakiye −300.
- B2: 2.5.1 kart 300, fatura açığı 0, eski borç 700, gecikmiş 700 · taban kart 600 / 300 / 300, fatura açığı 300, eski borç 400, gecikmiş 400 · kural 900 / 900 / 0, açık 0, eski borç 700, gecikmiş 700.
- A: iki sürüm 900 / 900 / 0. K: taban 900 / 600 / 300 (= kural).

## İş 0 (b) — saklanan veri tabanları (kopyada, yalnız okuma; motor koşusu YOK)
Betik `ud4586-is0-bilesen.mjs.txt` taban kodu kopya veri üzerinde açar, kart / bağ defterinin (cardLedgerState = settledFor) durumunu okur.
"Artan" = iadenin alacağı − iadenin kendi kapatanlarından en eski borç sırası ('auto') DIŞINDAKİLER (adım R geri ödemesi + 1. adımda asıl faturayı
kapatan) = iadenin 1. adımdan sonra kalan parası (asıl faturanın excess'ine giren kısım).

| Tohum | Fatura | Kartın kendi tahsilatı | Sonra: açık / fazla | İade alacağı / geri ödeme / faturayı kapatan / artan | Önce: açık / fazla | Taban hedef → kart Toplam | Düzeltilmiş hedef → kart Toplam | Modelin kart Toplam'ı |
|---|---|---|---|---|---|---|---|---|
| 4 | FIS2026000000028 | 0 | 0 / 519,87 | 1.144,17 / 51,79 / 572,51 / 519,87 | 572,51 / 0 | 52,64 → 52,64 | 572,51 → 572,51 | 572,51 |
| 5 | FIS2026000000082 | 0 | 0 / 1.130,32 | 3.621,68 / 602,97 / 1.888,39 / 1.130,32 | 1.888,39 / 0 | 758,07 → 758,07 | 1.888,39 → 1.888,39 | 1.888,39 |
| 6 | FIS2026000000197 | 7.032 | 0 / 3.052,84 | 8.220,78 / 3.902,94 / 1.265 / 3.052,84 | 1.265 / 0 | 0 → 7.032 | 1.265 → 8.297 | 8.297 |
| 7 | FIS2026000000026 | 4.986,79 | 0 / 4.986,79 | 6.979,49 / 0 / 1.992,70 / 4.986,79 | 1.992,70 / 0 | 0 → 4.986,79 | 1.992,70 → 6.979,49 | 6.979,49 |

Dört tohumda da düzeltilmiş hedef modelin kart Toplam'ını VERİYOR (netleştirme 1'in 'tutmuyorsa DUR' koşulu oluşmadı). Tohum 4'te fatura TYK'da
iadeden önce bağsız tahsilatla kapalı görünüyordu; kart / bağ defterinde ise taksitli fatura bağsız parayla kapanmaz — açık 572,51 (kartın kalanı);
düzeltilmiş hedef aynı ölçüyle 572,51.
Not: tohum 4 kopyasında kilit motorun sonunda kaldırılmış (kilit izi 'unlocked'); açılışta taban kodun açılış onarımı BAŞKA bir faturanın kartını
(FIS2026000000052, 2.052,94 → 1.469,59) kesti — kilit yokken (kural düşmüş) iade geri ödemeli kartın eski onarım yolu; bu turun sınıfı değil (kural
kilitle düşer — bugünkü davranış, netleştirme 2), yalnız kayda geçti.

## Tasarım (netleştirme 1–5)
1. `lockKeptAmount(state)` → `lockKept(state)`: kuralına giren her iade için { closed: asıl faturayı kapatan kısım (bugünkü ölçü), artan: alacak −
   iadenin auto dışı kapatanları (iadenin kendi kart / bağ defteri durumu — settledFor ile, aynı carinin önbelleğinden) }. excess payı =
   min(faturanın excess'i, Σ artan) — excess'in iadeden GELMEYEN kısmı (iadeden önce fazla ödenmiş fatura) bugünkü gibi düşülür.
2. `ownTarget` = max(0, açık + Σ closed − (excess − kept excess) (+ eski kapama dalı AYNEN)) — kuralına giren iade HİÇ yazılmamış gibi.
3. Açılış onarımı (`repairOwnCards`, komşu): kuralına giren iadesi olan aday cari başına yoldan (coverState) okunur, hedef aynı düzeltmeyle (closed + kept
   excess) — bugün kuralı hiç bilmiyor (geri ödemeli işaretli iadeli kartı yeniden başlatmada kesebilir; İş 2 (i) tabanda gösterir).
4. Kural ölçüsü (işaret, asıl fatura ≤ L, güncel kilit zinciri) DEĞİŞMEZ; işaretsiz / kilitsizken yazılmış iade, kapsayan Mevcut Borç kartı, trimCovers,
   eski kapama dalı dokunulmaz. invoice-settle.mjs DEĞİŞMEZ (hedef yetiyor). Göç / onarım / eşitleme yok (2.5.2 yayımlanmadı).
5. Hız: ek okuma YALNIZ kuralına giren iadesi olan faturada (iade başına bir account_entries sorgusu + settledFor — işlem dışında carinin önbelleğinden,
   işlem içinde carinin kapamasının bir kez daha kurulması). Kuralına giren iade yoksa sorgu sayısı aynı (lockKeptReturns bugün de koşuyor).
