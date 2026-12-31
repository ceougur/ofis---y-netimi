# duzeltme-1 dar kontrolü (31.12.2026 düzeltmeleri, 1af48b506): YÜKSEK yok · ORTA 4

Üç dar kontrolün bulgularını kapatan düzeltmelere bakıldı (12 düzeltme). Dördünü de ana oturum kendi denemesiyle üretti.

| # | Bulgu | Nerede | Sonuç |
|---|---|---|---|
| 1 | Carinin telefonu "0532/1112233" ya da "0532 - 111 22 33" gibi yazılıysa teklif kabulünde aynı numaralı cari önerilmiyor, ikinci cari açılıyor; yalnız alan kodu ayrı iki numara ("0532 - 111 22 33", "0500 - 111 22 33") birbirine öneriliyor | önceki düzeltmenin gerilemesi | düzeltildi (b051b4481) |
| 2 | Kabulde aday işaretliyken cari kutusuna yazılıp seçilmeyen ad sessizce yok sayılıyor; sipariş işaretli müşteriye gidiyor | önceki düzeltme eksikti | düzeltildi (b051b4481) |
| 3 | Yurt dışı numaraya sözcükle ya da "/ 12" ile yazılan not katılıyor; "+7 912 345 - 67 - 89" kartta eksik okunuyor | 2.5.7'de de var | SORULACAK (iş listesi, toplanan bulgu 5) |
| 4 | Tireyle yazılmış Meksika ve Finlandiya numarasının son iki hanesi kesiliyor | önceki düzeltmenin gerilemesi | düzeltildi (b051b4481) |

Yeniden bakılan, temiz çıkanlar: Devri Geri Al'da teklif ve sipariş sayımı · hızlı yazımda ve barkodda ürün · olmayan gün · boş miktar · KDV sütunu · carisi silinmiş teklif · süresi dolmuş teklifle cari silme. Yalnız kodu okunan: Hızlı Arama geçişinde soru, yedek ekranın menüsü.
SONRAKİ SÜRÜME: yalnız × ile kalem silinince Hızlı Arama geçişinde soru çıkmayabilir · bağlı ürünün adı değişince eski Stok Kodu satırda kalıyor.

Testler: teklif-kabul-258, numara-kurali-254, teklif-258 yeni kodda 38 / 38 (iki saat dilimi), 1af48b506'da ikisi beklenen nedenle kırmızı; senaryo-teklif-258 adım 18 yeni kodda 7 / 7, eskide 2 kırmızı.
