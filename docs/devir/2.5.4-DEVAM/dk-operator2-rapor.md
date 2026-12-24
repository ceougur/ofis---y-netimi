HÜKÜM: GERİLEME / KARARA AYKIRI bulgu VAR (YÜKSEK 0 · ORTA 3 · DÜŞÜK 3)

Fark `71e6f0f..f5ae957`, `web/assets/admin.js`. Satır numaraları f5ae957'nindir. "Eski" = 71e6f0f, "yayın" = f721820.
Yöntem: gerçek `supabase/lisans.sql` yerel geçici PostgreSQL 16'da; operatör ucu taklit (yavaşlatma / hata verdirme); sayfa `web/vercel.json` güvenlik başlığıyla; Chromium. Aynı betik üç kopyada: `node /root/destek-ortam/dk-operator2/kosu.mjs <site|eski|yayin>`. Yeni sürüm koşusu çıkış 0. Ham çıktı `site2.log`, `eski.log`, `yayin.log`; görüntüler `site-S2/S3a/S4/S6/S7.png` (aynı klasör).

## Bulgular

### B1 — ORTA (gerileme + karara aykırı): Özet'in kutusu ile Kullananlar listesi ayrışıyor; Özet'teki "Lisans ver" eski kayıtla çalışıyor
Karar: K9 "Özet kutuları Kullananlar listesiyle aynı kaynaktan sayılır." · Kabul 12 "sekme sayısı · satır sayısı · Özet kutusu | üçü eşit".
Adım: Kullananlar açılır → bu arada yeni denemeler gelir ya da bir ofisin adı değişir → Özet'e geçilir → kutuya ya da "Lisans ver"e basılır. "Yenile"ye basılmaz.

| | eski | yeni | yayın |
|---|---|---|---|
| Özet kutusu / sekme / satır | 5 / 5 / 5 | **5 / 2 / 2** | 5 / 2 / 2 |
| sonradan gelen ofiste "Lisans ver" | form açılır | **hiçbir şey olmaz, ileti yok** | hiçbir şey olmaz |
| satırda "Yeni Ad Ofis", formda ve VT'deki lisansta | Yeni Ad Ofis, …77 | **Eski Ad Ofis, …01** | Eski Ad Ofis, …01 |

Neden: Özet kendi okuduğu listeyi artık önbelleğe yazmıyor (:660). Üstündeki açıklama "Kullananlar açılırken güncelini kendisi ister" diyor, ama Kullananlar (:722) ve "Lisans ver" (:609) `loadInstallations()` ile önbellekten okuyor.
Yayında da olan bir kusur; 71e6f0f bunu kapatmıştı, bu fark geri açtı.
Öneri: :722 ve :609'da `loadInstallations(true)`; :609'da hata ve "bulunamadı" iletisi. Bedeli açılış başına bir istek. (Öneri denenmedi.)

### B2 — ORTA (gerileme): kart beklenirken açılan form, kart gelince silinir; yazılanlar kaybolur
Kart artık her açılışta yanıt bekliyor (:782), beklerken ekranda işaret yok; geç gelen yanıt açık pencerenin üstüne yazıyor.
- İki kart: 1. ofise tıkla (yanıt 2,5 sn), 0,4 sn sonra 2. ofise tıkla, "Bilgileri düzenle"de not yaz. Yeni: 3 sn sonra ekranda 1. ofisin kartı, not kayıp. Eski ve yayın: kart hemen açılır, not durur.
- Özet: "Ayrıntı" (yanıt 2,5 sn), ardından "+ Yeni lisans" formuna müşteri yaz. Yeni: form gider, ofis kartı gelir. Eski: form durur. Yayın: liste henüz okunmadıysa aynı kayıp var.
- Kart beklenirken "Çıkış": yeni sürümde ofis kartı (ad, telefon) giriş ekranının üstünde açılır. Eski ve yayında açılmadı.
Koşul: yavaş yanıt. Öneri: `openInstallation`'da sıra numarası; bekleme sonunda daha yeni bir pencere / tıklama ya da çıkış varsa kart açılmaz.

