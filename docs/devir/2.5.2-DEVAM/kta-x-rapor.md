# KTA-X — rapor (taslak; adım adım yazılır, son ileti bu dosyanın son hâlidir)

Taban: t252-d2b = fdc1f9dd8 (doğrulandı: `git log --oneline -1` → fdc1f9dd8 "2.5.2: DALGA 2 birleşimi adayı …"). Yedek dalı: claude/ajan-252-kta-x.
Ortam (başlangıç 09.12 ~14:40 UTC): Yük 2,01 / 4 çekirdek, bellek boş 15 GB, disk boş 53 GB.

SÜREN KOŞU: (yok)

## 0. NASIL BOZULUR (testten ÖNCE yazıldı — görev metni listesi + TUR 9 X.4)
| # | bozma | beklenen (karar S-D4A11-2 = A) | test |
|---|---|---|---|
| N1 | K günü (31.12) / K'den bir gün önce (30.12) / K'den önceki ay (01.12, valörü ≤K) satışı | valörü >K olan satış devri DURDURMAZ, yeni yıla brüt + ters komisyon; valörü ≤K (bankaya geçmiş) satış bugünkü gibi budanır | (yazılacak) |
| N2 | banka POS'u (komisyon satışta) + ödeme kuruluşu (komisyon aktarımda) AYNI dosyada | 108.T açılışı = K defter bakiyesi: banka POS'u 800 − 20 = 780 (brüt 800 + ters 20), ödeme kuruluşu 800 (ters 0) | |
| N3 | KDV'li komisyon (ödeme kuruluşu vat_excl) | komisyon aktarımda yazılır → ters satır 0; Ocak aktarımında 653 + 191 devirsizle aynı | |
| N4 | kısmi aktarım (taksitli satışın bir kalemi ≤K bankaya geçmiş) | yalnız bekleyen kalemlerin brütü 108.T açılışında (TUR 9 X.4 #1) | |
| N5 | aynı gün iki terminal | her POS kendi 108.T açılışı | |
| N6 | iade edilen POS satışı (K'de satış + K'de iade; K'de satış + Ocak'ta iade) | iade satırı ters yön; Ocak iadesinde "Asıl POS İşlemi" listesinde 30.12 satışı | |
| N7 | taksitli kart satışı (valörleri Ocak'tan sonra) | 108.T = Σ bekleyen brüt − ≤K komisyon; bekleyen net devirsizle aynı | |
| N8 | Devri Geri Al → eski yıl AYNEN → yeniden devir | eski yıl dosyası bayt bayt aynı mantık (dosya takası); yeniden devir aynı sayılar | |
| N9 | Devri Yenile (takas) — POS satırı iki kez taşınmaz | Yenile aynı kuralla yeniden taşır; 108.T açılışı bir kez | |
| N10 | yarıda kesilen devir | devir işlemi tek işlem; yarım yeni yıl dosyası kalmaz (bugünkü düzen) | |
| N11 | iki devir seçeneği (koddaki adıyla) | ikisinde de aynı POS açılışı | |
| N12 | aynı adlı iki cari, ikisinde de bekleyen POS satışı | her carinin net maddesi kendi; POS izi tutar saymaz (çift sayım yok) | |
| N13 | v2.5.1'in GERÇEK koduyla üretilmiş veri (POS satışı eski düzende) | aynı kural; devir 'done' | |
| N14 | yeni yılda bankaya geçiş işlenince 102 / 108.T / 653 | devirsizle aynı (komisyon iki kez yazılmaz) | |
| N15 | Mutabakat 'Asıl POS İşlemi' listesi | ≤K satış listede (iade için seçilebilir) | |
| N16 | carinin bakiyesi / Cari Ekstre / Cari Listesi / kart / yaşlandırma | devirli = devirsiz (POS izi tutar 0) | |
| N17 | devirsiz dosya | hiçbir sayı değişmez (eşdeğerlik) | |
| N18 | POS satışı taksit kartı tahsilatından / kayıt tahsilatından / perakende satıştan (modül tablosu farklı) | aynı kural her modül satırında | |
| N19 | gece yarısı İstanbul ↔ UTC | iki TZ aynı | |
