# Soruların son hâli: taban.json (35 soru) + bağımsız gözün düzeltmeleri + son deneme turu. Çalıştırma: python3 -I son.py > sorular.json
import json, sys
d = json.load(open('taban.json', encoding='utf8'))
S = {q['no'].split('-')[-1]: q for g in d['gruplar'] for q in g['sorular']}
G = {g['ad']: g for g in d['gruplar']}
def orn(no, a, b):
    q = S[str(no)]; assert a in q['ornek'], (no, a); q['ornek'] = q['ornek'].replace(a, b, 1)
def sik(no, k, t, oneri=None):
    for x in S[str(no)]['siklar']:
        if x['k'] == k:
            x['t'] = t
            if oneri is not None: x['oneri'] = oneri
            return
    raise SystemExit(f'şık yok {no} {k}')
def day(no, t): S[str(no)]['kayit'] = t
def ekday(no, t): S[str(no)]['kayit'] = (S[str(no)].get('kayit') or '').rstrip('. ') + ('. ' if S[str(no)].get('kayit') else '') + t
def yeni(grup, no, kod, baslik, ornek, siklar, oneri='A', tablo=None, kayit='', sonra=None):
    q = dict(kod=kod, baslik=baslik, ornek=ornek, tablo=tablo, kayit=kayit, no=f'S-258-{no}', siklar=[dict(k=k, t=t, oneri=(k == oneri)) for k, t in siklar])
    L = G[grup]['sorular']; i = next((i for i, x in enumerate(L) if x['no'] == f'S-258-{sonra}'), len(L) - 1) + 1
    L.insert(i, q); S[str(no)] = q
def cikar(no):
    for g in d['gruplar']: g['sorular'] = [x for x in g['sorular'] if x['no'] != f'S-258-{no}']

# --- 6 adım
S['6']['ornek'] = "Teklif'i ve Silineni Kurtarma'yı 2.5.8'de istemiştiniz. Yalnız sıra değişiyor: ofisler ilk yıl sonu devrini Ocak'ta yapacak ve devirden sonra bazı ekranlar yanlış sayı gösteriyor (aşağıda, \"Yıl sonu devrinden sonra yanlış görünenler\"). Teklif en büyük iş; hepsi birlikte çıkarsa bu düzeltmeler onu bekler."
sik(6, 'B', "Hepsi tek sürümde çıksın. Devir düzeltmeleri Teklif bitene kadar bekler; Teklif verilerin düzenini değiştirdiği için de, devrini o güncellemeyle aynı anda yapan ofisin devri baştan yapması gerekir.")
day(6, "kapsam kararı 29.12.2026 (\"2.5.8 de teklif >sipariş işini yapalım\") ve S-257-5 = A (kurtarma 2.5.8): içerik aynı, yayın sırası değişir. Göç kuralı ET-56; PLAN bölüm 4")

# --- 7 indirim (faturalı kart cümlesi son turun K2 sonucuna göre)
sik(7, 'A', "Kartta İndirim düğmesi olsun. Toplam 12.000 kalır, yanında 1.200 indirim ayrı yazar; Kalan ve müşterinin borcu 8.800 olur. İndirimi ister beş taksite bölersiniz, ister son taksitten düşersiniz; tahsilat penceresi de indirimli taksiti (1.760) önerir. Silinince kart eski hâline döner.")
ekday(7, "S118 = B AYNEN: \"formda ÖNERİLEN tutar kartın KENDİ kalanından gelir\" (docs/2.5.0-IS-LISTESI.md:846); indirimli kartta 2.000 yerine 1.760 önerilir")

# --- 8 kayıt tarihi
sik(8, 'A', "Yeni borç bugünün tarihiyle yazılsın; kutunun ve Taksit Kartları raporundaki sütunun adı Borç Tarihi olsun ki o şikâyet geri gelmesin. Var olan borcu taksite bölen kartta müşterinin kayıt tarihi bugünkü gibi kalsın.")

# --- 9 mahsup
orn(9, "Müşteriye 900 TL'lik mal satıp üç taksit yaptınız: Aralık, Ocak, Şubat.", "Müşteriye 900 TL'lik mal sattınız, borcunu sonradan üç taksite böldünüz: Aralık, Ocak, Şubat.")

# --- 10 karttan alınan para
sik(10, 'A', "Para alındığı kartta kalsın: ikinci kartta 100, birinci kartta 600 kalır; 20 Ocak'ta gecikmiş 300 görünür (bugün 100). Kartın tamamı taksitliyken program zaten böyle yapıyor.")
sik(10, 'B', "Toplam doğru olsun ama para sırayla dağılsın: ikinci kartta 300, birinci kartta 400; gecikmiş 100 kalır.")

# --- 11 aynı gün şüpheli
sik(11, 'A', "Şüpheli 400, gecikmiş 0 olsun. Şüpheliye aldıktan sonra gelen ödeme bugünkü gibi şüpheliden düşsün. Aynı gün taksit kartından ya da çekle alınan parada bugünkü sonuç sürer.")
day(11, "ET-19, para kuralı; aynı gün sırasının komşu hâlleri 2.5.0'da soruldu (S263 = C, S264 = A, S270 = A; docs/2.5.0-IS-LISTESI.md:620-627), bu hâl (önce ödeme, sonra şüpheliye alma) onların dışında. isler/rapor-ek/plan.md")

