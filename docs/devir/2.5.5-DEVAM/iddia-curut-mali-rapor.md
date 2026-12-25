# 2.5.5 — Çürütücü (mali): iki bulgunun hükmü

Kod 8499a3f30; karşılaştırma v2.5.4 (git archive). Betikler kendi yazımım: /root/destek-ortam/iddia-255/curut-mali/betik/ (s1–s4), çıktılar bir üst klasörde (.txt), ekranlar ekran/. Bulguyu yazanın betiği açılmadı.

| # | Bulgu | Hüküm |
|---|---|---|
| 1 | Devirden sonra ödenmiş / taksitli / tamamı şüpheli faturası olan caride "Bu carinin faturası yok" | DOĞRULANDI |
| 2 | Şüpheliden Çıkar'dan önceki tarihe tahsilat 409, ileti yol göstermiyor; belge uyarı bekletiyor | DOĞRULANDI (yazılan bir çıkış yolu düzeltilmeli) |

## 1
- Ekran (2026 devredilmiş, 05.01.2027): açık 1.200 ve kısmi 1.200/200 → "Bu yıl faturası yok. Geçen yıldan devreden faturası…"; ödenmiş 1.200, taksitli 6.000, şüpheli 600 → "Bu carinin faturası yok…". Bakiyeler 0 / 6.000 / 600 doğru.
- 2.5.4 ile devredilip 2.5.5'te açılan dosyada aynı. v2.5.4 ekranı altı caride de eski yazıyı yazar: gerileme değil, belge satır 44'ün vaadi eksik.
- Hafifletici: aynı kartta "…2026 arşivinde… Arşivi Aç" notu duruyor; bakiye ve defter doğru.
- Karar: 2.5.5-IS-LISTESI satır 101 "devredilen caride 'Bu yıl faturası yok…'" ister; ödenmiş / taksitli / şüpheli ayrımı yapan karar ya da yazılı sınır bulunmadı.
- Öneri notu: hiç faturası olmamış cari de var (denendi: Borç Yaz'lı cari); "Geçen yılın faturaları devredilmiş yılda durur" onda yanlış olur. "varsa" eklenmeli.

## 2
- Sade: borç 1.000 (01.10), şüpheli 1.000 (05.10), çıkar 20.10; 15.10 tahsilat 100 → 409, bakiye 1.000, mutabakat temiz. Ekranda aynı ileti; "Normal Cari Hesaba İşle" kutusu yok (0). 5.000 başka borç varken, 400 / 1.000 kısmi şüphelide ve Alacak Yaz'da da 409.
- Çalışan yol: 20.10 ve sonrası 200. Şüpheliye almadan önceki 04.10 da 200. Faturayı seçmek HER ZAMAN çalışmaz: tamamı şüpheliye alınmış tek faturada, 15.10'da faturaya bağlı → 409; belgedeki sırada bağlı → 200. (Bulgudaki "ikisi de 200" genellenemez.)
- Belgedeki sıra: 6 kurulan örnekte bağsız 05.02 → 409, mutabakat temiz. Ek tarama 42 kurulan hücre: bağsız 50 / 300 → 84 / 84 409; bağlı → 80 kabul, 4 ret; sonunda mutabakat TEMİZ. "Boş yere uyarır" sonucu üretilemedi. 108 hücrenin 66'sı kurulamadı (nedenleri s3-255.txt).
- v2.5.4: aynı yanıtlar.
- Kararlar: S145 = A (ret kalsın, ileti anlaşılır olsun) yalnız AÇIK şüpheli için uygulanmış; çıkarılmış kayıtta genel ileti kalmış. S155 = A "ancak borç açık şüphelinin altına düşüyorsa reddedilir" der; burada açık şüpheli 0, ret kararın sözüyle örtüşmüyor. S263 = C yalnız aynı gün çıkar + yeniden al sırasını sınır yazar. Hiçbiri bu hâli açıklamıyor.

## Denenmeyen
Havale / POS / çek yolu; v2.5.4 ekranında bulgu 2 (API ile denendi); "boş yere uyarır" için kurulan 48 örnek (6 + 42) dışındaki sıralar.
