HÜKÜM: HENÜZ YOK (taslak; yeni sürümün koşusu yük sırasında bekliyor)

SÜREN KOŞU: `/root/destek-ortam/dk-operator2/kosu.mjs site`. Aynı betik `71e6f0f` (eski) ve `f721820` (yayın) kopyalarında koştu, ham çıktı `eski.log` ve `yayin.log`.

Koddan okunan, koşuyla doğrulanacak kuşkular (f5ae957, web/assets/admin.js):
1. Özet kendi okuduğu listeyi önbelleğe yazmıyor (:660); Kullananlar (:722) ve "Lisans ver" (:609) önbellekten okuyor. Eski ölçüm: Özet kutusu 5, Kullananlar 5; "Lisans ver" açılıyor.
2. Kart her açılışta yanıt bekliyor (:782); beklerken açılan başka form ezilebilir. Eski ölçüm: form duruyor.
3. Liste okunamazsa kart "Kayıt bulunamadı." diyebilir (:784). Eski ölçüm: kart önbellekten açılıyor.
