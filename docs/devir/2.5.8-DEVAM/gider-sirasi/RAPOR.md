# GİDER ÖDEMESİ SIRASI (S-258-35 = A, ET-12) — ÇÖZÜM ÖNERİSİ (Aşama 1; ürün kodu yok)

Taban e913e63f7 · ikinci kod ortak ağaç 18372c489. Deneme yaması `deneme.patch` (tabana karşı); öneri = `GS_YOL=1 GS_TET=kutu`, Yol 2 = `GS_YOL=1`.

## 1. Sonuç
**Öneri: Yol 1 — kutu işaretlenince ya da kaldırılınca, aynı kişinin daha yeni tarihli işaretli ödemelerinin gider tutarı da yeniden ölçülür.** Kutular hangi sırayla işaretlenirse işaretlensin sonuç, eskiden yeniye işaretlenmiş gibidir. Kural (S-255-37 = A, S-PG-3 = A) değişmez.

| Örnek | Bugün | Olacak |
|---|---|---|
| Kişiden 10.000 aldınız, 6.000'lik mal aldınız, 10.10'da 8.000 ve 20.10'da 4.000 ödediniz. Kutular eskiden yeniye | bakiye −10.000 (gider 2.000 + 4.000) | aynı |
| Aynı kayıtlar, önce yeni ödeme işaretlendi | **−6.000** (gider 2.000 + 0) | **−10.000** (2.000 + 4.000) |
| Sonra 8.000'in kutusu kaldırıldı | −8.000 ya da −4.000 (sıraya göre) | her iki sırada −4.000 |
| Kişiden para alınmamışsa | sıra önemsiz | aynı, ek hesap yapılmaz |
| Aynı gün satış (üçüncü örnek) | taban −3.000, Gecikmiş 0; ortak −10.000, Gecikmiş 3.000 | iki kodda da aynı kalır (S-258-122'nin konusu) |
| **Ödenmiş borcun tarihi ileri alındı** (ikinci örnek) | −42.000 (değişmeseydi −50.000) | **Yol 1'de −42.000 kalır**; Yol 2 düzeltir (§3) |

Neden: gider tutarı yazılırken ölçülüp saklanıyor. Yeni ödeme önce işaretlenince 6.000'lik borcu kendine sayıyor; eski ödeme işaretlenince aynı borç ikinci kez sayılıyor.

## 2. Ölçüm
İki ölçü: **Ö1** aynı kayıtlar, kutular sonda eskiden yeniye işaretlenir; **Ö2** son kayıtlar tarih sırasıyla, baştan işaretli girilir (görevin kıyası). Ödemeden SONRA tarihli borç varsa ikisi onaylı kural gereği (S-PG-6) farklı çıkabilir. "Tutuyor" = bakiye, gecikmiş ve her ödemenin gideri birlikte aynı.
Tohumlar: taban 11, 12, 13, 41; ortak 31, 32, 33, 41. Tohum başına 1.000 dizi (400 yalnız işaret sırası, 600 karışık işlem), ağaç başına 4.000; koşulamayan 0.

| Yol 1 | Ö1 ya da Ö2'yi tutan, bugün → yeni | düzelen | bozulan | yalnız Ö1'e göre bozulan | yalnız Ö2'ye göre bozulan |
|---|---|---|---|---|---|
| taban, işaret sırası (1.600) | 1.490 → 1.599 | 109 | 0 | 0 | 0 |
| taban, karışık (2.400) | 1.952 → 1.977 | 25 | 0 | 0 | 0 |
| ortak, işaret sırası (1.600) | 1.475 → 1.600 | 125 | 0 | 0 | **1** |
| ortak, karışık (2.400) | 1.940 → 1.964 | 24 | 0 | 0 | 0 |

- **Ö2'ye göre 1 bozulan** (tohum 32, işaret sırası, 71): ödemelerden sonra tarihli 1.000,35'lik alış var. Bugün aynı kayıtlar sıraya göre −1.500,35 ya da −2.000,35 veriyor; yeni kod hep −1.500,35 (eskiden yeniye işaretlemenin sonucu). Tek sonuç istenince bu iki değerden biri seçilmek zorunda; seçilen, S-PG-6'nın verdiği.
- Yalnız bakiyeye bakılırsa Ö2'ye göre 7 (taban 3, ortak 4; 71 dahil), Ö1'e göre 1 dizi (taban 13-206) kopuyor. 71 dışındakilerde gider dağılımı bugün de yanlış, bakiye rastlantıyla tutuyor.
- Bugün iki ölçüyü de tutmayan, değişip yine tutmayan dizi 11 (taban 5, ortak 6).
- Karışık dizilerde iki ölçüyü de tutmayan dizi çok (taban 423, ortak 436): borç silme, tutar düzeltme, geriye tarihli yazma; §6'daki bulgular.
- Kutuyu çevir + geri çevir ikizi: taban 1.089 → 1.090, ortak 1.066 → 1.070 aynı; ortakta 1 dizi (31-334) bugün aynıyken yeni kodda farklı. Borç tarihi ve yaz + sil ikizlerinde kopan 0.
- Kural 11–13'e bakılarak ayarlandı (ilk biçimlerde bozulan vardı); Yol 1, 31–33'te Yol 2'nin bozulanı görülünce seçildi. Tarafsız tek tohum 41'dir: iki ağaçta Ö1 / Ö2 bozulan 0.
- Borç tarihi değişmeyen dizilerde (41 dışında) Yol 1'in sonucu Yol 2 koşusundan alındı (aynı kod yolu; `birlestir.mjs`).
- Bağımsız model gp01–gp19: iki ağaçta 1.537 / 1.537, çıkış 0. Gider testleri (10 dosya): iki ağaçta 109 testten 108 geçti, 0 düştü, 1 atlandı (kilit-izi: eski sürüm etiketi yok).

## 3. Yol 2 — Yol 1 + borcun tarihi değişince de yeniden ölçme (önerilmez)
İkinci örneği de düzeltir (−50.000). Fazladan düzelttiği az (tohum 11–13 ve 31–33'te 41 dizi yerine 46), **bozulan 1** (ortak, tohum 31, karışık 212: −28.000,70 → −34.000,70; iki ölçü de −28.000,70). Sebep: tarih değişince doğru ölçülüyor, sonra geriye tarihli yeni borçlar yazılınca tutar eskiyor (bulgu 2'nin eşi). Karar "işaretleme sırası" içindi; tarih ayrı soru (§6, 1).
Elenen: "yalnız işaretlenen ödeme kendi payını kıssın" (pilotta bozulan 1, sıra bağımsızlığı 241 / 250).

## 4. Eski dosya, kilit, devir, hız
- **Güncellemeyle değişen sayı 0:** 2.5.7'nin gerçek koduyla üretilmiş 300 kişi, iki ağaçta da. Göç yok. Alınan parası ve en az iki işaretli ödemesi olan 109 kişide en eski kutu kaldırılıp yeniden konunca 11'inde başka ödemenin gideri de değişti.
- Kilitli günde ödemenin kutusu bugünkü gibi değiştirilemez (409); daha yeni ödemeler değiştiği için kilitli güne dokunulmaz. Geçen yılın devredilmiş ödemesi yeni yılda yok (404). Devirle taşınan alınmış parada da sonuç aynı: iki sırada −10.000.
- İadesi olan kişide (1.4) ve Karşılığını Yaz ile yazılan giderde yeniden ölçme yapılmaz; bugünkü gibi kalır.
- Hız (ortak ağaç, yük 0,8–1,9): bir kişide 24 işaretli ödemede en çok 61 ms, 120'de 282 ms, 240'ta 774 ms (bugün 60 ms). Ölçüm Yol 2 açıkken; kutu yolu aynı.

## 5. Kullanıcı nerede görür, bedeli
- Değişen: aynı kişinin daha yeni işaretli ödemelerinin gider tutarı → bakiye, Gider raporu (ödemenin kendi ayında), defter. Kasa / banka değişmez. Değişen her ödeme İşlem Geçmişi'ne yazılır.
- **Kaydetmeden önce cümle gerekir:** "20.10.2026 tarihli 4.000,00 TL ödemenin gider tutarı da 0,00 TL'den 4.000,00 TL'ye çıkar." Yeri bugünkü gider cümlesi (ortak ağaç `client/assets/hof-accounts.js:1337`, ön izleme `:1403`; sunucu `server/routes/accounts.mjs:2136`). Ön izleme yazımla AYNI ölçüyü kullanmalı; kutu kaldırılırken bugün ön izleme yok, eklenir.
- Dosyalar: `server/lib/expense-payment.mjs` (~60 satır), `server/routes/accounts.mjs` (~8 + ön izleme ~15), `hof-accounts.js` (~25). Tahmin: 12–14 yeni sınama, 1 ekran senaryosu, 8–10 mutant, kılavuza bir cümle, bağımsız modele ters sıra senaryoları (kodu görmeyen ajan).

## 6. Sorulacaklar (düzeltilmedi)
1. **Ödenmiş borcun tarihi ileri alınınca** gider eski kalıyor (50.000 aldınız, 8.000 borç, iki kez 20.000 ödediniz: −42.000, olması gereken −50.000). Kutu kaldırılıp yeniden konunca −50.000 oluyor (bugün de). A) Tarih kaydedilirken "gider tutarı eski kaldı, kutuyu kaldırıp yeniden koyun" cümlesi (ÖNERİ) · B) Yol 2 · C) Uç durum, böyle kalsın. Uç durum.
2. **Unutulan eski ödeme sonradan işaretli yazılınca** (20.10 işaretliyken 10.10 tarihli 8.000): −6.000, olması gereken −10.000. Yol 1'den sonra iki ödemeden birinin kutusu kaldırılıp yeniden konunca −10.000 oluyor (bugün yalnız yeni ödemede). A) Aynı kural eklemede, silmede, geri yüklemede de çalışsın: ölçülen geniş biçim borç tarihini de içeriyordu, bozulan 2 (ortak 31-212, 33-274), yazıp silince 8 dizide eski hâle dönmedi · B) Aynı cümleyle uyarı (ÖNERİ) · C) Böyle kalsın. Uç durum değil.
3. **Borç silinince / küçültülünce** gider eski kalıyor (8.000 silinince −42.000, baştan olsaydı −50.000). Kabul hücreleri 5 ve 12 gereği bugün böyle. A) Böyle kalsın (ÖNERİ) · B) Silerken uyarı · C) Yeniden ölçülsün (ölçülmedi). Uç durum.
4. **Ödemeden sonra doğan borç iki kez sayılıyor:** 1.000 aldınız, 5.000 ödediniz, sonra 3.000 borç, 2.000 ödeme; eskiden yeniye işaretleyince bakiye 0 (beklenen −1.000). A) Ayrı incelensin (ÖNERİ) · B) Bu sürümde kural değişsin · C) Uç durum, böyle kalsın. Uç durum.

## 7. DENENMEYEN
Ekran ve ön izleme cümlesi (yazılmadı) · tam `npm test`, e2e, mutasyon, mutabakat / güvenilirlik koşuları, Windows · iki kişinin aynı anda kaydetmesi · Yol 1'in Türkiye saatinde koşusu (Yol 2 biçimiyle yeşildi) · müşteri verisi.
SONRAKİ SÜRÜME: 240'tan çok işaretli ödemeli kişide hız.
