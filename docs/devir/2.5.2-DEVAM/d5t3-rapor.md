# 2.5.2 D5 TUR 3 — rapor

SÜREN KOŞU: YOK — bütün koşular bitti (son: komşu e2e Europe/Istanbul 11:34 UTC); arka plan işi kalmadı.

Taban `t252-d5t3-taban` = feae49fcc. Yalnız istemci + testler + kılavuzun Yıl Sonu Devri bölümü; `server/**` DEĞİŞMEDİ (fark: `git diff --stat feae49fcc HEAD -- server` boş).
Tasarım notu: `docs/devir/2.5.2-DEVAM/d5t3-tasarim.md` (koddan önce, 18357d02f).

## 1. Değişen gözlenebilir davranışlar

1. **Yönetim › Yıl Sonu Devri › Durum — Devri Yenile düğmesi** artık YALNIZ arşiv satırının `yenile` alanından (`mumkun` / `durum` / `neden` / `is`): `mumkun !== true` → pasif + görünür
   cümle "Devri Yenile: <neden.baslik>." + D5 TUR 1'in dört alanlı kartı; `durum: "suruyor"` + `is` → **Oturuma Dön** (bakım satırının 'Oturumu Göster'i yinelenmez); bilinmeyen
   durum ekranı düşürmez (pasif + genel cümle). Şirket koduna / neden koduna bakılmaz. D5 TUR 2'nin açılıştaki yan etkisiz ön denetim isteği (`POST /api/admin/devir/yenile
   {uyari:false}`) KALKTI → Yıl Sonu Devri açılışında bir istek azaldı (6 → 5).
2. **001'de Devri Yenile → Bitir**: başarı cümlesi yerine bekleme görünümü (`data-devir-yenile-durum="yeniden-baslatma"`): `sonuc.yenidenBaslatma.istendi`'ye göre iki ayrı cümle
   (§6'da AYNEN) + sunucunun 'Program Yeniden Başlatılacak' uyarısı; istendi true iken program yeniden başlayınca ekran kendiliğinden sonuca geçer ("Devir Yenilendi … Düzeltilmiş
   açılışlar program açılırken devreye girdi."); istendi false iken bekleme yok, **Duruma Dön** var.
3. **Bakım satırı** (yeniden başlatma beklerken): "Devir yenilemesi hazırlandı; program yeniden başlatılmayı bekliyor · <kim> · <an>" (önceden "Devir düzeltme oturumu açık ya da devir
   yenileniyor"); 'Oturumu Göster' bu durumda görünmez (oturum kapandı).
4. **`sonYenile.ok:false`** → Durum'da kalıcı "Son Devri Yenileme Uygulanamadı" kartı (sunucunun dört alanlı iletisi AYNEN) + Bitir'i bu tarayıcıda görmüş yöneticiye açılışta BİR KEZ
   pencere; ok:true → açılışta bir kez bildirim "2026 yılının devri yenilendi; düzeltilmiş açılışlar program açılırken devreye girdi." İşaret `localStorage['hof-devir-001-yenile']`.
5. **Açılış bildirimi ek istek açmaz**: ana sayfada şirket seçicinin zaten yaptığı `GET /api/admin/devir/archives` yanıtı paylaşılır (`hof-companies.js` → `HOF.devirArsivYaniti` +
   `devir:arsiv-yaniti` olayı). Devirsiz dosyada ve işaretsiz açılışta DOM ve istek listesi eskisiyle aynı (§9).
6. **503 'Şirket Bakımda' / 'Program Yeniden Başlatılmayı Bekliyor'**: D5 TUR 1'in bakım penceresi değişmedi; bu turda iki yolda (001 bekleyişi, 002 takası sürerken 001'in ortak
   katman yazması) e2e ile denetlendi — Türkçe, dört alan, kayıt yazılmıyor.
7. **Kılavuz**: 17. Yönetici İçin altında yeni "Yıl Sonu Devri" bölümü (§16 AYNEN); PDF 48 → 50 sayfa.

## 2. Dosyalar

| Dosya | Ne |
|---|---|
| `client/assets/hof-devir.js` | saf: `yenileDugmesi`, `yenileSonucu`, `yenile001Sonucu`, `acilisBildirimi`; ekran: düğme / neden kutusu / Oturuma Dön, bekleme görünümü, `sonYenile` kartı, açılış işareti ve bildirimi, bakım satırı cümlesi; ön denetim çağrısı kaldırıldı (pencerenin ön denetimi — kullanıcı eylemi — KALDI) |
| `client/assets/hof-devir.css` | neden kutusu, son yenile kartı (+5 satır) |
| `client/assets/hof-companies.js` | `loadArchives`: yöneticide arşiv durumu yanıtı `HOF.devirArsivYaniti` + `devir:arsiv-yaniti` (açılış bildirimi aynı yanıtı kullanır — yeni istek yok) |
| `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`, `client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf` | Yıl Sonu Devri bölümü + PDF |
| `test/devir-d5t3-saf.test.mjs` (yeni) | 12 test: durum tablosu, bekleme cümleleri, açılış bildirimi, açılışta Yenile isteği yok (kaynak taraması) |
| `test/e2e/senaryo-d5t3-001.mjs` (yeni) | 001 akışı (72 denetim) |
| `test/e2e/senaryo-d5t3-bekleme.mjs` (yeni) | iki şirket aynı anda, 503 (21 denetim) |
| `test/e2e/senaryo-d5t3-v251.mjs` (yeni) | 2.5.1'in gerçek koduyla üretilmiş veride 001 yenilemesi (20 denetim) |
| `test/e2e/senaryo-d5t3-b5.mjs` (yeni) | B5 / K1 / iade gözlemi (25 denetim) |
| `test/devir-d5t2-saf.test.mjs` | BİLEREK DEĞİŞTİ (§11) |
| `test/e2e/senaryo-d5t2-yenile.mjs` | BİLEREK DEĞİŞTİ (§11) |
| `docs/devir/2.5.2-DEVAM/d5t3-tasarim.md`, `d5t3-rapor.md` | belge |

## 3. TARAMA (ders 10)

`git grep -l -E "hof-companies|arsiv-bilgi|devir/archives" test` → istemci tarafı: `senaryo-d5-devir-252`, `senaryo-d5t2-devirsiz`, `senaryo-d5t2-v251`, `senaryo-d5t2-yenile` + yeni üç
d5t3 senaryosu; sunucu testleri (`devir-d2-*`, `devir-d4*`) sunucu ucunu sınar — sunucu değişmedi, komşu sayılmadı. `git grep -l Kullanim-Kilavuzu test` → `banka-220-kredi-karti-metin`,
`bkt3-cari-listesi-tahsilat-acilis-252`, `gorunen-adres-247`, `kanit-araci`, `kilavuz-pdf-surum`, `kilavuz-surum`, `mobil-karekod-248` (+ `test/e2e/run.mjs` — tam e2e listesi, ana
oturumun). `hof-companies.js` her ana sayfada yüklenir → `senaryo-211` (gezinti), `senaryo-220-yedek`, `senaryo-d5-devirsiz-dom-252` komşu. Kaynak tarayıcılar (ders 58) eklendi.

## 4. Kırmızı / yeşil (iki TZ)

| Test | Eski kopya (feae49fcc) | Kırmızının nedeni (ileti okundu) | Yeni kod UTC | Yeni kod Europe/Istanbul |
|---|---|---|---|---|
| `devir-d5t3-saf.test.mjs` | KIRMIZI 1/12 (iki TZ) | `D5.yenileDugmesi yok`, `D5.yenileSonucu yok`, `D5.yenile001Sonucu yok`, `D5.acilisBildirimi yok`; kaynak taraması "yukle() Devri Yenile ucuna istek gönderiyor" | d5+d5t2+d5t3 saf 187/187 | 187/187 |
| `senaryo-d5t3-001` | KIRMIZI 6/8 (iki TZ) | "açılışta Devri Yenile ucuna istek yok (1; GET archives, POST /api/admin/devir/yenile)" + `[data-devir-durum-don]` yok (eski ekranda Oturuma Dön / bekleme görünümü yok) | 72/72 | 72/72 |
| `senaryo-d5t3-bekleme` | KIRMIZI 19/21 (iki TZ) | neden cümlesi eski bakım cümlesi ("Devri Yenile: “002 · Yarış Şirketi” şirketinde devir yenileniyor; …"), dört alanlı neden kartı YOK | 21/21 | 21/21 |
| `senaryo-d5t3-v251` | KIRMIZI 9/11 (iki TZ) | "açılışta Yenile ucuna istek yok (["POST /api/admin/devir/yenile"])" + bekleme görünümü (`data-devir-yenile-durum="yeniden-baslatma"`) 180 sn'de gelmedi | 20/20 | 20/20 |
| `senaryo-d5t3-b5` | YEŞİL 25/25 (iki TZ) — BEKLENEN: bu turda kod yok, gözlem testi (B5'in sunucu düzeltmesi tabanda); C bölümünün BULGU satırı tabanda da çıkıyor (bulgu bu turdan değil) | — | 25/25 | 25/25 |
| `senaryo-d5t2-yenile` (BİLEREK DEĞİŞTİ) | ESKİ test tabanda KIRMIZI 70/72: "001: Devri Yenile pasif", "001: neden görünür" — eski beklenti tabanda (D4c TUR 3 sunucusu) zaten bozuktu | — | 73/73 | 73/73 |

Kanıt: `docs/kanit/2026-12-05/d5t3-saf-*`, `d5t3-e2e-*-{yeni,eski}-{UTC,Europe_Istanbul}.*`.

## 5. Sayılar (ekran ↔ veri tabanı)

001 senaryosu (Düzeltilecek Cari; 001; bugün 05.01.2027): devirden sonra açılış 700 → Yenile oturumunda Aralık faturası düzeltildi → bekleme sırasında veri tabanı 700 (değişmedi) →
yeniden başlatma → veri tabanı 900, EKRAN cari kartı ₺900,00 → ikinci yenileme (istendi false) → elle yeniden başlatmadan önce 900 → sonra 1.100 (veri tabanı ve ekran) → üçüncü
yenileme açılışta UYGULANAMADI (kanca) → veri tabanı 1.100 KALDI (1.300 değil), EKRAN ₺1.100,00, `sonYenile.ok` false, kalıcı kart. 503 bekleyişi: cari sayısı aynı,
'Bekleme Sırasında Cari' 0 satır.
v251 senaryosu (2.5.1'in gerçek koduyla: Ege Mimarlık S-11 1.000+KDV, S-12 500+KDV, Borç Yaz 300, Kasım/Aralık mahsubu): devirden sonra açılış 2.100 → Yenile (klavye) → kart 300 → 500
→ bekleme: açılış 2.100 → yeniden başlatma → veri tabanı 2.300 (kalemler 1.200 / 600), EKRAN ₺2.300,00; Devir Raporu satırları = API; önceki rapor saklı.
bekleme senaryosu: 002 takası sürerken 001'de Yedek Al → 503, yedek sayısı AYNI (iki kez); takastan sonra aynı işlem başarılı, yedek sayısı +1; 001'in kasa kaydı takas sürerken 200.

## 6. EKRAN TABLOSU (ekrandaki cümleler AYNEN — DEVİR NEDEN DURDU)

| Yer | Ekranda (AYNEN) |
|---|---|
| Durum, 001 oturum açık — düğme altı | Devri Yenile: Başka Bir Devir İşlemi Sürüyor. |
| aynı — kart | Başka Bir Devir İşlemi Sürüyor · Ne Oldu: “001 · Şirket 1” şirketinde bir devir, devri geri alma ya da devri yenileme işlemi sürüyor. · Neden Duruyor: Aynı anda yalnız bir devir işlemi yapılır. Verileriniz değişmedi. · Ne Yapmalı: Süren işlemin bitmesini bekleyin. / Sonra Devri Yenile'yi yeniden başlatın. · Nereye: Yönetim › Yıl Sonu Devri — + **Oturuma Dön** |
| 001 Bitir, istendi true | 2026 yılının devri düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program şimdi kendiliğinden yeniden başlatılıyor; hazır olunca bu ekran kendiliğinden yenilenir. |
| aynı — uyarı kartı | Program Yeniden Başlatılacak · Ne Oldu: “001 · Şirket 1” şirketinin 2026 yılı devri yenilendi; düzeltilmiş arşiv yerine kondu, düzeltilmiş açılışlarla yeni yıl dosyası program yeniden başlarken devreye girer. · Neden Önemli: İlk şirketin (001) dosyası kullanıcı ve oturum bilgileriyle birlikte tutulduğu için çalışırken değiştirilemez; yeniden başlatmaya kadar bu şirkette kayıt girilemez. Program yeniden başlayana kadar şirketin dosyası yenilemeden önceki hâlinde; yenilemeden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde. · Ne Yapmalı: Program birkaç saniye içinde kendiliğinden yeniden başlayacak; sonra yeniden giriş yapın. / Açılışta Devir Raporu'nu inceleyin ve Mutabakat Testi'ni çalıştırın. · Nereye: Yönetim › Yıl Sonu Devri |
| 001 Bitir, istendi false | 2026 yılının devri düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program bu kurulumda kendiliğinden yeniden başlayamıyor: programı kapatıp yeniden açın. Yeniden açılana kadar bu şirkete kayıt girilemez. (uyarının Ne Yapmalı'sı: Programı kapatıp yeniden açın (bu kurulumda program kendiliğinden yeniden başlayamıyor). / Açılışta Devir Raporu'nu inceleyin ve Mutabakat Testi'ni çalıştırın.) + **Duruma Dön** |
| bekleme sırasında 001'e yazma — formun hatası (503) | “001 · Şirket 1” şirketinde yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez. Yeni yıl dosyası program yeniden başlarken devreye girer; şimdi girilen kayıt o dosyada olmazdı. Yapılacaklar: (1) Programın yeniden başlamasını bekleyin; kendiliğinden başlamazsa programı kapatıp yeniden açın. (2) Sonra kaydı yeniden girin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Bu istekle hiçbir kayıt yazılmadı. |
| aynı — bakım penceresi | Program Yeniden Başlatılmayı Bekliyor · Ne Oldu: “001 · Şirket 1” şirketinde yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez. · Neden Duruyor: Yeni yıl dosyası program yeniden başlarken devreye girer; şimdi girilen kayıt o dosyada olmazdı. Bu istekle hiçbir kayıt yazılmadı. · Ne Yapmalı: Programın yeniden başlamasını bekleyin; kendiliğinden başlamazsa programı kapatıp yeniden açın. / Sonra kaydı yeniden girin. · Nereye: Yönetim › Yıl Sonu Devri |
| Durum, yeniden başlatma bekliyor — düğme altı | Devri Yenile: Program Yeniden Başlatılınca Uygulanacak. |
| aynı — kart | Program Yeniden Başlatılınca Uygulanacak · Ne Oldu: “001 · Şirket 1” şirketinde hazırlanmış bir yıl sonu devri işlemi program yeniden başlatılınca uygulanacak. · Neden Önemli: İlk şirketin (001) dosyası yalnız program yeniden başlarken değiştirilebilir; o zamana kadar yeni bir devir işlemi başlatılamaz. Şirketin dosyası program yeniden başlayana kadar değişmez. · Ne Yapmalı: Programı yeniden başlatın. / Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin. · Nereye: Yönetim › Yıl Sonu Devri |
| aynı — bakım satırı | Devir yenilemesi hazırlandı; program yeniden başlatılmayı bekliyor · Ofis yöneticisi · 05.12.2026 06:00 |
| yeniden başlatmadan sonra sonuç | Devir Yenilendi · 2026 yılının devri düzeltmelerle yeniden yapıldı: 2026 arşivi ve 2027 yılının açılışları yenilendi. Düzeltilmiş açılışlar program açılırken devreye girdi. Önceki Devir Raporu arşivde saklı. · Devri Yenile öncesi yedek: <ad> |
| açılış bildirimi (ok) | 2026 yılının devri yenilendi; düzeltilmiş açılışlar program açılırken devreye girdi. |
| açılış penceresi / sonuç / kalıcı kart (ok:false) | Devri Yenileme Program Açılırken Uygulanamadı · Ne Oldu: İlk şirketin (001) 2026 yılı devrinin yenilemesi program açılırken uygulanamadı (yenileme yarıda kesilmiş, program o sırada güncelleniyor ya da hazırlanan dosya okunamıyor olabilir). · Neden Duruyor: Yarım yenileme uygulanmaz; şirket ve arşiv yenilemeden önceki hâline döndü, düzeltme oturumunda yaptıklarınız uygulanmadı. Şirketin verisi ve arşivi yenilemeden önceki hâlinde; yenilemeden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde. · Ne Yapmalı: Yıl Sonu Devri'nde Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin. / Sorun sürerse destek ekibine haber verin. · Nereye: Yönetim › Yıl Sonu Devri (kalıcı kartın başlığı "Son Devri Yenileme Uygulanamadı" + an) |
| 001, 002'nin işi sürerken (engel) — düğme altı + kart | Devri Yenile: Başka Bir Devir İşlemi Sürüyor. · “002 · Yarış Şirketi” şirketinde bir devir, devri geri alma ya da devri yenileme işlemi sürüyor. … (oturuma dönüş YOK) |
| 001 Yedek Al, 002 takası sürerken — formun hatası | “002 · Yarış Şirketi” şirketinde devir yenileniyor; bu sırada kayıt girilemez. Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken araya giren kayıt iki dosyadan birinde kaybolurdu. Yapılacaklar: (1) Birkaç dakika sonra yeniden deneyin. (2) Devrin durumunu Yıl Sonu Devri'nde izleyebilirsiniz. Gidilecek yer: Yönetim › Yıl Sonu Devri. Bu istekle hiçbir kayıt yazılmadı. |
| aynı — bakım penceresi | Şirket Bakımda · Ne Oldu: “002 · Yarış Şirketi” şirketinde devir yenileniyor; bu sırada kayıt girilemez. · Neden Duruyor: Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken araya giren kayıt iki dosyadan birinde kaybolurdu. Bu istekle hiçbir kayıt yazılmadı. · Ne Yapmalı: Birkaç dakika sonra yeniden deneyin. / Devrin durumunu Yıl Sonu Devri'nde izleyebilirsiniz. · Nereye: Yönetim › Yıl Sonu Devri |
| takastan sonra aynı Yedek Al | Yedek alındı: destekofis-001-…-manuel.sqlite |

e2e her senaryoda ekrandaki bütün cümleleri iç kod / İngilizce / 'undefined' / boş için tarar (001: 16 cümle). Ham: `docs/kanit/2026-12-05/d5t3-e2e-*-yeni-*.log` (CUMLE satırları).

## 7. NEDEN / DURUM TABLOSU (`archives[].yenile` → ekran; saf test + e2e)

| `yenile` | Düğme | Görünen cümle | Kart | Oturuma Dön | Kanıt |
|---|---|---|---|---|---|
| alan yok (eski yanıt), bakım yok | açık | — | — | — | saf |
| alan yok, bakım var | pasif | Bu şirkette şu an bir devir işlemi sürüyor; bitmesini bekleyin. | — | — | saf |
| `{mumkun:true, durum:"hazir"}` | açık | — | — | — | saf + e2e 001 / v251 / d5t2-yenile |
| `suruyor` + `is` | pasif | Devri Yenile: <neden.baslik>. | var | VAR | saf + e2e 001 |
| `engel` (+ `is` olsa da) | pasif | Devri Yenile: <neden.baslik>. | var | YOK | saf + e2e bekleme |
| `yeniden-baslatma-bekliyor` | pasif | Devri Yenile: Program Yeniden Başlatılınca Uygulanacak. | var (Neden Önemli) | YOK | saf + e2e 001 |
| bilinmeyen durum, mumkun false | pasif | neden varsa başlığı, yoksa "Devri Yenile şu an yapılamaz; sayfayı yenileyip yeniden deneyin." | varsa | YOK | saf |
| bilinmeyen durum, mumkun true | açık | — | — | — | saf |
| `mumkun` yok | pasif (güvenli taraf) | genel cümle | — | — | saf |

## 8. §15 EŞLEME (D5 TUR 2 §15 'D4c TUR 3'E' ↔ D4c TUR 3 §11)

| D5 TUR 2 §15 | D4c TUR 3 §11'de | Bu turda |
|---|---|---|
| 1. archives satırında yenilenebilir + red nedeni | GELDİ (`archives[].yenile`: mumkun / durum / neden / is) | ekrana bağlandı; ön denetim isteği kalktı (§1.1) |
| 2. `cakisma[]` satırına `cariAd`, `belgeNo` | GELMEDİ | 'D4a TUR 14'E' (§13) |
| 3. Önceki Devir Raporlarının içeriği | GELMEDİ | 'D4a TUR 14'E' (§13) |
| 4. Mahsup Et'te devir kalemi (offsets) | GELMEDİ (§11'de yok) | 'D4a TUR 14'E' (§13) — KİLİT 4b-3'ün S-K4B2-4 'devirli dosyada mahsup' kararıyla çakışıyor olabilir; DOĞRULANMADI |
| 5. (GÖZLEM) 001 ret cümlesi | KONUSU KALKTI (`yenile:yenile-001` kalktı, 001 'hazir') | 001'de neden kutusu yok (e2e d5t2-yenile, d5t3-001) |
| §11 ek: `sonYenile` | GELDİ | kalıcı kart + açılışta bir kez (§1.4) |
| §11 ek: 001 Bitir `asama` + `sonuc.yenidenBaslatma.istendi` | GELDİ | iki cümle + bekleme (§1.2) |
| §11 ek: 409 `yenile:bekleyen-hazirlik` | GELDİ | `engel` durumunda düğme zaten pasif; pencerede sunucunun iletisi (D5 TUR 2 bileşeni) — ekranda ayrıca DENENMEDİ (§15) |
| §11 ek: 503 'Şirket Bakımda' (002 takası sürerken 001) | GELDİ | e2e bekleme (§6) |

## 9. DEVİRSİZ DOM ve İSTEK SAYISI

DEVİRSİZ DOM (`senaryo-d5t2-devirsiz`, ESKI = taban kopyası, UTC ve Europe/Istanbul): 10 ekranın 10'u AYNI — ana sayfa, Kasa, Banka Hareketler, KDV Özeti, Cari Tahsilat Seçici, Çek
Kartı, Yıl Sonu Devri, Verisini Sıfırla, Devir Yedekleri, yetkisiz ana sayfa; istek listeleri eski = yeni (ana sayfa `/api/admin/devir/archives` 1, Yıl Sonu Devri
`/api/admin/devir/archives` 1, Devir Yedekleri `/api/admin/devir/backups` 1, yetkisiz `/api/admin/devir/arsiv-bilgi` 1); sayfa hatası 0. `senaryo-d5-devirsiz-dom-252`: eski ve yeni
çıktı bayt bayt AYNI (33.091 bayt, iki TZ).

İSTEK SAYISI (İş 9):

| Yer | Eski (taban) | Yeni | Fark |
|---|---|---|---|
| Yıl Sonu Devri açılışı, 001 devirli 'hazir' | 6 (archives, maintenance, **POST yenile**) | 5 (archives, maintenance) | −1 (UTC ve İstanbul aynı) |
| Yıl Sonu Devri ilk açılış, 2.5.1 verisi | 6 (archives, **POST yenile**) | 5 | −1 |
| Ana sayfa, açılış işareti VAR | — (eski kodda işaret yok) | toplam 29–30, arşiv durumu isteği 1 (şirket seçicinin) | açılış bildirimi için YENİ İSTEK YOK |
| Ana sayfa, işaret YOK | arşiv isteği 1 (devirsiz DOM ile eşit) | arşiv isteği 1 | 0 |
| Yetkisiz kullanıcı | `arsiv-bilgi` 1 | `arsiv-bilgi` 1; `/api/admin/devir/archives` YOK | 0 |

Toplam istek sayısı ölçüm süresine bağlı (eşitleme / görev yoklaması) — karşılaştırma yalnız arşiv ve Yenile isteği üzerinden. Büyük veri ölçümü gerekmedi: istemci yeni bir uç
çağırmıyor (yalnız bir istek azaldı).

## 10. MUTANT TABLOSU (her biri ayrı kopya `/dev/shm/d5t3-mut-<ad>`, iki TZ)

| # | Mutant | Saf (d5+d5t2+d5t3, 187) | e2e | Sonuç |
|---|---|---|---|---|
| M1 | açılışta ön denetim geri gelir (`yenileOnDenetim` Durum yüklemesinde) | KIRMIZI 1 (kaynak taraması) | — | ÖLDÜ |
| M2 | `mumkun:false` iken düğme açık | KIRMIZI 3 | — | ÖLDÜ |
| M3 | dört alanlı `neden` gösterilmez | yeşil (saf işlev değişmedi, yalnız çizim) | 001 KIRMIZI 3: "dört alanlı neden: (boş)", "kart: (boş)", "ekrandaki 16 cümlede … boş" | ÖLDÜ |
| M4 | 001 Bitir'den sonra bekleme yerine başarı | KIRMIZI 2 | — | ÖLDÜ |
| M5 | `sonYenile.ok:false` gösterilmez (uygulanamadı → bilinmiyor) | KIRMIZI 2 | — | ÖLDÜ |
| M6 | 503 penceresi ham / İngilizce ("Service Unavailable" + kod) | yeşil | bekleme KIRMIZI 1, 001 KIRMIZI 1: "bakım penceresi: Service Unavailable \| Devri Durduran Nedenmaintenance" | ÖLDÜ |
| M7 | bilinmeyen `durum` ekranı düşürür (atar) | KIRMIZI 1 ("bilinmeyen durum / bozuk neden ekranı düşürmez") | — | ÖLDÜ |

Yaşayan mutant YOK. Kanıt `docs/kanit/2026-12-05/d5t3-mut-*`; mutant betiği not defterinde `d5t3/mutant-kur.py`.

## 10a. DERS 59 TABLOSU

| Test | Beklenen | Ayırt ettiği yanlış yol | Ayırt edemediği |
|---|---|---|---|
| saf `yenileDugmesi` | her durum × mumkun ayrı; `suruyor`+`is` → Oturuma Dön; `engel`+`is` → yok; bilinmeyen + false → pasif | yalnız `durum`'a bakan (bilinmeyen + false açık kalırdı), yalnız `mumkun`'a bakan (engelde de Oturuma Dön), şirket koduna bakan (001 'hazir' kapalı kalırdı) | — |
| saf `yenileSonucu` | istendi true / false iki ayrı cümle; asama yoksa bekleme yok | istendi'yi okumayan, 001'de de "yenilendi" diyen | — |
| saf `acilisBildirimi` | işaretin `calisma`'sı eşleşmezse "bekle"; 7 gün → "sil" | `calisma`'ya bakmadan her açılışta gösteren (eski sonucu yeniden gösterirdi) | — |
| e2e 001 sayıları | 700 → (bekleme) 700 → 900 → 1.100 → uygulanamadı 1.100 (1.300 DEĞİL) | Bitir'i uygulamayan (700 kalırdı), bekleme anında 'yenilendi' diyen (ekran 700 + başarı cümlesi), uygulanamadığında veriyi değiştiren (1.300) | — |
| e2e v251 | 2.100 → 2.300 (kalemler 1.200 / 600) | v2.5.1 verisinde açılışı yeniden kurmayan (2.100), kalemi yanlış faturaya dağıtan (kalem toplamı aynı, dağılım farklı) | — |
| e2e bekleme | 503'te yedek sayısı aynı (iki kez), takastan sonra +1; 001 kasa kaydı 200 | 503'te yedek alan, reddi başarı sayan, bakımı şirket yerine program geneli sanan (001 kasa 503 olurdu) | — |
| e2e b5 | Fatura Tutarı 1.200 / Kalan 800; 720 bir kez; Yaşlandırma 1.000 = 800 + 200; K1 Bugün +250; C: Kalan 120 | kalemi iki kez sayan (1.440), bağı düşmeyen (1.200), devir günüyle yaşlandıran (gecikmiş), açılışı Bugün'e sayan (+50.250) | Fatura Tutarı'nın asıl toplam mı devredilen mi olduğu (BİLİNEN SINIR — iki değer de kabul edilmiş: testte iade satırında devredilen tutar 120 beklenir) |

## 11. BİLEREK DEĞİŞEN eski testler (ders 28 — ikisi de koşuldu, iki TZ yeşil)

- `test/e2e/senaryo-d5t2-yenile.mjs` (001 bölümü): ESKİ beklenti "001: Devri Yenile pasif" + neden "İlk şirketin (001) devri yenilenmek istendi. İlk şirketin dosyası …" → YENİ:
  sunucu `yenile = {mumkun:true, durum:"hazir", neden:null}`, düğme AÇIK, neden kutusu YOK. Eski test TABANDA da kırmızı (70/72 — D4c TUR 3'ün sunucusu 001'i açtı; eski istemcinin
  ön denetimi artık reddedilmiyor) → beklenti zaten eskimişti. Başlık yorumunun (f) maddesi güncellendi.
- `test/devir-d5t2-saf.test.mjs` (530d230ea'da): D4c TUR 3'ün iki yeni iletisi uyarı düzeyinde → ikinci alan başlığı 'Neden Önemli' (iletiHtml); eski beklenti yalnız 'Neden Duruyor'.

## 12. B5 / K1 / İADE GÖZLEMİ (İş 5 — kod YOK; `senaryo-d5t3-b5`, ekran görüntüleri §14)

Aynı veri (D4c TUR 3'ün `b5Verisi`), 002, bugün 05.01.2027; ekrandan okunan sayılar:

| Ekran | Devirsiz | Devirli | Aynı mı |
|---|---|---|---|
| Açık Faturalar — satış FIS2026000000001 (Açık Faturalı Müşteri) | Fatura Tutarı ₺1.200,00 · Kalan ₺800,00 · Vadesi Gelmemiş | aynı | AYNI |
| Açık Faturalar — alış TDR2026000000042 | ₺720,00 / ₺720,00 · 2 gün · 1–30 Gün | aynı | AYNI |
| Açık Faturalar — iade görmüş alış IAD2026000000007 (240; iadesi 120 → açık 120) | Fatura Tutarı **₺240,00** · Kalan ₺120,00 · Vadesi Gelmemiş | Fatura Tutarı **₺120,00** · Kalan ₺120,00 | FARKLI (yalnız Fatura Tutarı) — D4c TUR 3 BİLİNEN SINIRI 1 ("Fatura Tutarı devredilen tutardır") ekranda böyle |
| Açık Faturalar — TOPLAM Borç (Fatura Tutarı / Kalan) | ₺960,00 / ₺840,00 | ₺840,00 / ₺840,00 | Fatura Tutarı toplamı −120; Kalan AYNI |
| Açık Faturalar — özet | Açık Alacak ₺800,00 · Açık Borç ₺840,00 | aynı | AYNI |
| Alacak Yaşlandırma — Açık Faturalı Müşteri | gecikme 65 · Vadesi Gelmemiş ₺800,00 · 61–90 ₺200,00 · Faturasız ₺200,00 · Toplam ₺1.000,00 | aynı | AYNI |
| Ana sayfa kartları | Nakit Kasa ₺50.750,00 · Toplam Alacak ₺1.000,00 · ₺200 gecikmiş taksit · Toplam Borç ₺840,00 | aynı | AYNI |
| Şirketler Özeti (002) | Cari Alacak ₺1.000,00 · Cari Borç ₺840,00 · Açık Satış ₺800,00 · Açık Alış ₺840,00 · Geciken Taksit ₺200,00 | aynı | AYNI |
| K1 (bugün 01.01.2027, ayrı dosya) — Nakit Kasa 'Bugün' | Bugün +₺250 · −₺0 (kasa ₺50.250,00) | aynı | AYNI (devir açılışı sayılmadı) |
| **(C) peşin alışın AÇIK iadesi** (ayrı dosya: alış 240 peşin 06.12, iadesi 120 açık 16.12) — Açık Faturalar | satır "Alacak (Alıştan İade)" FIS2026000000001 · ₺120,00 / ₺120,00 · 1–30 Gün; özet Açık Alacak ₺120,00 | **SATIR YOK**; özet Açık Alacak **₺0,00** | **FARKLI — BULGU** (§13 madde 1) |
| (C) Alacak Yaşlandırma — Peşin İade Tedarikçisi | Vadesi Gelmemiş ₺120,00 · Faturasız ₺120,00 · Toplam Gecikmiş ₺0,00 | gecikme **20** gün · **1–30 gün ₺120,00** · Faturasız ₺120,00 · Toplam Gecikmiş **₺120,00** | **FARKLI — BULGU** |
| (C) carinin bakiyesi (kart yanıtı totals) | bakiye 120 · borç 360 · alacak 240 | aynı | AYNI |

İki BİLİNEN SINIR'ın ekrandaki hâli: (1) Fatura Tutarı sütunu — beklendiği gibi devredilen tutar (240 → 120). (2) "alıştan iade belgesinin devir kalemi Açık Faturalar'da satış gibi görünür"
— ekranda GÖRÜNMÜYOR bile: açık iade alacağı devirli dosyada Açık Faturalar'dan DÜŞÜYOR (D4c TUR 3'ün raporunda yazdığından farklı) ve Alacak Yaşlandırma'da devir günü değil 16.12'den
20 gün gecikmiş sayılıyor. İlk A verisinde iade faturaya mahsup olduğundan (açık 120 alışın içinde) ayrı iade kalemi doğmadı; C verisi bunu ayırt etmek için eklendi (ders 59).

## 13. 'D4a TUR 14'E' (sunucu — KODLANMADI)

1. **Açık iade alacağı devirden sonra Açık Faturalar'dan düşüyor** (§12 C; e2e `BULGU` satırı, ekran c1 / c2 / c3). Uç: `GET /api/workspace/report-center/acik-faturalar` (ve aynı
   yardımcıyı okuyan Alacak Yaşlandırma) — `server/lib/devir/open-items.mjs` purchase_return kaynaklı devir kalemini vermiyor. Beklenen (DEVİRLİ = DEVİRSİZ): satır Kalan 120, özet Açık
   Alacak 120; Yaşlandırma devirsizdeki gibi. Gerçekte: satır yok, Açık Alacak 0; Yaşlandırma 1–30 gün / Toplam Gecikmiş 120. Cari bakiye doğru (120). Sınıf önerisi ORTA
   (rapor sayısı, para hareketi yok) — sınıfı ana oturum verir; D4c TUR 3'ün BİLİNEN SINIRLAR cümlesi de düzeltilmeli.
2. **'Devir Dosyası Kullanımda' yanlış neden** (tasarım dışı bulgu, API ile yeniden üretildi): `server/routes/devir.mjs` `runRenew` catch'i `RENEW_STOP[error.devirNeden] ||
   (error.devirTakas ? "kilitli-dosya" : "")` — her `takasStop("takas-kesildi")` (ad çakışması ENOTEMPTY, bekleyen başka 001 hazırlığı, test kancası) kullanıcıya "Devir Dosyası
   Kullanımda" + virüs programı önerisiyle gösteriliyor. Somut tetik: çöp klasörü `${clockNow()}-yenile`; DONMUŞ saatte iki ardışık 001 yenilemesi aynı klasöre düşüyor, ikincisi
   `yenile-takas-hazirlik`'te duruyor (akan saatte ikisi de bitiyor — günlükler not defterinde `d5t3/iki-yenile.log`, `d5t3/iki-yenile-akan.log`; betik `d5t3/iki-yenile-deneme.mjs`).
   Gerçek kurulumda saat aktığı için seyrek; ama DEVİR NEDEN DURDU kuralına aykırı (yanlış neden + yanlış 'ne yapmalı'). e2e'de saat her yeniden başlatmada +1 dk kaydırılarak aşıldı
   (`senaryo-d5t3-001.mjs` `open()` yorumu).
3. (D5 TUR 2 §15'ten, GELMEDİ) `cakisma[]` satırına `cariAd`, `belgeNo`.
4. (D5 TUR 2 §15'ten, GELMEDİ) Önceki Devir Raporlarının içeriği (`…/rapor?…&onceki=<ad>`).
5. (D5 TUR 2 §15'ten, GELMEDİ) Mahsup Et'te devir kalemi (`/api/workspace/invoices/:id/offsets`) — KİLİT 4b-3 S-K4B2-4 ile ilişkisi DOĞRULANMADI.
6. (GÖZLEM) 001 bekleyişinde `GET /api/admin/devir/rapor` YENİ raporu döndürüyor (arşiv Bitir'de yerine kondu), açılışlar ise yeniden başlatmadan sonra değişiyor — ekran bekleme
   görünümünde raporu göstermediği için kullanıcıya yansımıyor; v251 testi önceki raporu Yenile'den ÖNCE okur.

## 14. EKRAN GÖRÜNTÜLERİ (bakıldı)

Yeni kod, UTC; `docs/kanit/2026-12-05/d5t3-ekran/<senaryo>/` (kopya — §19).
- 001: 03-oturum-acik-pasif (pasif düğme + kart + Oturuma Dön; Oturuma Dön'ün yüksekliği / yazısı Devir Yedekleri ile aynı), 05-bekleme-503 (Bakım penceresi dört alan),
  09-bekliyor-pasif (bakım satırı yeni cümle, 'Yenilendi 05.01.2027 07:02' alt satırı, kart 'Neden Önemli'), 11-acilis-uygulanamadi (pencere), 13-durum-kalici-kart (kalıcı kart +
  açık Devri Yenile) ve 01, 02, 04, 06–08, 10, 12. Görünüm sorunu görülmedi; 13'te başlat düğmesinin altındaki "Devredilecek yıl yok: …" cümlesi tabandan (değişmedi).
- bekleme: 02 (engel kartı, Oturuma Dön YOK), 03 (Yedek Al formunda 503 cümlesi), 04 (Şirket Bakımda penceresi).
- v251: 01–05 (03 bekleme, 04 yenilendi, 05 kartta ₺2.300,00).
- b5: a1 / a2 (açık faturalar, yaşlandırma, kartlar, şirketler özeti — devirsiz / devirli), k1 (Bugün +₺250), c1 / c2 / c3 (iade alacağı devirsiz var, devirli yok).
DERS 57: e2e'de hesaplanmış stil denetimi — Devri Yenile ↔ Doğrula, Oturuma Dön ↔ komşu düğmeler (yazı ailesi, punto, yükseklik, çerçeve). Dar ekran (390 px) DENENMEDİ (§15).

## 15. DENENEN · DENENMEYEN · DOĞRULANMADI · BİLİNEN SINIRLAR

DENENEN: yeni dört e2e iki TZ (yeni kod yeşil, eski kopyada beklenen nedenle kırmızı; b5 gözlem tabanda da yeşil); saf testler iki TZ; yedi mutant iki TZ (hepsi öldü); 2.5.1'in gerçek
koduyla üretilmiş veride yürüyüş (v251); insan hızı + klavye (Shift+Tab / Space / Enter / Escape / Tab); yetkisiz kullanıcı; iki şirket aynı anda; 503 iki yolu; devirsiz DOM eski ↔
yeni; komşular (§17). Uygulanan dersler: 2, 3, 4, 7, 9, 10, 12, 13, 22, 23, 25, 27, 28, 30, 33, 36, 38, 39, 44, 51 (eski kopyaya yalnız yeni test), 54, 56, 57, 58, 59.
DENENMEYEN:
- dar ekran (390 px) ve ekran okuyucu; tasarım notu B15 — yalnız masaüstü 1366 px.
- `yenile:bekleyen-hazirlik` (409) penceresi ekranda — düğme o durumda pasif, pencere açılamıyor; saf tablo var.
- Programın GERÇEK kurulumda kendiliğinden yeniden başlaması (D4c TUR 3 §9) — test kancasıyla; gerçek başlatıcı ana oturumun ekran yürüyüşünde.
- İkinci tarayıcı sekmesinde bekleme (tasarım B11) — ikinci sayfa aynı bağlamda (503 yolu) denendi; ayrı tarayıcı profili denenmedi.
- Tam `npm test` (görev gereği ana oturumda).
DOĞRULANMADI: §13 madde 5'in KİLİT 4b-3 ile ilişkisi.
BİLİNEN SINIRLAR: açılış bildirimi yalnız Bitir'i gören tarayıcıda (işaret `localStorage`; tarayıcı saklamayı kapatmışsa yalnız Durum'daki kalıcı kart); 7 günden eski işaret istek
atılmadan silinir.

## 16. KILAVUZ — Yıl Sonu Devri bölümü (AYNEN; `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`, 17. Yönetici İçin altında, 18. Telefondan Kullanım'dan önce)

```html
<h3>Yıl Sonu Devri</h3>
<p><b>Yönetim → Yıl Sonu Devri</b>: biten yılın kayıtları o yılın arşivine ayrılır, açılış bakiyeleri yeni yıla geçer. Devir şirket başınadır; yalnız yönetici yapar.</p>
<p><b>Devirden önce:</b></p>
<ul>
  <li>Ocak'ta fiyat değiştirmeden önce geçen yıla <b>Dönem Kilidi</b> koyun (Yönetim → Sistem → Dönem Kilidi ve Mutabakat).</li>
  <li>Devredilen yılın KDV mahsubu yapılmamış ayları devri durdurur: Raporlar → Tüm Raporlar → <i>KDV Özeti</i> → <b>KDV Mahsup Fişi Oluştur</b> ile en eski aydan başlayarak sırayla mahsup edin. Önceki yılların mahsup edilmemiş ayları devri durdurmaz, yalnız uyarı çıkar.</li>
  <li>Banka → POS'ta valörü yıl sonuna kadar olan POS tahsilatlarının bankaya geçişini işleyin.</li>
  <li>Ön denetim başka işleri de (gönderilecek e-Belge, taslak fatura, Açılış Olabilir Kayıtlar, Kural Farkı Düzeltme…) listeler; her birinin yanında ne yapmanız gerektiği ve gideceğiniz ekranın bağlantısı yazar.</li>
