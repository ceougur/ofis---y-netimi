(A) onizle: YÜKSEK / ORTA bulgu YOK. (B) kucuk-o: YÜKSEK / ORTA bulgu YOK.

Bakılan: A = t255-taban..t255-onizle (3b3d29103); B = site-o-eski ↔ site-o. Betikler ve ham çıktı /root/destek-ortam/dk-kucukler/{a,b,c} (depoda değil).

## Bulgular
Programı etkileyen yeni bulgu yok.
DÜŞÜK (testin dişi, program doğru):
1. B: O2'yi geri alan (`link: true`) ve "+3 ay"ı 4 ay yapan mutant kopyada test/operator-kurallar.test.mjs 19/19 GEÇTİ. Test ay kuralını ve kaynakta iki çağrıyı sayar; ay tablosunu (admin.js:1127)
   ve Geçmiş'teki düz yazıyı (admin.js:848) tutmaz.
2. A: "Önizleme hazırlanamadı." yolu (hof-invoices.js:3721-3725) hiçbir testte geçmiyor (test/ taraması); try/catch kaldırılsa testler kırılmaz.
3. A: senaryo-onizle-255 package.json, .github ve tools içinde geçmiyor → CI onu bugün koşmaz. Çizici ↔ bağımsız işlemci karşılaştırması yalnız orada.

## İddialar
- A1 DOĞRU: sunucu farkı tek açıklama satırı; view-preview yanıtı (39 önizleme: 32 seçim birleşimi + 7 firma verisi) eski ve yeni kodda bayt bayt aynı.
- A2 DOĞRU: gerçek API'den 60 kesilmiş belge + 39 önizleme + 44 türetilmiş belge (bir türetilmiş belge betiğimin bozuk XML'iydi, sayılmadı; çizici onu "Belge okunamadı" diye reddetti); metin ve öğe ağacı lxml (libxslt 1.1.43) ve Java ile karşılaştırıldı. lxml 141 aynı / 2 farklı, Java 137 aynı / 3 farklı.
  Farkların nedeni okundu: ikili yuvarlama (1,005), Java'nın "-0" ve "1e5" yazımı, CR / U+0085'in HTML'e yazılışı. Ölçü elle hesap; çizici doğru. Üç belge dosya adındaki Türkçe harf yüzünden Java'da koşmadı.
  Dal kapsamı: şablonun 98 dalından ilk sette çalışmayan 21'inden birim dalları ve e-Arşiv ELEKTRONIK ek 3 belgeyle sınandı; kalan tek dal ödeme şeklinin "otherwise"ı, seçici yüzünden erişilemez.
- A3 DOĞRU: 429 sayı × 4 biçim (eksi, sıfır, 20 haneli, 1.005, 2.675, 999.99995, NaN, 400 rastgele) Python Decimal ile fark 0; aynı sette lxml 44, Java 28 fark (bilinen ikili yuvarlama ve yukarıdakiler).
- A4 DOĞRU: gerçek ekranda ad / adres / banka / alt notta <script>, onclick, onerror, </body>, ]]>, {x}: hepsi yazı; betik öğesi 0, iletişim kutusu 0, sayfa başlığı değişmedi, sandbox="", CSP başlığı eskiyle aynı.
- A5 DOĞRU (kısmen sınandı): hof-xslt.js yüklenmeyince çerçeve 0, "Önizleme hazırlanamadı." görünür, ayar penceresi açık kalır, sayfa hatası yok. Tanınmayan öğe reddi yalnız koddan okundu.
- A6 DOĞRU (açılış, Fatura ve ayar pencereleri, 390 mobil açılış): sayfa hatası yok, kaynak 4xx yok. Öbür modüllerin pencereleri açılmadı.
- B1 DOĞRU: 4 saat dilimi × 22 (şimdi, bitiş) çifti × 7 seçim = 616 yazı + giden gün denetimi, yanlış 0; önceki kodda 114 yanlış (31.01 + 1 ay → 03.03). Ay kuralı 21.918 (gün × ay) birleşiminde takvimle fark 0.
  'Tarih seç' her çiftte sınandı; deneme uzatmanın kodu farkta değişmiyor (koşulmadı).
- B2 DOĞRU: Geçmiş'te düğme 0 (önce 3), ad 4 satırda kaçışlanmış duruyor; Özet ve Hareketler'de düğme 3, kartı açıyor.
Ekran: 1360 ve 390 görüntülerine bakıldı. Seçim kaydetmeden değişince önizleme değişir, kayıtlı ayar değişmez; Esc'ten sonra odak Önizle düğmesinde.

## Karar çelişkisi
Yok. 2.4.0 iş listesi İz 6 madde 1 AYNEN: "Önizle (örnek belge, tarayıcının XSLT işlemcisi, betiksiz çerçeve)" — işlemci değişti (tarayıcı kaldırdı); örnek belge ve betiksiz çerçeve korunuyor. O1 / O2 için eski karar bulunmadı.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
- Önizle'ye art arda iki basışta iki pencere üst üste açılır (eski ve yeni kodda 2 çerçeve).
- gorunum.mjs:6-7 açıklaması hâlâ "tarayıcılar (… Önizle) aynı şablonu işler" diyor.
- Yukarıdaki üç DÜŞÜK test kalemi (3. kalem son aday kapısından önce ana oturumca değerlendirilmeli).

## DOĞRULANMADI
Yavaş yanıtta pencere kapatılınca: betiğimde view-preview isteği hiç görülmedi (eski ve yeni kodda aynı sonuç), neden ayrılamadı; hüküm yok.

## DENENMEYEN
Yavaş yanıt denemesinin yinelemesi ve 18 desteklenmeyen öğe sondası (c/ekran4.mjs, a/sonda.mjs yazıldı; makine kilidinde iki kez yer çıkmadı, çıkış 75) · SaxonJS · tarayıcının kendi XSLTProcessor'ı (bu Chromium'da yok) ·
Firefox / Safari · 0 kalem ve eksi tutar gerçek API'den (sunucu 400 veriyor; yalnız türetilmiş belgeyle) · gerçek operatör sunucusu (uçlar taklit).
