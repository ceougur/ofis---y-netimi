YÜKSEK YOK · ORTA bulgu VAR (1: E) · DÜŞÜK 1 (M). Kapsam: N, D, S, A, B, M, E; fark 8499a3f30..1cb3008b8; hepsi tarayıcıdan, eski kod ayrı kopyada yan yana.

## Bulgular
**E-1 (ORTA; E işi eksik uygulanmış, gerileme değil).** "Avukat" rolünde (Faturaları Görme var, Finans Raporları yok) kart, devredilmiş dosyada faturası ödenmiş müşteride hâlâ "Bu carinin faturası yok." yazar.
- Şartlar (3, hepsi olağan): dosya devredilmiş · kullanıcının Finans Raporları yetkisi yok · geçen yılki faturası kapanmış, bu yıl faturası olmayan cari.
- Adım: Aralık'ta 700 fatura + 700 tahsilat → devir → 05.01.2027'de avukat rolüyle kart. Yönetici ve muhasebe: "Bu yıl faturası yok. Geçen yıldan faturası varsa arşivdedir." · avukat: "Bu carinin faturası yok." (eski kodda herkes bunu görüyordu). Açık faturalı caride üç rol de doğru.
- Neden: client/assets/hof-accounts.js:649 devirBase'i okur; o da GET /api/workspace/ledger/lock'tan gelir (hof-devir.js:470), uç overview.view ister (server/routes/ledger.mjs:844; permissions.mjs:82 yalnız admin, muhasebe), 403 sessizce "" olur (devredilmemiş sayılır).
- Öneri: devir tabanı bu cümle için fatura listesinin yanıtından (invoices.view) gelsin; kilit ucunun yetkisi genişletilmesin.

**M-1 (DÜŞÜK; BİLİNEN SINIR önerisi).** Başka kayda geçilmişken İkisini Birlikte Kaydet'e basılır ve Veli o arada bir daha yazmışsa İKİNCİ pencere yine "Bu kaydın notu…" ve "kutuda durur" der; ekrandaki öbür kayıttır.
- Şartlar (4): iki kişi aynı notu yazar · yanıt gelmeden başka kayda geçilir · pencere açıkken Veli üçüncü kez yazar · Birlikte seçilir. Not kaybolmaz (kayıtlı "Temel +Veli +Veli2"); Vazgeç'te Ayşe'nin yazısı "kutuda durur" sözüne karşın kutuda değildir. Eski kodda da aynı cümle.
- hof-boot.js:209 birleşik basışta open / title o an açık kayıttan alınır. Öneri: mergeNote, saveNote'tan sonra open ve title'ı ilk basıştan taşısın (known'daki gibi).

## Hücreler (yeni; ayraçta eski)
N1 kutu "Temel +Veli / Temel +Ayşe devamı", ikinci basış sormaz, ikisi kayıtlı (eski: Veli silinir) · N2 kutu "Başka", yeniden sorar (eski: sormaz, siler) · N3 / M1 "“Kişi 5” kaydının notu…", "…yazınız kaydedilmez." ile biter, öbür kutu değişmez · N4 "Not silinmedi…", Veli'ninki durur; satıra yeniden tıklayınca son not gelir, bile bile silinebilir · D1 onayda 400,00, kayıtta 40000 kuruş (eski: 0) · S1 110, stok 19 / 19 (eski 114, 20 / 19) · A1 listede ilk Conta, 11, stok 49 (eski 12, 50) · A2 bağlanmaz (eski: yanlış olarak birini bağlardı) · B1 ilk Kaydet'te kayıt yok + cümle, sonra 33, stok −1 (eski: 36, stoksuz) · E1 yönetici / muhasebe doğru, avukat YANLIŞ (E-1).

## İddialar
- K1 DOĞRU: N1–N4, çift basış, kopan Birlikte, boşaltıp yeniden yazma: sessiz kayıp yok; PUT sayısı 3–4, döngü yok. (Yazı sonunda boşluk: SONRAKİ SÜRÜME.)
- K5 DOĞRU: kullanıcının kaldırdığı işaret (yanlış tarihten önce ya da işaret geri geldikten sonra) hemen Kaydet'te gelmez; pay 400,00 aynı.
- K6 DOĞRU: ilk satır beklerken silinince öbürü doğru bağlanır (66, stok 20 / 19); bulunamayan ad hizmet kalemi kalır; Kaydet bekler ama biter.
- K8 DOĞRU: "", a, alçı, bakır, con aramaları eskiyle birebir; kod eşleşmesi en üstte ve exact; barkod Enter / Tab aynı; alışta artık "+ Yeni Stok Kartı: Conta" önermez, Enter Conta'yı seçer. İade formu aramayı kullanmıyor (kod okundu).
- K9 DOĞRU: iki kopuk satır 176, stok 1 ve 2 düştü, miktar / fiyat durdu, çift satır yok; Taslak da aynı cümleyle durur. Yanıt hiç gelmezse (asılı sunucu) cümle 60 sn sonra çıkar.
- T1 kısmen: E testi yalnız yöneticiyle (E-1'i geçirir); D testinde kullanıcının kaldırdığı işaretten sonra Kaydet'e basılmıyor (işareti Kaydet'te hep geri koyan kodu geçirir); B testi tek satır (yalnız ilk kopuk satırı arayan kodu geçirir); N testi sonu boşluklu yazıyı ve ikinci çakışmayı denemez.

## Karar çelişkisi
Bulunmadı (S-255-30, S-255-40, S-255-42, 2.4.3 UI4; GECMIS-KARARLAR, iş listeleri, banka planı ve C7B anahtar sözcükle tarandı, baştan sona okunmadı). KULLANICIYA SORULMALI: yok.

## SONRAKİ SÜRÜME (eski kodda da aynen)
- Çakışmadan sonra Birlikte denir, ilk yazı boşluk ya da Enter ile bitiyorsa, yazmayı sürdürüp yeniden basınca program kullanıcının KENDİ kaydını "bu kaydın notu değişti (Ayşe…)" diye sorar; Birlikte denirse not iki kez yazılır. Kayıp yok. Neden: sunucu sondaki boşluğu keser, known karşılaştırması kesmez (hof-boot.js:218). Öneri: ikisi de trim ile karşılaştırılsın.
- Değersiz Alacak: tarih düzeltilirken pay okuması düşerse onay KDV'siz açılır, nedeni onayda yazmaz.

## DENENMEYEN
Gerçek v2.5.4 koduyla devredilmiş dosyada E · dokunmatik ekranda D · üçten çok kopuk satırda asılı sunucu (koda göre satır başına +30 sn) · Windows. Betikler ve çıktılar: /root/destek-ortam/dk-inceleme-2/ekran/ (not, not2, fat, de; -yeni / -eski .log).
