# 2.5.2 D5 TUR 3 — tasarım notu ve NASIL BOZULUR (koddan ÖNCE)

Taban: `t252-d5t3-taban` (feae49fcc — KİLİT 4b-3 + D4c TUR 2 + H1 + KC-36 + D5 TUR 2 ucu + D4c TUR 3 ucu + iki komşu test yaması). YALNIZ İSTEMCİ + testler + kılavuzun
Yıl Sonu Devri bölümü; sunucuya yazılmaz. Sunucu alanları `server/routes/devir.mjs` (renewStatusOf, lastRootRenew, publicRenew, 001 Bitir), `server/lib/devir/iletiler.mjs`
(DEVIR_YENILE_NEDENLERI, bakimKapisiIletisi), `server/app.mjs` (assertNotInMaintenance, maintenanceRefusal, requestRestart, devir.lastSwap) KODDAN okundu.

## 0. Neyin değiştiği (özet)

1. Yıl Sonu Devri › Durum: Devri Yenile düğmesi YALNIZ `archives[].yenile`'den. D5 TUR 2'nin yan etkisiz ön denetim isteği (`POST /api/admin/devir/yenile {uyari:false}` — Durum
   açılışında, 001'de) KALKAR (BM-D5T2-1 (3)). Pencere açılışındaki ön denetim (kullanıcı düğmeye bastığında uyarı metnini okumak için) KALIR — o istek kullanıcı eylemidir, durum okuması değildir.
2. 001'de Devri Yenile'nin bütün akışı: Bitir → `asama: "yeniden-baslatma-bekliyor"` → `sonuc.yenidenBaslatma.istendi`'ye göre iki cümle → yeniden başlatma → sonuç (`sonYenile`).
3. `sonYenile` (kök): ok:false → Durum'da dört alanlı kart (kalıcı) + bu tarayıcıda Bitir'i görmüş yöneticiye açılışta BİR KEZ pencere.
4. 503 'Şirket Bakımda' / 'Program Yeniden Başlatılmayı Bekliyor': D5 TUR 1'in bakım penceresi (dört alan) zaten var; bu turda YALNIZ e2e ile her yolda denetlenir, bulunan boşluk kapatılır.

## 1. (a) Durum alanı → ekran

| `yenile` | Düğme | Görünen cümle (pasif nedeni görünür yazı) | Dört alanlı kart | Ek |
|---|---|---|---|---|
| alan YOK (eski sunucu yanıtı) | açık (bakım satırı varsa pasif — eski davranış) | bakımda: "Bu şirkette şu an bir devir işlemi sürüyor; bitmesini bekleyin." | — | ön denetim isteği YOK (pencerede sunucu reddeder) |
| `{mumkun:true, durum:"hazir"}` | AÇIK | — | — | — |
| `{mumkun:false, durum:"suruyor", is}` | PASİF | "Devri Yenile: <neden.baslik>." | `neden` (Başka Bir Devir İşlemi Sürüyor) | **Oturuma Dön** düğmesi (`is` → yenileGoster; aynı bileşen `data-devir-yenile-izle`) |
| `{mumkun:false, durum:"yeniden-baslatma-bekliyor"}` | PASİF | "Devri Yenile: Program Yeniden Başlatılınca Uygulanacak." | `neden` (uyarır seviyesi — 'Neden Önemli') | — |
| `{mumkun:false, durum:"engel"}` | PASİF | "Devri Yenile: <neden.baslik>." | `neden` (her kod: bekleyen-hazirlik, devir-suruyor (başka şirket), bakimda, arşiv seçilemedi, kural-farki) | — |
| bilinmeyen `durum`, `mumkun:false` | PASİF | "Devri Yenile: <neden.baslik>." ya da neden yoksa "Devri Yenile şu an yapılamaz; sayfayı yenileyip yeniden deneyin." | varsa `neden` | ekran DÜŞMEZ |
| bilinmeyen `durum`, `mumkun:true` | AÇIK | — | — | — |

- Kart D5 TUR 1'in `iletiHtml` bileşeniyle (başlık + Ne Oldu / Neden Duruyor (uyarıda Neden Önemli) / Ne Yapmalı / Nereye); kod gösterilmez; neden koduna ya da şirket koduna BAĞLANILMAZ
  (görünüş yalnız `mumkun`, `durum === "suruyor" && is`, `neden` alanlarından).
- Kural: `mumkun !== true` → pasif (ör. `mumkun` gelmezse pasif — güvenli taraf).
- Durum kutusunun tazelenmesi: Yıl Sonu Devri sekmesi açılınca (`yukle`), Duruma Dön, Yeniden Dene, Vazgeç / Bitir sonrası ve yenileme işi bitince (`archives` yeniden okunur) — ek istek yok;
  sayfa açıkken başka sekmede başlayan oturum bir sonraki yüklemede görünür; tıklanırsa pencerenin ön denetimi sunucunun güncel reddini gösterir (bayat durumda yanlış işlem başlamaz).

## 2. (a) `sonYenile` → ekran

| `sonYenile` | Durum kutusu (001 seçiliyken — alan 001'in son yenilemesidir) | Açılış bildirimi |
|---|---|---|
| `null` | hiçbir şey | hiçbir şey |
| `{ok:true, yil, an, calisma}` | yeni satır YOK (arşiv satırında zaten "Yenilendi <an>") | işaret varsa ve `calisma` eşleşiyorsa bir kez bilgi bildirimi: "<yıl> yılının devri yenilendi; düzeltilmiş açılışlar program açılırken devreye girdi." |
| `{ok:false, yil, an, calisma, ileti}` | "Son Devri Yenileme Uygulanamadı" başlıklı bölüm: `ileti` dört alanla (sunucunun cümlesi AYNEN — 'şirket ve arşiv yenilemeden önceki hâline döndü') + "<gün saat>" | işaret varsa ve `calisma` eşleşiyorsa bir kez pencere (dört alan) |

- NE ZAMAN / KAÇ KEZ (gerekçe): kart Durum'da KALICI (alan bir sonraki 001 devir / yenile işlemine kadar sunucuda durur; Yıl Sonu Devri'ne bakan her yönetici görür — kaçırılmaz).
  Açılış PENCERESİ ise yalnız 001'de Bitir'e basıp sonucu 'yeniden başlatma bekliyor' gören TARAYICIDA bir kez: Bitir anında `localStorage['hof-devir-001-yenile']` = `{calisma, yil, an}`
  yazılır; açılışta (ana sayfa ve Yönetim) işaret VARSA bir `GET /api/admin/devir/archives` yapılır, `sonYenile.calisma` işaretle eşleşirse bildirim gösterilir ve işaret silinir; eşleşmezse
  (program henüz yeniden başlamadı) işaret kalır; 7 günden eski işaret istek atılmadan silinir. İşaret yoksa İSTEK YOK → devirsiz ve devirli her olağan açılışta DOM ve istek sayısı aynı.
  Her açılışta aynı uyarıyla yormaz (bir kez), kaçırmaz (Durum'da kalıcı).
- Yıl Sonu Devri işin sonucunu kendisi beklediyse (aşağıda §3) işareti o siler — aynı sonuç iki kez gösterilmez.

## 3. (a) 001 Bitir → yeniden başlatma → sonuç

| İş yanıtı | Ekran (Yıl Sonu Devri) |
|---|---|
| `state: "done"`, `asama: "yeniden-baslatma-bekliyor"`, `sonuc.yenidenBaslatma.istendi: true` | Başlık "Devir Yenilemesi Hazırlandı"; cümle: "<yıl> yılının devri düzeltmelerle yeniden yapıldı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program şimdi kendiliğinden yeniden başlatılıyor; hazır olunca bu ekran kendiliğinden yenilenir." + sürüyor göstergesi; sunucunun 'Program Yeniden Başlatılacak' uyarısı (dört alan) |
| aynı, `istendi: false` | aynı başlık; cümle: "… Program bu kurulumda kendiliğinden yeniden başlayamıyor: programı kapatıp yeniden açın. Yeniden açılana kadar bu şirkete kayıt girilemez." + uyarı kartı; bekleme YOK |
| yeniden başlama görüldü (sağlık yanıtının çalışma süresi küçüldü ya da bakım kaydı kalktı — D5 TUR 1'in `yenidenBaslamaBekle`'si; üst sınır 2 dk) | `archives` okunur → `sonYenile.calisma === yeniCalisma`: ok → "Devir Yenilendi" (bugünkü sonuç görünümü + kalıcı Devir Raporu + "Düzeltilmiş açılışlar program açılırken devreye girdi."); ok:false → "Devri Yenileme Uygulanamadı" + `ileti` dört alan |
| 2 dk içinde yeniden başlama görülmedi / sonYenile eşleşmiyor ve satır hâlâ `yeniden-baslatma-bekliyor` | "Program Henüz Yeniden Başlamadı" + D4c TUR 3 §13 cümlesi: "Program kendiliğinden yeniden başlamazsa kapatıp yeniden açın; düzeltilmiş açılışlar yeniden açılışta görünür. O zamana kadar ilk şirkette kayıt girilemez." + Durumu Yenile |
| sayfa yenilendi / sekme yeniden açıldı (iş bellekte, program yeniden başladıysa 404) | sekmede saklı iş `{tur:"yenile", id, yil, yeniCalisma, bekleyen:true}` → 404'te 'Durdu' DEMEZ; `archives` okunur, yukarıdaki satırlar |

## 4. (a) 503 → ekran

| Durum | İstek | Sunucu | Ekran |
|---|---|---|---|
| 001 yeniden başlatma bekliyor | 001'e her yazma | 503 `maintenance`, `ileti.baslik` "Program Yeniden Başlatılmayı Bekliyor" | D5 TUR 1'in bakım penceresi (başlık sunucudan, dört alan; 30 sn'de bir); pencere açıkken (form) formun kendi hatası = sunucunun birleşik Türkçe cümlesi |
| 002'nin takası sürerken 001 | ortak katmanın yazmaları (Yedek Al, Şirketler, Devri Yenile, Devri Geri Al, güncelleme) | 503 `maintenance` "Şirket Bakımda" (“002 · …” şirketinde …) | aynı pencere; Devri Yenile / Geri Al penceresinde dört alanlı kart. 001'in OLAĞAN kayıtları (kasa, cari, fatura) 503 ALMAZ (bakım şirket başına) — e2e bunu da sayar |
| bakım dışı | — | — | istek sarmalayıcısı BİREBİR (dosya değişmez) |

## 5. (b) NASIL BOZULUR → test

| # | Bozulma | Beklenen | Test |
|---|---|---|---|
| B1 | Durum açılışında Yenile ucuna istek gider (geçici okuma geri gelir) | 0 istek | e2e istek günlüğü + saf kaynak taraması |
| B2 | `mumkun:false` iken düğme açık | pasif + görünür neden | saf tablo + e2e (suruyor / bekliyor / engel) |
| B3 | `neden` gösterilmez / yalnız kod | başlık + dört alan; iç kod yok | saf + e2e metin taraması |
| B4 | bilinmeyen `durum` ekranı düşürür | ekran çizilir | saf (`durum:"yeni-durum"`) |
| B5 | 001 Bitir'den sonra başarı cümlesi ("yenilendi") hemen | "Hazırlandı" + istendi cümlesi | saf + e2e |
| B6 | istendi false iken "kendiliğinden yeniden başlıyor" | "kapatıp yeniden açın" | saf + e2e (yeniden başlatıcısız kurulum) |
| B7 | yeniden başlatmadan sonra 404 → "Devri Yenileme Durdu" | sonYenile'den sonuç | e2e (sayfa yenilenir) |
| B8 | `sonYenile.ok:false` gösterilmez | Durum kartı + açılışta bir kez | saf + e2e |
| B9 | açılış bildirimi her açılışta / devirsiz dosyada istek | işaretsiz istek yok; bir kez | e2e (iki açılış) + devirsiz DOM / istek |
| B10 | 503'te ham ileti / İngilizce / boş | başlık + dört alan | e2e (iki yol) |
| B11 | sayfa yenilenirken / ikinci sekme 001 bekleyişte | Durum 'bekliyor' kartı | e2e (ikinci sekme) |
| B12 | başka yönetici / yönetici olmayan | yönetici olmayan: sekme yok, arşiv şeridi var | e2e |
| B13 | açılışta hazırlık uygulanamadı → sayılar değişmiş görünür | sayılar önceki hâlle AYNI | e2e (veri tabanı + ekran) |
| B14 | Yenile'den sonra Devri Geri Al ekranı eski cümle | 'yenilendi' + yeniden başlatma cümlesi | e2e |
| B15 | dar ekran (390 px) / klavye (Tab / Enter / Esc) | kart sarılır, düğmeler erişilir | e2e (ekran görüntüsü + Tab) |
| B16 | devirsiz dosyada herhangi bir ekran değişir | DOM birebir | `senaryo-d5t2-devirsiz.mjs` ESKI = taban |

## 6. (c) DERS 59 — hangi yanlış kod bu testi geçerdi?

| Test | Beklenen | Ayırt ettiği yanlış yol |
|---|---|---|
| saf `yenileDugmesi` tablosu | her durum × mumkun ayrı satır; `suruyor` + `is` → Oturuma Dön; `engel` + `is` → YOK | yalnız `durum`'a bakan kod (bilinmeyen durum + mumkun:false açık kalırdı); yalnız `mumkun`'a bakan kod (Oturuma Dön'ü hiç ya da engelde de gösterirdi) |
| saf `yenileSonucu` | istendi true / false iki ayrı cümle; asama yoksa eski sonuç | istendi'yi okumayan kod; 001'i de "yenilendi" diye gösteren kod |
| saf `sonYenileSonucu` | işaret calisma'sı eşleşmezse null; ok:false → ileti | calisma'ya bakmadan her açılışta gösteren kod (eski bir başarısızlığı yeniden gösterirdi) |
| e2e 001 açılış | yeni yılın Düzeltilecek Cari açılışı 900 (önceki 700; veri tabanı ↔ ekran) | Bitir'i uygulamayan (700), yeniden başlatmadan önce ekranda 'yenilendi' diyen (ekranda 700 görünür) |
| e2e uygulanamadı | açılış 700 KALIR, sonYenile.ok false, kart görünür | uygulanamadı iletisini gösterip veriyi değiştiren / iletisiz kalan kod |
| e2e 503 | Yedek Al 503 iken yedek sayısı aynı, takastan sonra +1; 001'in kasa kaydı takas sürerken 200 | 503'te yedek alan ya da 001'in olağan kaydını da reddeden kod |
