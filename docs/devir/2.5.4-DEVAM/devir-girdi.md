# 2.5.4 `devir` paketi — iş emri (kod ajanının tek kaynağı)

Taban: 2.5.3 (satır numaraları 1b62dd023'te doğrulandı; kayarsa metinle bulun). Devirde WhatsApp durdurma bu paketin işi DEĞİL.

## 1. KARARLAR
- KULLANICI 27.11.2026, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program". Kural: devri durduran her neden ne oldu / neden duruyor / ne yapmalı / nereye gidilecek diye yazılır; iç kod ve İngilizce ileti yok; Devir Raporu'nda da.
- KULLANICI 12.12.2026 (Dönem Kilidi beklemesi), AYNEN: "diğer sürümde daha fazla iyileştirme olabilirmi bakarız". Plan: yalnız ekran; hız çalışması yok.
- S-254-D3 = B (öneriyle uygulandı): onay kutusu her yoldan şirket koduyla dolu gelir.
- BAŞ MİMAR (plan, ikinci çürütme): Geri Al sonucu seçili şirketin KENDİ dosyasından okunur; bütün 'denetimi yinele' adımları tek düğme adını söyler; 'Not' kutusu kısalır; kilit yazısı 'program geç yanıt verebilir' der ('kimseye yanıt vermez' yanlıştır).
- BAŞ MİMAR KARARI (22.12.2026): aynı eski söz dondurma ve KDV dışındaki devir iletilerinde de değişir (3.1'in tablosu).

## 2. BUGÜN NASIL
- Ön denetim adımları "Ön İzleme'yi yeniden başlatın" der; programda bu adda düğme YOK, düğmenin adı 'Yeniden Denetle' (client/assets/hof-devir.js:1032). Sözler: server/lib/devir/preflight.mjs:20, 404, 439, 452, 627; server/lib/devir/iletiler.mjs:200, 215, 234, 254, 262, 316, 319, 352, 391, 430, 444, 509; server/routes/devir.mjs:425, 436. Yenile'de çeviri: preflight.mjs:37–50 (`yenileAdimi`).
- Rapor: report.mjs:284 "… — Kapanış Öncesi / Sonrası" üç sayı sütununu (öncesi, sonrası, fark) eksik adlandırır. report-pdf.mjs:228–241 özet kutusunda 7 puntoda sığmayan değeri "…" ile keser (dikeyde Cari Bakiye Tipi, Veri Sürümü, Not).
- Geri Al: hof-devir.js:1793–1826 sonucu okumadan 'Devir geri alındı.' yazar (program kendiliğinden yeniden başlayamadığında ve açılışta uygulanamadığında da). Sonuç `devir.lastUndo` ayarında durur (server/lib/devir/undo.mjs:403, 452, 458); routes/devir.mjs:278 `lastUndoOf` okur, Durum'da gösterilmez.
- Onay kutusu: hof-devir.js:1892 doldurur; sayfa yenilenip Onay adımına dönülünce boş (~:860 `yazilanKod: ""`).
- 'Nereye' düğmesi: yalnız Yönetim'de bağlı (:1670, 1842, 1885). Ana sayfadaki pencerelerde (:602, 684, 697, 739, 806) basınca bir şey olmaz; :634 tek hedefi aynı sekmede açar.
- Dönem Kilidi: client/assets/admin.js:1215 `savePeriod` ve hof-devir.js:645 isteği 30 saniyede keser (hof-core.js:592); beklerken yazı yok; süren yoklama (:1133) ve sekme dönüşü (:1474) durum yazısını eski günle yazar; kopan yanıttan sonra kart eski günü gösterir; düğmeler Mutabakat Testi'nin bitmesini bekler (:1159).

## 3. YAPILACAK
### 3.1 Tek düğme adı (önce → sonra; sonda nokta kuralı bugünkü gibi)
P = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın"
| Yer | Önce | Sonra |
|---|---|---|
| preflight 20 (`RESTART`) | Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın | P |
| preflight 404, 439, 452 | Dondurma bitince Ön İzleme'yi yeniden başlatın | Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın |
| preflight 627 | Düzeltmeden sonra Ön İzleme'yi yeniden başlatın | Düzeltmeden sonra Ön Denetim adımında Yeniden Denetle'ye basın |
| iletiler 234, 509 | Yıl Sonu Devri'nde Ön İzleme'yi yeniden başlatın | P |
| iletiler 254 | Yıl Sonu Devri'nde Ön İzleme'yi başlatın | P |
| iletiler 200, 215, 262, 352; routes/devir 425, 436 | Ön İzleme'yi yeniden başlatın | P |
| iletiler 316, 319 | Ön İzleme'yi yeniden başlatıp devri yeniden deneyin | Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden deneyin |
| iletiler 391 | Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın | Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın |
| iletiler 430 | Sonra Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın | Sonra Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın |
| iletiler 444 | Sonra Ön İzleme'yi yeniden başlatıp devri yeniden onaylayın | Sonra Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden onaylayın |

İletilerin öbür adımları, ne oldu / neden / nereye alanları ve sayıları AYNEN. preflight 452 'Dondurma' önekine göre süzer: önek korunur.
### 3.2 `yenileAdimi` (Devri Yenile oturumunun dili)
P (noktalı hâli de) → "Düzeltme oturumunda Bitir'e yeniden basın". "<X> Ön Denetim adımında Yeniden Denetle'ye basın" → "<X> düzeltme oturumunda Bitir'e yeniden basın" (X: Dondurma bitince, Düzeltmeden sonra …). "Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın" → "Düzeltme oturumunda Bitir'e yeniden basın"; "Sonra …" ile başlayanı → "Sonra düzeltme oturumunda Bitir'e yeniden basın". Eski kalıplar DURUR (saklı kayıtlarda eski söz var): `RESTART` sabiti değişince eski tam cümle ("Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın", noktalı hâli de) ayrıca TAM eşitlikle tanınır → "Düzeltme oturumunda Bitir'e yeniden basın". Yeni ve eski tam eşitlik, "<X> …" genel kalıplarından ÖNCE denetlenir (yoksa "Yıl Sonu Devri'ne dönüp düzeltme oturumunda Bitir'e…" çıkar).
### 3.3 Rapor ve PDF
1. report.mjs:284 adı "<hesap adı> — Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı". Sütun başlıkları, sayılar, sıra aynen.
2. `readableStoredReport`: 'Kapanış' bölümünde "— Kapanış Öncesi / Sonrası" ile biten ad okurken yeni ada çevrilir; saklı dosya yazılmaz.
3. Özet 'Not' (report.mjs:376) "590 / 591 vergi öncesi dönem sonucudur." → "Kâr / zarar vergi öncesidir." ('Listeler › Bilgi' satırındaki uzun açıklama aynen).
4. report-pdf.mjs: 7 puntoda da tek satıra sığmayan DEĞER kesilmez; sözcük sınırından ikinci satıra iner, tek uzun sözcük harften bölünür (tire konmaz). Kutular yalnız böyle bir değer varken 9 punto yükselir. Hiç taşan değer yoksa üretilen PDF bugünküyle bayt bayt aynıdır. İki satıra da sığmayan değerin ikinci satırı bugünkü gibi "…" ile kısalır.
### 3.4 Devri Geri Al'ın sonucu
1. YENİ uç `GET /api/admin/devir/geri-al/sonuc?company=<şirket>&is=<iş kimliği>` (`is` isteğe bağlı; yetki system.manage; `/geri-al/:id`'den ÖNCE kaydedilir). Yanıt: `{ company, sonuc: null | { id, yil, an, ok, ileti? }, goster, is: null | { durum, ileti? } }`.
   - `sonuc`: `lastUndoOf(company)`. `ok: false` ise `ileti` = kayıttaki nedene göre `kesinti` ya da `acilista-uygulanamadi` (`devirGeriAlIletisi`).
   - `goster: false`: kayıt yok; ya da kayıttan (an) SONRA o şirkette yeni devir / yenileme var (arşivin createdAt / renewedAt'ı); ya da şirketin kendi dosyasında an'dan sonra, `entity_id`'si O ŞİRKETİN kimliği olan `company.reset` izi var (002'nin sıfırlaması 001'in dosyasına da 002'nin kimliğiyle iz yazar — routes/companies.mjs:205; 001'in satırını gizlememeli). Geri yükleme için: company-backups.mjs `prepareRestoreFile` hazırlanan dosyadan `devir.lastUndo`'yu siler; yalnız devrin kendi 001 hazırlığında (`notice === false`) SİLMEZ.
   - `is.durum`: kayıttaki id = `is` → "tamam" / "uygulanamadi" (+ ileti); bu iş yeniden başlatmayı bekliyorsa "bekliyor"; bellekte sürüyorsa "suruyor"; bellekte DURMUŞSA (`stopped`: yer yok, kilitli dosya, yedek alınamadı, kayıt değişti… — bu yolda `devir.lastUndo` YAZILMAZ) "uygulanamadi" + işin kendi ilk nedeni; bellekte bitmiş (`done`, yeniden başlatma gerekmiyor) ama kaydı yazılamamışsa (`tamamlanmasi-acilista` uyarısı: dosya değişti) "tamam"; hiçbiri değilse "bilinmiyor" + `sonuc-okunamadi` iletisi.
2. YENİ ileti `sonuc-okunamadi` (DEVIR_GERI_AL_NEDENLERI): başlık "Geri Almanın Sonucu Okunamadı"; ne oldu "<yıl> yılının devrini geri alma işinin sonucu okunamadı (program yeniden başlamış olabilir)"; neden "Sonucu okunmadan devrin geri alındığı söylenemez"; ne yapmalı "Yıl Sonu Devri'nin Durum kutusunda <yıl> yılının arşiv listesinde olup olmadığına bakın" / "Listede değilse devir geri alınmıştır; listedeyse devri geri almayı yeniden başlatın" / "Emin olamazsanız destek ekibine haber verin"; nereye Yıl Sonu Devri; güvence alanı boş.
3. Pencere (hof-devir.js `cizIs` / `yokla`): yoklama işi `stopped` okursa bugünkü "durdu" görünümü kendi `nedenler`iyle AYNEN çizilir, uç okunmaz. İş `done` olunca, 404'te ve yeniden başlatma beklemesinden sonra sonuç bu uçtan `is` ile okunur; `is.durum` "tamam" okunmadan 'Devir geri alındı.' YAZILMAZ. Uç yanıt vermezse (durum 0 / ≥ 500) yoklama sürer. `data-devir-geri-al-sonuc`:
   - "tamam": bugünkü cümle, yedek satırı ve işin uyarı kartları.
   - "hazirlandi" (bekliyor): "Devri geri alma hazırlandı. Programı kapatıp yeniden açın; <yıl> yılının devri açılışta geri alınacak. O zamana kadar şirket devirli hâlindedir ve kayıt girilemez. Sonucu açılıştan sonra Yıl Sonu Devri'nin Durum kutusunda görürsünüz." + yedek satırı; aynı şeyi söyleyen `geri-al:yeniden-baslatma` uyarı kartı burada çizilmez.
   - "durdu" (uygulanamadi): "Geri alma tamamlanmadı." + dört alanlı ileti. "bilinmiyor": yalnız ileti kartı.
4. Durum (`durumHtml`): `goster` ise, 001'de de 002'de de seçili şirketin satırı — `data-devir-son-geri-al-satiri="tamam"`: "<yıl> yılının devri <gün saat> tarihinde geri alındı; şirket devirden önceki hâline döndü."; `="uygulanamadi"`: başlığı "Son Devri Geri Alma Uygulanamadı" olan, tarihi ve dört alanlı iletisi yazılı kart (Son yenileme kartıyla aynı görünüm).
5. `yeniden-baslatma-bekliyor` (iletiler.mjs:802): bekleyen iş Devri Geri Al ise ikinci adım "Açılışta Yıl Sonu Devri'nde geri almanın sonucunu kontrol edin"; öbür işlerde aynen.
### 3.5 Onay kutusu
Sayfa yenilenip sihirbaza dönülünce `S.yazilanKod = companyCode()` (şirket yüklendikten sonra). Kullanıcı kutuyu değiştirirse bugünkü gibi düğme kapanır.
### 3.6 'Nereye'
1. Yönetim sayfası dışında bütün `[data-devir-git]` düğmeleri için TEK devredilmiş işleyici (document); :634'teki özel satır kalkar. Yönetim'in üç bağlayıcısı değişmez.
2. Yönetim ve sihirbaz hedefi `/admin.html#<sekme>` (sihirbaz: `#devir`), ana ekran hedefi `/?devirGit=…` olarak YENİ sekmede açılır; bu sayfa yerinde kalır. Düzeltme oturumunda ana ekran hedefi oturumun adresini (`hofCompany`, `hofArchive`, `yenile`) taşır; `anaSayfaAcilisi` `devirGit`'i oturumda da açar (yalnız görüntülenen arşivde açmaz).
3. "oturum:donem-kilidi": açık oturumda Dönem Kilidi penceresini açar.
4. Düğme yerine düz yazı (`data-devir-yer`): oturum kapanmışsa her hedef; kullanıcının system.manage yetkisi yoksa yönetim / sihirbaz hedefi; oturum dışında "oturum:donem-kilidi".
### 3.7 Dönem Kilidi beklemesi
1. hof-core.js'te ortak `HOF.periodLock.save(gün)`: `PUT /api/admin/period-lock`, süre 180000 ms. admin.js `savePeriod` ve hof-devir.js `oturumKilidiPenceresi` bunu kullanır. Sunucu DEĞİŞMEZ.
2. Yönetim kartı, istekten ÖNCE: `if (lockSaving) return` (ilk satır) → yoklama zamanlayıcısı durur → Kilitle, Kilidi Kaldır, tarih kapanır → `#adm-period-status`: "Kilit uygulanıyor… Büyük dosyada bir dakikayı bulabilir; bu sırada program geç yanıt verebilir. Pencereyi kapatsanız da işlem sürer." (kaldırmada "Kilit kaldırılıyor…" + aynı devam). İşlem sürerken `renderLock`, `loadPeriod`, `renderUnlock` bu yazıyı ve kapalı düğmeleri değiştirmez (sekme dönüşü, yoklama, `hof:rule-diff-changed`).
3. Başarı: bildirim ve yeni gün bugünkü gibi. Kilit durumu okununca denetimler hemen açılır; Mutabakat Testi ayrıca yüklenir, beklenmez.
4. Ret (4xx; ya da `code` veya `ileti` taşıyan 5xx — güncelleme kapısının büyük harfli `code: "MAINTENANCE"` 503'ü HARİÇ): son okunan görünüm yeniden isteksiz çizilir, yazılan gün silinmez, bildirim / `#adm-period-refused` bugünkü gibi, gerekiyorsa yoklama yeniden kurulur. `ledger-cleanup-running` bugünkü gibi kartı yeniden okur.
5. Belirsiz (durum 0; `code` ve `ileti` taşımayan ≥ 500; ya da `code: "MAINTENANCE"` 503: program süreci istek sürerken kapanırsa kapı bunu döner — server/supervisor.mjs:488, 506 —, kilit yazılmış olabilir): bekleme yazısı ve kapalı denetimler sürerken `GET /api/workspace/ledger/lock` 3 saniye arayla en çok 5 kez okunur. İstenen gün okunursa başarı. Hâlâ eski günse: eski gün yazılır, denetimler açılır, `#adm-period-belirsiz` kalıcı yazısı: "Sunucudan yanıt alınamadı; istediğiniz değişiklik uygulanmamış ya da hâlâ sürüyor olabilir. Bir iki dakika sonra sayfayı yenileyip kilit gününü kontrol edin." Hiç okunamazsa durum "Kilit durumu okunamadı; bağlantıyı denetleyip sayfayı yenileyin.", tarih boş, üç denetim kapalı; eski gün YAZILMAZ. Bu yazılar yeni istekte ve başarılı okumada silinir.
6. Oturum penceresi: aynı bekleme yazısı `data-renew-lock-surer`; tarih ve Kilitle görünür ama kapalı, Kapat açık. Sürme durumu pencerenin DIŞINDA tutulur: kapatıp açınca yazı yine görünür, ikinci istek gitmez. Bitince bildirim çıkar ve açık pencere kapanır; pencere kapalıyken gelen ret bildirimle söylenir. Belirsiz sonuç 5. maddedeki gibi.
### 3.8 Oturumda fatura nedeni (aynı dosyaya ana oturum da yazıyor: yalnız iki cümle değişir)
`createPeriod` dönüşüne `oturum` (doğru / yanlış). invoices.mjs:1225 ve 4529 yalnız düzeltme oturumunda: "Düzenlemek için dönem kilidi açılmalı." → "Düzenlemek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın."; "Silmek için dönem kilidi açılmalı." → "Silmek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın."

## 4. DOKUNULMAZ
Devir hesapları, plan, takas, geri alma ve yenileme sırası; ön denetimin koşulları, kodları, sayıları; period-lock ucu ve kilit / dondurma kuralları; rapor sayıları; test/fixtures/devir-dz1-252-sakli-rapor.json; Şirket Verisini Sıfırla'nın `devir.` anahtarlarını tutması; Yönetim'deki 'Nereye' davranışı; WhatsApp.

## 5. KABUL HÜCRELERİ
| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| 1 | 12/2026 mahsubundan sonra Aralık faturası; ön izleme | KDV iletisinin son adımı P; 3 adım, 200,00 → 300,00 aynen | yalnız sabiti değiştirip iletiyi bozan |
| 2 | Ön izlemesiz başlatma; bayat ön izleme; bellekten düşen ön izleme | 409 / 409 / 404, denetim adımı P | yalnız ön denetimi değiştiren |
| 3 | Bütün devir iletileri taranır | "Ön İzleme'yi (yeniden) başlat" 0 | tek yeri unutan |
| 4 | 3.2'nin cümleleri + eski kalıplar | oturumun dili; eskiler aynı sonuç | eski kalıbı silen |
| 5 | Satış 10.000, gider 4.000; ön izleme | 602: −10.000 / 0 / −10.000; 770: 4.000 / 0 / 4.000; 590: 0 / −6.000 / 6.000; Dönem Net Kârı farkı 0; ad 'Kapanış Tutarı' ile biter | adla birlikte sayıyı / işareti değiştiren |
| 6 | 2.5.2'nin saklı raporu okunur | yeni ad, aynı sayılar, girdi değişmez | saklıyı yazan ya da çevirmeyen |
| 7 | Ön izleme (dikey) ve uygulanmış rapor (yatay) PDF'i | kutularda "…" yok; Cari Bakiye Tipi, Veri Sürümü, Not tam | yalnız dikeyi düzelten |
| 8 | Değeri sığan 3 ve 12 kutulu rapor | PDF bayt bayt 2.5.3'ünkü | kutuyu herkese yükselten |
| 9 | 002 geri alınır; 001'e bakılır | 002'de satır, 001'de yok | yalnız 001'i okuyan / şirketi ayırmayan |
| 10 | 002 geri alma yarıda kesilir (program kapanır) | pencerede ve Durum'da 'yarıda kesildi' + dört alan; arşiv durur | 404'ü başarı ya da genel hata sayan |
| 11 | 001, program kendiliğinden başlayamıyor | 'hazırlandı … yeniden açın'; 'geri alındı' yok; açılıştan sonra satır | iş bitti = geri alındı diyen |
| 12 | 001 yeniden başlar ama uygulanamaz | pencere ve kart 'uygulanamadı'; 'geri alındı' yok | yeniden başladı = geri alındı diyen |
| 13 | Yeniden devir / yedekten geri yükleme / Şirket Verisini Sıfırla | satır görünmez | izi hiç gizlemeyen |
| 14 | Bilinmeyen iş kimliği; yetkisiz kullanıcı | 'bilinmiyor' + ileti; 403 | belirsizi başarı sayan |
| 14a | 002 geri alma disk dolu diye durur | pencerede 'Diskte Yer Yok' (bugünkü gibi); uçta 'uygulanamadi' + aynı neden | durmuş işin nedenini 'sonucu okunamadı' ile ezen |
| 14b | 002 sıfırlanır; 001'e bakılır | 001'in 'geri alındı' satırı durur | sıfırlama izini şirkete göre süzmeyen |
| 15 | Onay adımında sayfa yenilenir | kutu 001, Devri Başlat açık; 002 yazınca kapanır | denetimi kaldıran |
| 16 | Bayat ön izleme kartı | söylediği 'Yeniden Denetle' aynı ekranda var | ekranda olmayan adı söyleyen |
| 17 | Bakım penceresi: yönetici / personel; oturum reddi; kapanmış oturum | yeni sekme, sayfa yerinde / düz yazı; oturum adresi korunur; düz yazı | ölü düğme bırakan |
| 18 | Kilit isteği bekletilir; sekme değişir; Enter, yeniden gönderme | yazı durur, üç denetim kapalı, 1 istek | yazısı ezilen, çift istek |
| 19 | Dondurma sürerken Kilidi Kaldır | 'Kilit kaldırılıyor…' eski günle ezilmez | yoklamayı durdurmayan |
| 20 | Ret (gelecek tarih, Kural Farkı, POS) | eski gün, yazılan gün korunur, neden kalır, ek istek 0 | retten sonra yeniden okuyup günü silen |
| 21 | Yanıt kopar: yazılmış / 4 sn sonra yazılır / hiç yazılmaz / okunamaz; kodsuz 500 | yeni gün / yeni gün / eski gün + yazı / 'okunamadı' + kapalı / yeni gün | kopmayı 'olmadı' sayan |
| 22 | Yanıt 33 sn sonra | 31,5. sn'de bekleme sürer, hata yok; sonra yeni gün | 30 sn sınırını bırakan |
| 23 | Mutabakat Testi bekletilir | kilit denetimleri açık | testi bekleyen |
| 24 | Oturum penceresi kapatılıp açılır | bekleme yazısı, 1 istek; çalışma yılının kilidi değişmez | durumu pencerede tutan |
| 25 | Oturumda ve çalışma yılında kilitli fatura | 3.8'in cümlesi / bugünkü cümle | her yerde değiştiren |

## 6. TESTLER
- YENİ: test/devir-metin-254.test.mjs (3.1–3.3, 3.8), test/devir-geri-al-sonuc-254.test.mjs (3.4), test/e2e/senaryo-devir-254.mjs (3.4–3.6), test/e2e/senaryo-kilit-bekleme-254.mjs (3.7); CI'ye bağlama (`package.json` betiği, `ci.yml` adımı ve kapının `--beklenen` listesi, `release.yml`) ANA OTURUMUNDUR: sen yazmazsın; raporun 'CI LİSTESİNE EKLENECEK' satırına senaryonun dosya adını ve süresini yaz.
- Beklentisi değişecek (yalnız eski adım cümlesi; gerekçe: 3.1): devir-d3-uzman:146, devir-d3-kural:107, 184, devir-d3-ileti-tum:123–132, devir-d3-mutasyon.mjs:113, devir-ktapos:383, devir-p2-kdv-yil-siniri-253:32, 410–418, devir-p2b-kdv-k2-253:32, devir-p2c-kdv-acilis-253:175, devir-son-o1-kdv-azalis-252:38, kilit-bm-t5-3-251:76, kilit2-ileti-adimlari-251:38, 46, kta2-kdv-mahsup-sonrasi-252:61, msux-oturum-kilidi-253:245, son-mm1-ileti:18, 57–63, 113 (yasak söz kalıbına 'Yeniden Denetle' de eklenir: Yenile iletisinde görünmemeli).
- Koşulacak: yukarıdakiler + devir-d4c1-*, devir-d4c2-*, devir-d5*, devir-p3a-rapor-253, devir-dz1-253, company-backups / yedek-220, sema-kapisi-bs7; PDF: banka-210-altin, bulgu-223, cheques-overview, tablo-raporlari-u3-244; e2e: senaryo-d5-devir-252, senaryo-d5t2-yenile, senaryo-d5t3-*, senaryo-p3a-devir-253, senaryo-msux-253, senaryo-donem-kilidi-ilerleme-250, senaryo-kilit4a-252, senaryo-kilit4b1-252, senaryo-kilit4b2-252, senaryo-kilit-iletileri-253, senaryo-kilit-kural-farki-251, senaryo-213, senaryo-224. Yeni dosya: yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik, ci-kapi-listesi, kanit-araci.

## 7. KOMŞULAR (arama: `grep -rE` ile test/, server/, client/ — "Ön İzleme'yi (yeniden )?başlat", "Kapanış Öncesi", "data-devir-geri-al-sonuc|sonGeriAl|lastUndo", "adm-period|data-renew-lock", "reportPdf|tablePdf")
Ortak PDF çizimi bütün raporlarda kullanılır (3.3-4 'bayt bayt aynı' şartı bunun için). `prepareRestoreFile` olağan geri yüklemenin de yoludur. `yenileAdimi` Devri Yenile'nin bütün nedenlerinde çalışır. `HOF.api`'nin 30 saniyelik varsayılanı DEĞİŞMEZ. invoices.mjs'e başka paketler de dokunabilir (yalnız iki cümle).

## 8. KILAVUZA GİRECEK CÜMLELER (kılavuz (HTML + PDF) ANA OTURUMUNDUR, sen yazmazsın)
- Dönem kilidi (435): "Büyük dosyada kilitlemek ya da kilidi kaldırmak bir dakikayı bulabilir; kart işlemin sürdüğünü yazar. Pencereyi kapatsanız da işlem sürer."
- Devri Geri Al (517), son cümle yerine: "İlk şirkette (001) program yeniden başlar; kendiliğinden başlamazsa programı kapatıp yeniden açın. Geri almanın sonucu Yıl Sonu Devri'nin Durum kutusunda yazar."
- Görüntüsü değişen kılavuz ekranı yok (kılavuzda devir ve Dönem Kilidi görüntüsü yok).

## 9. BİLİNEN SINIRLAR
Kilit işleminin süresi kısalmaz; işlem sürerken ofistekiler bekleyebilir. Eski saklı raporların ön denetim cümleleri eski sözle kalır. Şirketin dosyası açılışta okunamadıysa geri alma sonucu 'okunamadı' yazılır.

## 10. DOSYA ALANI
server/lib/devir/preflight.mjs (RESTART, yenileAdimi, 404–452, 627) · server/lib/devir/iletiler.mjs (3.1 satırları, geri alma nedenleri, 802) · server/lib/devir/report.mjs (284, 376, readableStoredReport) · server/lib/report-pdf.mjs (özet kutuları) · server/routes/devir.mjs (425, 436, yeni uç) · server/lib/company-backups.mjs (prepareRestoreFile) · server/lib/period.mjs (createPeriod dönüşü) · server/routes/invoices.mjs (1225, 4529) · client/assets/hof-core.js (HOF.periodLock) · client/assets/hof-devir.js (hedefler, iletiHtml, oturumKilidiPenceresi, anaSayfaAcilisi, durumHtml, geriAlPenceresi, sihirbaz dönüşü) · client/assets/admin.js (Dönem Kilidi kartı) · client/assets/ stil dosyası (yalnız gerekirse) · CI dosyaları ve kılavuz senin alanın DEĞİL (bölüm 6, 8) · yeni testler (6) ve beklentisi değişen testler (6).
