# 2.5.5 `onizle` — İŞ EMRİ: e-Belge görünümü önizlemesi güncel tarayıcıda açılsın

Ajan: `onizle`. Taban: `t255-taban`. Göç YOK, sunucu DEĞİŞMEZ. Kısaltma: `C/` = `client/assets/`.

## 1 KARARLAR
- NEDEN: Chrome 17.11.2026'da XSLT'yi (`XSLTProcessor`) kararlı sürümden kaldırdı (developer.chrome.com, "deprecating-xslt"). Fatura › Entegratör Ayarları › Görünüm › Önizle bu yüzden hata veriyor. Gönderim, belge ve kayıtlar etkilenmez.
- BAŞ MİMAR KARARI (D BM-255-ONIZLE): şablon (`server/lib/einvoice/gorunum.mjs`) DEĞİŞMEZ, entegratöre giden belge aynı kalır. İstemciye yalnız BU şablonun kullandığı öğeleri yorumlayan küçük bir çizici eklenir. Hazır kütüphane alınmaz (WASM, sayfanın `script-src 'self'` kuralını gevşetirdi); sunucuda çizim yazılmaz (ikinci bir görünüm doğardı).
- Çizici her tarayıcıda kullanılır; "XSLTProcessor varsa onu kullan" dalı YAZILMAZ (iki yol, iki sonuç olurdu).

## 2 BUGÜN NASIL
- `C/hof-invoices.js:3717–3735` `showViewPreview({ xml, xslt })`: iki metni `DOMParser` ile okur, `XSLTProcessor` ile çevirir, `documentElement.outerHTML`'i betiksiz çerçeveye (`iframe sandbox=""`, `srcdoc`) koyar. Güncel Chrome'da `XSLTProcessor is not defined`.
- Uç: `POST /api/workspace/invoices/view-preview` → `{ xml, xslt }` (`server/routes/invoices.mjs:5134`): firmanın bilgisiyle sabit örnek belge, ekrandaki görünüm seçimleriyle şablon.
- Şablonun öğeleri: `stylesheet, output, decimal-format, template` (`name` ya da `match="/"`), `param, call-template, with-param, choose / when / otherwise, if, for-each, value-of`. Adresler (XPath 1.0): ad alanları `n1, cac, cbc`; `..`, `.`, `@x`, `[…]`, `and`, `or`, `=`, `!=`, `>`, `>=`, `*`; işlevler `concat, substring, string-length, number, position, true, format-number`; değişkenler `$p` (düğüm), `$code`, `$value`.
- Tarayıcıda XPath (`document.evaluate`) duruyor; ama `$değişken`, `format-number` ve dışarıdan `position()` bilmez.
- Bağımsız çizici testte zaten var: `tools/ebelge/dogrula.mjs:111` `renderView(xml, xslt)` (SaxonJS), örnek kullanım `test/ebelge-240-gorunum.test.mjs`.

## 3 YAPILACAK
1. Yeni dosya `C/hof-xslt.js`: `HOF.xslt = { render(xml, xslt) }` → sayfanın tam metni (`<!doctype html><html>…`). Dosya öbür `hof-*.js` dosyalarının kalıbında (IIFE, `window.HOF`), en çok ~200 satır, satır başı açıklaması Türkçe.
2. Belgeler `DOMParser` + `application/xml` ile okunur; `parsererror` varsa hata fırlatılır. Çıktı ağacı `document.implementation.createHTMLDocument("")` belgesinde kurulur; canlı sayfaya hiçbir öğe eklenmez, betik çalıştırılmaz.
3. Yürütme: `match="/"` şablonunun gövdesinden başlanır. `xsl:` dışındaki öğe aynı ad ve özniteliklerle kopyalanır (öznitelikte `{` ya da `}` varsa hata: şablonda yok). Metin düğümü yalnız boşluk, sekme, satır sonundan oluşuyorsa ATILIR; `&#160;` boşluk sayılmaz, kalır; başka metin AYNEN yazılır.
4. Değer: `value-of` metin yazar (öğe olarak değil, metin düğümü olarak: `<script>` içeren firma notu yazı kalır). `for-each` belge sırasıyla döner, her turda `position()` 1'den sayılır. `choose` ilk doğru `when`'i, yoksa `otherwise`'ı yürütür. `call-template` yalnız `with-param`'ları görür; verilmeyen `param` boş metindir.
5. Değişken: tek düğümse ifade o düğümün bağlamında `$ad` → `.` yazılarak; boş düğüm kümesiyse `$ad` → `(/..)`; birden çok düğümse belge sırasında ilki; metinse tırnaklı değer olarak okunur. Aynı ifadede hem düğüm değişkeni hem bağlama göre adres olamaz (şablonda yok): olursa hata.
6. `format-number(number(…), 'kalıp', 'tr')`: kalıpta `.` binlik, `,` ondalık ayırıcı; virgülden sonraki `0` sayısı en az, `0` + `#` sayısı en çok hane; `.` yoksa binlik yazılmaz; yuvarlama yarım yukarı, sayının EN KISA ondalık yazımı üzerinden (JS `String(sayı)`): 0,50 × 41,05 = 20,525 → 20,53 (`toFixed` ikili değere baktığı için 20,52 verir, KULLANILMAZ), 0,29 × 34,50 = 10,004999999999999 → 10,00; sayı değilse `NaN`. Şablondaki kalıplar: `###.##0,00` · `###.##0,00##` · `###.##0,####` · `##0,##` · `###.##0,0000`.
7. Desteklenmeyen öğe, işlev ya da kalıp SESSİZCE atlanmaz: `Error("Görünüm şablonunda desteklenmeyen öğe: xsl:<ad>")` biçiminde Türkçe hata.
8. `client/index.html`: `hof-invoices.js`'ten ÖNCE `<script defer src="/assets/hof-xslt.js"></script>`. Dosyayı ada göre sayan başka liste varsa (`git grep -n "hof-bank-pos.js" -- . ':!docs'`) orada da.

