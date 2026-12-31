# 2.5.8 — EKRAN ajanı (D2-ekran)

## 1. Sonuç
ET-62, ET-61, T1-23, K2, K3, ET-11, K4, yazılar (a1, a2, a5–a12) ve küçük davranışlar (b1–b13) yapıldı (S-258-48, 42, 15, 16 = A). Taban `6d0894820`, dal `claude/ajan-258-ekran`. Göç yok; hiçbir borç, bakiye, kapama, KDV ya da defter kuralı değişmedi. Yeni soru penceresi yalnız Kayda Git'te; K3, K4 ve ET-11 yalnız yazıdır, kayıt durmaz.

Commit'ler: ET-61 63f984a98 · ET-62 441350679 · K2 780a860b7 · T1-23 e86c2ac70 · K3 + ET-11 74c761937 · K4 702e99cca · yazılar 6e25f2c5f · davranışlar f03e2287d · senaryo 8ee47b931, 268d1c7fa.

## 2. Kabul tablosu
| Örnek | Eski | Yeni |
|---|---|---|
| ET-62: 2026/40 iki sekmede; Can Ak'ın kartından Kayda Git | Lale Uz açılıyor | Can Ak; kişi tabloda yoksa "… Bu numara şimdi “Karşı Taraf” sekmesinde “2026/40 · Can Ak” olarak duruyor. Açılsın mı?" (cari, taksit kartı, görev, zil) |
| ET-61: vergi no'suz müşterinin adı düzeltildi, fatura Düzenle ile kaydedildi | eski ad ve adres | karttaki ad ve adres; belgeye ayrıca yazılmış ad korunur, iade onu taşır |
| K2: hesabın adı değişti, aynı no'lu çek yeniden yazıldı | 200, iki çek | 409, "Yine de" ile kaydedilir; faturayla ve geri yüklemede de |
| K3: Ekim mahsubu yapılmış, Ekim faturası değişiyor | yazı yok | "Ekim 2026 KDV mahsubu yapılmış. Kaydederseniz o ayın KDV'si değişir …" (değişmeyen belgede yazı yok) |
| ET-11: 1.200 gider ödemesi yazılmış, 1.000 + KDV fatura giriliyor | yazı yok | "… tarihinde 1.200,00 TL Gider Ödemesi yazılmış …" |
| K4: kart borcu 40; 40 / 100 ödeme | yazı yok | 40'ta yok; 100'de "₺60,00 kartta alacak olarak kalır"; kaydedilir (+60) |
| b1: 1.200'lük alış, 250,25 ciro çeki, Düzenle | kalan 1.200, çek yok | çek işaretli, kalan 949,75; ikinci çekle 849,75 |
| b2: çekin tutarı 200 → 250 | makbuz 1 → 2 | makbuz 1 kalır, sonraki 2 |
| b6: Garanti kredisinin taksiti | ödeyen Ziraat | Garanti; elle seçilen hesap değişmez |

T1-23: ülkesi boş cari Düzenle'de "Türkiye" görünmez; yeni caride Türkiye gelir. Öbür satırlar testlerde birebir yazılı.

## 3. Değişen dosyalar
- Komşu ajanların dosyaları: `server/routes/invoices.mjs` (partySnapshot, documentInput, docWarnings, cancelEntryNotice, numberedClosers, writeIssued'a `oldEndorsed`; DEVİR-FATURA'nın list / undoReturnCuts / archivedCardHeld'ine dokunulmadı) · `server/routes/cheques.mjs` (twinOf, applyEffects'e `receipt`, liste toplamı, üç cümle) · `server/lib/bank/accounts.mjs` (bir cümle) · `client/assets/hof-plans.js` (Kayda Git adı, kayıt aramasında telefon).
- Öbürleri: `hof-insight`, `hof-sessions`, `hof-workspace`, `hof-alerts`, `hof-accounts`, `hof-bank`, `hof-boot`, `hof-cheques`, `hof-core` (`HOF.clearWhenFilled`), `hof-invoices`, `hof-overview`, `hof-stock`, `hof-table`, `hof-ui.css`; `dataset.mjs` placeOf, `stock.mjs`, `report-center.mjs`, `scheduler.mjs`, `app.mjs`. ci.yml, release.yml, package.json: yalnız yeni senaryonun satırları.
- Para tablosuna yazan yeni SQL yok.

Plandan ayrılanlar: (1) K4 soru değil yazı (onaylanan şık). (2) K3 iptalde ters kayıt iptal gününün ayına yazıldığı için pencere "Ekim mahsubu yapılmış; iptalin KDV'si Kasım 2026 ayına yazılır, yapılmış mahsup değişmez" der; "o ayın KDV'si değişir" cümlesi yalnız iptal günü mahsuplu aydaysa çıkar. (3) b6 Düzelt'te kayıtlı hesabı değiştirmesin diye yalnız yeni işlemde ve el değmemiş kutuda. (4) b7 yalnız "boş bırakılamaz" yazısını siler; sunucunun nedeni durur.

