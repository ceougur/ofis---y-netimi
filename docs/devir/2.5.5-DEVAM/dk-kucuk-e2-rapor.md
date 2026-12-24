HÜKÜM: YÜKSEK bulgu YOK; ORTA bulgu VAR (2). İncelenen: a92a40d50..0856c9717.
Betikler: docs/devir/2.5.5-DEVAM/dk-kucuk-e2-betik/ (koşu: `bash /root/destek-ortam/dk-kucuk-e2/kos.sh <ad> 300`; ham çıktı /root/destek-ortam/dk-kucuk-e2/<ad>.log, resimler ekran-*). "Eski" = a92a40d50.

## Bulgular
**ORTA-1 (F5; bu farkın getirdiği gerileme) — Kaydedilemeyen not, yeniden basınca da kaydedilmiyor; "yazıyı değiştirmediniz" deniyor.** (f5b.mjs)
1. Kartta "ilk not" yaz, Notu Kaydet. 2. Kutuyu "Müvekkil 5.000 TL ödeyecek" yap, bağlantı kesikken Notu Kaydet: "Görüşme notu kaydedildi" + "Not merkezi sunucuya kaydedilemedi". 3. Bağlantı gelir, eşitleme döner. 4. Kutu aynı, Notu Kaydet'e yeniden bas.
- Eski: "Görüşme notu kaydedildi", veri tabanı v2 "Müvekkil 5.000 TL ödeyecek". Yeni: "Not değişmedi. Kutudaki yazıyı değiştirmediniz…", veri tabanı v1 "ilk not"; sayfa yenilenince kutuda "ilk not", yazılan kaybolur.
- Arada eşitleme dönmezse not İKİ kodda da yazılmıyor (eski "kaydedildi" diyor, yeni "değiştirmediniz" diyor; ikisi de yanlış).
- Neden: client/assets/app-b419c601a3.js dt() `hofB0.current=gt[Z.id]=B` değerini sunucu yanıtından önce koyuyor; client/assets/hof-boot.js:158 catch yalnız bildirim veriyor.
- En küçük düzeltme: catch'te o anahtarın yerel değeri öncekine döndürülür ve "gönderilemedi" işareti konur; dt() işaret varken "Not değişmedi" demez, yeniden gönderir.

