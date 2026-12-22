# Rapor — paket `operator` (OM-1, OM-2, OM-3, EH-4) · 2.5.4

ANA YANIT HAZIR: site yerel commit 396bb68 (taban f721820; a5ca5b4'ten tek farkı kılavuz PDF'i). Yama: `operator-yama/0001-*.patch` — temiz tabana uygulandı, sonuç commit'le aynı. Siteye GÖNDERİLMEDİ. SÜREN KOŞU: yok.

## Değişen davranış (önce → sonra; sayılar taklit veriden, bugün = 10.02.2027)
- **Hareketler:** 60 gün süren 'Taşınan lisansın eski bilgisayarı durduruldu' 60 satır → 1 satır: "60 kez · ilk 13.12.2026 · son 10.02.2027", günler 'Günleri Göster' altında. Liste 103 → 21 satır; sekme sayısı = satır sayısı. 2 ayı dolmuş kayıt görünmez (11.12 00:30 var, 10.12 23:30 yok). İki aydan uzun süren uyarı "10 kez · 2 aydan uzun süredir · son 20.12.2026". 1.000 sınırına takılırsa altta yazar.
- **Geçmiş (ofis ve lisans kartı):** son 40 ham kayıt → son 1.000 kayıt, gruplu, 2 ay sınırı yok; 60 uyarının altındaki 'Lisans oluşturuldu' (20.11.2026) artık görünür. Sekme + Enter günleri açar.
- **Kullananlar:** 'Tümü' 9 → 6, 'Denemesi biten' 5 → 2; altta 'Gizlenen 3 eski deneme · Göster'. Kurulum koduyla arama beş sekmede de bulur; telefon yazılınca ofis listeye döner. Arama boşken boş sekmede 'Bu sekmede kayıt yok.'
- **Özet:** kutular Kullananlar'la aynı kaynaktan (9/2/5 → 6/2/2). İletişimsiz deneme satır olmaz: 'Telefonu ve e-postası yazılmamış 1 deneme daha var.' Son hareketler 12 farklı satır.
- **Altyapı çubuğu:** %10 / %0 / %85 / %2 için dördü de %100 dolu → 10 / 0,4 / 85 / 2.

## Dosyalar (site)
YENİ `web/assets/admin-kurallar.js`, `test/operator-kurallar.test.mjs`. Değişen: `web/assets/admin.js`, `web/assets/admin.css`, `web/admin.html` (1 satır), `README.md` (1 satır). ALAN DIŞI: yok.
Ofis deposu (yalnız kanıt): `operator-yama/`, `operator-ekran/` (ekran.mjs, eski / yeni koşu çıktısı, 5 görüntü), bu rapor.

