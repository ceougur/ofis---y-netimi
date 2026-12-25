# 2.5.5 — Çürütme: devir gözünün dört bulgusu

SONUÇ: dördü de kendi betiğimle sıfırdan üretildi, hiçbiri çürümedi. Program değişikliği şart değil; dördünde de belge cümlesi düzelmeli. Program 8499a3f30, karşılaştırma v2.5.4.
Betik `/root/destek-ortam/iddia-255/curut-devir/kos1.mjs` (bulguyu yazanınki açılmadı); çıktılar aynı klasörde c255.txt, c255b.txt, c255c.txt, c254.txt; dört koşu, çıkış 0.

| # | Hüküm | 2.5.5'te görülen | v2.5.4 |
|---|---|---|---|
| 1 Davalık müşteri, Sadece Bakiyeyi Aktar'da devir duruyor | DOĞRULANDI | 120 beklenen 0, bulunan alacak 200; 128 beklenen 300, bulunan 500. Borç ve Alacakları Aktar tamam | iki seçenekte de aynı farkla durur |
| 2 Borç sırası Sadece Bakiyeyi Aktar'da korunmuyor | DOĞRULANDI | Gecikmiş 150 (devredilmemişte 350); belgenin kendi örneğinde 200 (400) | iki seçenekte de böyle |
| 3 İptal edilen Ocak iadesinde "Mahsup Et" çıkışı | DOĞRULANDI | Kalan 400, Gecikmiş 0 (devredilmemişte 600 / 200); Devri Yenile sonrası 600 / 200 | aynı; 2.5.4'ün kendi Devri Yenile'si de düzeltmiyor |
| 4 Fiyatı olmayan ürün | DOĞRULANDI | alış faturalı: 130 ve 100 (belgeye göre 160 ve 180); faturasız girişte 160 | 130 ve 100; faturasız girişte 0 |

## Notlar
1. Yazılı sınır var ama belge kendisiyle çelişiyor: 2.5.4 teslim notu bu durağı ve çözümünü (tahsilatı bölün) yazıyor, 2.5.5 §8 ise koşulsuz "devir duruyordu, artık çıkmaz" diyor. 600 bağlı + 200 fatura seçmeden
   girilince iki seçenekte de devir tamam, şüpheli 300, Mutabakat yeşil. İadesiz iki komşu (E1, E2) durmuyor. İletinin "devir yeniden denense de aynı yerde durur" sözü doğru değil: öbür seçenekte biter.
2. Kodda bilerek böyle (devir-worker.mjs 157–158: bu seçenekte borç sırası geçmişi yazılmaz); kullanıcının kararı ya da 2.5.5'te yazılı sınırı bulunamadı. S-KD3-3 = a "devirli = devirsiz" der.
3. Sınırın kendisi kayıtlı (2.5.4 iş listesi 56. satır) ama orada "gecikmiş doğru" yazıyor; ölçülen 0, doğrusu 200. Mahsup Et yalnız sonradan girilmiş bir alış faturasından açılıyor; kendi başına çıkış değil.
4. Ağırlıklı ortalama kullanıcı kararı (DEVIR-PLANI §11.4, 20.10.2026); S-255-28 = A FATURASIZ stok için sorulmuştu. Program iki karara da uyuyor, cümle geniş yazılmış. Alış faturası karta fiyatı kendisi yazdığı
   için durum ancak fiyat elle silinirse doğar.

## DENENMEYEN
Ekran (Mahsup Et düğmesinin yeri koddan okundu, tarayıcıyla bakılmadı); 2.5.4 ile devredilmiş dosyanın 2.5.5'te yenilenmesi; bulgu 2'deki K1c örneği.
