(TASLAK — koşular sürüyor) YÜKSEK / ORTA bulgu VAR

Betikler /root/destek-ortam/dk-go-3/betik/{form,toplu,devir}.mjs; çıktılar /root/destek-ortam/dk-go-3/*.log; resimler …/resim/.

## Bulgular
1. ORTA (Z2) — Düzelt'te kutu kaldırılınca yazılan tutar yanlış: "Kaydedince 9.000,00 TL gider karşılığı silinir; bu tutar cariye verilen avans olarak kalır."
   (a) Diğer cari, 01.10 Gider Ödemesi 9.000 (karşılık 9.000), 01.11 Alacak Yaz 4.000 açık; ödeme açılır, kutu kaldırılır → cümle 9.000 avans der; kayıttan sonra avans 5.000 (4.000 borcu kapattı).
       Aynı anda "Bu ödeme carinin … açık borcundan başlayarak kapatır" notu da görünür: iki cümle birbirine ters.
   (b) Borç yok; 9.000 → 5.000 yazılır, kutu kaldırılır → cümle yine 9.000 avans der; kayıttan sonra avans 5.000. (form.mjs hücre c, d)
   client/assets/hof-accounts.js removedLine. Yeni ödemede düşünülen 'sonraki borç' (owes) burada yok.
2. ORTA (Z2) — İki ters cümle birlikte ve kalıcı: borç 3.000 (20.10); yeni ödeme 12.000, kutu işaretli; tutar 2.000'e iner (kutu gizlenir); tarih en son 16.10 → kutu geri gelir:
   "Bu tarihte açık borcunuz yok: ödemenin tamamı gider karşılığı yazılır, sonraki tarihli borcunuz açık kalır." + "Bu ödeme carinin vadesi en önce gelen açık borcundan … başlayarak kapatır".
   Kayıt: karşılık 2.000, borç 3.000 açık (birinci cümle doğru). Kök: syncFifo yalnız formun "change"inde; yanıt gelince ve yazarken ("input") çağrılmıyor. (hücre b; yazarken a)
3. DÜŞÜK (Z1) — ilk açık borç yanıtı düşer (kutu görünür, işaretlenir), tarih değişir, yeni yanıt gelmeden Kaydet: kutu gizlenir, istekte expense yok, işaret kaybolur. (hücre f)
4. ORTA (Z4; bu turun kendi kararı "bütün Gider Türü seçimleri durur") — Toplu pencerede yanıtı düşen denemeden sonra tür ve kutu sessizce sıfırlanır: 'Aa Bir' seçili, yanıt düşer (sunucuya yazılmıştır);
   'Aa Üç' işaretlenir, türü Yakıt yapılır; Karşılığını Yaz → "Önceki denemeniz kaydedilmişti; liste yenilendi…", 'Aa Üç' işaretsiz ve Diğer Giderler. Yeniden işaretlenip basılınca veri tabanı: 3.000 'other' (Yakıt değil).
   Kök: request-id-reused dalı `load()` ile (seçimler verilmeden) yeniler. (toplu.mjs hücre a)
5. DÜŞÜK (Z4) — Aynı durumda liste yazılabilir ödemesiz kalırsa (tek ödemelik pencere) "Önceki denemeniz kaydedilmişti" cümlesi hiç görünmez (cümlenin yeri formla birlikte silinir); bildirim de yok. (hücre b)
