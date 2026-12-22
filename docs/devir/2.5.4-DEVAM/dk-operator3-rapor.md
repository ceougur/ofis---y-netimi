**GERİLEME / KARARA AYKIRI bulgu VAR (yalnız 2 DÜŞÜK; YÜKSEK / ORTA YOK).** Para, lisans, sayı ve satırlarda fark yok.

Dar kontrol: `operator` ikinci düzeltme, site deposu `f5ae957..2a98412` (`web/assets/admin.js`, `admin.css`). Eski = `f5ae957`, yayın = `f721820`.
Betikler `/root/destek-ortam/dk-operator3/`: `n.mjs` (73 satır), `r.mjs`, `kosu.mjs` (öncekinin S1, S2, S3, S12'si); günlükler aynı klasörde (`site|eski|yayin.log`, `r-*.log`, `r3-*.log`, `k-site.log`).

## Bulgular
**B1 — DÜŞÜK · Gerileme (eski ve yayın doğru).** Kayıt tamamlandıktan sonra kart okunurken tarayıcının Geri'sine basılırsa sonuç kartı açılmaz, bitmiş işin onay penceresi / formu açık kalır.
- Aykırı olduğu yer: görev (b) "işlemden sonra kart açılıyor mu". Kararlar metninde (bölüm 1, 4, 5, 9) bunu anlatan cümle yok; iddia (2) "sayfa değişirse geç gelen kart açılmaz" doğru işler, geride kalan pencere düşünülmemiş.
- Üretim (`r.mjs` R01): Özet → Kullananlar → kart → 'Denemeyi engelle' → onayla; liste yanıtı 0,9 sn; 0,25 sn sonra Geri.
- Yeni: pencere `Denemeyi engelle / Örnek Ofis 1`, altta 'Deneme engellendi.', VT `blocked`. Eski ve yayın: `Kullanan ofis / Örnek Ofis 1` kartı.
- 6 işlemin 6'sında aynı: deneme uzat, deneme engelle, not, KVKK, lisans süresi, lisans engelle. Düğmeye yeniden basılırsa veri bozulmaz; engelle (lisans), not ve KVKK'da Geçmiş'e bir fazla kayıt düşer (9→10, 4→5, 6→7), öbür üçünde düşmez. × ile kapanır.
- Yer: `admin.js:568` (hashchange'de `modal.serial += 1`) + `admin.js:845` ve `1059` (kayıttan sonraki kart).
- En küçük düzeltme: `afterInstallationChange` / `afterLicenseChange` kart açılmadan dönerse ve ekrandaki pencere hâlâ kaydedilen formsa `modal.close(true)`.
- Ekran: `/root/destek-ortam/dk-operator3/site-R01-trial-block.png` (bakıldı).

**B2 — DÜŞÜK · Aynı satıra çift tıkta ilk (geçerli) yanıt atılır, kart ikinciyi bekler; soluk ilk yanıtta kalkar.**
- Aykırı olduğu yer: iddia (5) "Beklerken tıklanan satır / düğme soluk durur ve sonra normale döner."
- `n.mjs` N02, ilk yanıt 0,2 sn, ikinci 1,2 sn: 0,4. saniyede yeni: pencere yok, soluk yok (kart ikinci yanıtla açılır); eski ve yayın: kart açık.
- `r.mjs` R02, ikinci okuma hatalı: yeni: kart yok, yalnız hata iletisi; eski ve yayın: kart açık. Kullananlar ve Lisanslar'da aynı.
- Yanıt süreleri yakınken (0,6 / 0,6 sn) kart açılır, fark görülmez.
- Yer: `admin.js:602-609` (`waiting`), `:587` (`freshRecord` bileti). En küçük düzeltme: öğe zaten `aria-busy` ise ikinci tık yok sayılsın.

## İddialar
1. Liste saklanmaz; kutu = sekme = satır: DOĞRU. 5 kutunun 5'i eşit (4/4/4, 2/2/2, 1/1/1, 1/1/1, 0/0/0); başka yerde silinen lisans 'Lisans bulunamadı.' der (eski ve yayın bayat kartı açıyordu).
2. Geç gelen kart açılmaz, form silinmez: DOĞRU (B1 dışında). Ters sıra, sekme, çıkış, çıkış + giriş, form, kartta Esc: 40 tohum × 9 rastgele adımda kural dışı 0 (aynı betik eskide 2, yayında 2).
3. Yalnız asıl neden: DOĞRU. 503, 500, 401, ağ yok × kart / lisans / 'Lisans ver': tek ileti; 401'de giriş ekranı. Eskide 'Kayıt bulunamadı.' üstüne yazıyordu.
4. Özet nedenini yazar: DOĞRU. Liste, hareket, ikisi; ileti içindeki `<i>` metin olarak basılır. Ekrana bakıldı.
5. Soluk: DOĞRU, B2 dışında. Satır ve düğmede 0,55; hatada ve başarıda normale döner; hiçbir adımın sonunda soluk öğe kalmadı.

(c) Ne pencere ne ileti gelen durum: bulunmadı. Yayında 'Lisans ver' hatası sessizdi, artık yazıyor.
(b) 15 işlem üç sürümde yan yana: pencere, durum etiketi, sekme sayıları, satır, ileti ve olay sayısı eskiyle aynı; yayınla tek fark kararın gizlediği eski deneme (4 ↔ 5). Yayın koşusunda 'düzenle' adımında "5" yanlış alana yazıldı (betik, 20 ms'lik odak gecikmesinden hızlı); o satırdaki ad ve 1 olay farkı bundan.

(e) Gezinme: boş ya da takılı sayfa yok; 'Yükleniyor…' üç sürümde de 8 sekmede 8 kez.
| | yeni | eski | yayın |
|---|---|---|---|
| 8 sekmede istek (ofis / lisans / özet / hareket) | 4 / 3 / 1 / 2 | 2 / 1 / 1 / 2 | 1 / 1 / 1 / 1 |
| sunucu 0,4 sn gecikince sekmeye dönüş | 0,47–0,51 sn | 0,04–0,06 sn | 0,04–0,06 sn |
| aynı gecikmede ofis kartı | 0,80 sn | 0,82 sn | 0,04 sn |
| 1.000 ofiste kart (yerel, gecikmesiz) | 0,38 sn | 0,38 sn | 0,09 sn |

Bu, 'liste saklanmaz' tercihinin bedelidir, bulgu sayılmadı. 1.000 ofiste her kart açılışı 466 bin harflik listeyi yeniden indirir.

## Baş mimar yorumları
- K1: UYUYOR; fark yalnız `admin.js` ve `admin.css`'te, sunucu ucu ve veritabanı değişmedi.
- K2, K3, K4, K5, K10, K11: fark bu kurallara dokunmuyor; ayrıca sınanmadı.
- K6: UYUYOR; 90 gün önce bitmiş bilgisiz deneme gizli (Tümü 4, yayında 5).
- K7: gizleme sürüyor; aramayla bulma bu turda sınanmadı.
- K8: fark dokunmuyor; sınanmadı.
- K9: UYUYOR; kutu = sekme = satır.
- K12: güvenlik başlığı açıkken sayfa çalıştı; çubuk oranı ölçülmedi.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
- Kayıt oldu ama ardından okuma hata verdi: form açık kalır, 'Bilgiler kaydedildi.' iletisinin yerini hata alır (üç sürümde de böyle; yenide yanlış 'Kayıt bulunamadı.' kalktı).
- Kaydet'ten sonra kart gelene kadar aynı forma yazılan metin kartla silinir (üç sürümde aynı).
- Kart beklenirken arama kutusuna yazılırsa kart açılır, yazılanın bir harfi kayboldu (`R05`, Lisanslar). Kullananlar'da eskide de kart yazarken açılıyor.
- Beklerken Yenile'ye basılınca satır yeniden çizildiği için soluk kalkar; kart yine açılır.
- Enter basılı tutulursa her yineleme bir liste isteği yapar (6 → 6, eskiyle aynı).

## DOĞRULANMADI
Yok.

## DENENMEYEN
Canlı adres ve gerçek ağ; Firefox / Safari; telefon ekranı; ekran okuyucu; internetsiz kodun içeriği (imza sahte sunucuda yok, yalnız pencere ve istek görüldü); Ayarlar ve e-Belge Kullanımı işlemleri; kod ajanının testi; hareket gruplama hücreleri (bölüm 5: 1–8, 10, 15–20).

Yedek dalı: `claude/ajan-254-dk-operator3` (uç bu raporun commit'i).
