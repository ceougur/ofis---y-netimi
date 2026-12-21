# DAR KONTROL dk-p1g — S-P1F-KARTSIZ düzeltmesi (t253-p1f-aday → t253-p1f-aday2) — RAPOR TASLAĞI

SÜREN KOŞU: TZ=Europe/Istanbul yinelemesi (sırada)

(taslak — bölümler doldukça güncellenir)

## Ara sonuç — a1 (tek iade, kartsız fatura; TZ=UTC; duman-a1-UTC.txt)
v2.5.2 verisi → c / t / a (iki açılış) + t / a sıfırdan: iadenin ödeme alanı, iade açığı 0, fatura açığı 600, bakiye 600, gecikmiş 600 HEPSİNDE AYNI.
Mutabakat Günlüğü: t 1 satır (yanlış 'fatura bu dosyada yok' cümlesi, carinin adıyla) — a 0, c 0, sıfırdan 0. İşlem geçmişi invoice.held.legacy: t 1, öbürleri 0. İkinci açılışta tekrar yok.

## Ara sonuç — kos1-UTC.txt (a2 iki iade, a3 iptal edilmiş + yürürlükte, a4 nakit geri ödeme, a5 çek geri ödeme, a6 kilit kaldırıldı, a7 aynı caride kartlı + kartsız)
Her hücrede ödeme alanı, iade açığı, fatura açığı, kart kalanı / açık taksit, bakiye, gecikmiş: v2.5.2 = c = t = a (iki açılış) = t / a sıfırdan. Fark yalnız Mutabakat Günlüğü: t'de kartsız
faturanın yürürlükteki her iadesi için bir yanlış cümle (a2: 2, a3: 1 — iptal edilmişe yok, a4: 1, a6: 1, a7: 1 yalnız kartsız fatura için); a / c / sıfırdan 0. a7'de kartlı faturanın iadesi t ve a'da
AYNI kesim kaydını aldı (heldCutItems 01.02.2027 300; cümle yok). a5: program (v2.5.2) iadede çek / senet ile geri ödemeyi REDDEDİYOR (400 'İade faturasında çek/senet alınmaz ya da verilmez') —
bu varyant programda üretilemez.

## Ara sonuç — kos2-UTC.txt
- a8 (aynı caride kartlı + bağsız tahsilat → kartlı B yolu; kartsız fatura): kartlı iadenin kaydı (01.04.2027 300) ve 'bagsiz-para' cümlesi t = a AYNEN; kartsız iadenin yanlış cümlesi t'de var, a'da yok. Sayılar hepsinde aynı (bakiye −300).
- v9 (kartsız fatura + kapsayan Mevcut Borç kartı) — KUŞKU / KULLANICIYA SORULMALI adayı: güncellenen dosyada (c = t = a = v2.5.2) kart açık taksitleri 01.02 + 01.04, gecikmiş 300;
  2.5.3'te SIFIRDAN girilen aynı işlemlerde (t = a) açık taksitler 01.03 + 01.04, gecikmiş 0 (canlı yazım keptCovers / keptCoverItems tutuyor). Sayılar t = a (bu fark göç 68'den önce de var);
  bu farkın etkisi: t'de bu iade için (yanlış nedenli) 'Taksit kartını açıp taksitleri denetleyin' cümlesi vardı, a'da HİÇBİR cümle yok. Karar metninin dayanağı ('canlı kesim kaydı da kartsız faturada
  kayıt tutmaz', 'güncellenen = sıfırdan') bu alt durumda tutmuyor.
- c1 (kart iadeden ÖNCE Düzenle ile kaldırıldı — v2.5.2 faturanın kart bağını boşaltıyor, kart silindi): kartsız fatura gibi; t'de yanlış cümle, a'da yok; sayılar ve sıfırdan aynı.
- c2 (kart iadeden SONRA kaldırma): v2.5.2 iadesi olan faturayı Düzenle'de REDDEDİYOR (409 'Bu faturanın 1 iade faturası var; düzenlenmez') — programda üretilemez; kartlı yol t = a.
- c3 (benzetim: kart kimliği dolu ama kart satırı yok): t = a (gecmis-yok nedeni + cümle); bu farkın dokunduğu yol değil.
- a9 (2.5.2 yedeği 2.5.3'te geri yüklendi): t'de geri yüklemeden sonra göç yeniden koştu, cümle yine 1; a'da 0; 2.5.3'te yazılan kartsız iade (ödeme alanı lockAwareReturn: true, başka anahtar yok) göçün atladığı 2.5.2 iadesiyle aynı biçimde.
