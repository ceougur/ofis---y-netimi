# 2.5.5 `onizle` — RAPOR

ANA YANIT HAZIR: fa3175802 (02:26 UTC) — SIRA 1 (çizici + O1), 2 (O2–O7), 3 (index.html), 4 (O8) bitti.

## Sonuç
`client/assets/hof-xslt.js` e-Belge görünüm şablonunu tarayıcının XSLT işlemcisi olmadan çiziyor; çıktı SaxonJS'inkiyle öğe öğe aynı (tek istisna: aşağıda, SaxonJS'in "%7,0" yazımı).
Kullanıcının ekranı, ana oturum bölüm 13'teki çağrı satırını yazınca düzelir; bu dalda Önizle düğmesi HÂLÂ hata verir.

## Değişen davranış
| Ekran | Önce | Sonra (çağrı satırı yazılınca) |
|---|---|---|
| Fatura › Entegratör Ayarları › Görünüm › Önizle (Chromium 158) | "XSLTProcessor is not defined" bildirimi, pencere açılmaz | Önizleme açılır: Ödenecek Tutar 1.475,00 TL, Hesaplanan KDV (%20) 200,00 TL |
| Program açılışı | — | bir küçük betik daha yüklenir (`hof-xslt.js`) |

## Dosyalar
Yeni: `client/assets/hof-xslt.js` (221 satır), `test/hof-xslt-255.test.mjs`, `test/e2e/senaryo-onizle-255.mjs`. Değişen: `client/index.html` (tek satır, `hof-invoices.js`'ten önce).

## Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1–2 | `HOF.xslt.render`; ayrı belgede kurulur, bozuk XML hata verir | O5, O7 | tamam |
| 3–4 | öğe kopyalama, boşluk kuralı, value-of metin düğümü, for-each / choose / call-template | O1, O4, O5 | tamam |
| 5 | değişken; iki bağlamlı ifade hata | O6, O7 | tamam |
| 6 | sayı biçimi, yarım yukarı | O2, O3, O4b | tamam |
| 7 | desteklenmeyen öğe, öznitelik, işlev, ifade, sayı kalıbı: Türkçe hata; şablonun tamamı baştan denetlenir | O7, birim testi | tamam |
| 8 | index.html satırı; ada göre sayan başka liste yok | birim testi, O9 | tamam |
| 13 | — | — | ANA OTURUMDA |

Ek hücre O9: programın kendi sayfasında (gerçek CSP) çizici yüklü, aynı çıktı, örnek belge 11–12 ms.

## Koşular (Chromium 158.0.8127.88; bu tarayıcıda XSLTProcessor zaten yok)
| Koşu | TZ=UTC | TZ=Europe/Istanbul |
|---|---|---|
| yeni kod, birim | 5/5, çıkış 0 | 5/5, çıkış 0 |
| yeni kod, ekran senaryosu | 57/57, çıkış 0 | 57/57, çıkış 0 |
| eski kod, birim | 1/5, çıkış 1 | 1/5, çıkış 1 |
| eski kod, ekran senaryosu | çıkış 1 | çıkış 1 |

Eski kodda kırmızının nedeni: iki yeni testte "client/assets/hof-xslt.js yok". Asıl hata gerçek ekranda ayrıca görüldü: eski kodda Önizle → "XSLTProcessor is not defined".
Eski kodda birimin yeşil kalan tek testi ön koşuldur (96 farklı şablon). Dar liste (8 dosya): 97/97, çıkış 0.

## DERS 59
| Test | Beklenen | Ayırt ettiği yanlış yol |
|---|---|---|
| O2 miktar | 2 Adet | sondaki sıfırı atmayan "2,0000 Adet" |
| O3 | 0,0745 TL · 1.234,5 · %12,5 | iki haneye yuvarlayan "0,07" |
| O3 iskonto %7 | %7 | 0,07 × 100 = 7,000000000000001 kalıntısı |
| O4 ödeme | Nakit, Havale / EFT | sırayı hep 1 sayan "NakitHavale / EFT" |
| O4b | 20,53 · 10,00 | toFixed 20,52; önce 3 haneye yuvarlayan 10,01 |
| O6 | 1.475,00 (birimsiz) | boş kümeyi '' sayan "1.475,00 TL" |

## Mutantlar (`docs/kanit/2026-12-24/onizle-mutant-listesi.txt`)
| Mutant | Yakalayan |
|---|---|
| M1 position hep 1 | O4 ödeme |
| M2 toFixed | O4b |
| M3 en çok hane = en az hane | O3 |
| M4 boş küme '' | O6 |
| M5 value-of HTML basar | O4 e-Arşiv |
| M6 öğe denetimi yok | O7 |
| M7 sondaki sıfır kalır | O1 |
| M8 bölünmez boşluk atılır | O1 (tarih ile saat arası), O8 |

## SaxonJS sınırı (beklenen değerin düzeltildiği tek hücre)
İskonto %7'de SaxonJS "%7,0" yazıyor (yuvarlamadan sonra sondaki sıfırı tam atmıyor), çizici "%7". İş emrinin madde 6 kuralı "7" der. İki bağımsız işlemci de "7" yazdı: libxslt 1.1.43 ve Java.
4.016 sayı × 5 kalıp = 20.080 karşılaştırmada SaxonJS'ten 70 fark var; 70'i de yalnız sondaki sıfırın yazımı, sayı değeri aynı (`onizle-sayi-bicimi.log`).
Testte yalnız bu belgede, SaxonJS çıktısındaki "%7,0" "%7" yapılıp karşılaştırılıyor.

## KOMŞU LİSTESİ
Başka XSLT kullanan ekran yok (`git grep "XSLTProcessor|view-preview|renderView"`: istemcide yalnız `hof-invoices.js:3717-3735, 3937`).
index.html'i ya da istemci dosyalarını tarayan testler (koşulmadı, dar listedekiler hariç): banka-210-arayuz, banka-220-kredi-karti-metin, devir-metin-254, disa-aktarim-dugmeleri, duzenleme-pencereleri,
gg243-cekirdek-kaynak, kalan-metin-246, kilavuz-metin-denetle, personel-ozluk-244, tablo-hucre-bicim, tyk-birlesik8-ekranlar-250, updater, wa-resim-254, whatsapp-g1-graph-surum-250, yetki-gorunurluk;
e2e senaryo-221, senaryo-form-izolasyon-243. Ayrıca `tools/build-windows.mjs`, `tools/patch-bundle.mjs`.

## Ekran görüntüleri (bakıldı) — `docs/kanit/2026-12-24/`
`onizle-ekran-eski-1360.png` (hata bildirimi), `onizle-ekran-yeni-1360.png`, `onizle-ekran-yeni-390.png`. Yenilerde çağrı satırı yalnız tarayıcıya giden yanıtta yamalandı, dosya değişmedi.
390 genişlikte belge çerçevenin içinde yana kayar (iç genişlik 525); SaxonJS çıktısı da aynı ölçüde.

## CI listesine eklenecek
`test/e2e/senaryo-onizle-255.mjs` (ci.yml e2e), `test/hof-xslt-255.test.mjs` (test listesi ada göre tutuluyorsa).

## Bilgi: yarım kuruşta görüntüleyiciler ayrışabilir
0,50 USD × 41,05 = 20,525: iş emri ve SaxonJS 20,53; libxslt ve Java 20,52 yazıyor. Önizlemenin örnek belgesi TL olduğundan ekranda görünmez. Şablon değişmediği için gönderilen belgede bu durum önceden de vardı;
entegratörün (.NET) hangisini yazdığı denenmedi.

- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok. İŞ EMRİ EKSİK: yok. ALAN DIŞI: yok.
- SONRAKİ SÜRÜME: `server/routes/invoices.mjs:5133` ve `hof-invoices.js:3717` açıklamaları "Tarayıcı XSLT'yi kendisi işler" diyor; ikincisi çağrı satırıyla birlikte düzeltilebilir.

## DENENMEYEN / DOĞRULANMADI
Tam `npm test`, e2e yığını ve komşu taraması (ana oturum / CI); Windows; Firefox, Safari ve Edge; `senaryo-entegrator-240` (çağrı satırı yazılmadan bu tarayıcıda önizleme bölümü geçemez; koşulmadı).
