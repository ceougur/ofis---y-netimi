GERİLEME / KARARA AYKIRI bulgu VAR (1 gerileme: B1)

# 2.5.4 dar kontrol — PENCERELER payı (t254-son1..t254-son3)

## B1 — Çek / Senet Ödeme Yap: hesabı pasife alınmış evrakta pasif hesap SEÇİLİ geliyor, ödeme 400 (KABUL → RET)
- Önem: görev tanımına göre YÜKSEK (kabul / ret farkı); etkisi sınırlı: ileti açık, kullanıcı başka hesap seçebiliyor. Para yazımı yanlış değil.
- Aykırı: iddia (2) "YENİ kayıtta pasif hesap / POS hiçbir listede görünmez" — ödeme yeni kayıttır.
- Örnek: (1) Denizbank'ı aç (Çek Kullan). (2) O hesaptan 187,35 TL verilen çek yaz. (3) Denizbank'ı pasife al (program izin veriyor). (4) Çek kartı → Ödeme Yap → dokunmadan Ödemeyi Kaydet.
- 2.5.3 ve t254-son1: liste Ziraat / Garanti / Akbank, "» Ziraat" seçili, bakiye satırı var; 200, çek "paid", fiş 18735 kuruş Ziraat'ten.
- t254-son3: listede "» Denizbank · Eski Çek Hesabı (DNZ-CEK) · Pasif" seçili, bakiye satırı yok; 400 "Denizbank · Eski Çek Hesabı pasif; bu hesaba hareket girmek için önce Banka → Hesaplar'dan Etkinleştir."; kayıt yok. Önerilen hesabı pasif olan verilen SENETTE (318,15) ve tek etkin hesap kaldığında (287,35) da aynı.
- Yer: client/assets/hof-cheques.js:429-431 (`value: own` = çekin hesabı, yeni ödeme) + client/assets/hof-bank.js:2948 (`recordedAccount` her `value`yu kaydın hesabı sayıyor).
- Karar: docs/GECMIS-KARARLAR.md:1413-1418 çekte hesap öndolu, senette hesap yalnız öneri; ikisi de pasif hesapla ödemeyi reddettirmeyi istemiyor.
- Etkin hesabı kullanıcı kendisi seçerse 200 (c3, C6: 190,00 TL Garanti'den).
- En küçük düzeltme: ödeme penceresi pasif hesabı istemesin — pasif seçenek yalnız düzeltmede (ör. attachPicker'a yeni kayıt işareti; ya da actionForm'da `value` yalnız etkin listedeyse).
- Betik: /root/destek-ortam/dk2-ekran/a1.js; çıktı cikti/a1-{yeni,eski,v253}.txt (P1, P2, P3).

## B2 — DÜŞÜK: POS'u pasif satışta başka POS seçip geri dönünce taksit sayısı 3 → Tek Çekim, Kaydet 400
- Aykırı: hof-bank-pos.js attach yorumu "başka POS seçilince de listede kalır (geri dönülebilsin)". Örnek: 395,60 TL, Eski POS 3 taksit; POS pasif; Düzelt → Ziraat Fiziki POS → yine Eski POS → Kaydet.
- Yeni: posInstallments "1", 400 "Eski POS pasif; bu POS'a tahsilat girmek için önce POS kartından Etkinleştir."; veri değişmez. Not kutusu "kayıt bu POS'ta kalır" diyor. Eski / 2.5.3: pasif POS listede hiç yok (geri dönülemez).
- Yer: hof-bank-pos.js:846 ve 901-905 (read, taksit sayısını seçilen POS'un oranlarından geri okuyor). Öneri: kaydın POS'una dönülünce kaydın taksit sayısı gelsin. Seyrek; 2.5.5'e kalabilir.

## İddialar
1. DOĞRU: 0,0745 ve 1.234,5678 dokunmadan kaydedilince VT farkı 0 (ürün, giriş, çıkış); "1.234,5678", "1234.5678", "0.0745", "1.234" (=1234), "0", "" doğru okunuyor; tutar fiyatla değişiyor (1000 × 0,0745 = 74,50).
2. KISMEN: düzeltmeler doğru (cari tahsilat / ödeme / karta iade, taksit tahsilat / iadesi, stok giriş / çıkış / POS iadesi; etkin POS yokken de; Havale → Nakit → Havale; VT farkı 0). Yeni tahsilat, ödeme, stok ve verilen çek pencerelerinde pasif yok; ÇEK / SENET ÖDEMESİNDE VAR (B1).
   Not: pasif BANKA hesabındaki satır etkin hesaba da taşınamıyor (400 "Önce … Etkinleştir"); kural eskiden de böyle. Pasif POS'tan etkin POS'a ve nakde geçiş çalışıyor.
3. DOĞRU: boş öneri dokunmadan ve senet → çek → senet sonrası boş; çek → senet ve yeni senette önseçim var.
4. DOĞRU: plans.view'i olmayan kullanıcıda alt gruplu / yalnız gruplu / grupsuz / adı değişmiş grup korunuyor; boşaltma ve değiştirme çalışıyor. Pencere açıkken grup silinirse 400 "Seçilen grup artık yok; listeyi yenileyin."
5. DOĞRU: 7 sütun × (liste, kart) dokunmadan istek yok; değiştirme, boşaltma, eski değere döndürme yazılıyor; eş zamanlı değişiklikte soru çıkıyor; yeniden yüklemede dokunulmayan yeni değeri, elle düzeltilen kendi değerini gösteriyor (t254-son1'de dokunulmayan da eski değerde kalıyordu).
6. DOĞRU: Enter / Tab / Shift+Enter / Shift+Tab / Esc / tıklayıp çıkma / formül çubuğu / F2 → çubuk: istek yok, satır sonu korunuyor (CRLF dahil). Düzenleme, boşaltma, yapıştırma, geri al yazıyor.
7. DOĞRU: formModal çağıranlarda üçüncü parametreyi başka amaçla kullanan yok (kod taraması); mobil yalnız forms.*.ids okuyor (yazma.js:158-160). Yetki: /bank/choices artık Personel'e pasif hesabın adını / kodunu ve pasif POS'un oranlarını da döndürüyor (2.5.3: 7 etkin hesap; şimdi + VAK-ESKI, + Eski POS 2 / 3). Etkinler için zaten açık olan bilgi türü, bakiye yok, ekranda yalnız kendi satırında: bulgu saymadım.

## Karar çelişkisi
Taranan: GECMIS-KARARLAR, DURUM-VE-DEVAM, BANKA-MODULU-PLAN, 2.5.4 hariç 2.*-IS-LISTESI (pasif hesap / POS). B1 dışında çelişki yok. BANKA-MODULU-PLAN:1731 "Pasif hesap → 400" sunucuda korunuyor.

## Testin dişi
İki ekran senaryosu yalnız DÜZENLEME pencerelerini açıyor: "attachPicker pasif hesabı her yeni kayıtta gösterir" yanlış kodu bu iki senaryodan geçer; B1 bu yüzden görünmedi. Eksik adım: pasif hesaplı çek / senette Ödeme Yap.

## KULLANICIYA SORULMALI
Yok. B1'de önceki davranışa dönmek yeter. Bilgi: önceki davranış, pasif hesabın çekinde kendiliğinden varsayılan hesabı (Ziraat) seçiyordu.

## SONRAKİ SÜRÜME (t254-son1'de de aynı)
- Hesaplanmış formül hücresine (KALAN 5.100) elle değer yazınca yanlış "Bu alan siz bakarken değişti … 5000,00" sorusu.
- Grubu boşaltıp aynı grubu yeniden seçince alt grup boş kalıyor.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Google Sheets eşitlemesi; silinmiş hesap; toplu tahsilat; Kasa hareketi / Kasa ↔ Banka pencereleri; kayıt kartının eski tahsilat düzeltmesi (hof-workspace.js:421); çek tahsil penceresinde pasif hesap; mobil ekran (yalnız kod okundu); KDV dahil / hariç (stok penceresinde yok, fatura kapsam dışı); KMH dışında hiç etkin hesap kalmaması (Ziraat bekleyen POS yüzünden pasife alınamadı); Windows. 2.5.3'te yalnız a1 (çek ödeme) ve c4 (yetki), t254-son1'de a1, a3, b1 koşuldu.

Betikler ve çıktılar: /root/destek-ortam/dk2-ekran/{a1,a2,a3,a4,b1,b2,c1,c3,c4}.js, cikti/. a3'ün S4 "preturn card" adımı betik hatasıydı, düzeltilip yeniden koşuldu.
