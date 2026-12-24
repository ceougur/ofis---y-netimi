YÜKSEK / ORTA bulgu VAR (1 YÜKSEK, 4 ORTA, 2 DÜŞÜK)

İncelenen: ccc2fc040; eski: t255-taban (b1d28b5cc). Betikler ve ham çıktılar: /root/destek-ortam/dk-kucuk-e/b/ (<ad>.mjs, <ad>.log), görüntüler ../ekran/.

# Bulgular

## YÜKSEK-1 (K8) — 2.5.4'ten gelen kullanıcının yetki paneli dokunmadan kaydedilince kişi yeni yetki kazanıyor
- Aykırı olduğu karar: "ekranda kutusu olmayan yetki kişinin kaydında AYNEN taşınır".
- Örnek: (1) 2.5.4'ün gerçek Yönetim ekranından muhasebe rolünde kullanıcı aç. (2) Veriyi yeni sürümle aç. (3) Kullanıcının yetki panelini aç, hiçbir kutuya dokunmadan Kaydet.
- Kayıt önce `{"add":["bank.granted"],"remove":["bank.statement","bank.reconcile"]}`, sonra `{"add":["bank.granted"],"remove":[]}`. Etkin yetki: avukat ve muhasebe +2, özel rol +1 (bank.reconcile). Personel ve gizli EKLİ yetkili kullanıcı değişmedi. (b1)
- Etkisi canlı: POS "Onayla" ucu (bank/pos/items/confirm) bu iki yetki kaldırılmışken 403 "Bu işlem için yetkiniz yok", kaldırma boşalınca yetki kapısını geçiyor (404 "POS bulunamadı"; bilerek olmayan POS verildi). (k5b)
- Bildirim "yetkiler kaydedildi (rolün varsayılanı)" diyor; panelin hapı "−2" iken özeti "Rolün varsayılan yetkileri".
- Eski ekran: gizli anahtarı yine remove'a yazdığı için kayıt aynı kalır (eski admin.js:275, KODDAN; eski ekranda koşulmadı).
- Neden: client/assets/admin.js:276-282 `saved` yalnız `add` için taşınıyor; :628 yalnız `user.grants?.add` veriliyor.
- Düzeltme: grantsFrom'a `user.grants`ın tamamını ver, remove'a `saved.remove.filter(key => !shown.has(key))` ekle. Bu, 2.5.4'ün yanlış kaldırdığı iki yetkiyi de kalıcı bırakır → aşağıda soru 1.

## ORTA-1 (K5) — 'Şirket Bakımda' penceresinin düğmesi başka şirketi açıyor
- Örnek: 002'de Devri Yenile oturumu açık; yönetici 001'in Yönetim sayfasında yedek alıyor → 503, pencere "“002 · İkinci Ofis” şirketinde devir yenileniyor". "Yönetim › Yıl Sonu Devri" düğmesi `/admin.html?sirket=sirket-001#devir` açıyor: "Şirket: 001 … Bu şirketin henüz devri yapılmadı." ve "Yıl Sonu Devrini Başlat" düğmesi. (b4y, k5-bakim-acilan.png — bakıldı). Tek sekme açılıyor.
- Eski: düğme hiçbir şey açmıyordu (0 sekme). Yani düğme yeni çalışıyor ama yanlış yere gidiyor.
- Neden: client/assets/hof-devir.js:807-812 sayfanın şirketini (HOF.companyId) yazıyor; bakımdaki şirket yanıttaki `maintenance.companyId`de (server/app.mjs:793-812).
- Düzeltme: pencere açılırken bu kimliği düğmeye taşı, adreste önce onu kullan.

