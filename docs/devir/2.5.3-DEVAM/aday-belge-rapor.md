ANA YANIT HAZIR: 1a72ea97b (18:46 UTC) — sürüm 2.5.3 (3519d5814), kılavuz (50b0547d9), CHANGELOG + DEĞİŞİKLİKLER + kılavuz S-P4B-1 (1a72ea97b). PDF ve testler sonraki commit'lerde.

# 2.5.3 Son Aday — Belge ve Sürüm Ajanı Raporu (taslak; adım adım doldurulur)

Görev metni: `docs/devir/2.5.3-DEVAM/aday-belge-istem.txt`, girdi `aday-belge-girdi.md`. Taban: `t253-aday-belge-taban` = a42e246cb. Program davranışı DEĞİŞMEZ
(sunucu / istemci koduna dokunulmaz).

SÜREN KOŞU: PDF üretimi + pdf-denetle + kılavuz / sürüm testleri (18:47 UTC başladı).

## 0. NASIL BOZULUR (işten ÖNCE yazıldı)
1. Sürüm package.json'da 2.5.3, package-lock.json'ın kökünde ya da `packages[""]`'da 2.5.2 kalır → güncelleme paketi karışık sürüm taşır.
2. Kılavuz kapağı güncellenir, dip notu unutulur (ya da tersi) → `test/kilavuz-surum.test.mjs` kırmızı.
3. "2.5.2" geçen her satır körlemesine değiştirilir (kilit izi tanımının sürümü `LOCK_SQL_VERSION`, göç testleri, v2.5.2 etiketli veri üreten testler) → göç / kilit izi testleri kırmızı, eski sürüm verisi bozulur.
4. Kılavuz HTML güncellenir, PDF yeniden üretilmez ya da `client/kilavuz/`'a kopyalanmaz (ders 42) → programdaki PDF eski sürüm / eski metin.
5. CHANGELOG başlığı `## 2.5.3 — …` biçiminde değilse güncelleme paketinin sürüm notu boş çıkar.
6. Kılavuza yazılan kalın / eğik ad programda yoksa (yanlış düğme adı, eski ad) `npm run test:kilavuz-metin` kırmızı.
7. Kılavuza sürüm notu / teknik bilgi ("2.5.3'te…", dosya adı, iç kod, hesap kodu ayrıntısı programda yoksa) girer → kılavuz kuralına aykırı.
8. Yazım düzeni: kılavuzdaki ekran adlarında küçük harfli sözcük; cümlelerde gereksiz büyük harf.
9. CHANGELOG ya da DEĞİŞİKLİKLER'de 2.5.3'te OLMAYAN özellik anlatılır (Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço, 590 → 570 virmanı, mali müşavir
   kurallarının (İptal ters kaydı, Alacak Yaz 'Neden' vb.) kodu — 2.5.4) → kullanıcı yanıltılır.
10. Ajan raporlarındaki kılavuz önerisi, sonraki turlarda değişmiş davranışı anlatır (ör. P1'in 'iadeyi iptal edip yeniden yazın' önerisi S-P1F-KARTSIZ'da zararlı
    bulundu; P2'nin 'yeni yılın mahsubuna geçmez' cümlesi P2b / P2e'den sonra; G1'in 'İade ile Kapandı' metni G1b'den sonra) → kılavuz yanlış yönlendirir.
    Önlem: her cümle bugünkü koddan doğrulanır.
11. Eski kılavuz cümlesi yenisiyle çelişir (ör. 'Devir durursa' maddesindeki KDV adımları; "Banka → Diğer Gider" hesap kutusunun yeri).
12. BİLİNEN SINIRLAR'da iş listesi B'nin / C'nin bu sürüme özgü bir sınırı eksik kalır (P1F-KAPSAYAN-KARTSIZ, P1F-KARTSIZ-ARSIV, S-P1-GOC-1, S-P345E-1, S-P345F-1/2,
    dk-p345f DÜŞÜK-1, Dönem Kilidi hızı, G1c notu, H1b gizli sekme, S-P2D-2 = C) ya da karşılıksız ödemenin zilde gecikmiş görünmesi (girdi §4 'Bedeli').
13. Devirle ilgili cümle DEVİR NEDEN DURDU kuralına aykırı yazılır (iç kod, İngilizce ileti adı) ya da 'Devir durursa' maddesinin bugünkü doğru adımları bozulur.
14. PDF üretimi yarıda kalır / resimsiz çıkar (ders 20) → pdf-denetle resim sayısı denetimi.
15. S-MMI-H1 = A / S-H1DK2-1 = A'nın yayın notu cümlesi (eski 653 kayıtları ve planlı işlemler) unutulur.
