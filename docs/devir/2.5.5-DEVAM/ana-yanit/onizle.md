<!-- onizle ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T02:33:58 UTC) -->

**2.5.5 `onizle`: iş emrindeki maddeler bitti. Önizle düğmesi bu dalda hâlâ hata veriyor; senin yazacağın çağrı satırıyla (iş emri bölüm 13) düzelecek.**

Yeni `client/assets/hof-xslt.js`, şablonu tarayıcının XSLT işlemcisi olmadan çiziyor. Çıktı SaxonJS'inkiyle öğe öğe aynı; tek istisna aşağıdaki %7 yazımı.

- **Dal ucu:** `claude/ajan-255-onizle` = 5a362d4e4 (gönderildi). Son kod commit'i fa3175802.
- **Rapor:** `/home/user/ofis---y-netimi/.claude/worktrees/agent-a7d26bed5382c6c76/docs/devir/2.5.5-DEVAM/onizle-rapor.md`
- **Kanıt:** dalda `docs/kanit/2026-12-24/onizle-*`

**Davranış (Fatura › Entegratör Ayarları › Görünüm › Önizle, Chromium 158; bu tarayıcıda XSLTProcessor zaten yok)**
- Önce: "XSLTProcessor is not defined" bildirimi çıkıyor, pencere açılmıyor (eski kodda gerçek ekranda görüldü).
- Sonra: önizleme açılıyor. Ödenecek Tutar 1.475,00 TL, Hesaplanan KDV (%20) 200,00 TL; alt nottaki `<script>` yazı kalıyor.
- "Sonra" hâlini, çağrı satırını yalnız tarayıcıya giden yanıtta yamalayarak gerçek tıklamayla denedim. 1360 ve 390 genişlikteki ekran görüntülerine baktım. 390'da belge çerçevenin içinde yana kayıyor; SaxonJS çıktısında da ölçü aynı.

**Dosyalar:** yeni `client/assets/hof-xslt.js` (220 satır), `test/hof-xslt-255.test.mjs`, `test/e2e/senaryo-onizle-255.mjs`; `client/index.html`'e tek satır. Alan dışı dosya yok.

**Koşular**

| Koşu | TZ=UTC | TZ=Europe/Istanbul |
|---|---|---|
| Yeni kod, birim | 5/5, çıkış 0 | 5/5, çıkış 0 |
| Yeni kod, ekran senaryosu (O1–O8 + O9) | 57/57, çıkış 0 | 57/57, çıkış 0 |
| Eski kod, birim | 1/5, çıkış 1 | 1/5, çıkış 1 |
| Eski kod, ekran senaryosu | çıkış 1 | çıkış 1 |

- **Kırmızının nedeni:** iki testte de "client/assets/hof-xslt.js yok". Eski kodda yeşil kalan tek birim testi ön koşul.
- **Dar liste (8 dosya):** 97/97, çıkış 0.
- **Mutant:** 8/8 yakalandı. Mutant ve DERS 59 tabloları raporda.
- **O9 (ekledim):** çizici programın kendi sayfasında, gerçek CSP altında da aynı çıktıyı veriyor. Örnek belge 11–12 ms'de çiziliyor.

**Bilmen gerekenler**
1. **SaxonJS'in %7 yazımı:** iskonto %7'de SaxonJS "%7,0", çizici "%7" yazıyor.
   - İş emrinin 6. maddesi "7" der; libxslt 1.1.43 ve Java da "7" yazdı.
   - 20.080 sayı karşılaştırmasında SaxonJS'ten 70 fark çıktı. Hepsi sondaki sıfırın yazımı, sayı değeri aynı.
   - Testte SaxonJS beklentisi yalnız bu belgede düzeltiliyor; nedeni yanında yazılı.
2. **Yarım kuruş:** 0,50 USD × 41,05 = 20,525 için iş emri ve SaxonJS 20,53, libxslt ve Java 20,52 yazıyor.
   - Önizlemenin örneği TL olduğu için ekranda görünmez.
   - Şablon değişmedi, gönderilen belgede bu durum önceden de vardı. EDM'nin hangisini yazdığı denenmedi.

**Sana kalan**
- Bölüm 13'teki çağrı satırı, ardından `senaryo-entegrator-240`.
- CI listesine eklenecek: `test/e2e/senaryo-onizle-255.mjs`; birim testler ada göre listeleniyorsa `test/hof-xslt-255.test.mjs`.
- Komşu taraması: `client/index.html`'i ya da istemci dosyalarını okuyan 15 test, 2 ekran senaryosu ve 2 araç raporda adlarıyla yazılı. Başka XSLT kullanan ekran yok.

**Karar bekleyen konu yok** (KULLANICIYA SORULMALI, BAŞ MİMAR KARARI GEREKİYOR, İŞ EMRİ EKSİK: yok).

**SONRAKİ SÜRÜME:** `server/routes/invoices.mjs:5133` ve `hof-invoices.js:3717` açıklamaları hâlâ "tarayıcı kendisi işler" diyor. İkincisi çağrı satırıyla birlikte düzeltilebilir.

**DENENMEYEN:** tam `npm test`, e2e yığını, komşu taraması, Windows, Firefox / Safari / Edge, `senaryo-entegrator-240`.

Çalışma klasörümü ve eski kod kopyasını sildim; süren işim yok. Yük 5,6 / 4 çekirdek (benden kalan koşu yok), bellek boş 4 GB (kullanılabilir 13), disk boş 16 GB.