# --- 13 devir: ET-55 ayrı soru oldu (S-258-41); güncelleme satırı yukarı alındı
T = S['13']['tablo']; bas, satir = T[0], T[1:]
satir = [r for r in satir if 'faturaya bağlı çeki' not in r[0]]
gunc = [r for r in satir if r[0].startswith('Devir ile güncelleme')]; satir = [r for r in satir if r not in gunc]
S['13']['tablo'] = [bas] + satir[:5] + gunc + satir[5:]
sik(13, 'A', "Hepsi düzelsin.")
sik(13, 'B', "Yalnız ilk yedisi düzelsin.")
S['13']['ornek'] = "Hepsini denedim. Müşterinin borcu hepsinde doğru; yanlış olan aşağıdaki ekranlar. Daha önce devredilmiş dosyaların çoğu güncellemeyle kendiliğinden düzelir; birkaçı için bir kez Devri Yenile gerekir."
yeni("Topluca Düzeltilecekler", 41, 'ET-55', "Davalık müşterinin çeki yüzünden duran devir",
     "Davalık müşterinin faturasına bağlı bir çeki var; çekin tutarını Ocak'ta düzelttiniz, sonra yılı devrediyorsunuz. Program \"devir denetimi tutmadı\" deyip duruyor, ne yapacağınızı yazmıyor. Çok seyrek, ama o ofis yılı devredemiyor. Çeki \"Otomatik\" yapınca devir geçiyor; o zaman da müşterinin şüpheli alacağı 300 yerine 50, gecikmiş borcu 117 yerine 367 görünüyor.",
     [('A', "Devir bu durumda da doğru hesaplayıp tamamlansın: şüpheli 300 kalsın."),
      ('B', "Devir dursun ama nedenini ve çeki nasıl düzelteceğinizi yazsın; sayılar yukarıdaki gibi değişir."),
      ('C', "Uç durum, böyle kalsın.")], oneri='B', sonra=13,
     kayit="ET-55; isler/devir-kart/plan.md (e55d-bugun.txt: 1.150 / 116,66 / 300 · e55d-care.txt: 1.150 / 366,66 / 50). İncelemenin önerisi A'ydı (yama denendi, beş çekirdek dosya); baş mimar B'yi öneriyor: Ocak'tan önce çekirdeğe en az dokunan yol. A seçilirse Adım 2'de")

# --- 14 günlük
S['14']['ornek'] = "Bunlar devirle ilgisiz. Borç yine doğru; yanlış olan kart, gecikmiş tutar ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor."
S['14']['tablo'][1] = ["İki taksit kartı olan müşteriden 800 TL'lik mal geri geldi, 400 borcu kaldı", "Kartta Kalan 200, gecikmiş 100", "Kalan 400, gecikmiş 300"]

# --- 15 uyarı: kart borcu satırı sorusuz bilgi oldu
for r in S['15']['tablo']:
    if r[0].startswith('Şirket kartının borcu 40'): r[1] = "Ödeme formunda uyarı yazar; durdurmaz (kart harcamalarını programa girmeyen ofisi her ay sorguya çekmesin)"
ekday(15, "ET-K4'te inceleme soru penceresi önermişti; harcamayı girmeyen ofiste her ay çıkacağı için uyarı yazısına çevrildi")

# --- 23 WhatsApp kaydı
sik(23, 'A', "Program açılsın, yalnız WhatsApp gönderimi kapalı dursun ve nedeni yazsın. Yönetici tek düğmeyle yeniden açsın; kimseye ikinci kez ileti gitmez (tek istisna: aynı gün şirket eski bir yedekten de geri yüklendiyse program bunu bilemez, uyarır).")

# --- 24 Meta
S['24']['baslik'] = "Meta'ya günde 2.000 soru"
S['24']['ornek'] = "Bir ofisin Meta'ya günde yaklaşık 2.000 soru gönderdiği bildirilmişti. Programı bir gün boyunca izledim: olağan kullanımda günde 24-35 soru gidiyor, yani o sayının nedeni bu değil ve henüz bulunamadı. Yalnız tek durumda çok soruyor: günlük sınır dolmuşken Meta da arızalıysa, ertesi güne kalan ileti yüzünden dakikada iki kez (22 saatte 2.294). İleti kaybolmuyor.\nNedeni bulabilmem için iki bilgi gerekiyor; en alttaki kutuya yazabilirsiniz: WhatsApp › Gönderimler'de \"Sürüyor\" yazan eski bir iş var mı? Meta panelindeki kullanım dökümünde sayı hangi adresin yanında yazıyor?"
sik(24, 'A', "Meta \"hayır\" dedikçe program daha seyrek sorsun, en çok 10 dakikada bir. Asıl neden, bilgiler gelince ayrıca aranır.")
day(24, "20. iş; isler/whatsapp/plan.md (\"BİLDİRİMDEKİ SAYI AÇIKLANIYOR MU? HAYIR.\"; 2.294 = 1.311 şablon + 961 numara sınırı + 22)")

# --- 27 değersiz fatura iadesi
sik(27, 'A', "Başka borç varken de dursun ve yolu yazsın: Değersiz satırını silin, iadeyi girin, kalanı yeniden yazın. Bedeli: faturanın küçük bir kısmı Değersiz yazılmışken de iade, iptal ve tutar düşürme bu üç adımı ister.")

# --- 35 gider
orn(35, "Ortağınız ofise 10.000 TL verdi", "24 Aralık'ta \"aldığım para, Gider Ödemesi yazınca borç olarak kalsın\" kararını vermiştiniz; bu, kutular ters sırada işaretlenince bozuluyor. Ortağınız ofise 10.000 TL verdi")
ekday(35, "S-255-37 = A (2.5.5-IS-LISTESI.md:385, kullanıcı AYNEN \"Önerini uygula\"): alınmış, geri verilmemiş para Gider Ödemesi'nde açık borç sayılmaz")