### B3 — ORTA (gerileme): liste okunamayınca kart "Kayıt bulunamadı." diyor
Adım: Kullananlar açık, liste isteği bir kez 503 döner, satıra tıklanır. Yeni: kart açılmaz, bildirim "Kayıt bulunamadı." Eski ve yayın: kart açılır.
Neden: :782 asıl nedeni bildirir, :784 hemen üstüne yazar. Cümle yanlıştır: kayıt durur, okuma başarısızdır. İki satır önceden de vardı; ama artık her kart açılışı bu yola düşer.
Öneri: okuma hatasında yalnız asıl neden yazılıp dönülür.

### B4 — DÜŞÜK: kart güncel, açtığı lisans kartı değil
Lisanslar açılmış, sonra lisans başka yerde verilmişse kart "Lisanslı" der, "Lisansı aç" ise "Lisans bulunamadı." der; "Yenile"yle düzelir. Eskide kart bayat olduğundan düğme hiç çıkmıyordu. `openLicense` önbellekten okur (:994, fark öncesinde de öyle).

### B5 — DÜŞÜK: okunamayan kutu nedeni yazmıyor
Kutular "— okunamadı; Yenile'ye basın", hareketler "Hareketler okunamadı; Yenile'ye basın." der; sunucunun verdiği neden görünmez. İddia "nedenini yazar" idi.

### B6 — DÜŞÜK: "Tümü Hareketler sayfasında" tam doğru değil
1.000 giriş kaydı 1 güne sığınca Özet böyle der; Hareketler ise "daha eski hareketler bu listede yok" der.

## İddialar (baş mimar yorumları)
1. Kart güncel kaydı okur: ofis kartında DOĞRU. Dışarıda değişen ad, telefon ve yetkili nottan sonra VT'de korundu; eski ve yayın aynı adımda eskisini geri yazdı. Lisans kartında ve Özet'teki "Lisans ver"de DOĞRU DEĞİL (B4, B1).
2. Yalnız okunamayan kutu etkilenir: DOĞRU (liste, hareket, ikisi birden; "Yenile"yle düzeldi). Neden yazılmıyor (B5). Asıl özet isteği düşerse sayfa tek cümle olur, yayında da öyle.
3. 1.000 sınırı cümlesi: iki durum artık ayrılıyor, DOĞRU; B6 dışında.

## İşlem sonları ve istek sayısı
Deneme uzatma, engelleme, not, lisans verme, KVKK (Kullananlar ve Özet'ten) ile lisans silme: son satırlar, sekme sayıları ve VT üç sürümde aynı. Tek fark KVKK sonrası Özet: bilgisiz deneme satır olmaktan çıkıyor (K8 gereği).
Liste isteği (yayın → eski → yeni): Kullananlar'da kart açma 0 → 0 → 1; kart açıp uzatma / not / KVKK 2 → 2 → 3; Özet'te kart açma 1 → 0 → 1; Özet'te kart açıp not 2 → 2 → 3. Yineleme ya da döngü yok.
Kaydettikten hemen sonra aynı formda yazılan ikinci not, kart yenilenince kaybolur; üç sürümde aynı.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME (fark öncesinde de var)
- Yalnız operatör girişi varken Özet "Son 2 ayda hareket yok." der; Hareketler'de 5 (başka veride 486) satır görünür.
- Lisans kartının önbellekten okunması; kaydettikten sonra yazılan ikinci notun kaybı.

## DOĞRULANMADI
- B2'nin gerçek hayattaki sıklığı: canlı yanıt süresi ölçülmedi, 2,5 sn'yi betik verdi.

## DENENMEYEN
Önerilen düzeltmeler · engel kaldırma, lisans uzatma / engelleme / ayırma, internetsiz kod · telefon genişliği, Firefox / Safari · gerçek `web/api/operator.mjs` ve oturum çerezi (uç taklit) · kod ajanının testi · başka tarayıcı saat dilimleri. Eski ve yayın koşularında S6b adımı betik hatasıyla düştü (açık pencere sekmeyi örtüyordu); hüküm ona dayanmıyor.

Artık: `/var/tmp/dk-operator2-pg` (757 MB, sunucusu kapatıldı) ve `/root/destek-ortam/dk-operator2` (51 MB) silinmedi.
Yedek dalı: `claude/ajan-254-dk-operator2`.
