# BKT-2 + Mİ-2 küçük tur (2.5.2 birleşik küçük tur 2) — tasarım notu ve "NASIL BOZULUR?" listesi

Görev metni: `docs/devir/2.5.2-DEVAM/bkt2-istem.txt` (taban `t252-bkt2-taban` = 3e9de8d4; (f) birleşimi 2bf6bdbd + yalnız belge). Bu not koddan ÖNCE yazıldı;
testler buradan çıkar. Para, defter, kasa, tek borç sırası, devir, kilit DEĞİŞMEZ. Kâhin model dosyaları okunmadı.

## F1 — Rapor Merkezi: Ön İzle'siz süzgeç değişince yazılan tarih kayboluyor (ORTA; 2.5.1'de de var)

Kök (koddan, `client/assets/hof-report-center.js`): tarih kutuları yalnız "Ön İzle"de `center.params`'a alınır. Başka süzgeç (seçici, Grup / Alt Grup, Hesap,
onay kutusu, Sütunlar, cari seçici) değişince `onChange` / `onPick` / `saveColumns` → `run()` → `syncControls()` kutulara `center.params.from/to`'yu (ESKİ dönem)
yeniden yazar ve istek eski dönemle gider. Tablonun yenilenmesi `run({quiet})` ile; dönem düğmesi (`data-preset`) bilerek dönemi değiştirir (dokunulmaz).

Tasarım: tek yardımcı `typedRange()` kutuların o anki değerini Ön İzle'nin kuralıyla okur:
- `same` — kutular `center.params` ile aynı (yazılmamış) → hiçbir şey yapılmaz;
- `ok` — iki kutu da boş ya da makul tam tarih (`HOF.fullDate`, yıl 1900–2999), başlangıç ≤ bitiş → Ön İzle'deki gibi `from / to` alınır, `preset` boşalır
  (Tüm Zamanlar'da başlangıç boşsa Tüm Zamanlar kalır — Ön İzle'nin kuralı), dönem hafızaya yazılır;