# --- 39 hız
S['39']['ornek'] = "25 Aralık'ta \"ön bellekten çağırmayı da ekleyelim\" demiştiniz; 29 Aralık'ta çok kişili ofisin hız işini çıkarmıştınız, bu onun küçük bir parçası. 100 bin satırlık dosyada ölçtüm: Defter Mutabakatı her açılışta 12-15 saniye, Hesap Planı Mizanı ile Alacak Yaşlandırma 3 saniye bekletiyor. Öbür raporlar 2,3 saniye ve altında; Bilanço ile Gelir Tablosu'nun ikinci açılışı zaten anında."
day(39, "ET-53 = 2.5.6 listesi A40; 29.12'de çıkan 14. işin (a) maddesiyle akraba. Ölçüm: ana/rapor-olc.txt (31.12, 108.553 cari satırı, 66 rapor ikişer kez; Cari Ekstre cari seçmeden açılmadığı için ölçülmedi)")

# --- 42 sormadan yapılacaklar
yeni("Topluca Düzeltilecekler", 42, 'yapilir', "Notlardan çıkan altı küçük düzeltme",
     "Bunları önceki sürümün notlarından listeye almıştım; başlamadan görün istedim. Altısını da denedim, düzeltmesi belli.",
     [('A', "Altısı da düzelsin."), ('B', "Yalnız ilk dördü düzelsin."), ('C', "Böyle kalsın.")], sonra=14,
     tablo=[["Ne zaman", "Bugün", "Düzelince"],
            ["Yanlış girilen 200 TL borcu sildiniz; o müşteriye kartı açtığınız gün 200 indirim de yazmıştınız", "Borç 800, taksit kartı 1.000", "Kart da 800"],
            ["200'den çok fatura seçip toplu sildiniz (205)", "200'ü silinir, kalan 5'i söylemez", "205'i de silinir"],
            ["Bankadan ileri tarihli 100 TL masraf planladınız (BSMV hariç)", "Vade Takip 100 gösterir, bankadan 105 çıkar", "105 gösterir"],
            ["Bu yılın alışını iptal ettiniz, sonra Devri Yenile'de geçen yılın alışını da iptal ettiniz", "Ürünün Alış Fiyatı 180 kalır", "100 (duran son alış)"],
            ["Geçen yıl müşteriye 100 TL geri vermiştiniz; devirden sonra ondan 50 TL'lik mal geri geldi", "Eski fatura 400, yeni fatura 550", "Devredilmemiş dosyadaki gibi 350 ve 600 (toplam aynı)"],
            ["İkinci yıl devrinden sonra Alacak Yaşlandırma", "En eski gün 407 yazar", "381"]],
     kayit="13. işin YAPILIR maddeleri, sırayla: 2-p3.184 (= ET-13), 1-k1.92 (= ET-49), 6-p5.5 (= ET-36), 3-p2.8, 4-p1.7, 4-p1.11. Beşinci satırda iadenin parası önceden verilmiş sayılır (KS8.1). isler/sinirlar/plan.md")

# --- 43 Operatör Merkezi (site deposu; programın sürümüne bağlı değil)
yeni("Acele Olmayanlar", 43, 'operator', "Operatör Merkezi'nin küçükleri",
     "Lisansları yönettiğiniz ekranda beş küçük konu var. Örnek: kayıt kaydedilirken hemen yazdığınız ikinci not kaybolabiliyor; telefonda Ayarlar ekranı taşıyor. Müşterileriniz bunları görmüyor.",
     [('A', "2.5.8 bitince ayrı küçük işle düzelsin; canlıya almadan önce onayınızı isterim."),
      ('B', "Hemen düzelsin."),
      ('C', "Böyle kalsın.")], sonra=38,
     kayit="EKSIK-TARAMASI bölüm 7 (T1-39, T1-40 ve ayrı nottaki iki satır); site deposu, programın sürümüne bağlı değil")

# --- SON DENEME TURU (31.12.2026 07.03-): bugün koşulup çıkan yanlış sayılar
T13 = S['13']['tablo']
T13[:] = [r for r in T13 if not r[0].startswith('Geçen yılın alışı Ocak')]
T13.insert(1, ["Devri Yenile açıkken geçen yılın satışından iade girdiniz; fatura aramada iki kez çıkıyor, ikincisini seçtiniz", "İade eski bir faturadan düşüyor; iptal ettiğiniz faturaya bile yazılıyor (borç 0 iken −800)", "Fatura bir kez çıkar, iade kendi faturasından düşer"])
ekday(13, "ilk satır ET-58 (V1, 31.12'de ana oturum da koştu: ana/v1c.mjs)")
T14 = S['14']['tablo']
T14[1:1] = [["Faturalı taksitte 1.200 TL indirim yaptınız, müşteri kalanını da ödedi", "Borç 0; Fatura listesi yine \"Vadesi Geçti, 1.200 açık\" diyor", "\"Ödendi\" der"],
            ["12.000 TL'lik faturanın son taksitlerini silip ya da küçültüp müşteriden 7.000 TL aldınız", "Borç 5.000, kartta Kalan 4.000", "Kartta da 5.000"],
            ["Haziran'ı kilitlediniz. Hem alıp hem sattığınız firmayla Temmuz'da Mahsup Et yaptınız, 1.200 TL borç kaldı", "Vade Takip'te bu borç yok", "Vade Takip'te 1.200"]]
