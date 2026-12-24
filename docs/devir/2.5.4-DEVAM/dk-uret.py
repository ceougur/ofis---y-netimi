# 2.5.4 DAR KONTROL görev metinleri (prensip §9 iskeleti). Çıktı: docs/devir/2.5.4-DEVAM/dk-<paket>-istem.txt. Kullanım: python3 -I dk-uret.py   (göndermeden önce okunur — ders 56)
import os
B = os.path.dirname(os.path.abspath(__file__))
exec(open(f"{B}/ortak.py", encoding="utf-8").read())
ANA = "/home/user/ofis---y-netimi"

def ortak(ad):
    return f"""## Kurallar
- CLAUDE.md bağlamında yüklü; yeniden okuma. `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 senin kuralların: oku.
- YALNIZ HATA ARARSIN: düzeltme yok, programın / testlerin dosyasına commit yok. Kapsam YALNIZ yukarıdaki fark. Fark öncesinde de aynen var olan davranış bulgu değildir ('SONRAKİ SÜRÜME').
- Bulgu ancak GERÇEK programda (ya da sayfada) betikle üretilip sayıyla gösterilirse bulgudur; üretilemeyen 'DOĞRULANMADI'. Eski kod AYRI kopyada yan yana koşulur (ders 23).
- OKUMA (bağımsızlık): `{DEVAM}/` altında iş emri DIŞINDAKİ dosyalar, `docs/devir/2.5.4-IS-LISTESI*.md`, kod ajanının görev metni, commit iletilerinin gövdesi, `/root/destek-ortam/254-hazirlik/`, `/root/destek-ortam/ana-yedek/`, öbür ajanların ağaçları ve yedek dalları AÇILMAZ. Kod ajanının testini koşabilirsin ama kanıt sayma: kendi betiğini yaz.
- Koşular `TMPDIR=<kendi klasörün>/tmp bash /root/destek-ortam/yuk-yer.sh timeout -k 5 <sn> <komut>` (aynı anda en çok 3 koşu; yer yoksa kendisi bekler). `HUKUK_LICENSE_URL=http://127.0.0.1:9`. pkill / joker silme yok; tam `npm test` yok. Ekran: `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`, `NODE_PATH={ANA}/node_modules`; ekran görüntüsüne BAK.
- Her bölüm biter bitmez rapor taslağını commit et ve YALNIZ kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-254-dk-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn; zorlama yok). `git add <tam yol>`; `-A` / `-u` yok. Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi; model adı hiçbir yere yazılmaz.
- Kendi arka plan işin sürerken rapor vermeden bitirme. ANA YANIT en geç 45 dakikada.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım").

## Rapor (`{DEVAM}/dk-{ad}-rapor.md`; son iletin özeti, ≤ 40 satır)
İLK SATIR hüküm: 'GERİLEME / KARARA AYKIRI bulgu VAR ya da YOK'. Her bulgu: önem (YÜKSEK = para, veri, lisans, kabul / ret farkı · ORTA = kullanıcının gördüğü yanlış sayı / cümle / erişilemeyen yer · DÜŞÜK), hangi karar cümlesine aykırı (AYNEN), adım adım yeniden üretim, eski ↔ yeni çıktı, dosya:satır, en küçük düzeltme önerisi. Sonra BAŞ MİMAR YORUMLARI'nın her biri için tek satır hüküm; KULLANICIYA SORULMALI; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; yedek dalının ucu."""

def yaz(ad, s):
    open(f"{B}/dk-{ad}-istem.txt", "w", encoding="utf-8").write(s.strip() + "\n")

