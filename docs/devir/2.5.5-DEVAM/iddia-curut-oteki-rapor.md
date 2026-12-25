# 2.5.5 iddia sınaması — çürütücü, "oteki" gözünün iki bulgusu (25.12.2026)

Program 8499a3f30 (2.5.5) ve v2.5.4'ün gerçek kodu; gerçek ekran (Chromium), kendi betiğim; bulguyu yazanın betiği açılmadı. İki koşunun da çıkış kodu 0, yarıda kalan adım yok.

| Hücre | Beklenen | 2.5.5 | 2.5.4 |
|---|---|---|---|
| 1a 26 benzer ürün + "Vida" (KDV %10), ad + Tab, 1 × 10 | 11,00 · stok 49 | 12,00 · stoksuz, %20 · stok 50 | 12,00 · stoksuz |
| 1b 25 benzer + "Conta" | 11,00 · stok 49 | 12,00 · stoksuz · stok 50 | 12,00 · stoksuz |
| 1c 24 benzer + "Dübel" Adet + "Dübel" Kg | program seçmez | Adet olan bağlandı, 11,00, stok 49 / 50 | seçmedi, 12,00 stoksuz |
| 1d 26 benzer alfabede SONRA ("Tel 01"…) + "Tel" | 11,00 · 49 | 11,00 · 49 (doğru) | 12,00 · stoksuz |
| 1e 24 benzer + tek "Rakor" | 11,00 · 49 | 11,00 · 49 (doğru) | 12,00 · stoksuz |
| 1f açılan liste, "Vida" ve "Conta" | tam adlı ürün listede | 25 satır, tam ad 0 | 25 satır, tam ad 0 |
| 1g Stok Kodu + Tab | bağlanır | bağlandı, %10 | bağlandı, %10 |
| 2A iki kalem, gecikme 0 / 0, 4 / 4, 9 / 9 sn | 1.005,79 | 1.005,79 (üçü de doğru) | 1.156,50, ikisi de stoksuz |
| 2A gecikme 9 / 0,1 sn | 1.005,79 · Bakır Boru −12 | 1.041,79 · Bakır Boru stoksuz, %20, stok 76 → 76 | 1.156,50 |
| 2B Tab anında yalnız arama kesik | 33,00 · stok −1, ya da uyarı | 36,00 · stok aynı · uyarı yok | 36,00 · stok aynı |
| 2B Tab anında tarayıcı 1,2 sn çevrimdışı | 33,00 · stok −1, ya da uyarı | 36,00 · stok aynı · uyarı yok | 36,00 · stok aynı |

Beklenen hesap: 12 × 30 × 1,10 + 15 × 40,25 × 1,01 = 396,00 + 609,79 = 1.005,79.

## Hüküm
1. DOĞRULANDI. 1a / 1b 2.5.4'te de aynı (gerileme değil; belgedeki cümle bu hâlde tutmuyor). 1c 2.5.5'te YENİ: sınır iki aynı adlı ürünün arasına düşmeli, yani önde tam 24 benzer ürün.
2. DOĞRULANDI. Sonuç hiçbir hücrede 2.5.4'ten kötü değil. A yalnız yanıtlar sıra değiştirince ve o sırada kaydedince (yapay gecikme); B tek kısa kesinti ister.

Açıklama arandı: GECMIS-KARARLAR, bütün iş listeleri, 2.5.5 BİLİNEN SINIRLAR — bu konuda karar ya da yazılı sınır yok. Formdaki genel yazı "Listede olmayan ad hizmet kalemi olur" ve onay penceresindeki toplam görünür;
ürünün bağlanmadığını söyleyen uyarı yok.

DENENMEDİ: Windows; gerçek ağ kaybı (gecikme ve kesinti tarayıcıda üretildi); Stoğa Mal Alışı'nda aynı 25 sınırı.