S['14']['ornek'] = "Bunlar devirle ilgisiz. Müşterinin borcu yine doğru; yanlış olan fatura listesi, kart, Vade Takip, gecikmiş tutar ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor."
sik(14, 'A', "Sekizi de düzelsin.")
sik(14, 'B', "Yalnız ilk altısı düzelsin; iki rapor kalsın.")
day(14, "sırayla ET-59, ET-60, ET-57 (kilitli ayda iki yönde de; ana/uc/vade.mjs), 1-İ, ET-14, ET-28, ET-10, ET-44. Ana oturum ilk üçünü de koştu: ana/kk/k2.txt, k1.txt, ana/uc. isler/son-kart, son-uclar, kart-sayi, kart-ek, rapor-ek")

day(13, "sırayla ET-58 (ana oturum da koştu: ana/v1c.mjs), ET-02, ET-03, ET-01, ET-05, ET-06, ET-56, ET-47 (a, b), ET-07. ET-55 ayrı soru (S-258-41); ET-57 S-258-14'e taşındı; ET-04 çıktı (S11 = A kararına uygun). isler/devir-toplam, devir-kart, kart-ek, son-devir")

# --- 48 yanlış kişi (S4, S1a)
yeni("Topluca Düzeltilecekler", 48, 'yanlis-kisi', "Yanlış kişiyi gösteren iki durum",
     "İkisini de ekranda denedim. Para doğru; açılan kayıt ya da belgedeki ad yanlış.",
     [('A', "İkisi de düzelsin. O kişi tabloda bulunamazsa program \"bu numara şimdi Can Ak'ta, açılsın mı?\" diye sorsun."),
      ('B', "Düğme düzelsin; belgenin adı için program her seferinde sorsun."),
      ('C', "Böyle kalsın.")], sonra=14,
     tablo=[["Ne zaman", "Bugün", "Düzelince"],
            ["Tablonuzun iki sekmesinde de 2026/40 var: birinde Lale Uz, öbüründe Can Ak. Can Ak'ın cari kartında Kayda Git'e bastınız", "Lale Uz'un kaydı açılıyor; oradan WhatsApp'a basarsanız ileti yanlış kişiye gider", "Can Ak'ın kaydı açılır"],
            ["Vergi no'su olmayan müşterinin yanlış yazılmış adını kartta düzelttiniz, faturasını da Düzenle ile yeniden kaydettiniz", "Faturada ve e-Arşiv'de hâlâ eski ad", "Kartın adı ve adresi (vergi no'su olan müşteride bugün de böyle)"]],
     kayit="ET-62 (T4-26) ve ET-61 (T1-24, T1-25); ana oturum ikisini de koştu: ana/uc/ekran-ana.txt, s1-ana.txt. BM-254-ALICI ve S-255-13 = A ile aynı yön; S-256-8 = A görevi ayırmıştı, not / telefon / haciz S-258-21'de. isler/son-ad-stok/plan.md S1, S4")

# --- 49 Aralık'ta kapatılan kart
yeni("Taksit, Borç ve Alacak", 49, 'kapali-kart', "Aralık'ta kapattığınız taksit kartını Ocak'ta açmak",
     "Müşteri Aralık'ta ödeyemedi, kartını kapattınız; 8.000 TL borcu duruyor. Yılı devrettiniz, Ocak'ta \"dört taksite bölelim\" dedi. Bugün program kartı açtırmıyor, geçen yılı yeniden açmanızı istiyor. Yeni kartı \"Yeni Borç\" diye açarsanız uyarmadan kabul ediyor ve borç 16.000 oluyor.",
     [('A', "Kart yeni yılda da Yeniden Aç ile açılsın, kalanı taksite bölünsün. Geçen yılın sayıları değişmez."),
      ('B', "Kart kapalı kalsın; kalan borç yeni bir karta alınabilsin. Daha büyük iş."),
      ('C', "Böyle kalsın; Devri Yenile ile yapılır.")], sonra=12,
     kayit="ET-46 (T2-27, T3-8); bugünkü kural baş mimarındı (BM-255-KAPALI-KART, 2.5.5-IS-LISTESI.md:331), sizin kararınız bulunamadı. Ana oturum da koştu: ana/uc/k3-ana.txt. isler/son-kart/plan.md K3")

# --- 42: ülke satırı
S['42']['tablo'].append(["Ülkesi boş müşterinin kartını açıp hiçbir şey değiştirmeden kaydettiniz", "Ülke Türkiye oluyor", "Boş kalır; yeni caride Türkiye hazır gelir"])
S['42']['baslik'] = "Notlardan çıkan yedi küçük düzeltme"
S['42']['ornek'] = "Bunları önceki sürümün notlarından listeye almıştım; başlamadan görün istedim. Hepsini denedim, düzeltmesi belli."
sik(42, 'A', "Yedisi de düzelsin.")
ekday(42, "son satır T1-23 (DOKUNMADAN KAYDET kuralı, 23.12.2026); ana oturum da koştu: ana/uc/ekran-ana.txt")

# --- 15: KDV mahsubu satırı genişledi
for r in S['15']['tablo']:
    if r[0].startswith("Mart'ın KDV mahsubunu"):
        r[0] = "Mart'ın KDV mahsubunu yaptınız, sonra Mart'a fatura girdiniz ya da birini iptal ettiniz. Mahsup eski tutarla kalıyor; Nisan'ı mahsup ederken de program söylemiyor."
        r[1] = "Faturayı kaydederken ve Nisan'ı mahsup ederken uyarı; durdurmaz"
ekday(15, "ikinci satırın Nisan kısmı son denemede çıktı (isler/son-uclar/plan.md U3; S-M1-3 = C notu KDV Özeti'nde var, mahsup penceresinde yok)")

