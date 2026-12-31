# 2.5.8 / KART — taksit kartı: Kalan, silip geri yükleme, plan değişince uyarı, borcun günü, pazarlık indirimi (1, 2, 13/2-p3.184, 9, 10, 21, ET-14, ET-16, ET-17, ET-28, ET-46, ET-59, ET-60, 2-p3:186)

Ad: `kart` · Dal: `ajan-258-kart` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur. PARA ÇEKİRDEĞİ. GÖÇ YOK.
Bu iş ÜÇ PARÇADIR, her parça yeni ajanla (ders 46): A ilk dalgada, B ve C sırayla ondan sonra.

## PARÇA A (ilk dalga) — sıra SABİT, her adım ayrı commit
BEKLER: 2. adım, S-258-14 (1-İ) ve S-258-10 (1-K) yanıtı "YANITLAR"da yazılı değilse dokunulmaz. O hâlde 1. adım yazılır ama BİRLEŞMEZ (aşağıdaki DİKKAT), 3. ve 4. adım sürer.
AYNI ANDA ÇALIŞAN KOMŞU: `server/routes/invoices.mjs` (DEVİR-BELGE, STOK-BANKA) ve `client/assets/hof-invoices.js` (STOK-BANKA). Siz yalnız 4. adımın yerlerine dokunursunuz (plan değişikliği: invoices.mjs touchedCardDelta çevresi; hof-invoices.js plan ve onay penceresi). `server/lib/obligation-queue.mjs` ve `server/routes/plans.mjs` yalnız sizindir.
Planlar: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/kart-sayi/plan.md` (1 ve 2) · `…/isler/sinirlar/plan.md` (13/2-p3.184) · `…/isler/kart-ekran/plan.md` (10).
0. **ET-60** (S-258-14): faturanın kartında, kalan taksitlerin toplamından fazla alınan para iki kez sayılıyor (kart Kalan 4.000, borç 5.000). `server/routes/plans.mjs` ~441 shownTotals, tek satır. Plan: `…/isler/son-kart/plan.md` K1 (`k1.mjs`, `k1b.mjs`). En küçük ve bağımsız adım; yanıt yoksa atlanır, sıra sürer.
1. **1**: iki kartı da kısmen bölünmüş müşteride kartların Kalan'ı (toplam bakiyeyi aşmaz, 1.000 olması gereken 700 görünmez).
2. **1-İ ve 1-K** (1-İ → S-258-14, 1-K → S-258-10; 1 ile AYNI turda): stoktan iade bir kartı bitirince artanın iki kez düşmesi · karttan alınan paranın iki kartta birden sayılması. 1-İ'ye hayır denirse 1. işin yaması 1-İ parçası olmadan yazılır (yeri: aynı planın "1-İ" bölümü).
   DİKKAT (rastgele denetim, tohum 201): 1'in düzeltmesi 1-K'nin A'sı OLMADAN, karttan tahsilatlı bir müşteride (201/47) bugün tutan Kalan toplamını bozuyor; A ile bozulan 0. 1-K'ye A denmezse o müşteri önce açıklanır, bozulan 0 olmadan birleşmez (ders 64).
   2. iş ÇIKTI (2.5.7'de düzelmiş): yalnız M1–M7 hücreleri yeni teste girer.
   Son denemenin iki notu (aynı planın "yeni bulgular" ve "yapılamayan" bölümleri): (a) kapama defteri (`server/lib/invoice-settle.mjs`) bölünmemiş payı yalnız seçilen borçlardan, kuyruk ise bütün adaylardan ayırıyor; ikisi aynı kurala bağlanır. (b) Kart açılmadan ÖNCE alınmış parada iki tohum (15/37, 101/14) Gecikmiş'te tam bölünmüş ikizinden ayrılıyor, bugün de öyle: nedeni bulunur, düzeltilmez, raporda soruyla yazılır.
3. **13/2-p3.184**: kart açıldığı gün indirim yazılmışsa borç silinince kart da küçülür (`server/routes/plans.mjs` debtCovers).
4. **10**: faturada plan değişince elle verilen vade ve notun silineceğini pencere söyler (davranış değişmez).

## PARÇA B'YE BAŞLARKEN (ana oturum, 31.12.2026; Parça A bitti)
- Taban artık 2.5.7 değil: Teklif ve Sipariş (göç 71), WhatsApp, Devir Sayıları ve Parça A içindedir. Plandaki satır numaraları kaydı; yer işlev adıyla aranır. "Eski kod" kırmızısı taban commit'te görülür; 2.5.7 ile karşılaştırma ayrıca `v2.5.7`.
- Parça A'nın raporu `docs/devir/2.5.8-DEVAM/kart/RAPOR.md` (§3 değişen kurallar, §6, §7) okunur. Dört yeni testi (`kart-fatura-fazla-258`, `kart-iki-kismen-258`, `kart-ayni-gun-indirim-258`, `plan-degisince-uyari-258`) her adımın komşusudur.
- RASTGELE İKİZ (ders 64) her para adımından sonra koşulur: `docs/devir/2.5.8-DEVAM/ana-kabul/kart/fuzz-ikiz.mjs <ağaç> <tohum> <adet> [işlemler]` (taban ve yeni kod; düzelen / BOZULAN). Ana oturum Parça A'da ajanın denemediği karışımda bir gerileme buldu → karışımlara `in,stokiade,stokiade,stokiade,iade,iade,stoksil,alis,borcsil`
  (tohum 504, 511–513), `in,in,alis,alacak,borcsil,borcsil,stokiade,iade` (514, 515) ve sizin adımınızın işlemi (geri yükleme, indirim) mutlaka girer. Tek müşteriyi adım adım görmek için aynı klasördeki `iz.mjs`. Düzeltme d3ca17f29: `coverage.borrowed` (önce açılmış kartın bölünmemiş kısmına ayrılmış pay) `taken` ölçüsünden düşülür.
- 6. adıma ek (U6c): borcu silindiği için KAPANMIŞ kart, stoktan iade silinince 200 ile geri büyüyor; kart kapalı olsa da taksitleri öbür kartların borcunu erken vadeli gösteriyor (Gecikmiş 250, tam bölünmüş ikizinde 50). Örnek: `iz.mjs <ağaç> K "2:fatura:560:84;3:kart:58=50,80=60;4:fatura:280:131;5:kart:27=50,79=60;6:borc:600:115;7:kart:17=300,39=300;23:stokiade:200;29:borcsil:3;34:stoksil:1"`.
- RASTGELE DİZİDE BUGÜN AYRILAN 13 MÜŞTERİ (dokuz tohum, 417 müşteri; ana oturum tek tek okudu, işlem dizileri `ana-kabul/kart/kucult.mjs <ağaç> <cikti/fj-yeni-<tohum>.json> <no>=<gec|kalan|kart|asanK|asanT>` ile kısalır): 513/11 ve 504/36 "borcu silinmiş kart" (6. adımınız kapatmalı) · 512/3, 512/25, 21/24, 513/38 ve 515/37 S-258-62 ailesi (sorulacak; dokunulmaz) ·
  504/5, 511/25, 511/28, 205/5, 205/14, 205/37 yalnız Alınan / İade / Mahsup sütunu farklı, Kalan aynı (bulgu değil). Bunların dışında ayrılan çıkarsa sizin adımınızdandır.
- SORULACAK bulgu (iki işi olan müşteride iade ya da borç silme öbür işin kartını yanlış küçültüyor; S-258-62, üç örnek) yanıtı "YANITLAR"da yazılı değilse düzeltilmez; bir adımınız onun sayısını değiştirirse raporda yazılır.
- 8b (ET-59) DEVİR ve STOK-BANKA tabanda yoksa YAPILMAZ, "bekliyor" diye yazılır; 9. adım (21) onsuz da yazılabiliyorsa sürer, faturalı kartın fatura tarafı ona bırakılır.

## PARÇA B (A birleştikten sonra, yeni ajan) — sıra SABİT; hepsi soru, yanıtı "YANITLAR"da yazılı olan yapılır
Planlar: `…/isler/kart-ekran/plan.md` (9) · `…/isler/kart-ek/plan.md` (ET-14, 16, 17, 28) · `…/isler/indirim/plan.md` (21).
4b. **ET-46** (S-258-49): Aralık'ta "Kartı Kapat" denip borcu duran kart yeni yılda Yeniden Aç ile açılır (`plans.mjs` closedInDevir, ~1244, 1367). Plan: `…/isler/son-kart/plan.md` K3 (`k3.mjs`, `k3b.mjs`). Tutar, cari ve Kayıt Tarihi değişmiyorsa serbest; kalanı düşülmüş kart kapalı kalır. Orada koşulmayanlar burada koşulur: Devri Geri Al, ikinci devir, Devri Yenile'nin ardından yeniden. "Yeni Borç" kartının borcu ikiye katlaması için ekran ayrıca uyarır mı, raporda yazılır, kendiliğinden eklenmez.
5. **9** (S-258-12): silinen kart geri gelir. 1'den ÖNCE yapılmaz: Kalan zaten bakiyeyi aşan iki kartta toplam denetimi haksız reddeder.
6. **ET-14** (S-258-14) ve aynı işlevdeki iki seyrek durum (S-258-37; `…/isler/son-uclar/plan.md` U5 ve U6c): iki kart + alış + iki borcun silinip geri yüklenmesi (kart 200 yerine 0) · borcu silinmiş kart, iade de silinince Kalan 400. Yalnız `regrowForDebt` / `growForInvoice` içinde çözülür; ikinci tur gerekirse bırakılır ve yazılır. ET-14: geri yüklenen borç, araya giren iadeyi hiç silinmemiş gibi böler (taramadaki yön tersti: bugün 160, doğrusu 100). 1 birleştikten sonra iki kalan fark (bölünmemiş kısımlı kart) yeniden koşulur.
7. **ET-28** (S-258-14): çekte Taksite Say "Hayır" bağı kaldırır; aynı kökten iki 400 hatası (cari değiştirme, Kapatılacak Fatura seçme) da kapanır (`client/assets/hof-cheques.js`). Kalıcı ekran testi AKAN saatle.
8. **ET-16** (S-258-8): Yeni Borç kartının tarihi bugün, adı "Borç Tarihi"; Mevcut Borç'ta carinin tarihi aynen. Tek kart, Toplu Taksitlendir ve Excel yolu birlikte. Taksitler listesinin PDF / Excel'i (plans.mjs) ve Taksit Kartları raporundaki (report-center.mjs) tarih sütununun başlığı da "Kayıt / Borç Tarihi" olur; yoksa 2.0.12'nin şikâyeti geri gelir. Beklentisi değişen: duzeltmeler-212, senaryo-212 (2.0.12).
8b. **ET-59** (S-258-14; 21'den ÖNCE): taksitli faturada kartın Kalan'ından düşen Alacak Yaz faturanın açığından da düşer, kart bitince fatura "Ödendi" olur (`invoices.mjs` ~989 shownState + `obligation-queue.mjs`). Plan ve denenen fark: `…/isler/son-kart/plan.md` K2 (`k2.mjs`, `k2b.mjs`). Fatura penceresinde "Alacak Yaz ile Kapanan" satırı yazar. Taksitsiz faturada hiçbir şey değişmez. DEVİR-BELGE ve STOK-BANKA birleştikten sonra (aynı dosya).
9. **21** (S-258-7; S-258-5'in biçimi): taksitte pazarlık indirimi. Borç sırasının girdisine dokunur; faturalı kartta fatura tarafını ET-59 çözer.
10. **ET-15** (S-258-30; plan `…/isler/sinirlar/plan.md` 13/2-p3.182): 2.5.6'nın fazla küçülttüğü kartların listesi; hiçbir rakam kendiliğinden değişmez.

## PARÇA C'YE BAŞLARKEN (ana oturum, 31.12.2026; Parça B bitti)
- Taban `claude/ajan-258-iade-62` dalıdır (ortak ağaç + S-258-62 ve 64'ün kodu + cari modelinin 55. bakımı). İçinde: Parça B, S-258-66 (kartın hangi borcun olduğu belli değilse hesap 2.5.7'deki gibi), ET-59 (taksitli faturada Alacak Yaz faturanın açığından da düşer), S-258-62 (iade yalnız kendi işinin kartını küçültür, ödenmiş para öbür borca sayılır) ve 64 (karttan alınan para önce vadesi gelen kısma). Kart rakamını değiştiren TEK iş ET-17'dir; önce / sonra karşılaştırması BU tabanla yapılır; başka satır değişirse bulgudur, düzeltmeyin, yazın.
- Tabanda bilinen kırmızılar (sizin işiniz değil): `npm run test:kahin-cari` k55-06 / 07'nin XS, k55-08 / 09 / 10'un QC, k55-01 / 02 / 03 / 11'in WA satırları. Sayıları değişirse yazın.
- Plan: `…/isler/kart-ek/plan.md` "ET-17" (BUGÜN tablosu, neden, dayanak kararlar, etkilenen yerler). Oradaki satır numaraları kaydı; yer işlev adıyla aranır (`prepay` kırpması, `trimmed`).
- KAPSAM: yalnız Mevcut Borç kartının içindeki faturaya ya da borca yapılan Mahsup Et. Taksitli faturanın kendi kartında Mahsup Et kapalıdır (409), öyle kalır. Taksit indiriminin (İndirim) yeri kullanıcının seçtiği yerdir (eşit ya da son taksit), değişmez.
- ELLE TABLO: 900 satış, taksitler 200 / 300 / 400 (1 Aralık, 1 Ocak, 1 Şubat), aynı kişiden 250'lik alış. Dört yol (düğmesiz, Mahsup Et, 250 tahsilat, 250 Alacak Yaz) × üç gün (5 Aralık, 5 Ocak, 5 Şubat): dördü de 0 / 250 / 400 kalan ve Gecikmiş 0 / 250 / 650. Devredilmiş dosyada, Aralık'ta ve Ocak'ta yapılmış Mahsup Et'le ayrıca.
- KOMŞULAR: `kart-iki-kismen-258`, `taksit-indirim-258`, `kart-geri-yukleme-258`, `borc-geri-yukle-iade-258`, `taksitli-fatura-alacak-yaz-258`, `devir-kta-is9-mahsup`, `devir-mahsup-aday-258`, `kapama-ks7-245`, bütün mutabakat testleri. Rastgele ikiz (ders 64) karışımına `alis,mahsup` girer; düzelen ve BOZULAN yazılır, bozulan 0.
- Kâhin kodu görmeyen ayrı ajanla bakılır; siz modele dokunmazsınız. Değişecek kâhin satırlarını raporda örnekle yazın.
- S-258-68 (silinen iadeden sonra kalan iadelerin yeniden kesilmesi) ana oturumda yazılıyor: `stock.mjs`, `invoices.mjs`, `plans.mjs`. Para kuyruğu (`obligation-queue.mjs`) bu işte sizdedir. Komşulara `iade-kendi-karti-258` de girer (74 hücre).

## PARÇA C (B birleştikten sonra, ayrı tur) — **ET-17** (S-258-9): Mahsup Et ilk taksitten düşsün
Para kuralı, kâhin bakımı ister. Önce elle beklenen tablo (dört yol × üç gün; eşit olmayan taksit, 250'lik alış), devredilmiş ve eski mahsuplu dosyadaki etkisi okunur; tutmazsa DÖNGÜ FRENİ.
ET-06 bu ajanda DEĞİL: DEVİR'in ikinci parçasında (kök neden kilit + devir, `routes/invoices.mjs` ve `lib/devir/history.mjs`).

## YANITLAR (ana oturum doldurdu)
- S-258-14 = A (öneri) · Günlük işte yanlış görünenler: Dokuzu da düzelsin. İZİNLİ: ET-59, ET-60, ET-57, 1-İ, ET-14, ET-28, ET-64, ET-10, ET-44.
- S-258-10 = A (öneri) · Kartın içinden alınan para: Para alındığı kartta kalsın: ikinci kartta 100, birinci kartta 600 kalır; 20 Ocak'ta gecikmiş 300 görünür (bugün 100). Kartın tamamı taksitliyken program zaten böyle yapıyor.
- S-258-42 = A (öneri) · Notlardan çıkan yedi küçük düzeltme: Yedisi de düzelsin. İZİNLİ: 2-p3.184, 1-k1.92, 6-p5.5, 3-p2.8, 4-p1.7, 4-p1.11, T1-23.
- S-258-49 = A (öneri) · Aralık'ta kapattığınız taksit kartını Ocak'ta açmak: Kart yeni yılda da Yeniden Aç ile açılsın, kalanı taksite bölünsün. Geçen yılın sayıları değişmez.
- S-258-12 = A (öneri) · Silinen taksit kartı geri gelmiyor: Kart yine geri gelsin, 200 TL taksitlerden düşsün (kalan 400). Hiç silinmemiş gibi.
- S-258-37 = A (öneri) · Seyrek altı durum: İlk üçü düzelsin, son üçü böyle kalsın. İZİNLİ: ET-63 (bu ajanda DEĞİL; ayrı ajan, üçüncü dalga), 2-p3:186, borcu silinmiş kart.
- S-258-8 = A (öneri) · Eski müşteriye yeni taksit: borç hangi güne yazılsın?: Yeni borç bugünün tarihiyle yazılsın; kutunun ve Taksit Kartları raporundaki sütunun adı Borç Tarihi olsun ki o şikâyet geri gelmesin. Var olan borcu taksite bölen kartta müşterinin kayıt tarihi bugünkü gibi kalsın.
- S-258-7 = A (öneri) · Taksitte pazarlık indirimi: Kartta İndirim düğmesi olsun. Toplam 12.000 kalır, yanında 1.200 indirim ayrı yazar; Kalan ve müşterinin borcu 8.800 olur. İndirimi ister beş taksite bölersiniz, ister son taksitten düşersiniz; tahsilat penceresi de indirimli taksiti (1.760) önerir. Silinince kart eski hâline döner.
- S-258-30 = A (öneri) · 2.5.6'nın fazla küçülttüğü taksit kartları: Program bakılacak kartları listelesin, taksit gününü siz düzeltin. Hiçbir rakam habersiz değişmez.
- S-258-9 = A (öneri) · Mahsup Et hangi taksitten düşsün?: İlk taksitten düşsün; tahsilat ve Alacak Yaz gibi. Mahsup edilmiş eski kartlarda da gecikmiş tutar buna göre değişir, borç değişmez.

## Bitti ölçüsü
- Her iş için plandaki yeni test: eski kodda beklenen nedenle kırmızı, yeni kodda yeşil; en az üç elle mutasyon.
- Rastgele dizi (ders 64): düzelen ve BOZULAN sayısı; bozulan 0. Üç ölçü birlikte okunur: kartların Kalan toplamı ≤ bakiye · her taksitin kalanı · Gecikmiş Borç.
- Borçta Kalsın ile kapatılmış kart, şüpheli kayıtlı cari, avanslı müşteri, iki kart, devredilmiş kart her işte ayrı hücre.
- Komşular: planlardaki listeler + bütün mutabakat ve güvenilirlik testleri (ders 60) + `test/ikiz/kos.mjs --tohum 3 --adet 40` (5'ten sonra `--kapsam kart-sil-geri` de).
- 21'de ayrıca: üç kart türü (Mevcut Borç, Yeni Borç, fatura) × (eşit böl, son taksitten düş) × (ödenmiş, gecikmiş, elle vadeli, kısmi); satır silinince kart eski hâline döner; devirli = devirsiz; tahsilat formunun önerdiği tutar indirimli kalan.
- Ekran görüntüsü: taksit kartı (indirimden önce / sonra), İndirim penceresi, fatura Düzenle onay penceresindeki yeni cümle.