</ul>
<ol class="steps">
  <li><b>Yıl Sonu Devrini Başlat</b>'a basın. <b>Başlangıç</b>'ta <b>Devir İçin Son İşlem Tarihi</b>'ni (yılın son günü) seçin → <b>İleri</b>.</li>
  <li><b>Ön Denetim</b>: devri durduran bir neden varsa program ne olduğunu, neden durduğunu, ne yapmanız gerektiğini ve nereye gideceğinizi yazar. Bağlantıya basıp sorunu giderin, sonra <b>Yeniden Denetle</b>'ye basın. Uyarılar devri durdurmaz; okuyup geçin.</li>
  <li><b>Seçenekler</b>: <b>Cari Bakiye Tipi</b> — <i>Borç ve Alacakları Aktar</i> ya da <i>Sadece Bakiyeyi Aktar</i>. Stoklar son işlem günündeki miktarı ve değeriyle geçer.</li>
  <li><b>Ön İzleme</b>: Devir Raporu'nu ekranda görün; isterseniz <b>PDF</b> ya da <b>Excel</b> olarak indirin.</li>
  <li><b>Onay</b>: <b>Onaylamak İçin Şirket Kodu</b>'nu yazıp <b>Devri Başlat</b>'a basın. Program önce yedek alır. İlk şirkette (001) program devir sırasında yeniden başlar; öbür kullanıcılara önceden haber verin.</li>