# --- 23: e-Belge sayacı da aynı soruda
S['23']['baslik'] = "Bozulan kayıt yüzünden program açılmıyor"
S['23']['ornek'] = "Elektrik kesildi, WhatsApp'ın ya da e-Fatura'nın gönderim kaydı bozuldu. Ertesi sabah program hiç açılmıyor; cariye, kasaya da giremiyorsunuz. Çok seyrek, ama olursa iş durur."
sik(23, 'A', "Program açılsın. WhatsApp kaydı bozulduysa yalnız gönderim kapalı dursun, nedeni yazsın; yönetici tek düğmeyle açsın, kimseye ikinci kez ileti gitmez (tek istisna: aynı gün şirket eski bir yedekten de geri yüklendiyse). e-Fatura sayacı bozulduysa program onu kayıtlarınızdan yeniden kursun.")
day(23, "ET-51 (WhatsApp; isler/rapor-ek/plan.md) ve e-Belge kullanım kaydı (server/app.mjs:280; isler/son-ad-stok/plan.md S7a)")

# --- 26: fiyat düzeltmesi kartla olmuyor; ikiz ilkesi
S['26']['ornek'] = "20 halıyı 100 TL'den, 1 halıyı 150 TL'den aldınız. 150'lik girişi Aralık'ta yanlışlıkla sildiniz, Ocak'ta geri aldınız, yılı devrettiniz. Yeni yıl 21 × 100 = 2.100 TL ile açılıyor; hiç silmeseydiniz 21 × 150 = 3.150 olurdu. İki kararınız burada ayrı yön gösteriyor: \"devir 31 Aralık'taki fiyatı alır\" 2.100 der, \"geri alınan işlem hiç yapılmamış gibi olur\" 3.150 der."
for x in S['26']['siklar']: x['oneri'] = x['k'] == 'A'
sik(26, 'A', "Hiç silinmemiş gibi: 3.150. Yalnız böyle geri alınan üründe değişir; kilitli yıl değişmez.")
sik(26, 'B', "31 Aralık'ta kartta yazan fiyat: 2.100 (bugünkü).")
sik(26, 'C', "Uç durum, böyle kalsın. Düzeltmek için karta önce başka bir fiyat, sonra 150 yazmanız gerekiyor.")
day(26, "13/3-p2.10; S-D4B1-1 = A (2.5.2-IS-LISTESI.md:284) ile İKİZ ilkesi (25.12.2026) yan yana. Düzeltme denendi (12 satır). isler/son-ad-stok/plan.md S6")

# --- 37: son uçlar turundan kalanlar
S['37']['baslik'] = "Seyrek beş durum"
S['37']['ornek'] = "Bunlar ancak birkaç seyrek işlem üst üste gelince oluyor. Müşterinin borcu hepsinde doğru."
S['37']['tablo'] = [["Ne zaman", "Ne görünüyor", "Önerim"],
    ["Karşılıklı alıp sattığınız esnafla iki taraf da ödedi; sonra o size, siz ona mal iade ettiniz", "Ödenmiş iki fatura \"Vadesi Geçti\" görünüyor", "Düzelsin"],
    ["İki taksit kartı olan, kendisinden mal da aldığınız müşteride iki borcu silip geri yüklediniz", "İkinci kart 200 yerine 0, gecikmiş 0 yerine 200", "Düzelsin"],
    ["Taksit kartının borcunu, sonra o karttan düşen iadeyi de sildiniz", "Borç 0; kapalı kartta Kalan 400", "Düzelsin"],
    ["KDV dahil bir faturayı üç ayrı iadeyle geri aldınız", "İadelerin KDV'si toplamda 1 kuruş fazla; her belge kendi içinde doğru", "Kalsın"],
    ["Geçen yıl kartla aldığınız parayı devirden sonra iade ettiniz; banka komisyonu da geri verdi", "Komisyonu program yazmıyor, banka hareketi olarak siz yazıyorsunuz", "Kalsın"]]
for x in S['37']['siklar']: x['oneri'] = x['k'] == 'A'
sik(37, 'A', "İlk üçü düzelsin, son ikisi böyle kalsın.")
sik(37, 'B', "Beşi de düzelsin.")
sik(37, 'C', "Hiçbirine dokunulmasın.")
day(37, "sırayla ET-63 (T4-9; ana/uc/k5b-ana.txt), 2-p3:186, kart-sayi 'bu işlerin dışında', ET-21 (T2-16), ET-23'ün komisyonu. Eski sekiz satırdan dördü çıktı: ikisi eski kararınızın sonucu (kilidi ileri geri almak; geçen ayın faturasının iptali), biri doğru çalışıyor (satış seçmeden iade), KDV mahsubu satırı S-258-15'e geçti; Vade Takip satırı S-258-14'e. isler/son-uclar, son-kart")

# --- 38: görünüm listesinden çıkanlar
S['38']['baslik'] = "Görünüm küçükleri (68 satır)"
S['38']['ornek'] = "Örnek: kayıt kartında tutar 2500000 diye ayraçsız yazıyor. Stoğu zaten eksi olan ürünün faturası her kaydedilişte aynı soruyu soruyor. Hiçbirinde rakam yanlış değil."