## 4 DOKUNULMAZ
Şablon, uç, gönderilen belge, `sandbox=""`, CSP, `C/hof-invoices.js` (aşağıda 13). Mobil sayfada önizleme yoktur, eklenmez.

## 5 KABUL HÜCRELERİ
| No | Adım | Beklenen | Hangi yanlış kod ne verirdi |
|---|---|---|---|
| O1 | Uçtan gelen örnek belge, beş görünüm seçimi (hepsi açık · logo kapalı · banka kapalı · alt not kapalı · kaşe e-Faturada açık) | metin ve öğe ağacı (ad, sınıf, `src`, `alt`, `style`) SaxonJS'in çizdiğiyle AYNI | — |
| O2 | O1'in sayıları | "Ödenecek Tutar 1.475,00 TL", "Hesaplanan KDV (%20) 200,00 TL", "KDV Matrahı (%10) 250,00 TL", Birim Fiyat "500,00 TL", miktar "2 Adet" | kalıbı yanlış okuyan kod "2,0000 Adet" |
| O3 | Birim fiyat 0,0745 · miktar 1.234,5 · iskonto oranı 0,125 | "0,0745 TL" · "1.234,5" · "%12,5" | iki haneye yuvarlayan kod "0,07" |
| O4 | Gerçek belgeler (programın kendi API'sinden: e-Arşiv, iade, tevkifatlı, istisnalı, dövizli, iki ödeme şekilli) | SaxonJS ile AYNI; ödeme şekilleri "Nakit, Havale / EFT" | `position()`'ı hep 1 sayan kod virgülü yazmaz |
| O4b | Dövizli belge: ödenecek 0,50 USD, kur 41,05 · ödenecek 0,29 USD, kur 34,50 | "Ödenecek Tutar (TL)" 20,53 TL · 10,00 TL (SaxonJS ile AYNI) | `toFixed(2)` kullanan kod 20,52 |
| O5 | Firma alt notunda `<script>alert(1)</script>` ve `&` | sayfada YAZI olarak görünür | HTML olarak basan kod çalıştırırdı |
| O6 | Para birimi özniteliği olmayan tutar | tutardan sonra birim yazılmaz | boş değişkeni '' sayan kod "TL" yazar |
| O7 | Şablona `xsl:sort` eklenmiş kopya | Türkçe hata; boş sayfa dönmez | — |
| O8 | hof-ui.css yüklü boş sayfada `iframe.hof-integ-preview` içine bir kez bu çizicinin, bir kez SaxonJS'in çıktısı konur; genişlik 390 ve 1360 | iki çerçevenin iç `scrollWidth`'i aynı (gerçek pencere bu ağaçta açılamaz: çağrı satırı ana oturumda, bölüm 13) | — |

## 6 TESTLER
- `test/hof-xslt-255.test.mjs` (Node, tarayıcısız): `viewXslt()`'in bütün seçenek birleşimlerinde geçen `xsl:` öğeleri ve XPath işlevleri çizicinin destek listesinin içinde (şablona yeni öğe girerse kırmızı); destek listesi `C/hof-xslt.js`'ten okunur.
- `test/e2e/senaryo-onizle-255.mjs` (gerçek Chromium): O1–O8; dosya boş sayfada `HOF` taklidiyle yüklenir, xml / xslt gerçek programdan alınır, beklenen SaxonJS'ten. Metin karşılaştırmasında boşluk dizileri tek boşluğa indirilir; `<meta>` satırı sayılmaz.
- `HUKUK_LICENSE_URL=http://127.0.0.1:9`; satır bölme `/\r?\n/`. ci.yml ve package.json satırını ana oturum ekler. `test/e2e/senaryo-entegrator-240.mjs` DEĞİŞMEZ (çağrı satırı gelince iki tarayıcıda da yeşil olur).
- Dar liste: `ebelge-240-gorunum einvoice-240-resmi-gorunum lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci form-izolasyon`.

## 7 KOMŞULAR
`git grep -n "XSLTProcessor\|view-preview\|renderView" -- client server test tools`: başka XSLT kullanan ekran yoktur (Resmî Görüntü entegratörden gelen HTML / PDF'tir); bulursan raporda yaz.

## 8 KILAVUZA GİRECEK CÜMLE
Yok.

## 9 BİLİNEN SINIRLAR
Çizici yalnız programın kendi şablonu içindir; başka bir XSLT dosyası çizdirilemez (programda böyle bir yol yok).

## 10 DOSYA ALANI
`C/hof-xslt.js`, `client/index.html` (tek satır), iki yeni test. Başka dosya gerekirse yazılmaz, raporda söylenir.

## 11 HIZ
Ölçüt yok; örnek belge 1 saniyenin altında çizilir.

## 12 SIRA
Madde 1–7 + O1 → O2–O7 → madde 8 → O8. Her adım kendi commit'i.

## 13 ANA OTURUMUN YAMASI (ajan DOKUNMAZ)
`C/hof-invoices.js` `showViewPreview`: `const html = HOF.xslt.render(xml, xslt)` (`try / catch` → "Önizleme hazırlanamadı."). `gunluk` birleşince yazılır; `senaryo-entegrator-240` iki tarayıcıyla da koşulur.