</ol>
<ul>
  <li><b>Devir Raporu:</b> Yıl Sonu Devri ekranında devredilen yılın satırındaki <b>Devir Raporu</b>; PDF ve Excel olarak iner.</li>
  <li><b>Arşiv:</b> devredilen yılın kayıtları o yılın arşivindedir ve yalnız görüntülenir. Şirket seçicideki arşiv satırından, Yıl Sonu Devri'ndeki <b>Arşivi Aç</b>'tan ya da bir raporun üstündeki "bu dönem arşivde" notunun <b>Arşivi Aç</b>'ından açılır. Çalışma yılına üstteki şeritten <b>Çalışma Yılına Dön</b> ile dönülür.</li>
  <li><b>Kapatılacak Fatura:</b> yeni yılda tahsilat / ödeme girerken geçen yılın açık faturaları <i>Arşiv 2026 · …</i> diye listelenir; kapatmak istediğinizi seçin.</li>
  <li><b>Alacak Yaşlandırma:</b> devirden sonra açık faturaları asıl vadeleriyle gösterir; geçen yılın kapanmış hareketlerinin özeti en son dikkate alınır.</li>
</ul>
<p><b>Devri Yenile</b> (geçen yılı devirden sonra düzeltmek): devirden sonra geçen yılda bir yanlış fark ettiyseniz (ör. Aralık faturasının tutarı) devri geri almadan düzeltebilirsiniz.</p>
<ol class="steps">
  <li>Yıl Sonu Devri'nde son devrin satırında <b>Devri Yenile</b>'ye basın. Düğme kapalıysa nedeni ve ne yapmanız gerektiği altında yazar; bir düzeltme oturumu sürüyorsa <b>Oturuma Dön</b> ile ona dönersiniz.</li>
  <li>Uyarıyı okuyun, <b>Uyarıyı okudum; devri yenilemek istiyorum</b> kutusunu işaretleyin, düzeltmenin nedenini <b>Gerekçe</b>'ye yazın → <b>Düzeltme Oturumunu Aç</b>. Yıllık beyan dönemi geçtiyse ikinci onay da istenir; mali müşavirinize danışın.</li>
  <li><b>Düzeltme Oturumuna Git</b> ile geçen yılın kayıtları açılır (üstte <i>Devir Düzeltme Oturumu</i> şeridi). Fatura, cari, kasa, stok, çek / senet, taksit, banka ve KDV mahsup kayıtlarını düzeltin. Oturum açıkken bu şirkete kayıt girilemez.</li>
  <li>Bitirince şeritteki <b>Bitir</b>'e basın. Yeni yılın açılış bakiyeleri düzeltilmiş hâle göre yeniden kurulur; Devir Raporu yenilenir, önceki rapor saklanır.</li>
  <li>Vazgeçerseniz <b>Vazgeç</b>'e basın; hiçbir şey değişmez. Oturum ekranda yazan saate kadar açık kalır; bitirilmezse kendiliğinden kapanır ve düzeltmeler uygulanmaz.</li>
