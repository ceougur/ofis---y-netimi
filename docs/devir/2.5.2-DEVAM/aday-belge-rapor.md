# 2.5.2 Son Aday — Belge ve Sürüm Ajanı Raporu (taslak; adım adım doldurulur)

Görev metni: `docs/devir/2.5.2-DEVAM/aday-belge-istem.txt`. Taban: `t252-aday-belge-taban` = e95bcc03a. Program davranışı DEĞİŞMEZ (sunucu / istemci koduna dokunulmaz).

SÜREN KOŞU: yok (henüz koşu başlamadı).

## 0. NASIL BOZULUR (işten ÖNCE yazıldı)
1. Sürüm package.json'da 2.5.2, package-lock.json'ın kökünde ya da `packages[""]`'da 2.5.1 kalır → güncelleme paketi karışık sürüm taşır.
2. Kılavuz kapağı güncellenir, dip notu unutulur (ya da tersi) → `test/kilavuz-surum.test.mjs` kırmızı.
3. Kılavuz HTML güncellenir, PDF yeniden üretilmez ya da `client/kilavuz/`'a kopyalanmaz (ders 42) → programdaki PDF eski sürüm / eski metin.
4. CHANGELOG başlığı `## 2.5.2 — …` biçiminde değilse güncelleme paketinin sürüm notu boş çıkar.
5. Kılavuza yazılan kalın / eğik ad programda yoksa (yanlış düğme adı, eski ad) `npm run test:kilavuz-metin` kırmızı.
6. Kılavuza sürüm notu / teknik bilgi ("2.5.2'de…", dosya adı, iç kod) girer → kılavuz kuralına aykırı.
7. Yazım düzeni: kılavuzdaki ekran adlarında küçük harfli sözcük; cümlelerde gereksiz büyük harf.
8. CHANGELOG ya da DEĞİŞİKLİKLER'de 2.5.2'de OLMAYAN özellik anlatılır (Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço, 'Kilit Günündeki Cari Bakiyeleri' denetimi) → kullanıcı yanıltılır.
9. Açık soru S-DKSON-1'in konusu (mahsuptan sonra AZALAN Aralık KDV'si) belgeye sızar ("mahsuptan sonra değişen her ay devri durdurur" gibi genel cümle) → kullanıcı kararından önce davranış iddiası.
10. Eski kılavuz cümlesi yenisiyle çelişir: "Banka → POS'ta … bankaya geçişini işleyin" (bekleyen POS artık devri durdurmaz, yeni yıla taşınır); "en eski aydan başlayarak sırayla mahsup edin" (artık Sırayla Mahsup Et düğmesi var).
11. BİLİNEN SINIRLAR'da iş listesi B'nin bu sürüme özgü bir sınırı eksik kalır (ör. MM-2 Dönem Kilidi yönlendirmeleri, UX-1 dar ekran, Fatura Tutarı sütunu, S7B1-B Excel kartı, S-D4A6-2 Ocak fiyatı).
12. PDF üretimi yarıda kalır / resimsiz çıkar (ders 20) → pdf-denetle resim sayısı denetimi.
13. Devri Yenile 'durursa' maddesi (ana oturumun) yanlışlıkla değişir.
