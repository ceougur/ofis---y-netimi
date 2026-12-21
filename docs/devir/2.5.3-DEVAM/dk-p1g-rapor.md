# DAR KONTROL dk-p1g — S-P1F-KARTSIZ düzeltmesi (t253-p1f-aday → t253-p1f-aday2) — RAPOR TASLAĞI

SÜREN KOŞU: hucre.mjs a8, v9, c1, c2, c3, a9 (TZ=UTC) → docs/kanit/2026-12-21/dk-p1g/kos2-UTC.txt

(taslak — bölümler doldukça güncellenir)

## Ara sonuç — a1 (tek iade, kartsız fatura; TZ=UTC; duman-a1-UTC.txt)
v2.5.2 verisi → c / t / a (iki açılış) + t / a sıfırdan: iadenin ödeme alanı, iade açığı 0, fatura açığı 600, bakiye 600, gecikmiş 600 HEPSİNDE AYNI.
Mutabakat Günlüğü: t 1 satır (yanlış 'fatura bu dosyada yok' cümlesi, carinin adıyla) — a 0, c 0, sıfırdan 0. İşlem geçmişi invoice.held.legacy: t 1, öbürleri 0. İkinci açılışta tekrar yok.

## Ara sonuç — kos1-UTC.txt (a2 iki iade, a3 iptal edilmiş + yürürlükte, a4 nakit geri ödeme, a5 çek geri ödeme, a6 kilit kaldırıldı, a7 aynı caride kartlı + kartsız)
Her hücrede ödeme alanı, iade açığı, fatura açığı, kart kalanı / açık taksit, bakiye, gecikmiş: v2.5.2 = c = t = a (iki açılış) = t / a sıfırdan. Fark yalnız Mutabakat Günlüğü: t'de kartsız
faturanın yürürlükteki her iadesi için bir yanlış cümle (a2: 2, a3: 1 — iptal edilmişe yok, a4: 1, a6: 1, a7: 1 yalnız kartsız fatura için); a / c / sıfırdan 0. a7'de kartlı faturanın iadesi t ve a'da
AYNI kesim kaydını aldı (heldCutItems 01.02.2027 300; cümle yok). a5: program (v2.5.2) iadede çek / senet ile geri ödemeyi REDDEDİYOR (400 'İade faturasında çek/senet alınmaz ya da verilmez') —
bu varyant programda üretilemez.