</ol>
<ul>
  <li><b>İlk şirket (001):</b> yenileme bitince program yeniden başlatılır; düzeltilmiş açılışlar yeniden başlatmadan sonra görünür. Yeniden başlatmaya kadar ilk şirkette kayıt girilemez. Program kendiliğinden yeniden başlamazsa ekranda yazar; programı kapatıp yeniden açın. Yeniden açılınca sonuç Yıl Sonu Devri ekranında görünür; yenileme uygulanamadıysa nedeni ve ne yapmanız gerektiği yazar, açılışlar değişmez.</li>
  <li>Yeni yılda bir tahsilat ya da ödeme geçen yılın faturasına bağlıysa ve düzeltme o faturayı bağlı tutarın altına indiriyorsa yenileme durur; ekranda hangi kaydın engel olduğu ve ne yapmanız gerektiği yazar.</li>
</ul>
<p><b>Devri Geri Al:</b> Yönetim → Yıl Sonu Devri → <b>Devri Geri Al</b>. Yalnız son yapılan devir geri alınır. Program önce şirketin şu anki hâlinin yedeğini alır, sonra şirketi devirden önceki yedeğe döndürür. Devirden sonra girdiğiniz kayıtlar varsa sayısı gösterilir; bu kayıtlar 'Devri Geri Al Öncesi' yedeğinde kalır. Onay sözcüğünü, parolanızı ve gerekçeyi yazıp <b>Geri Al</b>'a basın. İlk şirkette (001) program yeniden başlar.</p>
```

KILAVUZ denetimi: `docs/kilavuz/metin-denetle.mjs` 17. bölüm EKSİK 0 (adlar ekran kaynağından); `pdf-denetle.mjs` 39/39; PDF 50 sayfa, bölüm 46–47. sayfalarda (görüntü olarak
bakıldı); `client/kilavuz` PDF sha256 `2861636b…36a` (docs PDF'i izlenmiyor, kopyası). D5 TUR 2 §18'in eski "001 yenilenemez" cümlesi GİRMEDİ. Kılavuzu okuyan testler §17'de iki TZ yeşil.

## 17. KOMŞULAR (son kod, iki TZ)

| Test | UTC | Europe/Istanbul |
|---|---|---|
| birim: kilavuz-metin-denetle, kilavuz-pdf-surum, kilavuz-surum, banka-220-kredi-karti-metin, bkt3-cari-listesi-tahsilat-acilis-252, gorunen-adres-247, mobil-karekod-248, kanit-araci, lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi | 114/114 | 114/114 |
| saf: devir-d5-saf, devir-d5t2-saf, devir-d5t3-saf | 187/187 | 187/187 |
| senaryo-d5-devir-252 | 76/76 | 76/76 |
| senaryo-d5-devirsiz-dom-252 (+ eski = yeni bayt bayt) | 7/7, AYNI | 7/7, AYNI |
| senaryo-d5-v251-devir-252 | 17/17 | 17/17 |
| senaryo-d5t2-devirsiz (ESKI = taban) | 23/23, 10 ekran AYNI | 23/23, 10 ekran AYNI |
| senaryo-d5t2-v251 | 24/24 | 24/24 |
| senaryo-d5t2-yenile | 73/73 | 73/73 |
| senaryo-220-yedek | 38/38 | 38/38 |
| senaryo-211 | 59/59 | 59/59 |

Not: bazı komşu koşularında kanıt aracı 'değişmiş dosya' yazdı — UTC'de koşu sırasında `senaryo-d5t3-b5.mjs`'e C bölümü ekleniyordu, İstanbul'un ilk dördünde b5 kanıt dosyaları yeniden yazılıyordu (komşuların hiçbiri bu dosyaları yüklemez). Birim takımı kanıt ve ekran görüntüleri eklendikten SONRA iki TZ yeniden koşuldu (114/114).

## 18. CI LİSTESİ (ana oturum ekler; `ci-kapi-listesi` yeşil — liste yeni dosyayı zorunlu tutmuyor)

Eklenecek e2e: `test/e2e/senaryo-d5t3-001.mjs` (v2.5.1 gerektirmez), `senaryo-d5t3-bekleme.mjs`, `senaryo-d5t3-b5.mjs`; `senaryo-d5t3-v251.mjs` `D5_V251=<v2.5.1 kopyası>` ister
(D5 TUR 1 / 2'nin v251 senaryoları gibi — CI'de yoksa CI dışı listede). D5 TUR 1 / 2'nin senaryoları da CI listesinde değil (aynı karar).

## 19. KULLANICIYA SORULMALI · BAŞ MİMAR KARARI GEREKİYOR · SONRAKİ SÜRÜME

KULLANICIYA SORULMALI: YOK (para / kapama kuralı ayrışması çıkmadı; §13 madde 1 bir rapor tutarsızlığı — kural sorusu değil, DEVİRLİ = DEVİRSİZ ilkesi).
BAŞ MİMAR KARARI GEREKİYOR:
1. §13 madde 1 ve 2'nin sınıfı ve turu (öneri: D4a TUR 14'e; madde 1 ORTA, madde 2 DÜŞÜK-ORTA — yanlış neden cümlesi).
2. `hof-companies.js`'e iki satır (yanıt paylaşımı) — görev metninin 'YALNIZ açılış bildirimi' iznine dayanıyor; ayrı istek açmamak için. Değerlendir.
SONRAKİ SÜRÜME (20.11 kuralı): dar ekran (390 px) yürüyüşü; ikinci tarayıcı profiliyle bekleme.

## 20. KURU BİRLEŞİM (rapor; birleştirme YOK)

`git merge-tree --write-tree HEAD <hedef>` (HEAD = c3ce97ce0; rapor commit'i yalnız bu belgeyi ekler):

| Hedef | Uç | Birleşim tabanı | Sonuç | Hedefin bu turun alanına dokunuşu (tabandan beri) |
|---|---|---|---|---|
| `origin/claude/epic-thompson-w0lc2l` | bca5575b7 | 35c7f3236 | ÇAKIŞMASIZ (ağaç ec17dd6df) | client / kılavuz / test/e2e / d5t2-saf: YOK |
| `origin/claude/ajan-252-kilit4b4` | bcafbc1b9 | fddd92c56 | ÇAKIŞMASIZ (ağaç deba2332f) | yalnız `test/e2e/senaryo-kilit4b3-252.mjs` |

Not: dalım tabanı feae49fcc (D5 TUR 2 + D4c TUR 3 uçları dahil) çalışma dalında henüz yok — birleşim sırası görev metnindeki gibi (KİLİT 4b-4 + D4c TUR 3 + D5 TUR 2 ile birlikte / sonra).

## 21. Commit'ler, dal ucu, yeniden koşu

Commit'ler (taban feae49fcc'den, eskiden yeniye): 18357d02f tasarım · 530d230ea kod (durum alanı, bekleme, açılış bildirimi, saf testler) · 248bba359 kılavuz + PDF · ab39b9ab6
ekran düzeltmeleri + dört e2e · 0d1e9e4b0 b5 · 7edcf5e65 rapor taslağı · 10f69db11 / 216ebcba3 / c1b849ef2 / a59eca658 kanıt · 022e207ab b5 (C) · 461b7fe89 / b0fb14a00 / c3ce97ce0
kanıt + ekran görüntüleri · (bu rapor commit'i). Yedek dalı `claude/ajan-252-d5t3` — ucu son iletide (`git ls-remote`). Zorla gönderme yok; her push ilk denemede geçti.

Temizlik: `/dev/shm/d5t3-eski/k` (`git worktree remove --force`), `/dev/shm/d5t3-mut-*` (7), `/dev/shm/d5t3-ekran`, `/dev/shm/d5t3-tmp`, `/dev/shm/d5t3-v251` tam yollarıyla silindi.
Not defterinde kalan (silinmedi; betik ve ham çıktı): `d5t3/*.sh`, `d5t3/*.py`, `d5t3/*.out|*.log|*.json`, `d5t3/iki-yenile*.{log,mjs}`.

Yeniden koşu (ağaç kökünden; `S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad`, `PLAYWRIGHT_BROWSERS_PATH=$S/pw-1194`, `TMPDIR=/dev/shm/<klasör>`,
`HUKUK_LICENSE_URL=http://127.0.0.1:9`, `LANG=tr_TR.UTF-8`, TZ=UTC ve TZ=Europe/Istanbul):
- saf: `node --test test/devir-d5-saf.test.mjs test/devir-d5t2-saf.test.mjs test/devir-d5t3-saf.test.mjs`
- e2e: `node test/e2e/senaryo-d5t3-001.mjs`, `node test/e2e/senaryo-d5t3-bekleme.mjs`, `node test/e2e/senaryo-d5t3-b5.mjs`,
  `D5_V251=<v2.5.1 kopyası> node test/e2e/senaryo-d5t3-v251.mjs` (kopya: `git archive v2.5.1 client server package.json | tar -x -C <yer>` + `node_modules` bağı), `node test/e2e/senaryo-d5t2-yenile.mjs`
- devirsiz DOM: `ESKI=<taban kopyası> CIKTI=<json> node test/e2e/senaryo-d5t2-devirsiz.mjs`; `D5_DOM_OUT=<yeni.json> node test/e2e/senaryo-d5-devirsiz-dom-252.mjs` +
  `DEPO=<taban kopyası> D5_DOM_OUT=<eski.json> …` → `cmp`
- mutantlar: `python3 -I $S/d5t3/mutant-kur.py <kopya> <m1-on-denetim|m2-dugme-acik|m3-neden-yok|m4-basari|m5-ok-false-yok|m6-503-ham|m7-bilinmeyen-durum>` (kopya: `git archive HEAD client
  server test tools package.json` + `node_modules` bağı), sonra saf takım; M3 → senaryo-d5t3-001, M6 → senaryo-d5t3-bekleme / -001.