## ORTA-2 (K5) — kilit penceresinin cümlesi yanlış gün söyleyebiliyor
- Örnek: devirden önce kilit 15.12.2026; düzeltme oturumunda pencere "Bitir, kilidi yeniden 15.12.2026 gününe alır" diyor (kilit 25.12'ye alınmışken de; b4y). Bitir'den sonra canlı ve arşiv kilidi 31.12.2026 (k5y, c ve d durumları).
- Eski cümle de 15.12'yi yazıyordu ("yeniden 15.12.2026 gününe alın"); yeni olan, programın bunu KENDİSİNİN yapacağı sözü. Sonuç daha sıkı kilit; veri etkilenmiyor.
- Yer: client/assets/hof-devir.js:662 ve :708; geri alma server/routes/ledger.mjs:899-917 yalnız kilit geri çekilmişse çalışıyor.
- Düzeltme: gün yazmamak ("Bitir, kilidi kendisi geri alır"); reddin cümlesindeki "kilit cümlesinde gün yazılmaz" kararıyla da aynı olur.

## ORTA-3 (K9) — görev satırındaki YENİ 'Kayda Git' başka kişinin kartını açabiliyor
- Örnek: birinci çalışma sayfasında 2026/12 = Nil Er; "Nil Er'i ara" görevi bu karttan açılıyor. Yeni çalışma sayfası açılıyor, orada 2026/12 = Mehmet Başka. Görevler'de satır "kayıt 2026/12 Kayda Git"; basınca Mehmet Başka'nın kartı açılıyor. (b8, k9-iki-sayfa.png)
- Eski görev listesinde bu düğme yoktu. Zil aynı durumu `foreign` / `session` bilgisiyle ayırıyor (hof-alerts.js:440, 641); görevde bu bilgi yok.
- Yer: client/assets/hof-workspace.js:845-848. Ön koşul seyrek: iki çalışma sayfası + aynı Dosya No.
- Düzeltme: birden çok çalışma sayfası varsa satırda kişinin adını da göster ya da düğmeyi koyma.

## ORTA-4 (K11) — dokunulmamış kutu başkasının notunu eziyor
- Aykırı olduğu karar: "Notu Kaydet dokunulmamış kutuyu yazmaz".
- Örnek: iki bilgisayarda aynı kart açık. Yönetici "Müvekkil 14:00'te aradı" kaydediyor; Derya kutuya dokunmadan Notu Kaydet'e basıyor → kayıtlı not "tablo açıklaması". İkinci örnek: "Not B" kaydedildikten sonra Derya'nın eski kutusu "Not A"yı geri yazıyor. (b6y)
- GERİLEME DEĞİL: eski kod aynı sonucu veriyor (b6e). Yeni koşul yalnız "hiç not yokken" durumunu kapatmış; bu yüzden iddia bu durumda tutmuyor.
- Bir ayrı koşuda (b5y) not korundu, "Not değişmedi" çıktı; Derya'nın notları o ana kadar yenilenmemiş görünüyor, nedeni ayrıca incelenmedi.
- Yer: client/assets/app-b419c601a3.js satır 223, `gt[Z.id]===void 0&&B===hofB0.current`.
- Düzeltme: koşulu `B===hofB0.current` yap, kaydettikten sonra `hofB0.current=B`.

## DÜŞÜK-1 (K6) — İtalya sabit hattı
"+39 (0)6 1234 5678" önce 390612345678 (doğru), şimdi 39612345678 (yanlış; İtalya'da sıfır düşmez). Karar metni uygulanmış, ama "önceden doğru okunan numara değişmez" bu yazılışta tutmuyor. Düzeltme: 39'u dışarıda bırakmak (soru 2).

## DÜŞÜK-2 (K10) — büyük harf
Gecikmesi olmayan caride "Sayın Vadesi Gelmemiş, Güncel borcunuz…": virgülden sonra büyük harf.

# Hükümler
- K1 ÇÜRÜTÜLEMEDİ: 497 uç, üç adres biçimi; ortak uçlar dışında 200 yok. Ekranda kart 1366 ve 390'da, iki düğme çalışıyor. Telefonda beş sekme "Yetkili olduğunuz şirket yok; yöneticinize başvurun."; yetki verilince yenile ile açılıyor (b7). Şirket silinince açık masaüstü penceresinde 3 sn içinde uyarı görülmedi; sayfa yenilenince kart geliyor.
- K2 ÇÜRÜTÜLEMEDİ: çift, kayıtsız, boş ve bozuk yetki kaydı 001'i görüyor.
- K3 ÇÜRÜTÜLEMEDİ: 10.000 görev, 3 kullanıcı × 11 süzgeç; sayı ve sıra bağımsız hesapla aynı, yabancı görev 0, en yavaş yanıt 75 ms (eski en çok 12 ms, ama eksik satırla). Eskide 247 görevin 0'ı geliyordu. Eşzamanlı atama denenmedi.
- K4 ÇÜRÜTÜLEMEDİ: tablo yenileniyor; süzgeç, açık kart, yarım yazı ve odak kalıyor (sıralama denenmedi).
- K5 KISMEN ÇÜRÜTÜLDÜ: ORTA-1, ORTA-2. Ret cümlesindeki adım ve Bitir doğru. 2.5.4 koduyla devredilmiş 001 ve 002'de yeni kodda Devri Yenile → düzelt → Bitir: kilit 31.12, bakiye 250 (k5b). Vazgeç kartları doğru başlıkta; 0 nedende rozet kırmızı değil.
- K6 ÇÜRÜTÜLEMEDİ, DÜŞÜK-1 dışında: 113 yazılış + 40.000 rastgele; (0)'sız yazılışta fark 0.
- K7 ÇÜRÜTÜLEMEDİ: okunmadan düğme pasif, Enter ve zorla tıklama yazmıyor; okuma düşünce neden yazıyor.
- K8 ÇÜRÜTÜLDÜ: YÜKSEK-1.
- K9 KISMEN ÇÜRÜTÜLDÜ: ORTA-3. İç kod görünmüyor; silinmiş kayıtta düğme yok; Kaydı Sil ve belge reddi adları doğru.
- K10 ÇÜRÜTÜLEMEDİ, DÜŞÜK-2 dışında.
- K11 KISMEN ÇÜRÜTÜLDÜ: ORTA-4. DEPOZİTO 25.000,00; paket farkı yalnız beş yama.
- K12 ÇÜRÜTÜLEMEDİ: dört sayfa × 1366 / 1024 / 390; taşma yok (Taksit 390'da bilinen 7 px).

# Karar çelişkisi
GECMIS-KARARLAR, CHANGELOG, 2.* belgeleri ve BANKA-MODULU-PLAN anahtar sözcükle tarandı (baştan sona okunmadı): pakete aykırı eski karar görülmedi. BANKA-MODULU-PLAN.md:1425 bank.reconcile'ı avukat / muhasebe yetkisi sayıyor; soru 1'de B'yi destekler.

# KULLANICIYA SORULMALI
1. Muhasebecinizi 2.5.4'te açtınız; program, ekranda göstermediği "POS tahsilatını onayla" yetkisini siz istemeden kaldırmış. Yeni sürümde ne olsun? A) Kaldırılmış kalsın, siz bir şey değiştirmeden yetki değişmesin (ÖNERİ; bugünkü karara uyan). B) Bu yetki güncellemede herkese bir kez, bilerek ve bildirilerek geri verilsin.
2. İtalya'daki müşterinin telefonu "+39 (0)6 …" yazılmış. A) İtalya'da sıfır korunsun (ÖNERİ). B) Uç durum böyle kalsın (BİLİNEN SINIR).

# SONRAKİ SÜRÜME (önceden de vardı ya da programı değiştirmiyor)
- Dosya No'suz kayıtta Kaydı Sil onayı "—" yazıyor. '+49-(0)-…', '( 0 )' yazılışları okunmuyor. Silinen not tablodaki açıklamayı gizliyor (eskide teyit edilmedi).
- 2.5.4'te tek şirketi önceden silinmiş ve 001'de çalışan kullanıcı güncellemeden sonra 'Şirket Yetkisi Yok' görür (karar gereği) → sürüm notuna bir cümle.
- Test eksiği: test/kucuk-255.test.mjs YÜKSEK-1, ORTA-1…4 durumlarını sınamıyor; 1. satırında andığı test/e2e/senaryo-kucuk-255.mjs depoda yok.

# DOĞRULANMADI
- Forma geç gelen ikinci okuma, kullanıcının değiştirdiği seçimi ezebilir (koddan kuşku; üretilmedi).
- Aynı Dosya No'lu iki çalışma sayfasında notların da karışması (bakılmadı).

# DENENMEYEN
Düzeltme oturumunun süresinin dolması; Bitir'in reddedilmesi; eşzamanlı görev atama; şüpheli alacaklı cari metni; uzaktan görüntüleme; Windows; tam npm test ve paketin kendi testleri (görev gereği koşulmadı). k5b'nin ilk koşusunda 001 adımı 503 aldı: betiğim adresi yanlış kurmuştu, düzeltip yeniden koştum.

SÜREN KOŞU: yok
