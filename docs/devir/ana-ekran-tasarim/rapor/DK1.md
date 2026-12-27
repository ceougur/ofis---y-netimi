# DAR KONTROL 1 (76a97de67..f0a109875)
YÜKSEK / ORTA YOK. DÜŞÜK 3.

## Bulgular
D1 DÜŞÜK (eski kopyada da var; 3. iş yarım): kişi kolonu ilk kolondayken baş harf adın ilk harfinin üstüne biniyor, uyarısız satırlarda da.
 Adım: genel ofis, Siparişler, Sırala ile "Sorumlu" en başa (k9-gercek.mjs). Resim: g/k9-sorumlu-buyuk.png (sol eski, sağ yeni).
 Kök: hof-home.css:2938 `td:first-child { padding-left: 16px !important }`, 3008'deki 39px payı eziyor.
 Düzeltme: `html.hof-home .dynamic-table td[data-decor="person"][data-initials]:first-child { padding-left: 39px !important; }`
D2 DÜŞÜK (bu farkla büyüdü): kolon çubuğu sekmeleri 10 px yerine 17 px örtüyor. Fare tablodan yukarı gelirken sekme / düğmenin alt çeyreğine basış çubuğa gidiyor:
 genel 1536: önce 0/14, yeni 10/14; tek sekmeli 1920/1536/1366: önce 0/6, yeni 4/5'er. Ortasına basış iki kopyada da doğru (0). k6-cubuk.mjs, k7-gecis.mjs, g/k6-yeni-genel-ilk.png.
 Kök: hof-colops.js:74. Yazıyı örtmemenin bedeli; yazıyla çubuk arasında 3 px boşluk var: `- 6` → `- 9` örtmeyi 3 px azaltır (sık görünümde yazıya 3 px biner).
D3 DÜŞÜK (test; önceden var, CI'yi ara sıra düşürebilir): senaryo-ana-ekran-256.mjs:407 "Excel indi" ilk bildirimi okuyor; girişten 6 sn sonra gelen kurtarma anahtarı hatırlatması öne geçince kırmızı.
 YALNIZ=tablo ile yeni kodda 3 koşuda 2 kırmızı, eski kodda 1/1. Düzeltme: bildirimi "Excel dosyası indirildi" metniyle seç.

## Temiz çıkanlar (betik k1-k14, senaryo günlükleri sn/)
- Menü: 7 boy x 2 ofis (genel 12 kalem, icra 13 kalem + Ayarlar): 105 / 108 öğede ölçü farkı 0, resimler bayt bayt aynı.
- Simgeler: dört sekmede simgesiz kart alanı önce 40/51, yeni 0/51; Bugün'de son tarih satırı önce maskesiz, yeni resim.
- Belge: 1/3/6/9 belge, 1920/1536/1366/1100/390, uzun dosya adı; uzun ekleyen adı (1920/1536/390): üst üste binme 0, yana taşma 0; seçim, resim, ad, araçlar doğru yerde.
  (1920 ilk koşuda 1 resmin adı 2 denemede başka parçanın altındaydı; yinelenen koşuda 0. Neyin örttüğü kaydedilmedi.)
- Oklar: 7 boyda boşta 5 sn DOM değişimi 0, ölçüm 0. Rastgele 45 adım x 2 tohum (boy, sekme, sayfa, yenile): uyumsuz 0. Elle kaydırılan şerit tablo yenilemede yerinde kalır; arama,
  pencere boyu ve sayfa başlığı değişiminde açık sekmeye döner, arama ve başlıkta eski kopya da aynı.
- Çubuk: ilk, 4. ve son kolon, sık görünüm, aşağı kaydırılmış: çubuğa ulaşma 12/12 (sağa kaydırılmış son kolon 6/6). Yazıya binme 4 → -3 px, sık görünümde 7 → 0 px.
- Nokta: gerçek kolon sırasıyla Durum, Ürün, Ödenen, Kalan ilk kolonda; sık ve seçili satır doğru. Ödenen çubuğu bozulmuyor.
- Bildirim: 6 boy. Pencerede kısa 380 px (önce 1366'da 306, 1100'de 356); uzun 720 px aynı; 1100 altı aynı.
- hof-home.js ya da hof-home.css gelmezse: HOF.home tanımsız, eski ekran ve çubuk yeri aynı. 1920 resmi kayan takvim şeridi yüzünden her koşuda değişiyor (aynı kopya kendisiyle de).
- Yeni denetimlerin dişi: eski kopyada 7 kırmızı, hepsi beklenen nedenle (oklar, çubuk 4 px, not alanı, serbest sayfa 5 alan, belge bilgisi, Durum hapı, 1536 yazısı); yeni kopyada hepsi yeşil.

## SONRAKİ SÜRÜME
- Kategori kolonu ilk kolondayken uyarı noktası renk noktasının yerine geçiyor (eski kopyada da).
- 1500 px'te 12 haneli toplamda tarih özetinin sonu kesiliyor (204/226 px); gerçek tutarda kesilme yok.
- Mesajlar açıkken bildirim solda taşıyor: 1100'de uzun 20 px, 768'de kısa 50 / uzun 390 px (eski kopyada aynı).

## DOĞRULANMADI
- İlk kolonda durum / kişi + uyarı noktası + hatalı hücre: "!" işareti kayboluyor, ama yalnız elle zorlanınca. İşaret biçimli kolonlara konuyor; gerçek veride oluşturulamadı.

## DENENMEYEN
- senaryo-ui251-gorunum koşulmadı (farkı okundu, bildirim ölçüsü ayrı betikle 1366 ve 1920'de alındı); ana ekran senaryosunun yalnız tablo, kolon, kart, belge, serbest, ayar, boylar adımları koşuldu.
- Arşiv şeridi açıkken menü, dokunmatik ekran, Windows, tam npm test. Canlı not olayı denemem 400 aldı, sayılmadı.