# --- TEKLİF ve SİPARİŞ (araştırma raporu + haritalar; plan docs/devir/2.5.8-TEKLIF-PLANI.md)
G['Teklif ve Sipariş'] = dict(ad='Teklif ve Sipariş', sorular=[]); d['gruplar'].insert(1, G['Teklif ve Sipariş'])
yeni("Teklif ve Sipariş", 44, 'kapora-taksit', "Kaporalı taksitli satış",
     "Müşteri 30.000 TL'lik mutfak için 5.000 TL kapora verdi. Teslimde faturayı 5 taksit yapıyorsunuz. Bugünkü programla kart 5 × 6.000 oluyor, kapora ilk taksitten düşüyor: ilk ay 1.000, sonra 6.000'er.",
     [('A', "Kapora önce düşsün, kalan 25.000 taksitlensin: 5 × 5.000."), ('B', "Bugünkü gibi: 5 × 6.000, kapora ilk taksitten düşer."), ('C', "Her faturada program sorsun.")],
     kayit="para kuralı (ders 43). Programda denendi: ana/kapora.mjs (bugün), kapora2.mjs (yalnız 25.000 bölünürse Kalan 25.000 = borç, gecikmiş 0; yeni para kuralı gerekmiyor)")
yeni("Teklif ve Sipariş", 45, 'kapora-eski-borc', "Eski borcu da olan müşterinin kaporası",
     "Müşterinin geçen aydan 3.000 TL borcu var. Yeni siparişi için 5.000 TL kapora verdi, sonra 20.000 TL'lik fatura kestiniz. Bugün para önce eski borcu kapatıyor: eski borç 0, faturada 18.000 kalıyor. Toplam borç her şıkta 18.000.",
     [('A', "Bugünkü gibi: para en eski borçtan başlasın. İsterseniz tahsilatı sonradan o faturaya bağlarsınız."), ('B', "Kapora o siparişin faturasına yazılsın: eski borç 3.000 açık kalır, faturada 15.000 kalır. Daha büyük iş."), ('C', "Kapora alırken program sorsun.")],
     kayit="para kuralı (ders 43). Programda denendi: ana/kapora.mjs (B satırı)")
yeni("Teklif ve Sipariş", 46, 'siparis-stok', "Siparişteki mal stokta nasıl görünsün?",
     "Stokta 10 masa var, 8'i siparişte. Tezgâhta başka birine 5 masa satıyorsunuz.",
     [('A', "Ürünün yanında \"Elde 10 · Siparişte 8 · Kalır 2\" yazsın; satış durmaz."), ('B', "Yazsın, ayrıca 2'den fazlasını satarken program sorsun."), ('C', "Hiçbir şey yazmasın.")],
     kayit="araştırma bölüm 3 / 6; harita-baglar 'Stok ayırma'. B, eksi stok sorusunun üç ayrı yerine dokunur")
yeni("Teklif ve Sipariş", 47, 'teklif-yeri', "Teklifler nerede açılsın?",
     "Sol menüde bugün 14 başlık var; Fatura penceresinde yer var.",
     [('A', "Fatura penceresinin üstünde: Faturalar · Teklifler · Siparişler. + Yeni menüsünde de Teklif olur."), ('B', "Sol menüde ayrı bir Teklif ve Sipariş başlığı."), ('C', "İkisi de.")],
     kayit="harita-ekran 'Sol menü nasıl eklenir' ve tuzak 1 (menü sırası ve sığması testlerle kilitli)")
G['Teklif ve Sipariş']['bilgi'] = dict(baslik="Teklifin geri kalanını böyle yapacağım", aciklama="Başka programların nasıl yaptığına bakarak karar verdim. İstemediğiniz varsa sayfanın sonundaki kutuya yazın.", tablo=[
    ["Konu", "Nasıl olacak"],
    ["Alıcı", "Kayıtlı cariyi seçersiniz ya da firma bilgisini elle yazarsınız. Elle yazılana cari ancak kabulde açılır; önce aynı kişi kayıtlı mı diye bakılır"],
    ["Çıktı", "PDF, Excel, Yazdır, WhatsApp, E-Posta. Başlıkta logonuz ve tabela adınız, altında telefon ve adresiniz"],
    ["Müşteri imza yeri", "Basılmaz: imzalanan teklif sözleşme sayılıp damga vergisi doğurabilir"],
    ["Geçerlilik", "15 gün hazır gelir, değiştirirsiniz. Süresi dolanı kabul ederken program sorar"],
    ["Müşteri azını isterse", "Kabul ederken miktarı düşürürsünüz; teklif olduğu gibi kalır"],
    ["Parça parça teslim", "Fatura siparişin kalanıyla dolu açılır. Gitmeyeni düşürürsünüz, siparişte bekler"],
    ["Fazla teslim", "Program sorar; onaylarsanız geçer"],
    ["Fatura iptal edilir ya da silinirse", "O kadarı siparişte yeniden açılır. Müşteri malı iade ederse açılmaz"],
    ["Kalan gitmeyecekse", "Kalanı Kapat; yanlış bastıysanız Yeniden Aç"],
    ["Dövizli teklif", "Faturada o günün kurunu siz yazarsınız; siparişteki kur yanında görünür"],
    ["Yıl sonu", "Teklif ve siparişler aynı numarayla yeni yılda da durur"],
    ["Kim görür", "İki yeni yetki: Teklifleri Görme ve Teklif Yönetimi. Fatura yetkisi olanlar kendiliğinden alır"],
    ["Bu sürümde yok", "Satın alma siparişi, birden çok siparişi tek faturada toplama, irsaliye (2.6.0)"]])