**ORTA-2 (F4; fark öncesinde de aynı, düzeltme eksik; 2.5.4'te bu düğme yok, 2.5.5 ile geliyor) — Tek çalışma sayfası varken Kayda Git başka kişinin kaydını açıyor.** İki yol:
- (a) Çok sekmeli Excel, tek sayfa (f45.mjs): "Dosyalar" sekmesinde 2026/12 Nil Er, "Arşiv" sekmesinde 2026/12 Mehmet Başka. Görev 2026/12 için; Kayda Git → Nil Er (yeni ve eski).
- (b) Sayfa silinmiş (f4c.mjs): "Rehber" sayfasındaki 2026/12 Rehber Kişi'nin kartından "Rehber Kişi'yi ara" görevi verilir; Rehber sayfası silinir; tek sayfa kalır; düğme çizilir ve Nil Er'i açar (yeni ve eski).
- client/assets/hof-workspace.js:845-860, 879-880. En küçük düzeltme: Dosya No'lu görevde düğme, HOF.data.rows'ta o anahtar tek SEKMEDE geçiyorsa çizilsin ((a) kapanır). (b) görevin sayfası saklanmadan ayırt edilemez.

## İddialar
- F1 DOĞRU: 19 kullanıcı (v2.0.26 → v2.5.4 gerçek göç, 4'ü 2.5.4 ekranından kaydedilmiş, gizli yetkinin 7 birleşimi, bilinmeyen anahtar, eski dizi biçimi): dokunmadan kaydette değişen yeni 0, eski 6. Tek kutu 8/8 yalnız o yetki; rol değiştir + kaydet 6/6; Rol Varsayılanına Dön, Tümü, yeni kullanıcı, özel rol düzgün. Bilinmeyen anahtar kayıttan düşer, etkisi yok. Kutu kapalı: ekranda neden yazısı, sunucu 403; açık: Onayla çalıştı, bekleyen net 10.237,50 → 0.
- F2 DOĞRU: devir / Geri Al (002) ve Yenile (001) × Yönetim 001, Yönetim 002, ana sayfa kendi ve öbür: 12 hücre, hepsinde tek sekme ve bakımdaki şirketin Yıl Sonu Devri. Yönetici olmayanda düğme yok, düz yazı. Bakım, programın kendi kütüğüyle açıldı (gerçek devir işi sürerken değil).
- F3 DOĞRU: v2.5.4 ile devredilmiş 001 ve 002, kilit 15.12.2026; oturumda 10.12'ye alınıp 11.12 kaydı girildi. 002 Vazgeç, 002 Bitir, 001 Bitir + yeniden açılış: arşiv kilidi 31.12.2026. 001 Vazgeç denenmedi.
- F4 KISMEN YANLIŞ: ORTA-2. İki sayfada düğme yok, Dosya No'suz kayıtta doğru.
- F5 KISMEN YANLIŞ: ORTA-1. Dokunmama, yazma, yeniden basma, silme, tablo değişmesi, kart geçişi, öbür bilgisayar: 10 adım doğru.
- F6 bu fark için DOĞRU: 262.440 yazılışta yalnız 39'lu numaralar değişti. Üç okuyucu olağan yazılışlarda aynı; ayrışma yalnız bozuk yazılışta (ülke kodundan sonra satır sonu, "+90-(0)-500…") ve eskide de var.
- F7 DOĞRU: 4 hazır metin × 7 cari durumu × firmalı / firmasız. Programda kayıtlı şablon yok; pencereye elle yazılan metinde "{Bakiye}" vb. aynen.
- F8 DOĞRU: dört yerleşik rolün yetkileri v2.5.4 ve a92a40d50 ile aynı; katalogda yalnız bank.reconcile'ın adı ve açıklaması değişti. Bütün ekranlar gezilmedi, fark okumasına dayanır.

## DÜŞÜK
- Kod "(0)" kuralını a92a40d50'de getirdi; 2.5.4'te doğru okunan "+225 (0)7…", "+242 (0)6…", "+378 (0)549…", "+379 (0)6…" sıfırını yitirdi (bu ülkelerde sıfırın numaraya girdiği bilgim, belgeden okunmadı). "+39 (0) 347…" ise artık 390347… (İtalyan cebi 0'sız yazılır; 2.5.4'te de böyleydi). Seyrek.
- Silinmiş kaydın görevinde yalnız numara kalıyor, silindiği yazmıyor; sil öncesi açılmış sayfada düğme kaydı hâlâ açıyor.

## Karar çelişkisi
- GECMIS-KARARLAR.md:920-923, AYNEN: "İSTENEN: Kayda Git = uyarının sayfasına geç + o kaydı listede seç, görünür yere kaydır ve sağdaki detay kartında aç". F4 çok sayfada düğmeyi hiç çizmiyor. O karar uyarılar için; görevde sayfa saklanmadığından yerine getirilemiyor. Aykırılık değil, eksik kalan yarısı.
- BANKA-MODULU-PLAN.md:1425 yetkinin adını "Mutabakat Yapma" yazıyor, kapsamında "valör onayı" var. Yeni ad bugünkü işe uygun; ekstre gelince ad yeniden genişletilmeli.
- F2, F3, F5, F6, F7 için aykırı karar bulunmadı (aranan sözcükler: Kayda Git, Mutabakat Yapma, bank.reconcile, görüşme notu, Kişiye Özel Yetki). Telefon ve WhatsApp kararları ayrıca aranmadı.

## KULLANICIYA SORULMALI
Ayşe'ye "Rehber" sayfasındaki 2026/12 için görev verdiniz; "Dosyalar" sayfasında da 2026/12 var, başka kişi. A) Görev, verildiği sayfayı ve sekmeyi saklasın; Kayda Git hep doğru kişiyi açsın (eski görevlerde düğme yalnız kesinse) — ÖNERİ, ama yeni bilgi saklar, sonraki sürüme uygun. B) Yalnız aynı numara iki sekmede geçince düğme çıkmasın; silinmiş sayfa durumu BİLİNEN SINIR — bu sürüm için yeterli.

## SONRAKİ SÜRÜME
- Yetki paneli açıkken başka yönetici aynı kullanıcıdan Kasa Yönetimi'ni kaldırırsa, panelde dokunmadan Kaydet onu geri veriyor (yeni ve eski aynı; f4b.mjs).
- Serbest sayfa satırına bağlı görevde "kayıt serbest:fr99…" iç kodu yazıyor (yeni ve eski aynı; görev API'den verildi).
- SÜRÜM NOTU: 2.5.4'te yetki penceresinden kaydedilen avukat / muhasebe kullanıcısı POS geçişi onayını sessizce yitirmişti (AVK3, MUH2'de üretildi). Güncelleme bunu geri vermez, kutuda "kaldırıldı" görünür; yönetici açmalı.

## Paketin testlerini geçen yanlış kod
F5 testi başarısız kaydı hiç denemiyor; F4 testi tek sayfada tek sekme kullanıyor. ORTA-1 ve ORTA-2 bu yüzden görülmemiş.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Gerçek devir işi tam sürerken bakım penceresi; yalnız bir şirkete yetkili kullanıcı (yetki ucu 404 verdi, kısıt kurulamadı); 001 Vazgeç; 390 piksel; Windows; WhatsApp metninin pencerede okunması (metin işlevi kaynaktan koşuldu); tam npm test.