yaz("operator", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `operator` paketi: Operatör Merkezi (site deposu, `/admin` sayfası). İşin farkı onaylamak değil, GERÇEK sayfada çürütmek.

## Kapsam
Kod AYRI depoda (site). Kendi ağacın (ofis deposu) yalnız RAPOR içindir. Site kopyan: `git clone -q /root/destek-ortam/ana-yk/site-om /root/destek-ortam/dk-operator/site`; fark `git diff f721820..71e6f0f` (6 dosya); eski kod `f721820` için ikinci kopya. Site deposuna GÖNDERME yok; canlı adrese, veritabanına, admin parolasına istek YOK; uçlar taklit edilir (sayfayı `web/vercel.json`'daki `/admin` güvenlik başlığıyla sun). Uydurma ad, 0500'lü telefon.

## Kullanıcının sözleri (22.12.2026, AYNEN)
- OM-1: "admin sayfasında … 1- lisans durduruldu uyarısı uzayıp gidiyor, ekranı sürekli işgal ediyor buna bir çözüm getir."
- OM-2: "2-denemesi bitmiş ve adı yazılmamış ofislerde mesela 2 ay sonra ekrandan gitsin istiyorum. bu hali kullanışsız ve bilgi olmayınca müşteri de aranamıyor lisans satmak için" · "2. madde düzeltmesi hem tümü hem de denemesi biten sekmesi için geçerli (ekran resminde var sekmeler)"
- OM-3: "3- yine admin ekranında hareketler sekmesinde de 2 aydan eski hareketler tutulmasın"

## Kararlar
`{DEVAM}/operator-girdi.md` (iş emri; taban commit'i orada a5ca5b4 yazar, Operatör Merkezi'nin dosyaları f721820'de aynıdır): bölüm 1 (K1–K12), 3 (yapılacak), 4 (dokunulmaz), 5 (kabul hücreleri), 9 (bilinen sınırlar).

## Baş mimar yorumları (değerlendir — kullanıcının sözüne uyuyor mu; ders 40)
(1) K1: kayıt silinmez, yalnız gösterilmez. (2) K4: süren uyarı İLK gününün sırasında durur; bu yüzden Özet'in 12 satırından düşebilir. Operatör sürmekte olan bir uyarıyı kaçırır mı? (3) K8: iletişimi olmayan DENEME aranacaklar listesinde satır olmaz, sayısı yazılır; lisanslı müşteri satır kalır. (4) K9: kutular sunucunun sayısından değil listeden. (5) K7: kurulum koduyla arama her sekmede bulur.

## Ne ara
(a) KAYIP BİLGİ: eski sayfada görünen, yenisinde HİÇBİR yoldan ulaşılamayan bir ofis, lisans ya da hareket (K6 / K5'in izin verdiği dışında). (b) Lisans verme, uzatma, engelleme, silme, not yazma, KVKK silme, yenileme akışlarında önbellekli listenin eskimesi; bir işlemden sonra yanlış sayı / yanlış satır. (c) Sınır günleri: ayın 31'i, Şubat, İstanbul gece yarısı ↔ tarayıcı dilimi, boş / bozuk tarih, `trial` / `detail` alanı olmayan kayıt, 1.000 sınırı, aynı saniyede iki kayıt. (d) Birbirine karışan kayıtlar: iki bilgisayar, iki lisans, iki neden, silinip yeniden açılan lisans. (e) Yanıtlardan biri (özet, kurulumlar, hareketler) hata verirse ya da yavaşsa sayfa ne gösterir (eskiyle yan yana). (f) Güvenlik: kaçışsız yazılan alan, başlığın düşürdüğü betik / stil. (g) Klavye, telefon genişliği, koyu görünüm; uzun ofis adı.
SÜRE: 1.000 hareket ve 500 kurulumla üç sayfanın açılışı, eski ↔ yeni; insan gözünün fark etmediği ms farkı yazılmaz.

{ortak("operator")}""")
yaz("d1b", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 para turu D1b: devirden ÖNCE yeni yıl tarihiyle yazılmış satıştan iadenin devirdeki yeri ve Devri Yenile'nin bağları. İddia: devirli dosya artık devirsizle aynı; başka hiçbir sayı değişmedi. İşin bu iddiayı GERÇEK programda çürütmek.

## Kapsam
Depo {ANA}; kendi ağacın `t254-d1b` (0fa34f4db): `git reset --hard t254-d1b`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff t254-taban..t254-d1b` — program 3 dosya: `server/lib/devir/plan-reader.mjs`, `server/lib/devir/renew.mjs`, `server/lib/obligation-queue.mjs` (yalnız devir okuyucusunun okuduğu sayılmayan alan) + yeni test. ESKİ KOD: `t254-taban` ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-d1b/eski t254-taban`). Eski sürümle devredilmiş dosya: `test/guvenilirlik/surumler.mjs` `bootVersion("2.5.2" / "2.5.3")`. Bu görev metni kendi ağacında yok, ana depodan okunur.

## Kararlar (AYNEN)
- S-DKKS413-1 = A (kullanıcı 22.12.2026: "ÖNERİNİ UYGULA"). Sorulan kusur: "önceki yılın taksitli satışına DEVİRDEN ÖNCE yeni yıl tarihiyle yazılmış kısmi iade + kart seçilmeden alınmış ödeme + carinin daha eski başka borcu → devirli dosyada ödenmiş taksit kartta açık, Gecikmiş o kadar düşük (Kalan 300 / Gecikmiş 700; devirsiz 0 / 1.000; bakiye ikisinde 1.000)." Kural: devirli = devirsiz (S-KD3-3 = a).
- KS41-2 = B, KS42-1 = A: Dönem Kilidi VARKEN yazılmış iadede kart küçülmez; o iade bu işin dışındadır (davranışı değişmemeli).
- S-YEN-1 = A: Devri Yenile, kullanıcının devirden SONRA değiştirdiği bağı korur.

## Baş mimar yorumları (değerlendir — ders 40)
(1) Pay, iadenin tutarı değil faturadan KAPATTIĞI kısımdır ve devirde faturanın açık kaleminde bırakılır. (2) İade, planın ve Devir Raporu'nun 'mahsup ayırmaları' listesine yazılmaz. (3) Kilit varken yazılmış iade ayrılmaz. (4) Devri Yenile, önceki devrin yazdığı bağı planı yeniden hesaplayarak değil dosyadaki devir kalemlerinden okur. (5) BİLİNEN SINIR: devirden önce yazılmış Ocak iadesi devirden SONRA iptal edilirse bakiye ve gecikmiş doğru, ama tutar karta dönmez, açık fatura olarak görünür (eskiden de böyle).

## Ne ara
(a) Rastgele sıralı karşılaştırma (tohumlu, en az 150 cari): satış (taksitli, açık, peşinatlı, vadeli), K'den önce ve sonra iade (tam, kısmi, iki kez, düzenlenmiş, iptal), bağlı / bağsız / karttan tahsilat, Mahsup Et, şüpheliye alma, ikinci fatura, Mevcut Borç kartı. Aynı adımlar devredilmemiş ve devredilmiş dosyada; dört günde bakiye, gecikmiş, kart sayıları, Açık Faturalar. Üç küme yaz: eskide ayrı ↔ yenide aynı (düzelen), eskide aynı ↔ yenide ayrı (GERİLEME), ikisinde de ayrı (var olan; yalnız say). (b) Devrin kendisi: ön izleme, Devir Raporu, Mutabakat Testi, devrin yeni bir nedenle durması. (c) Devri Yenile: 2.5.2 ve 2.5.3 ile devredilmiş dosyada; düzeltme oturumunda iade / tahsilat / fatura değişince; iki kez üst üste; kullanıcı devirden sonra bağ değiştirmiş, tahsilat silmiş, Mahsup Et yapmışken; ardından Devri Geri Al. (d) İkinci devir (2027 → 2028). (e) Alış iadesi, çek / senetle ödeme, KDV'li kuruşlu tutar. (f) Tek carisi değil: iadesiz bir carinin planı eskiyle birebir aynı mı.
ANA OTURUM KOŞUYOR (yeniden koşma): farktaki testin mutantları, tam `npm test`, kâhin karşılaştırması, hız.

{ortak("d1b")}""")
# ---- Dalga 1 (22.12.2026): beş paket birleşik ağaçta (t254-dalga1); her kontrol kendi paketinin farkına bakar, programı birleşik hâliyle koşar.
def kapsam(ad, uc, dosya, ek=""):
    return f"""## Kapsam
Depo {ANA}; kendi ağacın `t254-dalga1` (112c03d62; ilk dalganın beş paketi birlikte): `git reset --hard t254-dalga1`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff t254-taban..{uc} -- server client test` — {dosya}{ek} Program HEP birleşik hâliyle (t254-dalga1) koşulur; bulgu öbür paketle etkileşimden doğuyorsa onu da yaz. ESKİ KOD: `/root/destek-ortam/ana-yk/son3` (2.5.3'ün programı; YALNIZ koşulur, içinde hiçbir dosya değiştirilmez, yeni dosya açılmaz; değiştirmen gerekirse kendi klasörüne kopyala). Bu görev metni kendi ağacında yok, ana depodan okunur. Kendi klasörün `/root/destek-ortam/dk-{ad}`. Sıradaki öbür işler beklemesin: tek koşu en çok 5 dakika, uzun iş parçalara bölünür."""

ANA_KOSAR = "ANA OTURUM KOŞUYOR (yeniden koşma): iş emrinin kabul hücreleri, paketin kendi testleri ve eski kod kırmızısı, mutantlar, tam `npm test`, CI'nin ekran senaryoları, büyük veride hız."

yaz("ekran", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `ekran` paketi: ana ekrandaki iki kart kalktı, 'Görev Ata' 'Görevler'e girdi, tek sekmeli tabloda sekme kutusu kalktı, firma bilgisi ilk açılışta da soruluyor. İşin farkı onaylamak değil, GERÇEK programda kullanıcı gibi gezip çürütmek.

{kapsam("ekran", "e1b573e7f", "7 program dosyası (hof-insight, hof-workspace, hof-tabs, hof-license, hof-ui.css, server/lib/license, server/routes/license) + testler.")}

## Kararlar
`{DEVAM}/ekran-girdi.md` (iş emri): bölüm 1 (kullanıcının sözleri AYNEN + kararlar), 3 (yapılacak), 4 (dokunulmaz), 5 (kabul hücreleri), 9 (bilinen sınırlar). Kullanıcının en önemli koşulu: "bağlı olduğu başka yerleri bozmadan ve sayfa kaldırılan kolonlar kadar yukarı kaydırılabilirmi".

## Baş mimar yorumları (değerlendir — kullanıcının sözüne uyuyor mu; ders 40)
(1) Kalan kartlar tek ince satıra iner; tıklayınca eski pencere açılır. (2) Veri Sağlığı tablo başlığındaki küçük düğmeden, herkese. (3) Rozet = açık sekmenin uyarı grupları + Akıllı Denetim uyarıları. (4) Görev formu Görevler'in üstünde açılır; kaydedince yeni görev vurgulu. (5) 'Daha Sonra' denince deneme boyunca 3 günde bir yeniden sorulur; önceki sürümde 'ilk gün sorulmaz' denetimi vardı, "'Daha Sonra' sonrası sorulmaz" oldu.

## Ne ara
(a) KAYIP YOL: eski ekranda ulaşılan, yenisinde HİÇBİR yoldan ulaşılamayan bilgi ya da iş (Toplam kartının penceresi, Veri Sağlığı, Özet Kartları Raporu, sekme adı / ekleme / silme / düzenleme, Görev Ata'nın her girişi: sol menü, kart, kısayol, hatırlatma bağlantısı) — yönetici, personel, muhasebe, yalnız görüntüleyen rolle; salt okunur lisansta; serbest sayfada; arşiv yılında; ikinci şirkette. (b) Sayfa dururken kendiliğinden yeniden çizilen, titreyen ya da sonsuz dönen parça (DOM değişim sayacı, 20 sn bekleme; eski ↔ yeni). (c) Yerleşim: 480, 768, 1024, 1366, 1536, 1904 px ve koyu görünüm; tek / iki / on sekme; kartsız sekmeden kartlıya geçince zıplama; sekme eklenip silinince kutunun dönmesi. (d) Görevler: form açıkken başka kullanıcının görevi gelirse yazılan kaybolur mu; bütün görevleri görme yetkisi olmayan kişi görev atayınca listede ne görür; atama, tamamlama, silme, süzgeç, sayaç. (e) Firma bilgisi: her lisans hâlinde (deneme ilk gün / orta / son gün, bitmiş, lisanslı, engelli, salt okunur, saat geri alınmış), iki pencere üst üste gelirse, iki sekmede, yönetici olmayan kullanıcıda. (f) Beklentisi gevşetilen test: farktaki her değişen beklenti kararla açıklanıyor mu.
{ANA_KOSAR}

{ortak("ekran")}""")

yaz("tablo", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `tablo` paketi: 'Sütunları Sırala', 'Kayıt Adı', kişi sütunu ve yurt dışı telefon kuralı (kart düğmesi, resim penceresi, sunucu). İşin farkı onaylamak değil, GERÇEK programda çürütmek.

{kapsam("tablo", "0ca4bf771", "19 program dosyası (dataset, dataset-bonds, insight/columns, insight/quality, dört uç dosyası, hof-colops / columns / grid / insight / plans / table / workspace …) + testler.", " Aynı kapsamda iki küçük fark daha: `git diff t254-taban..fde7fe68c -- server client test` (sunucunun numara kuralı, `server/lib/whatsapp/alici.mjs`) ve `git diff 23a0fd960^..23a0fd960` (birleşimde kart ile resim penceresinin numara okuyucusu tek işlev oldu).")}

## Kararlar
`{DEVAM}/tablo-girdi.md` (iş emri): bölüm 1 (kullanıcının sözleri AYNEN + kararlar K1–K8), 3, 4, 5, 9. Sunucunun numara kuralı: `{DEVAM}/eh3-girdi.md`. Numara kuralının birleşik hâli: `+` ya da `00`'dan hemen sonra 1–9 ile başlayan, 90 olmayan, ülke koduyla 8–15 haneli dizi rakamları olduğu gibi kullanılır; tam on hane, 5 ile başlıyor ve ilk grubu iki haneli DEĞİLSE 90'ı unutulmuş Türk cebidir ("+500 111 22 33"), ilk grubu iki haneliyse ülke kodudur ("+53 5001 1122"); rakama bitişik `+` ("3+1"), boşluklu oda sayısı ("3 + 1", "3 +1"), harfe bitişik ve boşlukla ayrılmış `+` ("A+ 0500 …") ve rakam ya da `, . :` ardından gelen `00` ülke kodu değildir. Türk numarasının bütün yazılışları kartta 2.5.3'teki sonuçla birebir.

## Baş mimar yorumları (değerlendir — ders 40)
(1) Sırayı yalnız sütun ekleme yetkisi olan değiştirir. (2) `+`/`00`'dan sonra en çok iki boşluk ya da '(' kabul edilir. (3) Tamamlanmış yurt dışı numaradan sonra boşluklu tire yeni numara başlatır. (4) '⚠ İşaretlenen hatalar' sekmesinde sütun çubuğu çıkmaz. (5) Kişi sütunu yalnız kaynak satırların doluluğuyla seçilir (K8). (6) Numara kuralının yukarıdaki bütün istisnaları.

## Ne ara
(a) DEĞİŞMEZLİK (en önemlisi): sırası ve 'Kayıt Adı' olmayan tabloda kişi sütunu, kart başlığı, Vade Takip, zil, taksit ve cari eşleştirmesi, raporlar, Excel çıktısı 2.5.3 ile birebir mi — tohumlu, en az 60 değişik tablo (boş sütun, aynı doluluk, tek satır, elle eklenen kayıt, 20 sütun). (b) Sıra + Kayıt Adı varken: Excel'i yeniden yükleme (yeni, silinen, adı değişen, yeri değişen sütun), Sheets eşitlemesi, sekme ekleme / silme / ad değiştirme, sütun ekleme / silme, Silinenler'den dönüş, yedek → geri yükle, devir sonrası yıl ve arşiv yılı, ikinci şirket, 'Veriyi Kaldır'. (c) İki yönetici aynı anda; biri sıralarken öbürü sütun ekler / yeniden yükler; personel deneyince (arayüz ve doğrudan istek). (d) 'Kayıt Adı': yalnız boşluk, 80 / 81 karakter, `=` ile başlayan metin, HTML, çok satır; ad silinince başlık; arama, süzgeç, sıralama, toplu işlem, rapor sütunu, kart başlığından başka nerede ad geçiyor. (e) Telefon: yukarıdaki kuralın bağımsız modelini Python'da KURAL METNİNDEN yaz, tohumlu en az 50.000 yazıda programın üç yeriyle karşılaştır; her fark elle sınıflanır (kural mı eksik, kod mu yanlış, eskiyle aynı mı). Asıl tehlike YANLIŞ KİŞİYE ileti: numara uydurulması. (f) 20.000 satırlık tabloda sıralama penceresi, yükleme ve kart açılışı eski ↔ yeni (saniye düzeyi).
{ANA_KOSAR}

{ortak("tablo")}""")

yaz("waresim", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `waresim` paketi: karttaki seçilen resimler ve işaretlenen kart bilgileri TEK görselde birleşip WhatsApp'a yapıştırılıyor ('WhatsApp İçin Hazırla' penceresi). İşin farkı onaylamak değil, GERÇEK tarayıcıda kullanıcı gibi çürütmek.

{kapsam("waresim", "0a35afa2f", "9 program dosyası (yeni hof-doc-share.js; hof-documents, hof-ui.css, hof-workspace, index.html, http, license, static, routes/documents) + testler.", " Numara okuyucusu birleşimde ortak işlev oldu (`git diff 23a0fd960^..23a0fd960`); numara kuralının kendisi başka kontrolün işidir, burada yalnız pencerenin onu doğru kullandığına bakılır.")}

## Kararlar
`{DEVAM}/waresim-girdi.md` (iş emri): bölüm 1 (kullanıcının sözleri AYNEN + kararlar), 3, 4, 5, 9. Temel şart: "müşteri uğraşmadan seçtiği resimleri whatsapp a yüklemek istiyor. en fazla ctrl+v kadar işlem yapabilir. temel şartımız bu". Gerçek WhatsApp bu makineden açılmaz; yapıştırma kendi sınama sayfanda ölçülür.

## Baş mimar yorumları (değerlendir — ders 40)
(1) Her 'WhatsApp'ta Aç' yeni sekme açar. (2) Pencere açıkken arkadaki kart değişirse pencere kapanır. (3) İki kez hızlı basış tek işlem sayılır. (4) Kart alanları, saklı işaretler okunana kadar kapalıdır. (5) Görsel üretilemezse: "Görsel hazırlanamadı. Pencereyi kapatıp yeniden açın." (6) İşaretleri kaydeden uç salt okunur lisansta da çalışır.

## Ne ara
(a) KOPYALAMA: üç açılışta (https benzetimi / localhost / ofis ağındaki düz http adresi) düğmeye basınca panoda gerçekten GİDEN GÖRSEL mi var; pano izni yokken, sekme arkadayken, art arda iki kart için kopyalayınca; başarısızken 'Kopyalandı' diyor mu. (b) YANLIŞ KİŞİ / YANLIŞ BİLGİ: A kartında hazırlanan görsel ya da numara B'nin sohbetine gidebilir mi (hızlı kart değişimi, iki pencere, geri tuşu, canlı güncelleme, kayıt silinmesi). (c) GİZLİLİK: hiçbir alan kendiliğinden işaretli gelmez — yeni sütun, adı değişen sütun, başka kullanıcı, başka tablo, silinip yeniden açılan kullanıcı, yedekten dönen veri; kullanıcının göremediği sütun ya da belge pencereye düşer mi (rol, yetki, gizli sütun, silinmiş belge). (d) GÖRSEL: 1–10 resim; dev (12.000 px), minik, çok uzun / geniş, saydam PNG, döndürülmüş telefon fotoğrafı (EXIF), bozuk dosya, resim olmayan belge; kırpma her kenarda en çok %10; bilgiler en altta; çok uzun metin, Türkçe harf, emoji; telefonda okunurluk (görüntüye BAK). (e) GÜVENLİK: sayfanın güvenlik satırı değişti — belge, fatura, rapor YAZDIRMA ve PDF önizleme çerçeveleri ile dışa aktarma eskisi gibi mi (gerçek tarayıcıda, konsol hatası okunarak, eski ↔ yeni); başlıkta ve alan adında HTML. (f) Tikli resim yokken kartın ve 'Belgeler' penceresinin her eski düğmesi aynı mı; seçim hâli kart değişince, belge silinince, yeni belge gelince. (g) Arşiv yılı, salt okunur lisans, ikinci şirket, telefon genişliği, klavye.
{ANA_KOSAR}

{ortak("waresim")}""")

yaz("devirwa", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `devirwa` paketi: yıl sonu devri uygulanınca o şirketin süren / duraklatılmış toplu WhatsApp gönderimi durur. İddia: hiç kimse iki kez ileti almaz, hiç kimse çıkmazda kalmaz, devrin kendisi hiçbir koşulda bundan etkilenmez. İşin bu iddiayı GERÇEK programda (sahte Meta servisiyle) çürütmek.

{kapsam("devirwa", "26e613525", "6 program dosyası (app.mjs, devir/plan-reader, devir/preflight, whatsapp/defter, whatsapp/queue, routes/devir) + testler.")}

## Kararlar
`{DEVAM}/devirwa-girdi.md` (iş emri): bölüm 1 (K1 kullanıcının onayladığı metin AYNEN, K2–K6, 'kime kaç kez' genel ilkesi), 3, 4, 5, 9.

## Baş mimar yorumları (değerlendir — ders 40)
K2 (durma anı devrin uygulanmasıdır), K3 (önce 'Gönderiliyor' sonuçlanır), K4 (makine defterinin nedeni), K5 (Yenile durdurmaz, Geri Al'dan sonra 'Geri Yükleme' adıyla kalır), K6 (ön denetim cümlesi).

## Ne ara
(a) KİME KAÇ KEZ: tohumlu rastgele sıra (en az 200 dizi): gönder, duraklat, sürdür, Meta geç yanıt / hata / belirsiz sonuç, devir (001: kapat–aç; 002: yerinde), Devri Yenile, Devri Geri Al, yedek → geri yükle, yeni gönderim, Yine de Gönder. Beklenen sayı ilkeden, KENDİ modelinle hesaplanır; sahte Meta'nın gerçekten aldığı ileti kişi kişi sayılır. İki kez alan, almadığı hâlde 'aldı' sayılıp elenen, hiçbir yoldan ulaşılamayan kişi = bulgu. (b) YARIŞ: devir tam uygulanırken gönderilen ileti; program o anda ölürse (kuyruk ve devir dosyası ayrı ayrı); 001'de hazırlık var ama açılışta uygulanamadı; iki şirket aynı anda; bakım kipindeyken açılan şirket. (c) DEVİR ETKİLENMEZ: kuyruk hatası, bozuk defter, kilitli dosya, çok büyük kuyruk (5.000 kişi) devri durdurur, yavaşlatır ya da yarım bırakır mı; devirli dosyanın sayıları eskiyle aynı mı. (d) Duran / geri alınan / uygulanmayan devirde iş gerçekten aynen sürer mi. (e) Kullanıcının okuduğu cümleler: iş listesi, iş ayrıntısı, ön denetim, Devam Et reddi, Devir Raporu — açık Türkçe, doğru yer. (f) Öbür şirketin, bitmiş işin ve zamanlanmış gönderimin değişmediği.
{ANA_KOSAR}

{ortak("devirwa")}""")

yaz("devir", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `devir` paketi: Yıl Sonu Devri ekranının ve Devir Raporu'nun cümleleri, 'Nereye' düğmeleri, Devri Geri Al'ın sonucu, Dönem Kilidi beklemesi. İddia: yalnız yazı ve gösterim değişti, hiçbir sayı ve hiçbir kabul / ret kararı değişmedi. İşin bunu GERÇEK programda çürütmek.

{kapsam("devir", "990372f3f", "11 program dosyası (admin.js, hof-core, hof-devir, company-backups, devir/iletiler, devir/preflight, devir/report, period, report-pdf, routes/devir, routes/invoices) + testler.")}

## Kararlar
`{DEVAM}/devir-girdi.md` (iş emri): bölüm 1 (kullanıcının sözleri AYNEN), 3 (cümle tablosu 3.1–3.8), 4, 5, 9. Değişmez kural: devri durduran HER neden ne oldu / neden duruyor / ne yapmalı / nereye gidilecek diye açık Türkçe yazılır; iç kod ve İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da.

## Baş mimar yorumları (değerlendir — ders 40)
(1) Geri Al'ın sonucu şirketin KENDİ dosyasındaki izden okunur; sonraki devir, yenileme ya da sıfırlama izi eskitir. (2) Kilit reddinde yazılan gün, defter temizliği sürerken de korunur. (3) 'Belirsiz' yazısı kilit günü değişince silinir. (4) Oturum kapanınca açık pencerelerdeki 'Nereye' düğmeleri düz yazıya döner. (5) Onay kutusu her yoldan şirket koduyla dolu gelir (S-254-D3 = B).

## Ne ara
(a) CÜMLELER: devri, yenilemeyi ve geri almayı durduran her nedeni GERÇEKTEN üret (en az 25 değişik neden; 001 ve 002; birden çok neden birlikte) ve ekranda + PDF'te oku: dört parça var mı, tutar / tarih / cari doğru mu, söylenen düğme ve sayfa gerçekten o adla var mı, tıklayınca doğru yere gidiyor mu (yetkisi olmayan kullanıcıda da). (b) SAYI VE KARAR DEĞİŞMEDİ: aynı veride eski ↔ yeni ön izleme, ön denetim nedenleri, Devir Raporu tutarları, Mutabakat; ret kodları ve yanıtların kod alanı. (c) GERİ AL SONUCU: başarılı, reddedilen, diskte yer yok, yarıda kesilen, açılışta uygulanamayan; ardından yeniden devir, yenileme, şirket sıfırlama, yedekten dönüş; öbür şirketin ekranı; sayfa kapalıyken biten iş; iki yönetici. (d) DÖNEM KİLİDİ BEKLEMESİ: yavaş kilit, iki yönetici, kilit sırasında kapanan sayfa, reddedilen kilit, ağ kopması; yazının takılı kalması. (e) PDF: uzun ve çok satırlı değerlerin satır kırması BÜTÜN raporların PDF'inde (fatura, ekstre, mizan, kasa …) eskiyle aynı mı; taşan / üst üste binen yazı (görüntüye BAK). (f) Eski sürümde saklanmış Devir Raporu bugün açılınca; eski sürümle yarıda kalmış iş. (g) Beklentisi değişen testler (devir-dz1-253, senaryo-msux-253, devir-d4c1-ileti) kararla açıklanıyor mu.
{ANA_KOSAR}

{ortak("devir")}""")

yaz("operator2", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `operator` paketinin DÜZELTMESİ (Operatör Merkezi, site deposu, `/admin` sayfası). Küçük bir fark: tek dosya, 31 satır. İşin yeni bir gerileme aramak.

## Kapsam
Kod AYRI depoda (site). Kendi ağacın (ofis deposu) yalnız RAPOR içindir. Site kopyan: `git clone -q /root/destek-ortam/ana-yk/site-om /root/destek-ortam/dk-operator2/site`; fark YALNIZ `git diff 71e6f0f..f5ae957` (`web/assets/admin.js`); eski kod `71e6f0f` (düzeltmeden önce) ve `f721820` (yayındaki sayfa) ikinci / üçüncü kopyada. Site deposuna GÖNDERME yok; canlı adrese, veritabanına, admin parolasına istek YOK; uçlar taklit edilir (sayfayı `web/vercel.json`'daki `/admin` güvenlik başlığıyla sun). Uydurma ad, 0500'lü telefon.

## Düzeltmenin iddiası (değerlendir)
(1) Kurulum kartı her açılışta güncel kaydı okur: başka bilgisayarda / başka sekmede değişen lisans, not ya da ad eski hâliyle görünüp üzerine yazılamaz. (2) Özet'te kurulum listesi ya da hareket listesi okunamazsa yalnız ONUN kutusu nedenini yazar, sayfanın geri kalanı çalışır (yayındaki sayfada olduğu gibi). (3) Hareketler 1.000 satır sınırına dayanınca yazılan cümle doğrudur ("2 aydan eskiler" ile "liste sınırı" karışmaz).
Kararlar: `{DEVAM}/operator-girdi.md` bölüm 1, 4, 5, 9.

## Ne ara
(a) Üç iddianın her biri: yavaş yanıt, hata, boş yanıt, yanıtların ters sırada gelmesi, kart açılırken arka arkaya iki kartın tıklanması, kart açıkken liste yenilenmesi. (b) Lisans verme, uzatma, engelleme, silme, not, KVKK silme, yenileme akışlarının sonunda sayılar ve satırlar yayındaki sayfayla aynı mı (kararların değiştirdiği dışında). (c) Gereksiz istek: bir işlemde kaç istek gidiyor, yayındaki sayfaya göre. (d) Yazılıp gönderilmemiş not ya da form, yenilemede kaybolur mu.

{ortak("operator2").replace("ANA YANIT en geç 45 dakikada", "ANA YANIT en geç 25 dakikada")}""")
yaz("d1b2", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 para turu D1b'nin İKİNCİ turu: Devri Yenile'nin durma ölçüsü, iadenin arşiv künyesi, Mutabakat'ın devirdeki mahsup kuralı. Beş dosyalık küçük bir fark; para çekirdeğinin (yıl sonu devri) içinde. İşin yeni bir gerileme aramak.

## Kapsam
Depo {ANA}; kendi ağacın `t254-d1b2` (ea173a854): `git reset --hard t254-d1b2`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff t254-d1b..t254-d1b2 -- server test ':!test/bagimsiz'` — program 5 dosya: `server/lib/devir/` plan.mjs, apply.mjs, renew.mjs, open-items.mjs (yalnız açıklama) ve `server/lib/integrity.mjs`. ESKİ KOD: `t254-d1b` ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-d1b2/eski t254-d1b`); yayındaki 2.5.3: `/root/destek-ortam/ana-yk/son3` (YALNIZ koşulur, içinde hiçbir şey değiştirilmez). Eski sürümle devredilmiş dosya: `test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.2" / "v2.5.3")`. Adım yardımcıları hazır: `test/fixtures/para-254-ortak.mjs` (cari, fatura, iade, tahsilat, kart, mahsup, kilit, Mutabakat). Bu görev metni kendi ağacında yok, ana depodan okunur. Kendi klasörün `/root/destek-ortam/dk-d1b2`. Tek koşu en çok 3 dakika; uzun iş parçalara bölünür.

## Kararlar (AYNEN)
- S-KD3-3 = a: devirli = devirsiz.
- S-YEN-1 = A: Devri Yenile, kullanıcının devirden SONRA değiştirdiği bağı korur.
- KS42-2 = A: iadenin faturadan artanı müşterinin avansıdır; iade belgesi açık kalmaz.
- S-K4B2-4 = A (kullanıcı 05.12.2026, "önerini uygula"): "S-KS35-6 = A devirli dosyada da geçerli: ≤K belgenin K'deki netleşmesi yerinde kalır; S-T2-1 = B'nin örneği 01.01 = 250 olur (01.02 = 550 aynı)". (Kilitli belgeyle sonradan yapılan Mahsup Et'in tamamı kilitsiz belgeye yazılır.)
- DEVİR NEDEN DURDU (kullanıcı 27.11.2026): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program".

## Farkın iddiaları (değerlendir — ders 40)
(1) Kullanıcı hiçbir şey düzeltmeden başlatılan Devri Yenile, eski sürümün yazdığı devir kalemi bugünkü kodda küçülüyor ya da kalkıyor diye 'çakışma' deyip durmaz; kullanıcının DÜZELTMESİ kalemi bağlı tutarın altına indirir, kaldırır ya da başka cariye taşırsa eskisi gibi durur. (2) Yeni devirde kalemi kalmayan belgeye kullanıcının devirden sonra yazdığı bağ (tahsilat, Mahsup Et, iade), devirden önce yazılmış olsaydı alacağı biçimi alır: boş bağ + arşiv başvurusu. (3) Devirden önce yazılmış iade açık kaleme bağlanırken asıl faturanın künyesi de yazılır; Açık Faturalar'da fazladan 'Borç (Satıştan İade)' satırı kalmaz. Aynı iade için iki başvuru yazılmaz. (4) Dönem Kilidi varken yapılan, bir tarafı arşivde netleşmiş Mahsup Et artık devri durdurmaz ('Fatura kapama bağı ve mahsup fişleri' yanlış yere kırmızı oluyordu); gerçekten bozuk bağ kırmızı kalır.
BİLİNEN (bulgu sayma, 2.5.3'te de böyle): hem alışı hem satışı olan caride, ve ödemesi ikinci karttan önce alınmış iki kartlı caride kartın Tahsil Edilen / Kalan dağılımı devirsizden ayrılabilir; şüpheli alacaklı caride Açık Faturalar kalanı; devirden SONRA yazılan iadenin Açık Faturalar satırı.

## Ne ara
(a) Devri Yenile, 2.5.2 ve 2.5.3 ile devredilmiş dosyada, tohumlu rastgele carilerle: düzeltmesiz; bağlı kalemi düşüren / kaldıran / başka cariye taşıyan düzeltmeyle (DURMALI, cümle açık Türkçe); bağla ilgisiz düzeltmeyle (durmamalı); sürüm farkı ile düzeltme AYNI kalemdeyken; iki kez üst üste; ardından Devri Geri Al. Her seferinde Mutabakat, bakiye, gecikmiş, kart, Açık Faturalar. (b) Bağ çeşitleri: Kapatılacak Fatura'lı tahsilat / ödeme, çek / senet bağı, iade, Mahsup Et'in iki yönü, elle yazılmış borç satırının kalemi. (c) Başvuruyu okuyan yerler: faturanın ve iadenin kartı, 'Arşiv 2026 · Fatura No …' yazıları, iadede kalan miktar sınırı, iadeyi düzenleme / iptal, Devir Raporu'ndaki sayılar, ikinci devir (2027 → 2028). (d) Mutabakat'ın dişi: devirli dosyada elle bozulmuş mahsup (silinmiş belge, başka cari, eksi tutar, başvurusuz boş bağ) eskisi gibi kırmızı mı.
ANA OTURUM KOŞUYOR (yeniden koşma): 600 rastgele carinin devirli ↔ devirsiz karşılaştırması, farktaki testler ve mutantları, tam `npm test`, kâhin karşılaştırması, hız.

{ortak("d1b2").replace("ANA YANIT en geç 45 dakikada", "ANA YANIT en geç 35 dakikada")}""")
yaz("operator3", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `operator` paketinin İKİNCİ ve SON düzeltmesi (Operatör Merkezi, site deposu, `/admin` sayfası). Küçük bir fark: `web/assets/admin.js` (~60 satır) ve `admin.css`'te bir satır. İşin yeni bir gerileme aramak.

## Kapsam
Kod AYRI depoda (site). Kendi ağacın (ofis deposu) yalnız RAPOR içindir. Site kopyan: `git clone -q /root/destek-ortam/ana-yk/site-om /root/destek-ortam/dk-operator3/site`; fark YALNIZ `git diff f5ae957..2a98412`; eski kod `f5ae957` (düzeltmeden önce) ve `f721820` (yayındaki sayfa) ikinci / üçüncü kopyada. Site deposuna GÖNDERME yok; canlı adrese, veritabanına, admin parolasına istek YOK; uçlar taklit edilir (sayfayı `web/vercel.json`'daki `/admin` güvenlik başlığıyla sun). Hazır taklit sunucu (gerçek `lisans.sql`, yerel PostgreSQL 16, yavaşlatma / hata verdirme): `/root/destek-ortam/dk-operator2/ortak.mjs` — veritabanı AÇIK (`/var/tmp/dk-operator2-pg`, kapı 54377); dosyayı kendi klasörüne kopyala, içindeki klasör yolunu kendi klasörüne çevir, veritabanı adların benzersiz olsun, sunucuyu KAPATMA. Aynı klasördeki `kosu.mjs` önceki incelemecinin adımlarıdır; onları yinelemek yetmez, kendi adımlarını yaz. Uydurma ad, 0500'lü telefon.

## Kararlar
`{DEVAM}/operator-girdi.md` bölüm 1, 4, 5, 9.

## Düzeltmenin iddiası (değerlendir)
(1) Liste saklanmaz: Özet, Kullananlar, Lisanslar, kurulum kartı, lisans kartı ve 'Lisans ver' her açılışta güncel kaydı okur; kutu = sekme = satır. (2) Yanıt beklenirken başka pencere açılır, pencere kapatılır, sayfa değişir ya da çıkış yapılırsa geç gelen kart AÇILMAZ; yazılmakta olan form silinmez. (3) Okuma hatasında yalnız asıl neden yazılır; 'Kayıt bulunamadı.' / 'Lisans bulunamadı.' yalnız kayıt gerçekten yoksa. (4) Özet'te okunamayan liste ve hareketler nedenini yazar. (5) Beklerken tıklanan satır / düğme soluk durur ve sonra normale döner.

## Ne ara
(a) İddiaların her biri: yavaş, hatalı, ters sırada gelen yanıt; aynı satıra çift tık; klavyeyle (Enter, Esc); kart beklerken sekme değişimi, 'Yenile', çıkış, yeniden giriş. (b) Lisans verme, uzatma, engelleme / açma, ayırma, silme, not, KVKK silme, internetsiz kod, 'Lisansı aç' akışlarının sonunda sayılar ve satırlar yayındaki sayfayla aynı mı (kararların değiştirdiği dışında); işlemden sonra kart açılıyor mu. (c) Kart HİÇ açılmayan yol: bir düğmeye basılıp ne pencere ne ileti gelen durum kaldı mı. (d) Soluk kalan satır / düğme. (e) Sekmeler arası gezinirken boş ya da yanıp sönen sayfa; istek sayısı yayındakiyle.

{ortak("operator3").replace("ANA YANIT en geç 45 dakikada", "ANA YANIT en geç 30 dakikada")}""")
yaz("dalga1b", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4'ün ilk dalgasındaki DÜZELTMELER: üç ekran paketinin ilk incelemelerinde çıkan bulgular kapatıldı (karttaki numaralar, Kayıt Adı, tablo başlığı, Veri Sağlığı düğmesi, firma bilgisi sorusu, resim penceresi). Tek ve küçük bir fark. İşin yeni bir gerileme aramak.

## Kapsam
Depo {ANA}; kendi ağacın `t254-dalga1b` (5d1f90d79): `git reset --hard t254-dalga1b`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff ab68930ec..t254-dalga1b -- client server test` (program 7 dosya: `client/assets/` hof-workspace.js, hof-doc-share.js, hof-export.js, hof-insight.js, hof-plans.js, hof-ui.css; `server/lib/license.mjs`). ESKİ KOD: `ab68930ec` ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-dalga1b/eski ab68930ec`); yayındaki 2.5.3: `/root/destek-ortam/ana-yk/son3` (YALNIZ koşulur, içinde hiçbir şey değiştirilmez). Programı ekranda sürmek için `test/e2e/senaryo-sutun-sirasi-254.mjs` ve `senaryo-ekran-254.mjs` örnektir. Bu görev metni kendi ağacında yok, ana depodan okunur. Kendi klasörün `/root/destek-ortam/dk-dalga1b`. Uydurma ad, 0500'lü telefon. Tek koşu en çok 3 dakika.

## Kararlar (AYNEN)
- Eski hata (kullanıcıya söylendi, 2.5.4'e alındı): "kartta yurt dışı numara varsa WhatsApp düğmesi başka bir Türk numarasını açabiliyor".
- BM-254-NUMARA-90: "'+500 111 22 33' gibi 90'ı UNUTULMUŞ numara Türk cebi sayılmaya devam eder (bugün de böyle açılıyor); '+53 5001 1122' gibi ilk öbeği iki haneli olan yurt dışıdır."
- BM-254-NUMARA-TEK: "Kural kart ve resim penceresinde TEK işleve indi: rakama bitişik ya da boşluklu oda sayısı ve 'A+' ülke kodu değildir."
- BM-254-NUMARA-00: "'00' yalnız numaranın BAŞINDA ülke kodudur; telefon olmayan sütundaki '00…' koddur; bitmiş numaradan sonra gelen saat, tarih, tutar ona katılmaz."
- Müşteri isteği (kullanıcı 22.12.2026): "3-portföye kayıt yaparken; portföy kayıt ismini kendi oluşturuyor program diyor. program kendi rastgele kolunun birini seçip oraya atıyormuş. orayı kendim girmem lazım diyor müşteri." → karar A: 'Kayıt Adı' kutusu Yeni Kayıt'ın başında, kartın başlığı olur; boş bırakılırsa bugünkü gibi; kişi sütunu DEĞİŞMEZ.
- BM-254-KAYIT-ADI: "Excel'in başka yazılmış kendi sütunu (KAYIT ADI) kart başlığını ve rapordaki adı verir; Yeni Cari'nin adı 2.5.3'teki gibi oradaki kişidir. Yalnız programın kendi 'Kayıt Adı' sütunu kişi sayılmaz."
- Kullanıcı (22.12.2026), tablo sayfasındaki iki kart için: "2 kolonu kaldırmamız mümkün mü? çok yer kaplıyor ve pek bir işe yaramıyor. bağlı olduğu başka yerleri bozmadan ve sayfa kaldırılan kolonlar kadar yukarı kaydırılabilirmi". Veri Sağlığı kartın yerine başlıktaki simgedir.
- S-OM-BILGI = A: "Firma bilgisi ilk açılışta da sorulur" (deneme süresinde, yöneticiye; 'Daha Sonra' 3 gün susturur).
- Resim penceresi: gidecek kart bilgilerini kullanıcı ilk seferde işaretler, kullanıcı ve TABLO başına hatırlanır; "hiçbir alan (ev sahibinin adı, telefonu, sonradan eklenen sütun) kendiliğinden gitmez". 'Kime?' boş gelir.

## Düzeltmenin iddiaları (değerlendir — ders 40)
(1) Karttaki 'WhatsApp', 'Ara' ve resim penceresindeki 'Karttaki Numaralar' yalnız kartta gerçekten yazan numaralara gider; Türk numarası, IBAN, tesisat / dosya no olan kartta 2.5.3'ten kötü sonuç yok. (2) Kayıt Adı ↔ KAYIT ADI ayrımı BM-254-KAYIT-ADI'na uyar. (3) Tek ya da çok sekmeli tabloda başlık kesilmez; yer yetmezse yalnız 'Dışa Aktar' simge olur; titreme, döngü, büyük tabloda yavaşlama yok. (4) Veri Sağlığı serbest sayfada da ulaşılır; iki sayfa türü arasında gidip gelince tek düğme, doğru sayı. (5) Firma bilgisi ilk açılışta, bilgisayarın saati servisten geri ya da ileri olsa da sorulur; lisanslı, süresi bitmiş, bilgisi verilmiş kurulumda ve yönetici olmayanda sorulmaz. (6) Resim penceresinin işaretleri yalnız kendi tablosuna yazılır / oradan okunur; arşiv yılında işaret değiştirmek pencere açtırmaz; açılınca imleç 'Kime?' kutusundadır.

## Ne ara
(a) Karttaki numaralar artık kartın alanları tek tek okunarak bulunuyor (önce kartın bütün yazısı okunuyordu): notta, eklenen telefonda, belge adında, taksit / cari bölümünde, daraltılmış / gizli alanda, geniş kartta, telefon genişliğinde, arşiv yılında ve serbest sayfada numara KAYBOLUYOR ya da sırası değişiyor mu. (b) Gerçek hayattan 60+ hücre yazısı (iki numara bir hücrede, dahili, tire, parantez, noktalı, ülke kodlu, sabit hat, IBAN, TCKN, tutar, tarih, saat, oda sayısı) × sütun adı (Telefon, GSM, İletişim, Açıklama, Adres, Tesisat No): açılan numara doğru mu, 2.5.3'te doğruyken bugün yanlış mı. (c) Yeni Cari ön dolumu, taksit kartı adı, rapordaki ad, Dışa Aktar, arama: 'Kayıt Adı' sütunu olan / olmayan / elle eklenmiş / Excel'den gelmiş tablo. (d) Başlık: pencere büyüyüp küçülürken, sekme adı değişirken, düğme eklenip kalkarken (kullanıcı yetkisi, arşiv yılı), 8.000 satırlık tabloda kaydırırken. (e) Beklentisi değişen testler kararla açıklanıyor mu.

{ortak("dalga1b")}""")
# ---- Para taslaklarının üç dar kontrolü (22.12.2026): her biri kendi farkına bakar; yan yana koşar.
def para_kapsam(ad, uc, sha, eski, dosya, ek=""):
    return f"""## Kapsam
Depo {ANA}; kendi ağacın `{uc}` ({sha}): `git reset --hard {uc}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {eski}..{uc} -- server client test ':!test/bagimsiz'` — {dosya} ESKİ KOD: `{eski}` ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-{ad}/eski {eski}`); yayındaki 2.5.3: `/root/destek-ortam/ana-yk/son3` (YALNIZ koşulur, içinde hiçbir şey değiştirilmez). Eski sürümle devredilmiş dosya: `test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.2" / "v2.5.3")` (ilk açılışları aynı anda başlatma: aynı klasöre açılıyorlar). Adım yardımcıları hazır: `test/fixtures/para-254-ortak.mjs` (cari, fatura, iade, tahsilat, kart, mahsup, şüpheli, kilit, Mutabakat), `test/fixtures/devir-d4b2-ortak.mjs` (`takas`: devrin uygulanması), `test/fixtures/d4c2-yenile-ortak.mjs` (Devri Yenile). {ek}Bu görev metni kendi ağacında yok, ana depodan okunur. Kendi klasörün `/root/destek-ortam/dk-{ad}`. Tek koşu en çok 5 dakika; uzun iş parçalara bölünür."""
PARA_ANA = "ANA OTURUM KOŞUYOR (yeniden koşma): farktaki testler, eski kod kırmızısı ve mutantlar; komşu testler; tam `npm test`; kâhin karşılaştırması; büyük veride hız."

yaz("d1b3", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4'te iki küçük para düzeltmesi: (A) Devri Yenile'nin çevirdiği kullanıcı bağının arşiv künyesi (devir iadesi ailesinin üçüncü, son turu), (B) Kasa'sı 31 Aralık'ta EKSİDE olan şirkette yıl sonu devrinin durması. Yedi dosyalık küçük bir fark, ikisi de yıl sonu devrinin içinde. İşin yeni bir gerileme aramak.

{para_kapsam("d1b3", "t254-d1b4", "735a6be26", "t254-d1b3", "program 6 dosya: `server/lib/devir/` apply.mjs ve renew.mjs (A) · `server/lib/` cash-opening.mjs, general-ledger.mjs, ledger-opening.mjs ve `server/routes/cash.mjs` (B). Bu ağaçta `test/d1-supheli-fatura-devir-254.test.mjs` KIRMIZIDIR (programı başka dalda) — bulgu değildir.")}

## Kararlar (AYNEN)
- S-KD3-3 = a: devirli = devirsiz.
- S-YEN-1 = A: Devri Yenile, kullanıcının devirden SONRA değiştirdiği bağı korur.
- S-254-D1B-FREN = A (kullanıcı 22.12.2026, "Önerini uygula"): üst üste yenilemede bağın künyesi kaybolmasın diye üçüncü, küçük düzeltme.
- Kasa (kullanıcı): "Eksi kasada duran devir" 2.5.4'te düzeltilir; eksi kasa eksi olarak devreder, sayı değişmez.
- DEVİR NEDEN DURDU (kullanıcı 27.11.2026): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program".

## Farkın iddiaları (değerlendir — ders 40)
(A) Devirden SONRA yazılmış bağ (Kapatılacak Fatura'lı tahsilat / ödeme, Mahsup Et, iade, çek / senet) bir Devri Yenile'de kalemi kalkınca boş bağ + arşiv künyesine çevrilir; künye artık kullanıcının satırıdır: sonraki yenilemeler onu silmez, ikinci satır açmaz, belge no / günü görünür kalır, Mutabakat yeşildir. Üst üste kaç yenileme olursa olsun sayılar aynı.
(B) 31 Aralık'ta kasası eksi olan şirket devreder: yeni yılın Kasa'sı aynı eksiyle başlar, Ana Defter'de karşılığı 519'dur (gider değil), Mizan / Devir Raporu / Kasa ekranı aynı sayıyı söyler. Kasa → Açılış Bakiyesi eksi açılışı eksi gösterir, değiştirmeye izin vermez (devrin satırı), ikinci açılış girilmez. Artı kasada hiçbir sayı, cümle, ret değişmedi.
BİLİNEN SINIR (değerlendir, kararı sorgula): yenilemeden sonra, eski sürümde yazılmış mahsuplu caride paranın kart ile fatura arasındaki payı devirsizden ayrılabilir; bakiye aynıdır.

## Ne ara
(A1) Dört bağ türü × yenileme sayısı 1–4 × araya giren iş: yenilemeler arasında bağı değiştirme / kaldırma, tahsilatı / çeki / iadeyi silme ya da iptal, yeni bağ yazma. (A2) Kalkan kalemin sonraki yenilemede GERİ GELMESİ (düzeltme geri alındı): bağ ve künye ne olur, sayılar devirsiz eşiyle aynı mı, iki künye oluşur mu. (A3) Bir yenilemede bağlanan, sonrakinde kalkan, üçüncüde yeniden gelen kalem. (A4) Künyeyi okuyan yerler: tahsilatın / iadenin / çekin kartı, 'Arşiv 2026 · Fatura No …', iadede kalan miktar, Açık Faturalar, ikinci yıl devri (2027 → 2028), Devri Geri Al, eski sürümün devrinden (2.5.2, 2.5.3) gelen dosya.
(B1) Eksi kasa × (küçük / kuruşlu / büyük tutar), tek şirket ve ikinci şirket (biri eksi biri artı), eksi kasa + eksi banka, 31 Aralık'ta eksi olup Ocak'ta artıya dönen, Aralık'ta kilitli dönem. (B2) Bu açılışı okuyan her yer: Kasa ekranı ve ilk satırı, Kasa Defteri / Kasa Raporu / Nakit Akış (PDF, Excel), Anlık Durum, Genel Bakış, Yevmiye, Mizan, Büyük Defter, mobil özet, Mutabakat Testi, 'Kasa Açılışından Önce Tarihli Hareket' uyarısı, Kasa 'eksiye düşer' sorusu. Toplam giriş / çıkışta eksi açılış gider gibi sayılıyor mu. (B3) Devri Yenile (kasa eksiden artıya ve artıdan eksiye), Devri Geri Al, ikinci yıl devri, yedek al / geri yükle. (B4) Kasa açılışı elle girilmiş (artı) şirkette Açılış Bakiyesi formunun bütün yolları eskisiyle bayt bayt aynı mı.
{PARA_ANA}

{ortak("d1b3").replace("ANA YANIT en geç 45 dakikada", "ANA YANIT en geç 40 dakikada")}""")

yaz("d1", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 para turu D1: devirden önce Şüpheli Alacaklar'a alınmış fatura, yıl sonu devrinden sonra da Açık Faturalar'da ve + Tahsilat'ın 'Kapatılacak Fatura' listesinde görünür. Yıl sonu devrini, tek borç sırasını ve cari satırlarını değiştiren orta boy bir fark. İşin gerileme ve karara aykırılık aramak.

{para_kapsam("d1", "t254-d1m4", "2843d793f", "t254-d1b4", "program 15 dosya: `server/lib/devir/` (doubtful-piece.mjs YENİ, open-items, plan-reader, plan, renew), `server/lib/` obligation-queue, general-ledger, receivable-aging, plan-item-no, report-files, report-pdf, text-case; `server/routes/` accounts, invoices, report-center; `client/assets/hof-report-center.js`.")}

## Kararlar (AYNEN)
- S-MSUX-1 = A (kullanıcı 21.12.2026: "Önerini uygula, 2.5.4'te düzeltilsin"): devirden önce Şüpheli Alacaklar'a alınmış faturalar devirli dosyada da Açık Faturalar'da ve + Tahsilat'ın 'Kapatılacak Fatura' seçiminde görünür.
- S-254-D1 = A: eski sürümle devredilmiş dosyada liste bugünkü gibi + ne yapılacağını söyleyen cümle; Devri Yenile'den sonra tam.
- S-KD3-3 = a: devirli = devirsiz.
- Yazım düzeni: başlık / kolon / seçenek "her sözcüğün ilk harfi büyük"; cümle cümle düzeninde.

## Farkın iddiaları (değerlendir — ders 40)
(1) Tümü şüpheli fatura 0,00 TL'lik devir kalemi olarak yazılır, kısmen şüphelide kalem yalnız şüpheli dışı kısımdır; şüpheli pay ayrı satırda faturanın kimliğini taşır. (2) Borç sırası o payı faturaya geri ekler: Açık Faturalar, seçici, bağlı / bağsız tahsilat, iade, Mahsup Et, kart, gecikmiş, yaşlandırma devirsiz dosyayla aynı. (3) 0,00 TL'lik satır hiçbir ekranda, ekstrede, raporda, sayımda görünmez; bakiyesi yalnız şüpheli olan caride toplam borç / alacak şişmez. (4) Açığı kalmayan devir kalemine Mahsup Et, devirsizdeki gibi reddedilir. (5) Eski sürümün devrinde rapor cümlesi yıl ve tutarla yol gösterir; PDF ve Excel'de de var; şüphelisi olmayan dosyanın yanıtı değişmedi. (6) Devri Yenile, payın faturalar arasında yer değiştirmesini çakışma saymaz. (7) İkinci devirde (2027 → 2028) aynı.

## Ne ara
(a) Tohumlu rastgele cariler (fatura, elle borç, kart, Mevcut Borç kartı, tahsilat bağlı / bağsız, iade, mahsup, Şüpheliye Al tam / kısmi, Değersiz Yaz, alış) devirli ↔ devirsiz: bakiye, gecikmiş, kart, Açık Faturalar, seçici, Alacak Yaşlandırma, 120 / 128 / 129. Eski kodda eşit olup yenide farklı olan = GERİLEME. (b) Şüpheli kaydın yeni yıldaki hayatı: tahsil, bir kısmını tahsil, Değersiz Yaz, iptal, yeni kayıt; faturanın iptali / iadesi. (c) 0,00 TL'lik satırın sızdığı yer: cari kartı, ekstre (ekran, PDF, Excel), Tüm Cari Hareketleri, Cari Listesi ve Bakiyeler, mobil özet, WhatsApp ekstresi, dışa aktarma, arama, Devir Raporu sayıları. (d) 2.5.2 ve 2.5.3'ün devrettiği dosya: açılır açılmaz (yenilemeden) sayılar eskisiyle aynı mı, cümle doğru mu; Devri Yenile sonrası. (e) Yavaşlama: 5.000 carili dosyada cari listesi ve Açık Faturalar belirgin (saniye düzeyinde) uzadı mı.
{PARA_ANA}

{ortak("d1").replace("ANA YANIT en geç 45 dakikada", "ANA YANIT en geç 60 dakikada")}""")

yaz("kart", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4'te taksit kartının üç küçük değişikliği ve karttaki telefon okuyucusunun sadeleşmesi. (D5) karttan tahsilat yapılmış caride, Dönem Kilidi'nden önceki satışın iadesi kartın SON taksitini değil en eski taksitini kapatır; (P1 EKİ) kilit kalkınca kart ikinci kez küçülmez; (D4) taksit kartının tahsilat formu: sınır, not ve 'Hangi Taksite' listesi; (T) kartta yurt dışı numara. Para çekirdeğine dokunan yalnız ilk ikisidir (39 satır). İşin yeni bir gerileme aramak.

## Kapsam
Depo {ANA}; kendi ağacın `t254-birlesik4` (bu dört değişiklik + öbür paketler birlikte): `git reset --hard t254-birlesik4`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARKLAR: D5 + P1 EKİ `git diff c122ae255..c836045ea -- server test` (`server/lib/obligation-queue.mjs`; `server/routes/invoices.mjs`, `plans.mjs`) · D4 `git diff c836045ea..t254-d4 -- server client test` (`client/assets/hof-plans.js`, `hof-accounts.js`; `server/routes/plans.mjs`, `accounts.mjs`; `test/mutabakat/motor.mjs`) · T `git diff 554863fe8..t254-numara -- client test` (`client/assets/hof-workspace.js`, `hof-doc-share.js`). ESKİ KOD: aynı aralıkların başları ayrı ağaçta (`git worktree add --no-checkout --detach /root/destek-ortam/dk-kart/<ad> <commit>`, aynı sparse); yayındaki 2.5.3: `/root/destek-ortam/ana-yk/son3` (YALNIZ koşulur, içinde hiçbir şey değiştirilmez). Adım yardımcıları hazır: `test/fixtures/para-254-ortak.mjs` (cari, fatura, iade, tahsilat, kart, mahsup, şüpheli, kilit, Mutabakat). Bu görev metni kendi ağacında yok, ana depodan okunur. Kendi klasörün `/root/destek-ortam/dk-kart`. Tek koşu en çok 5 dakika; uzun iş parçalara bölünür.

## Kararlar (AYNEN)
- S-P1-IKIKEZ = A (kullanıcı 22.12.2026: "önerini uygula"): 900'lük kartta doğrusu 600; kilit kalkınca kart ikinci kez küçülmez.
- S-KLDK-2 = A: "iadenin tutarı bağsız gibi en eski borca".
- KS41-2 = B, KS42-1 = A: kilitli iadede Mevcut Borç kartı küçülmez, görünen Kalan düşer.
- KS42-4 = A: kesilen taksit iadenin kaydından.
- S-P1C-1 = B: kilit geri konunca ilk kilitli hâl.
- S118 = B: form önerisi ve sınırı kartın kendi hesabından. S-G1C-NOT-1 = B, S151 = B: not yalnız gerçek avans payını söyler.
- S-D5-1 = A: 2.5.2'nin yazdığı eski kart kendiliğinden onarılmaz (BİLİNEN SINIR).
- Telefon (kullanıcı 22.12.2026, AYNEN): "müşterilerinin pek yurtdışı numaralarla işi olmaz enerjimizi oraya çok sarfetmeyelim, baş mimar olarak karar senin". BAŞ MİMAR KARARI: kartta yurt dışı numara yalnız '+' ile yazılınca tanınır; '+' olmayan her yazı 2.5.3 ile aynı okunur ('00' ile yazılan yurt dışı numara 2.5.3'teki gibi: bulgu değildir).

## Farkların iddiaları (değerlendir — ders 40)
(1) D5: Mevcut Borcu Taksitlendir kartı 3 × 300, kilitli dönemdeki satıştan 300 iade, karttan 100 (ya da 1) tahsilat: 1. taksit kapalı; Kalan 500 / 599; 20.01'de gecikmiş 0, 20.02'de 200 / 299 (önce iade 3. taksiti kapatıyordu). (2) P1 EKİ: aynı kartta kilitliyken ikinci bir olay (Ocak satışının iadesi, iptali, tahsilatı, ikinci kartın iadesi) olunca kart bir kez kesilir; kilit kalkınca Kalan ve tahsilat sınırı hiç kilitlenmemiş eşiyle aynı (600 / 600 / 300). Kilitli kartın Toplam'ı ikinci olaydan sonra kesilmemiş hâliyle (900) görünür; Kalan aynı, Gecikmiş 300 → 0 olabilir. (3) Carinin avansının kartta görünen payı ve kilit kullanmayan ya da iadesi olmayan carinin hiçbir sayısı değişmedi. (4) D4 HİÇBİR para sayısını, kapama sırasını, 409 kuralını değiştirmez; not yalnız avans payını yazar (100 avans + 300 stok iadesinde 100,00; önce 400,00), açıklama cümlesinde ve listede, formda yazan kalan satırdaki kalandan büyükse aradaki farkın nedenini yazar (eşitse yazmaz), kayıt sayfasındaki Taksit Planı kart penceresiyle aynı taksiti önerir, zilden gelen tutar sınırı aşmaz. (5) T: '+' olmayan yazıda WhatsApp / Telefon düğmesi 2.5.3 ile aynı numarayı açar; '+49 …' rakamlarıyla olduğu gibi açılır, Türk numarasıyla karışmaz.
BİLİNEN (bulgu sayma): iki kart + iki kilitli iade + arada bağsız tahsilatta fazlalığın hangi karttan düştüğü; aynı faturaya iki kilitli iadede kalan taksitin ayı; kapalı duran seçim kutusunda uzun nedenin sonunun kesilmesi.

## Ne ara (öncelik bu sırada)
(a) D5 + P1: tohumlu rastgele cariler: 1–2 kart (Mevcut Borç, faturadan, elle), avanslı / avanssız, karttan 0 / 1 / 100 / tam taksit tahsilat, kilitli dönemde ve sonrasında satış, iade, iptal, düzenleme, değersiz, Alacak Yaz, stok satışı × kilit sırası (kilitle → olay → kaldır → yeniden kilitle → geriye al). Karşılaştırma: aynı kayıtların hiç kilitlenmemiş eşi ve eski kod. Eski kodda doğruyken yenide yanlış = GERİLEME. (b) Eksiye düşen Kalan / sınır, 0 görünen ama tahsilat alan ya da borcu varken 409 veren kart; iade silinince / fatura düzenlenince bekleyen payın ortada kalması. (c) Kilit üç yoldan: Dönem Kilidi kartı, muhasebe fişleriyle kilitleme, yıl sonu devri. (d) Aynı sayı her yerde: kart penceresi, cari kartı, Taksitler listesi, kayıt sayfası, Tahsilat Raporu, Alacak Yaşlandırma, mobil özet. (e) D4: formu dört yoldan (kart penceresi, satırın ₺ düğmesi, kayıt sayfası, cari kartı + Tahsilat) aç; önerilen tutar yazılabiliyor mu, sınırın 1 kuruş fazlası reddediliyor mu; sınırı 0 olan kart önerilmiyor mu; not / neden cümlesi doğru mu, Türkçesi bozuk mu; düzeltme (kayıtlı tahsilatı aç) yolu eskisi gibi mi. (f) T: kısa — kendi yazdığın 30–40 gerçekçi hücreyle (telefon, iki numara, IBAN, tesisat no, tarih, 3+1, dahili no) 2.5.3 ↔ yeni.
{PARA_ANA}

{ortak("kart")}""")
print("yazıldı:", ", ".join(sorted(x for x in os.listdir(B) if x.startswith("dk-") and x.endswith("-istem.txt"))))
yaz("oh", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `oh` paketi: WhatsApp Ödeme Hatırlatma artık yalnız vadesi geçmiş TAKSİTE değil, cari kartında 'Gecikmiş Borç' yazan herkese gider; dört yeni eleme nedeni, 'Yine de Ekle' kutusu ve güncel tutarlı 'Yine de Gönder' geldi. Müşterinin müşterisine giden iletiyi değiştiren bir fark: yanlış kişiye, yanlış tutarla ya da iki kez giden TEK ileti ciddi kusurdur. İşin bunu aramak.

## Kapsam
Depo {ANA}; kendi ağacın `t254-birlesik5` (4c11bbc1f): `git reset --hard t254-birlesik5`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff t254-dalga1b..25c749fac -- server client test` — program 6 dosya: `server/lib/whatsapp/queue.mjs`, `server/routes/whatsapp.mjs`, `server/routes/accounts.mjs`, `client/assets/hof-whatsapp-api.js`, `hof-whatsapp.js`, `hof-ui.css`. ESKİ KOD: `t254-birlesik4` (aynı ağacın bu paketsiz hâli) ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-oh/eski t254-birlesik4`). Eski sürümün verisi: `test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.3")`. Sahte Meta servisi: `test/whatsapp-248-ortak.mjs` startWa() — gerçek servise istek YOK. Uydurma ad, 0500'lü telefon.

## Kararlar
İş emri `{DEVAM}/oh-girdi.md` (bölüm 1, 3, 4, 9) ve onaylı ilke metni `docs/devir/C5C-ILKE-TASLAK.md` (bütün sorularda A, kullanıcı onaylı) — ikisini de oku. Özü (AYNEN):
- S-C5C-1 = A: vadesiz fatura / borç kaydı ertesi gün hatırlatmaya girer, kart ile aynı. S-C5C-2 = A: 'Diğer' türündeki cariye gider. S-C5C-3 = A: tedarikçiye hiçbir yoldan gitmez.
- S-C5C-5 = A: kuyruktayken söz verilen kişi gönderim anında atlanır ('Atlandı — Ödeme Sözü Var'). S-C5C-6 = A: 'Atlandı — Tedarikçi'. S-C5C-7 = A: önizlemede etiketli kişinin satırında 'Yine de Ekle'. S-C5C-8 = A: 'Yine de Gönder' gönderim anındaki güncel tutarla. S-C5C-10 = A: iletideki güncel bakiye carinin bütün bakiyesi.
- KİME KAÇ KEZ: (1) kesin ALMADIYSA sayılmaz; (2) ALMIŞ OLABİLİRSE elenir, tek yol işteki onaylı Yine de Gönder; (3) ALDIYSA aynı dönemde elenir, şüphede AYNI dönem; (4) ÇIKMAZ yok; (5) taşınan / geri yüklenen veride aynı kurallar.
- OH-3 = A: kullanıcının kendi WhatsApp'ından giden metinde tedarikçiye 'Vadesi geçen' satırı yazılmaz; icradaki / söz vermiş müşteriye yazılır.
- Veri tabanı sürüm numarası (68) değişmez.

## Baş mimar yorumları (değerlendir — ders 40)
(1) Aynı tutar (1.500) iki dosyada da doğruyken elle iletideki 'N kalem' sayısı devirsizde 2, devirlide 3 olabilir → BİLİNEN SINIR. (2) Onaysız 'Yine de Gönder' yanıtındaki ek neden alanı kabul. (3) Vadesi belge günüyle aynı yazılmış kalem de bilgi satırında 'vadesi yazılmamış' sayılır. (4) Tedarikçide pencere 'Şu an gönderilemez: Tedarikçi' der, düğme basılabilir, sunucu reddeder. (5) 'Bu seçimde N cari yeni' elle eklenenleri de sayar.

## Ne ara
(a) KİME: tohumlu rastgele cariler (tür, durum, telefon, fatura / elle borç / açılış / kart / kapatılmış kart / çek, tahsilat, şüpheli tam ve kısmi, söz bugün / dün / ileride, ileti almak istemiyor işareti) — kendi kuralını ilke metninden yaz, önizlemenin kararı ve nedeniyle karşılaştır; giden iletideki tutar ve vade = cari kartının Gecikmiş Borç'u ve en eski gecikmiş vadesi. Devirli dosyada da. (b) KAÇ KEZ: önizleme → başlatma → gönderim anı → Sonucu Belirsiz / Başarısız / Atlandı / Meta Bekletti → Yine de Gönder / Yeniden Dene zincirinde, araya ödeme, söz, şüpheli, tür değişikliği, sunucunun kapanıp açılması, gün dönmesi, yedekten geri yükleme girince: aynı dönemde ikinci ileti ya da hiç gidemeyen kişi (çıkmaz). (c) YARIŞ: iki kullanıcı aynı kişiyi aynı anda ekler / gönderir; 'Yine de Gönder'e iki kez basılır; iş hazırlanırken yeni etiket gelir. (d) Elle eklenme izinin sızdığı yer: Meta'ya giden değişkenler, Gönderimler ekranı, PDF / Excel, dışa aktarma, kişisel veri silme, bir yıl dolumu, devir arşivi. (e) 2.5.3'ün bekleyen / belirsiz / başarısız işleri güncellemeden sonra. (f) Bozuk istek: bilinmeyen cari, yinelenen, başka şirketin carisi, yanlış tür, çok uzun liste, yetkisiz kullanıcı → düzgün ret (500 değil). (g) EKRAN: kutu klavyeyle ve telefonda, sayılar ve cümleler kutu işaretlenince doğru mu; hepsi elenince ne yazıyor; ekran görüntüsüne BAK. (h) Ekstre gönderimi bayt bayt eskisi gibi mi. (i) 5.000 carili seçimde önizleme belirgin (saniye düzeyinde) uzadı mı.
ANA OTURUM KOŞUYOR (yeniden koşma): farktaki testler, eski kod kırmızısı ve mutantlar; komşu testler; tam `npm test`; büyük veride hız.

{ortak("oh").replace("en geç 45 dakikada", "en geç 60 dakikada")}""")

KOPYA_NOTU = "`git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s " + ANA + "/node_modules node_modules` (`npm ci` YOK)"
YARDIMCI = "Eski sürümle devredilmiş dosya: `test/guvenilirlik/surumler.mjs` `bootVersion(\"v2.5.2\" / \"v2.5.3\")` (ilk açılışları aynı anda başlatma: aynı klasöre açılıyorlar). Adım yardımcıları: `test/fixtures/para-254-ortak.mjs` (cari, fatura, iade, tahsilat, kart, mahsup, şüpheli, kilit, Mutabakat), `test/fixtures/devir-d4b2-ortak.mjs` (`takas`: devrin uygulanması), `test/fixtures/d4c2-yenile-ortak.mjs` (Devri Yenile). Bu görev metni kendi ağacında yok, ana depodan okunur."

yaz("ikikart", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `ikikart` paketi: iki (ya da daha çok) taksit kartı olan müşteride yıl sonu devrinden sonra hangi kartın ne kadar borcu kaldığı. İşin bu farkı GERÇEK programda çürütmek.

## Kapsam
Depo {ANA}; kendi ağacın `t254-ikikart`: `git reset --hard t254-ikikart`, {KOPYA_NOTU}. FARK: `git diff t254-birlesik4..t254-ikikart -- server client test` — program 7 dosya: `server/lib/` account-lines.mjs, accounts.mjs, obligation-queue.mjs (yalnız `withDevir`) · `server/lib/devir/` apply.mjs, plan.mjs, plan-reader.mjs · `server/routes/plans.mjs`. ESKİ KOD: `t254-birlesik4` ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-ikikart/eski t254-birlesik4`). {YARDIMCI} Kendi klasörün `/root/destek-ortam/dk-ikikart`. Tek koşu en çok 5 dakika; uzun iş parçalara bölünür.

## Kararlar (AYNEN)
- S-KD3-3 = a: devirli = devirsiz ("devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR"). Yeni para kuralı YOK; paket yalnız devrin kaybettiği bilgiyi taşır.
- S-K4B2-4 = A, S-KS35-6 = A: yıl sonunda alışla satışın netleşmesi KARARLI tasarımdır, değişmez (alışı ve satışı olan müşterideki o fark bulgu değildir).
- İş emri: `{DEVAM}/ikikart-girdi.md` bölüm 1–6 ve 9.

## Farkın iddiaları (değerlendir — ders 40)
(1) Devir, carili her kartın K'de borç sırasında kalan payını (şüpheliye alınmış kısım hariç) yazar; yeni yılda net bakiye önce kart başına en çok bu pay kadar, artarsa eski sırayla dağılır. (2) Bakiye, Kasa, Ana Defter, 519, tek kartlı müşteri ve devredilmemiş dosyanın HİÇBİR sayısı değişmez. (3) 2.5.2 / 2.5.3 ile devredilmiş dosya yeni kodda o sürümün gösterdiğiyle bayt bayt aynıdır; Devri Yenile koşulunca doğruya döner. (4) Carisiz kartın alanı eski anlamında kalır (Ana Defter'in 127 açılışı).

## Ne ara
(a) RASTGELE KARŞILAŞTIRMA (kendi tohumun, en az 300 müşteri): 1–4 kart (faturalı, elle, Mevcut Borcu Taksitlendir, peşinatlı, 'Borçta Kalsın' ile kapanmış, taksitlere bölünmemiş kalanı olan, vade günleri çakışan), 0–2 açık fatura; ödeme kartlardan önce / arada / sonra, karttan / bağsız / faturaya bağlı / çek; iade K'den önce ve sonra; şüpheli; kilitli ve kilitsiz devir. Devirli ↔ devredilmemiş ikiz, dört günde: bakiye, Gecikmiş, kart kart kalan ve taksit taksit durum, Açık Faturalar, Alacak Yaşlandırma, Taksitler listesi, Geciken Taksitler, Nakit Akış, Takvim, mobil özet, Ödeme Hatırlatma'nın gecikmişi. ESKİDE EŞİT OLUP YENİDE FARKLI olan tek müşteri bile gerilemedir. (b) Alanı okuyan BÜTÜN yollar aynı sayıyı mı söylüyor: cari kartı ↔ liste ↔ rapor ↔ mobil ↔ PDF / Excel; süzgeçli ve süzgeçsiz. (c) Devirden sonra: karta yeni taksit, yeniden dağıtma, kartı kapatma, tahsilat silme / düzeltme, kart adı / notu değişikliği, Devri Yenile (düzeltmeli ve düzeltmesiz, üst üste), Devri Geri Al ve yeniden devir, ikinci yıl devri (2027 → 2028), yedek al / geri yükle, Excel'den yüklenmiş kart. (d) Eski sürümün devrinden gelen dosya: açılış, kayıt girme, yenileme. (e) Payın toplamı net bakiyeyi aşarsa / tutmazsa (alacaklı müşteri, tedarikçiye dönmüş cari, iki şirket) ne olur. (f) Kuruşlu tutarlar.
ANA OTURUM KOŞUYOR (yeniden koşma): farktaki testler, eski kod kırmızısı; komşu testler; tam `npm test`; kâhin karşılaştırması; büyük veride hız.

{ortak("ikikart")}""")

yaz("yenile", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `yenile` paketi: Devri Yenile'de (geçen yılı düzeltme oturumu) Bitir'in gereksiz durduğu yerler, durduğu yerde yazdığı cümleler ve Dönem Kilidi'nin geri konması. İşin bu farkı GERÇEK programda çürütmek.

## Kapsam
Depo {ANA}; kendi ağacın `t254-yenile`: `git reset --hard t254-yenile`, {KOPYA_NOTU}. FARK: `git diff t254-birlesik4..t254-yenile -- server client test` — program 7 dosya: `server/lib/devir/` renew.mjs, devir-worker.mjs, iletiler.mjs · `server/routes/` devir.mjs, ledger.mjs · `server/app.mjs` · `client/assets/hof-devir.js`. ESKİ KOD: `t254-birlesik4` ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-yenile/eski t254-birlesik4`). {YARDIMCI} Kendi klasörün `/root/destek-ortam/dk-yenile`. Tek koşu en çok 5 dakika; uzun iş parçalara bölünür.

## Kararlar (AYNEN)
- S-254-D2-1 = A: devirden sonra Ocak'ta 'Hangi Taksite' ile tahsilat alınmış, sonra oturumda o taksiti BİTİREN iade giriliyor → Bitir DURUR, doğru nedeni yazar; iade yeni yıldan girilir (BİLİNEN SINIR).
- S-254-D2-2 = A: oturumda girilen Aralık POS'unun valörü Ocak'taysa Bitir DURUR, doğru nedeni yazar (BİLİNEN SINIR).
- S-YEN-1 = A: Devri Yenile, kullanıcının devirden sonra değiştirdiğini korur. S-KD3-3 = a: devirli dosya = devirsiz dosya.
- DEVİR NEDEN DURDU (kullanıcı 27.11.2026, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program" — her neden: ne oldu (kart / cari / tutar / tarih), neden duruyor, ne yapmalı, nereye gidilecek; iç kod ve İngilizce ileti yok; birden çok neden birlikte.
- İş emri: `{DEVAM}/yenile-girdi.md` bölüm 1–5 ve 9.

## Farkın iddiaları (değerlendir — ders 40)
(1) Taksitli faturaya oturumda iade / iptal girilince Bitir geçer; sonuç, aynı düzeltme devirden ÖNCE yapılmış dosyanın kendi devriyle aynıdır. (2) Oturumda kalkan taksit yeni yılda da kalkar; yeni yılda değişmişse ya da ona tahsilat bağlıysa Bitir durur ve kaydın adını yazar; geri alınca Bitir geçer. (3) Oturumda girilip silinen Ocak kaydı artık durdurmaz, izi yeni yıla da arşive de girmez; gerçekten Ocak tarihli kayıt durdurmaya devam eder. (4) Bitir, oturumda geriye alınmış Dönem Kilidi'ni 'elle geri koyup Bitir' ile aynı sayılarla geri koyar; geride değilse hiçbir şey yazmaz; konamazsa Bitir başlamaz. (5) Kilit isteği Bitir'le yarışınca 409 + Türkçe cümle; program kapanınca oturum dosyası serbest kalır.

## Ne ara
(a) SESSİZ YANLIŞ — en önemlisi: Bitir'in artık GEÇTİĞİ ama yeni yılda yanlış sayı bıraktığı veri. Rastgele düzeltme oturumları (kendi tohumun, en az 80 oturum × birkaç işlem: iade, fatura düzenleme / iptal, kart adı / notu, taksit vadesi, yeniden dağıtma, tahsilat sil / düzelt, gider gir + sil, çek, POS, banka, şüpheli, yeni cari / ürün); yeni yılda önceden yapılmış değişikliklerle (vade değiştirme, yeniden dağıtma, bağlı tahsilat, kart kapatma, not). Kâhin: aynı düzeltme devirden önce yapılmış ikiz + yeni yılın kendi değişiklikleri. Her Bitir'den sonra Mutabakat Testi, kart toplamı = taksitlerin toplamı, Mizan, Kasa, Açık Faturalar. (b) KAYIP DEĞİŞİKLİK: yeni yılda kullanıcının yaptığı bir değişiklik Bitir'den sonra sessizce geri mi alındı (S-YEN-1); damgası dışında farkı olan satır 'aynı' sayılıyor mu (kart notu, hatırlatma günü, etiket, renk gibi küçük alanlar dahil). (c) DURMASI GEREKİP durmayan: ters kayıtlı fiş, iptal edilen fatura, tabanda olan kaydın tarihini Ocak'a alıp silme, iki kaydı birlikte. (d) ÇIKIŞ YOLU: iletinin 'geri alın' dediği her durakta geri alınca Bitir geçiyor mu; geçmiyorsa ileti Vazgeç yolunu söylüyor mu; duraktan sonra oturum hâlâ düzenlenebilir ve Dönem Kilidi yeniden değiştirilebilir mi. (e) KİLİT: geriye alınmış, ileriye alınmış, kaldırılmış kilit; kilit geri konurken süren dondurma; iki pencere aynı anda; Bitir başarısız olursa kilit hangi günde kalır; iki şirket; programı kapatıp açma. (f) CÜMLELER: her durma iletisini OKU — kart / cari adı, gün, tutar doğru mu, çoğul / tekil, birden çok neden sırası, Devir Raporu'ndaki aynı metin; çok uzun kart adı. (g) Üst üste üç yenileme ve 2.5.3'ün devrettiği dosyada yenileme.
ANA OTURUM KOŞUYOR (yeniden koşma): farktaki testler, eski kod kırmızısı; komşu testler; tam `npm test`; kâhin karşılaştırması; büyük veride hız.

{ortak("yenile")}""")