# --- SON DENEME TURU, ikinci yarı (31.12.2026 07.30): devir ve değersiz alacak
S['13']['ornek'] = "Hepsini denedim. İlk satırda müşterinin borcu da yanlış çıkabiliyor; öbürlerinde borç doğru, ekran yanlış. Daha önce devredilmiş dosyaların çoğu güncellemeyle kendiliğinden düzelir; birkaçı için bir kez Devri Yenile gerekir."
S['13']['tablo'].append(["Ocak'ta girdiğiniz iadeyi sildiniz, sonra Devri Yenile'de o malın Aralık faturasını iptal etmek istediniz", "Program \"önce iadeyi iptal edin\" diyor; dediğini yapınca da Devri Yenile bitmiyor", "Silinen iade sayılmaz, fatura iptal edilir"])
sik(13, 'B', "Yalnız ilk yedisi düzelsin.")
day(13, "sırayla ET-58, ET-02, ET-03, ET-01, ET-05, ET-06, ET-56, ET-47 (a, b), ET-07, ET-27 (T2-19). İlk ve son satırı ana oturum da koştu: ana/v1c.mjs, ana/uc/v1b-ana.txt, v2d-ana.txt. ET-55 ayrı soru (S-258-41); ET-57 S-258-14'e taşındı; ET-04 çıktı (S11 = A kararına uygun). isler/devir-toplam, devir-kart, kart-ek, son-devir")

T14 = S['14']['tablo']
for r in T14:
    if r[0].startswith("Haziran'ı kilitlediniz"):
        r[1] = "Vade Takip'te ve zilde bu borç yok; Alacak Yaşlandırma \"vadesi gelmemiş\" diyor"
        r[2] = "Hepsinde 1.200, mahsup günüyle"
i = next(i for i, r in enumerate(T14) if r[0].startswith('Kasadan 70'))
T14.insert(i, ["Tanesi 100 TL olan halıya yanlışlıkla 1.000 yazıp o alışı iptal ettiniz (2.5.7'den önce)", "Ürün kartında fiyat hâlâ 1.000; 20 halı 20.000 TL görünüyor", "Program böyle ürünleri bir kez listeler; onayladığınız 100'e döner, 20 halı 2.000 olur"])
S['14']['ornek'] = "Bunlar devirle ilgisiz. Müşterinin borcu yine doğru; yanlış olan fatura listesi, kart, Vade Takip, gecikmiş tutar, stok değeri ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor."
sik(14, 'A', "Dokuzu da düzelsin.")
sik(14, 'B', "Yalnız ilk yedisi düzelsin; iki rapor kalsın.")
day(14, "sırayla ET-59, ET-60, ET-57 (iki yönde, devredilmiş dosyada da), 1-İ, ET-14, ET-28, ET-64, ET-10, ET-44. Ana oturum ilk üçünü ve ET-64'ü de koştu: ana/kk/k2.txt, k1.txt, ana/uc/vade.mjs, v4-ana.txt, v5-ana.txt. isler/son-kart, son-uclar, son-devir, kart-sayi, kart-ek, rapor-ek")

for r in S['15']['tablo']:
    if r[0].startswith("Mart'ın KDV mahsubunu"):
        r[0] = "Mart'ın KDV mahsubunu yaptınız, sonra Mart'a fatura girdiniz ya da birini iptal ettiniz. Mahsup eski tutarla kalıyor. KDV Özeti bunu söylüyor; fatura ekranı, Nisan'ın mahsubu ve geçen yılı Devri Yenile ile değiştirdiyseniz Bilanço söylemiyor."
        r[1] = "Üçünde de uyarı yazar; hiçbirini durdurmaz"
day(15, "sırayla ET-11, ET-K3 (+ ET-35), ET-K4, ET-K2. isler/rapor-ek, ekran-ek, son-uclar U3, son-devir V3 (ana oturum da koştu: ana/uc/v3-ana.txt; Bilanço'da ödenecek KDV 2.200 yerine 1.880). ET-K4'te inceleme soru penceresi önermişti; harcamayı girmeyen ofiste her ay çıkacağı için uyarı yazısına çevrildi. S-M1-3 = C notu KDV Özeti'nde var, mahsup penceresinde yok")

# --- 28: KDV payı (iki örnek tek soruda)
S['28']['baslik'] = "Değersiz yazarken önerilen KDV payı"
S['28']['ornek'] = "Davalık müşterinin iki faturası var: 6.000 (KDV'si 1.000) ve 5.500 (KDV'si 500). İki durumda program, KDV payını beklediğiniz gibi önermiyor."
S['28']['tablo'] = [["Ne zaman", "Bugün", "Önerim"],
    ["Unutulmuş, eski tarihli 5.000 TL borcunu sonradan girdiniz; şimdi 11.500'ü değersiz yazıyorsunuz", "1.045 öneriyor, doğrusu 1.500", "Tutar önermesin, nedenini yazsın; payı müşavirinizle siz girin"],
    ["İlk faturanın şüpheli kaydını silip yeniden aldınız; şimdi 6.000'i değersiz yazıyorsunuz", "583 öneriyor, öbürü için 917 önerecek; toplam 1.500 doğru", "Payın hangi faturadan ne kadar geldiğini pencerede yazsın"]]
sik(28, 'A', "İkisi de önerdiğim gibi olsun.")
sik(28, 'B', "Program doğru tutarı kendisi bulsun. Daha büyük iş; Şüpheli Alacağa Al her seferinde hangi fatura olduğunu sorar.")
sik(28, 'C', "Uç durum, böyle kalsın.")
day(28, "7-1.11 / 6 ve ET-20 (T2-14): aynı kök, hangi borcun hangi şüpheli kayıtta durduğunu borç sırası belirliyor (2.5.5-IS-LISTESI.md:264; M13 dağıtım sırası baş mimar kararı). isler/degersiz, son-degersiz D2a. T2-15 (1 kuruş) ve T3-3 (onay açıkken değişen pay) denendi, düştü")