- `invalid` — yarım tarih (`validity.badInput`), makul olmayan yıl (0002…), bitiş < başlangıç → ESKİ dönem kalır; neden kutunun yanında görünür
  (`[data-rc-range-note]`, cümle düzeninde: "Yazılan tarih tamamlanmadı; rapor önceki dönemle (01.01.2026 – 31.12.2026) gösteriliyor." / "Başlangıç tarihi bitiş
  tarihinden sonra olamaz; …") ve kutulara dokunulmaz (kullanıcı yazımı tamamlayabilsin).
Çağıranlar: süzgeç `change` (tarih ve kategori hariç), cari seçici (`onPick`), Sütunlar (`saveColumns`), Ön İzle (aynı yardımcı; geçersizde bugünkü bildirim + not,
istek yok). Dönem düğmesi notu siler. Canlı yenileme (`run({quiet})`) yazılan değeri ALMAZ (kullanıcı henüz uygulamadı; çubuk korunur — bugünkü gibi).

NASIL BOZULUR? (süzgeç × tarih durumu × dönem seçici)
1. Bu Yıl açıkken 10.06–15.06 yazılır, Ön İzle'siz Cari Türü / Grup / Alt Grup / Hesap / POS / Yol / Durum / Neden / Hareket / Hesap Grubu / Dönem / Tür / onay
   kutusu değişir → istek 2026-06-10..2026-06-15, kutular yazılanı gösterir (taban: istek 01.01–31.12, kutular eski döneme döner).
2. Bu Ay, Son 30 Gün, Tüm Zamanlar (başlangıç boş) açıkken yalnız Bitiş yazılır → Tüm Zamanlar'da Ön İzle'nin kuralı: başlangıç boş kalır, bitiş alınır.
3. Yarım tarih (gün + ay, yıl yok) + süzgeç → eski dönem, not "tamamlanmadı", kutuya dokunulmaz.
4. Bitiş < başlangıç + süzgeç → eski dönem, not; sonra düzeltilip süzgeç değişirse not kalkar, yeni aralık alınır.
5. İki kutu boşaltılır + süzgeç → Ön İzle'nin kuralıyla boş aralık (sunucunun varsayılanı) — bugünkü Ön İzle davranışı AYNEN.
6. Yazılmadan süzgeç değişir → `same`: dönem değişmez, hafızaya yazılmaz (gereksiz yazım yok).
7. Cari seçici (Cari Ekstre, Ayrıntılı Cari Ekstre, Tüm Cari Hareketleri …) seçilince aynı.
8. Sütunlar (Ayrıntılı Cari Ekstre) işareti değişince aynı.
9. Yazım sürerken canlı yenileme gelir → istek eski dönemle (uygulanmadı), kutu / odak korunur (BKT-1 korunması AYNEN).
10. Dönem düğmesine basılır → yazılan bilerek bırakılır (düğmenin dönemi); not kalkar.
11. Rapor değişir (`select`) → yeni raporun hatırlanan dönemi (bugünkü gibi).
Kapsam: 51 tarih aralıklı raporun 24'ünde tarihten başka süzgeç yok (yalnız Ön İzle) → F1 yolu YOK; kalan 27'de (seçici / onay kutusu / cari seçici) denenir.

## F2 — Sessiz ofiste canlı bağlantının dönemsel yenilenmesi ekranları yeniliyor (DÜŞÜK; kök)

Kök (koddan): sunucu (`server/lib/events.mjs`) her bağlantıyı 5 dk + pay sonra kapatır; istemci (`client/assets/hof-live.js`) `lastId`'yi YALNIZ kimlikli
olaydan alır. Hiç olay gelmemişse yeniden bağlanırken kimlik gitmez → sunucu `resumed: false` → istemci `live:resync` yayar → açık ekranlar (Rapor Merkezi
önizlemesi dahil — `HOF.onLedger` resync'i dinler) sessizce yeniden ister. Ayrıca `live:hello`'yu dinleyen iki ekran (Anlık Durum kartı, Ödeme Sözleri /
takvim) HER bağlanışta yeniden ister.

Mekanizma (koddan seçildi): sunucunun olay sırası zaten "<oturum>.<sıra>" kimliği ve 15 dk / 1.000 olaylık geçmiş tutuyor; eksik olan istemcinin "şu ana kadar
her şeyi aldım" imleci. Sunucu her bağlanışta, hello ve (varsa) kaçırılanların yeniden gönderiminden SONRA, o anki sırayı taşıyan kimlikli `cursor` olayı yazar
(`id: <oturum>.<sıra>`). Tarayıcı bunu Last-Event-ID olarak tutar (kendi yeniden bağlanışında başlıkta gönderir); `hof-live.js` aynı kimliği `lastId`'ye yazar
(sayfa yeni bağlantı açarken `?last=`). Böylece:
- dönemsel yenileme + arada olay yok → `last = sıra`, geçmiş kapsar → `resumed: true`, yeniden gönderilecek yok → resync YOK, istek 0;
- kopukken başka bilgisayarın değişikliği (sıra ilerledi, geçmişte) → `resumed: true` + kaçırılan olay yeniden gönderilir → ekran o olayla yenilenir (kaybolmaz);
- sunucu yeniden başladı (oturum kimliği farklı) → `resumed: false` → resync (bugünkü gibi);
- kopukluk 15 dk'yı / 1.000 olayı aştı, geçmiş kapsamıyor → `resumed: false` → resync (bugünkü gibi).
`live:hello` dinleyen iki ekran yalnız `resumed` olmayan bağlanışta (ilk bağlanış, eşitleme gereken bağlanış) yeniler; `resumed` bağlanışta olaylar zaten gelir.
Alternatif (reddedildi): istemcide "son yenileme süresi" sezgisi — olayın gerçekten kaçırılıp kaçırılmadığını bilemez (ders 6: kaçırılan olay kaybolabilirdi).

NASIL BOZULUR? (yeniden bağlanma nedeni × yenileme gerekir mi)
| Neden | Kaçırılan olay | Yenileme gerekir mi | Beklenen |
|---|---|---|---|
| Sunucunun dönemsel yenilemesi, sessiz ofis | yok | HAYIR | resync 0, ekran isteği 0 (taban: her yenilemede resync) |
| Dönemsel yenileme, arada kendi işlemim (except: ben) | bana yok | HAYIR | resumed, resync 0 |
| Ağ kopması, kopukken başka bilgisayar kayıt girdi | var | EVET | resumed + olay yeniden gelir → ekran yenilenir (taban: resync ile yenilenir — ikisi de yeşil) |
| Ağ kopması, kopukken olay yok | yok | HAYIR | resync 0 |
| Sunucu yeniden başladı | bilinemez | EVET | resumed false → resync → ekran yenilenir |
| Sekme > 1 dk arka planda, sonra döndü (olay yok / var) | yok / var | HAYIR / EVET | geçmiş kapsıyorsa resumed (+ yeniden gönderim), değilse resync |
| 15 dk'dan uzun kopukluk, olay vardı (geçmişten düştü) | var | EVET | resync |
| Olay yayımlandığı an yeniden bağlanma (yarış) | var | EVET | olay geçmişte saklanır → yeniden gönderilir |

## F3 — Form içi tarih alanları taraması (test açığı)

BKT-1 taraması yalnız düz yazılmış `type="date"` kutuları saydı. Form kurucusuyla (`HOF.form` / alan tanımı `type: "date"`) açılan alanlar `git grep` ile listelenir;
günlük işte kullanılanlar (Taksit, Personel, Stok, Vergi Ödemesi, Cari hareket, Çek, Banka formları) gerçek klavyeyle + yazımın ORTASINDA zorla canlı yenileme
(ana oturumun betiğindeki düzen: `live:resync` + başka bilgisayar olayları) KALICI teste girer (`test/e2e/tarih-form-tarama-252.mjs`). Bozulan çıkarsa ortak
yardımcıyla düzeltilir. Tablodan Aktar İlk Vade (giriş 2.4.5'ten beri kapalı, sunucu 410) DOKUNULMAZ.
NASIL BOZULUR? formun alanı yazarken yeniden kurulur (değer / odak kaybı), ara yıllı istek (0002 …), canlı yenileme formu yeniden çizer, yarım yılda ipucu isteği
(Şüpheli Alacak 'Değersiz Yaz', çek tahsil bakiye satırı — bilinen DÜŞÜK).

## BKT-1 testleri (yaşayan mutantlar)

M21 (focusout'ta hemen uygulama yok) → hızlı Tab'dan sonra 300 ms içinde TEK istek, doğru aralık; M36 (Enter'da hemen değil) → Enter'dan sonra 300 ms içinde tek
istek; M38 (dönem ipucu güncellenmez) → bitiş < başlangıç yazılıp Enter'da ipucu "Başlangıç tarihi bitiş tarihinden sonra olamaz." olur. Her biri mutantı yakalar.

## S-GRT-1 = A — grup raporu ve Grup Özeti'nin Tahsilat'ı açılışı İÇERİR

Karar (AYNEN, D BM-SORU-2): Tahsilat ve TOPLAM Excel açılışını (Önceden Ödenen) içerir; 'Önceden Ödenen (Açılış)' Nakit / POS / Havale / Çek / Senet gibi kırılım,
kırılımların toplamı = Tahsilat; Grup Özeti aynı kural; ekran = PDF = Excel.

Açılışın dönemi (koddan GÖSTER): Cari Bazında Tahsilat (`report-center.mjs` cari-tahsilat) açılışı defter satırının TARİHİYLE (`inRange(line.date)`; satırın
tarihi Excel'den yüklemenin günü — v2.0.20 yorumu "tarihi yükleme günüdür") sayar; Grup Özeti'nin kaynağı `lib/account-collections.mjs` aynı satırı
`plan_entries.date` ile, aynı aralıkla (ikisi de DAHİL) sayar. 03.10 kararı: "Tahsilat raporlarında toplam Excel'den gelen açılışı (önceden ödenen) DAHİL eder".
→ Açılış yükleme günü dönemin içindeyse Tahsilat'a girer, dışındaysa girmez (Cari Bazında Tahsilat ile AYNI; ayrışma yok → soru yok).
Devirle gelen açılış (devir_run dolu) S-UZ-1 = A ile tahsilata GİRMEZ (değişmez).

Uygulama: yalnız `groupSummary` (Grup Özeti + PDF + Excel + grup raporu onu okur) satır / alt grup / TOPLAM `collected.total`'ı `total + opening` yapar;
"Tahsilat · N cari" sayısı açılışı olan cariyi de sayar. Cari LİSTESİ'nin (cari başına Tahsilat sütunu, Tahsilat kartı, "Bu Dönemde Ödeme Yapanlar" süzgeci)
kuralı KARARDA YOK → DEĞİŞMEZ, 'KULLANICIYA SORULMALI' (Grup Özeti satırına tıklayınca açılan Liste'nin Tahsilat kartı açılış hariç kalır — fark görünür).
Ekran metinleri: Grup Özeti dipnotu ve kart ipucu "tahsilata dahil değil" → "tahsilata dahil"; grup raporunun açıklaması açılışı sayar.

NASIL BOZULUR? açılış × dönem × grup
| Durum | Beklenen (örnek: A Grubu, Excel 1.200 / Ödenen 300 yükleme günü bugün; karttan 200 nakit; ikinci cari 100 nakit) |
|---|---|
| Açılış dönem içinde (Bu Yıl / Bugün) | grup raporu Tahsilat 600 = Nakit 300 + Önceden Ödenen 300; Grup Özeti 600; Cari Bazında Tahsilat 600; Taksit Tahsilatları 500 (DEĞİŞMEZ) |
| Açılış dönem dışında (yükleme gününden önceki dönem / Dün) | açılış girmez; Tahsilat yalnız o dönemin yolları |
| Yalnız açılış (başka tahsilat yok) | Tahsilat = açılış; cari "Tahsilat · N cari" sayısına girer |
| Boş dönem | 0; sütun yok |
| Grupsuz / alt grup / Alt Grupsuz | açılış carinin bugünkü grubunda; alt grup satırları toplamı = grup |
| Açılışı iki kez katma / hiç katmama | TOPLAM = Σ grup satırı = Σ kırılım (mutantlar) |
| Devirle gelen açılış | girmez (S-UZ-1) |

## Mİ-2 testleri (yaşayan mutantlar)

M26 (grubu silinen carinin geciken taksiti Grupsuz'da) — dar kontrolün `grup-sil-api` sayılarıyla (kart başka gruba taşınıp grup silinir; Grupsuz geciken 3 / 900);
M09 (grup değişince alt grup sıfırlanır — istekte alt grup yok); M10 (Bu Hafta istemci aralığı: pazartesi–pazar; ayın / yılın son haftası, pazartesi ve pazar günü —
ders 13); M32 (silinmiş ve hatırlanan grup → Tüm Gruplar); M33 (grup seçilmeden Alt Grup pasif ve nedeni görünür). Her biri mutantı yakalar.