## 4. Beklentisi değişen testler
S-258-16: `senaryo-dokunmadan-fatura` ciro adımı (kalan 949,75), `senaryo-dokunmadan-para` kapalı kart satırı, `inceleme-226-2` cümlesi. S-258-42: `senaryo-dokunmadan-para` ülke satırı. **Görev metninde sayılmayan iki tane:** (1) `senaryo-kucuk-255` F5-10d: başka kayıt açıkken pencerenin başlığı artık "Kaydın Notu Değişti" (S-258-16, b9'un yazısı). (2) `senaryo-dokunmadan-fatura` "carinin adresi değişti" adımı. Vergi no'suz müşteride belge ilk kayıtta karttaki adresi alır; S-258-48'in tablosu ("Kartın adı ve adresi") bunu söylüyor, eski beklenti onunla çelişiyordu.

## 5. Kırmızılar ve mutasyon
Taban kopyasında, nedenleri okundu: duzeltilen-ad 4/5 düştü · cek-no 3/4 · kdv-mahsup-uyari 4/5 · gider-fatura-uyari 2/4 · kucuk-yazilar 8/9 (b4'ün sunucusu eskiden de doğruydu; ekranda kırmızı) · senaryo-kucuk-258: adım 1'de 8, adım 2–8'de her kalemde kırmızı.
Elle mutasyon 10 / 10 yakalandı (K2, b2, b3 ×2, K3 ×2, ET-11 ×2, ET-61 ×2). Rastgele dizi koşulmadı (para çekirdeğine dokunulmadı).

## 6. Denenen / denenmeyen / bilinen sınırlar
DENENEN: 67 test dosyası, 1.045 / 1.045 (TZ=UTC, atlanan 0): beş yeni dosya, komşular, kaynak tarayıcılar, şema kapısı komşuları, bütün `test/*-258`. senaryo-kucuk-258 ci.yml satırıyla GEÇTİ 101 / 101; senaryo-dokunmadan-para 1.312 / 0; senaryo-dokunmadan-fatura tamamı 574 / 1 (kalan tek adım yukarıdaki adres beklentisi; düzeltilince o adım ayrıca 20 / 0, tamamı yeniden koşulmadı); senaryo-211 61 / 61, gunluk-255 112 / 0, banka-210b 90 / 0, fatura-iptal-255 27 / 0; senaryo-kucuk-255 tamamı 191 geçti, 1 kaldı (yukarıdaki F5-10d; düzeltilince F5 bölümü 81 / 0). TZ=Europe/Istanbul: 9 dosya, 109 / 109. Değişen pencerelerin 1366×768 ve 390×844 görüntülerine bakıldı.
DENENMEYEN: tam `npm test`, bütün e2e, Windows, 100 binlik ölçüm (yasak / ana oturumda); özel rolle (fatura yetkisi var, banka yetkisi yok) uyarı yolu — varsayılan personel çek ve fatura uçlarında zaten 403 alır; a12 ve b13 ekranda (API'den sınandı); gelen e-Fatura formunda ET-11 yazısı ekranda.
BİLİNEN SINIRLAR:
- Aynı sekmede aynı numara iki satırdaysa ve görevde (kişi adı saklı değil) numara aynı sekmede başka kişiye geçtiyse Kayda Git ayıramaz.
- Tablodaki adı değiştirilen kişide Kayda Git her seferinde sorar (kartta eski ad durur).
- 2.5.8'den önce ayrıca yazılmış alıcı adı işaretsizdir; Düzenle'de karttan gelir. Ekranda böyle bir kutu yok, yalnız iç kapıdan üretilebilirdi.
- Gelen e-Fatura formu açılmadan toplu kaydedilirse K3 / ET-11 yazısı görünmez.
- Faturayla gelen çekte silme ve ciro geri alma cümleleri "faturayı iptal edin" demeyi sürdürür (`cheques.mjs`; silmek için doğru yol odur).

## 7. Yeni bulgular (düzeltilmedi)
**B1 — KDV Mahsup Fişi penceresinde ay kutusu alttaki cümleye değiyor** (`client/assets/hof-tax.js`; RAPOR ajanı gördü, bu pakette bakılmadı). Sayılar doğru. Uç durum değil. A (ÖNERİ): GÖRÜNÜM paketinde boşluk verilsin. B: Sonraki sürüme kalsın. C: Böyle kalsın.
**B2 — Telefon genişliğinde (390) fatura formunda belge numarası sağdan kesiliyor** (senaryo görüntüsünde görüldü; bu paket form başlığına ve onun biçimine dokunmadı, `git diff` ile bakıldı). Bilgisayarda düzgün. Uç durum (dar pencere). A (ÖNERİ): GÖRÜNÜM paketinde numara alta insin. B: Sonraki sürüme. C: Uç durum, böyle kalsın.

## 8. Kılavuz ve sürüm notu sözleri
Kılavuz: "Kayda Git, kişinin kendi kaydını açar; kişi tabloda yoksa program sorar." · "Müşterinin adını kartta düzelttiyseniz faturayı Düzenle ile yeniden kaydedin; belge yeni adı ve adresi alır." · "KDV mahsubu yapılmış ayın faturasını değiştirirseniz program uyarır; mahsubu geri alıp yeniden yapın."
Sürüm notu: "Kayda Git doğru kişiyi açar; düzeltilen müşteri adı faturaya geçer. Aynı çek, hesabın adı değişse de ikinci kez girilmez. Mahsubu yapılmış ay, iki kez yazılan gider ve borçtan fazla kart ödemesi için uyarılar eklendi."