# --- 29: kilitten sonra geri gelen şüpheli
S['29']['ornek'] = "Hem mal sattığınız hem mal aldığınız Ahmet Bey'in davalık 5.000 TL'lik faturasını 2 Ocak'ta tahsil ettiniz, şüpheli alacağı 0 oldu. 5 Ocak'ta geçen yılı kilitlediniz; şüpheli alacağı 4.000 göründü, hatırlatma da çıkmıyor. Toplam borcu (4.000) doğru. Benzer bir davalık konusunda yedi yol denemiştik, çoğu başka sayıyı bozmuştu."
for x in S['29']['siklar']: x['oneri'] = x['k'] == 'A'
sik(29, 'A', "Uç durum, böyle kalsın. Görürseniz müşterinin kartında Şüpheliden Çıkar'a basın; hemen düzeliyor.")
sik(29, 'B', "Bir kez denensin: tutar kilit konurken bir kez yazılsın. Başka bir sayıyı bozarsa bırakılsın.")
sik(29, 'C', "Yılı kilitlerken program \"şüpheli alacağı 0'dan 4.000'e çıkıyor\" diye uyarsın.")
day(29, "13/4-p1.1. 24.12'de bilinen sınır sayılan sınıfın DIŞINDA (iade yok, fazla tahsilat yok; 2.5.5-IS-LISTESI.md:294). 2.5.6-IS-LISTESI.md:110 'TEKRAR DENENMEZ' kuralı: sinirlar/plan.md'nin A çözümü o yola giriyordu, B yazılmamış yoldur. Çareyi ana oturum da koştu: ana/uc/d4c-ana.txt. isler/son-degersiz D4")

# --- 50: değersiz tutar başka faturadan düşüyor
yeni("Stok, Değersiz Alacak ve Eski Kartlar", 50, 'degersiz-fatura', "Değersiz yazdığınız tutar öbür faturadan düşüyor",
     "Mehmet Bey'in icradaki iki faturası var: 1.200 (vadesi 15 Kasım) ve 1.100 (vadesi 15 Şubat). 1.100'den umudu kesip Değersiz yazdınız; 1.200 için anlaştınız, şüpheliden çıkardınız. Program 1.200'lük faturanın kalanını 100 gösteriyor, değersiz yazdığınızı hâlâ 1.100 açık sayıyor. Gecikmiş borç ve WhatsApp hatırlatması 1.200 yerine 100 oluyor. Toplam borç (1.200) doğru.",
     [('A', "Değersiz yazılan tutar kendi faturasından düşsün: kalanlar 1.200 ve 0, gecikmiş 1.200. Güncellemeden sonra yazdıklarınızda geçerli olur, eskiler değişmez."),
      ('B', "Hesap kalsın; faturada \"bu tutar öbür faturanın değersizi\" yazsın. Gecikmiş 100 kalır."),
      ('C', "Uç durum, böyle kalsın; para gelince iki fatura da kapanıyor.")], sonra=27,
     kayit="yeni bulgu ET-65, para kuralı (ders 43); 2.5.4'ten beri böyle. 8. işin saklayacağı bilgiye dayanır, ondan sonra yapılır (Adım 2, göç 71). Ana oturum da koştu: ana/uc/d1c-ana.txt. Deneme yaması isler/son-degersiz/deneme-D1.patch. Kullanıcı kararı bulunamadı; J-05 (MUHASEBELESTIRME-KURAL-KITABI-EK-1.md:305) A yönünde")

# --- 36: ikinci devir
S['36']['ornek'] = "Beş küçük konu ancak bir dosya ikinci kez devredilince görünüyor. İlk devrini bu Ocak'ta yapan ofis için bu, Ocak 2028 demek. Örnek: taksit kartında Kalan 3.000 yazarken 2.500 TL'lik tahsilat \"kalan 2.000\" diye reddediliyor."
day(36, "ET-08: T2-6 / T3-6, T4-3, T2-73, T2-46 / T3-28, T2-79. 2025'i Aralık 2026'da devretmiş bir ofis varsa bu Ocak'ta görebilir")

# --- 37: bir satır daha
S['37']['baslik'] = "Seyrek altı durum"
S['37']['tablo'].append(["Taksitli satışın iadesini Ocak'ta iptal ettiniz, bir taksitin gününü de değiştirdiniz; sonra Devri Yenile'yi iki kez çalıştırdınız", "Borç 600, kart 400. İlkinde program söylüyor, ikincisinde söylemiyor", "Kalsın; eksik 200'e ek kart açılıyor"])
sik(37, 'A', "İlk üçü düzelsin, son üçü böyle kalsın.")
sik(37, 'B', "Altısı da düzelsin.")
ekday(37, "son satır T2-81 (isler/son-devir V2-b)")

d['once'] = [[6, "Yayın sırası: önce düzeltmeler mi, hepsi birlikte mi?"], [7, "Taksitte pazarlık indirimi kartta nasıl görünsün?"], [8, "Eski müşteriye yeni taksitte borç hangi güne yazılsın?"], [9, "Mahsup Et hangi taksitten düşsün?"], [44, "Kaporalı satışta taksitler nasıl hesaplansın?"], [31, S['31']['baslik']]]

d['giris'] = "Yalnız altı soruyu düşünmeniz gerekiyor; öbürlerinde önerim seçili. Farklı istediğinize dokunun, sonra Yanıtı Kopyala'ya basıp sohbete yapıştırın. Hepsi uygunsa sohbete \"önerileri uygula\" yazmanız yeter."

if __name__ == '__main__':
    t = json.dumps(d, ensure_ascii=False, indent=1)
    if '@@' in t and '--taslak' not in sys.argv: raise SystemExit('doldurulmamış yer var: ' + str(t.count('@@')))
    print(t)