## Madde tablosu
| Madde | Test | Durum |
|---|---|---|
| OM-1 (3.2, 3.4–3.6) | birim: hücre 1–6, 16, 17; ekran H1–H14, L1–L4, O1–O2 | bitti |
| OM-2 (3.7, 3.8) | birim: hücre 9–12, 15; ekran K1–K11, Z1, Z2, Z6, Z7 | bitti |
| OM-3 (3.5) | birim: hücre 6, 8, 10, 17; ekran H3, H4, H13 | bitti |
| EH-4 (3.11) | ekran Z4, Z5, İ2 (vercel.json'daki gerçek başlık açık) | bitti |

## Kırmızı / yeşil
- Birim, eski kod: çıkış 1, `Cannot find module …/admin-kurallar.js`. Yeni kod, TZ=UTC ve Europe/Istanbul: çıkış 0, 18 / 18.
- Ekran, eski kod: çıkış 1, 5 geçti / 27 kaldı; nedenler beklenen: 103 ham satır, 9/5 sayıları, 40 ve 500 kayıt isteği, %100 çubuk, 'Applying inline style violates … style-src'. Bir bölüm düşünce arkasındaki adımlar koşmaz; o adımların eski koddaki sonucu bilinmiyor.
- Ekran, yeni kod: tarayıcı saati İstanbul / UTC / New York / Auckland, dördünde çıkış 0, 48 / 48.
- `node --test test/*.test.mjs`: çıkış 0; 69 test, 61 geçti, 0 kaldı, 8 ATLANDI: LISANS_TEST_PG yok (5): lisans_kapi_durum ×2, mobile_devices, 2.4.6 göçü, edoc_usage; DESTEKOFIS_PROGRAM_DIR yok (3): program kapıcısı, kapı çağrı biçimi, kâhin kopyası bayt eşitliği.
- Tekrar: `NODE_PATH=<node_modules> PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node operator-ekran/ekran.mjs <site>/web <görüntü klasörü> [saat dilimi]`.

## DERS 59 (hangi yanlış kod bu testi geçerdi?) ve mutantlar: 41 / 41 öldü
Her satır bilerek yazılmış yanlış koddur; sağda onu yakalayan denetim.
| Yanlış kod | Sonuç | Yakalayan (kırmızı sayısı) |
|---|---|---|
| 3 saat yerine UTC günü | ÖLDÜ | İstanbul günü ve ay ekleme (ay sonu, artık yıl); iki ay doldu: gün sınırı, ay sonu, boş değer (hücre 8, 9, 10 (6) |
| ay sonu taşar | ÖLDÜ | İstanbul günü ve ay ekleme (ay sonu, artık yıl); iki ay doldu: gün sınırı, ay sonu, boş değer (hücre 8, 9, 10 (4) |
| sınır günü dışarıda | ÖLDÜ | iki ay doldu: gün sınırı, ay sonu, boş değer (hücre 8, 9, 10; eski deneme gizlenir: dört alan boş, not yok, iki ay dolmuş  (6) |
| KVKK notu operatör notu | ÖLDÜ | eski deneme gizlenir: dört alan boş, not yok, iki ay dolmuş  (1) |
| nota bakmaz | ÖLDÜ | eski deneme gizlenir: dört alan boş, not yok, iki ay dolmuş  (1) |
| yalnız ada bakar | ÖLDÜ | eski deneme gizlenir: dört alan boş, not yok, iki ay dolmuş  (1) |
| KVKK ek yazıya izin | ÖLDÜ | eski deneme gizlenir: dört alan boş, not yok, iki ay dolmuş  (1) |
| kutular ham | ÖLDÜ | özet kutuları gizlenenler hariç sayılır (hücre 12) (1) |
| lisansı da eler | ÖLDÜ | aranması gerekenler: iletişimi olmayan DENEME sayıya iner, l (1) |
| e-posta yok sayılır | ÖLDÜ | aranması gerekenler: iletişimi olmayan DENEME sayıya iner, l (1) |
| ara 6 gün | ÖLDÜ | ara 7 gün bir satır, 8 gün iki satır; takvim günüyle (hücre  (1) |
| ara 8 gün | ÖLDÜ | ara 7 gün bir satır, 8 gün iki satır; takvim günüyle (hücre  (1) |
| anahtarda bilgisayar yok | ÖLDÜ | anahtar: bilgisayar, lisans, neden (hücre 2) (1) |
| anahtarda lisans yok | ÖLDÜ | anahtar: bilgisayar, lisans, neden (hücre 2) (1) |
| anahtarda neden yok | ÖLDÜ | anahtar: bilgisayar, lisans, neden (hücre 2) (1) |
| bilgisayarsız da birleşir | ÖLDÜ | yalnız kapalı listedeki türler, yalnız bilgisayarı dolu kayı (1) |
| her tür birleşir | ÖLDÜ | yalnız kapalı listedeki türler, yalnız bilgisayarı dolu kayı (1) |
| ara ilk kayıttan | ÖLDÜ | on günlük uyarı tek satır, ilk günün sırasında (hücre 1); ara 7 gün bir satır, 8 gün iki satır; takvim günüyle (hücre  (5) |
| son güne göre sıra | ÖLDÜ | on günlük uyarı tek satır, ilk günün sırasında (hücre 1) (1) |
| older hep false | ÖLDÜ | önce grup, sonra iki ay penceresi (hücre 6); tarayıcının saat dilimi sonucu değiştirmez (hücre 19) (2) |
| pencere hep açık | ÖLDÜ | önce grup, sonra iki ay penceresi (hücre 6) (1) |
| özet türleri süzmez | ÖLDÜ | özetin son hareketleri: tekrar eden uyarı 12 satırı doldurma (1) |
| özet önce 12 alır | ÖLDÜ | özetin son hareketleri: tekrar eden uyarı 12 satırı doldurma (1) |
| sınır 2 aya bakmaz | ÖLDÜ | 1.000 kayıt sınırı yalnız liste iki aya yetmediğinde söyleni (1) |
| sınır 1001 | ÖLDÜ | 1.000 kayıt sınırı yalnız liste iki aya yetmediğinde söyleni (1) |
| 7 gün sınırı kapalı | ÖLDÜ | özet kutuları gizlenenler hariç sayılır (hücre 12) (1) |
| son bağlantı sınırı | ÖLDÜ | özet kutuları gizlenenler hariç sayılır (hücre 12) (1) |
| Hareketler 500 | ÖLDÜ | H13 sınır notu; İ1 hareket istekleri 1.000 kayıt ister (2) |
| Geçmiş 40 | ÖLDÜ | H14 Geçmiş'te sınır notu; L1 60 uyarının altındaki 'Lisans oluşturuldu' Geçmiş'te (5) |
| Geçmiş 2 ay keser | ÖLDÜ | L1 60 uyarının altındaki 'Lisans oluşturuldu' Geçmiş'te; L2 satır sayısı (3) |
| satır içi stil | ÖLDÜ | Z4 çubuklar yüzdesi kadar dolu (%10, %0, %85, %2); İ2 tarayıcı hatası, güvenlik başlığı ihlali ve dış istek yok (2) |
| sekme sayısı ham | ÖLDÜ | K1 sekme sayıları (gizli 3 hariç); K4 açılınca 3 satır, sekme sayısı değişmez (9) |
| arama gizliyi görmez | ÖLDÜ | K6 kurulum kodu her sekmede 1 satır; Kullananlar (2) |
| kod sekmeye bağlı | ÖLDÜ | K6 kurulum kodu her sekmede 1 satır (1) |
| açılır satır her sekmede | ÖLDÜ | K7 açılır satır yalnız 'Tümü' ve 'Denemesi biten' (1) |
| kutular sunucudan | ÖLDÜ | Z1 kutular Kullananlar'la aynı (1) |
| recent gruplanır | ÖLDÜ | Z3 son hareketler 12 satır, uyarı en çok 1 (1) |
| ilk yerine son gün | ÖLDÜ | H2 60 günlük uyarı tek satır (1) |
| ayrı ek bilgi özette | ÖLDÜ | H8 anahtar sonu özet satırında yok, günlerde var (1) |
| Hareketler sekmesi ham | ÖLDÜ | H1 satır sayısı ve 'Tümü' sekmesi (3 grup + 14 deneme + 2 bi; H12 Uyarılar: sekme = satır (2) |
| summary unutulur | ÖLDÜ (ilk koşuda YAŞADI; test boşluğuydu, O2 eklendi) | O2 Sekme son öğe olan açılır satıra gider (1) |

## KOMŞU LİSTESİ
`eventRow` 3 çağrı (Özet, Geçmiş, Hareketler) satır alır. `events` ucu 3 yerde, hepsi 1.000 kayıt ister. `loadInstallations`: 'Lisans ver', ofis kartı ve lisans formu tam listeyi görmeyi sürdürür. `chipsHtml` işlevi değişmedi. `addMonths` ve süre uzatma hesapları değişmedi. `trapFocus` yalnız seçici. `web/` içinde başka satır içi `style="` yok (arama: 0).

## Ekran görüntüleri (bakıldı)
`operator-ekran/goruntu/`: Hareketler (masaüstü, telefon), Kullananlar, Özet, lisans kartı. Ayrıca bakıldı, depoda yok: Kullananlar telefon ve koyu görünüm, Özet telefon. Yana taşma yok.

## İş emrinden ayrıntı farkları
- Site ağacı `/root/destek-ortam/operator/site` yerine ajan ağacındaki `scratch-dbg/site` kopyasında (izlenmez): ağaç yalıtımı `/home/user/destekofis` üzerinde git çalıştırmayı reddetti. Kopyanın push adresi kapalı.
- CSS'e iki küçük satır eklendi: açılan eski denemelerde çift çizgiyi kaldıran kural, sayı satırına 10px üst boşluk.
- Bütün kayıtlarda aynı olan ek bilgi, özet satırının SONUNA yazılır (iş emri yerini belirtmiyor).

KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok. İŞ EMRİ EKSİK: yok. SONRAKİ SÜRÜME: yok.
BİLGİ (K4'ün sonucu): uzun süredir süren uyarı ilk gününün sırasında durduğu için Özet'in 12 satırına girmeyebilir; örnekte 60 kezlik uyarı Özet'te görünmüyor, Hareketler'de görünüyor.

## DENENMEYEN / DOĞRULANMADI
Canlı site ve gerçek veri; Vercel önizlemesi; Chromium dışı tarayıcı; Windows; ofis kartı ekran görüntüsü (işleyişi O1–O2'de denendi, görüntüsüne bakılmadı); atlanan 8 test; ofis deposunun kaynak tarayan testleri (ders 58) yeni `ekran.mjs` ile koşulmadı.
