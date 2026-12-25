# Son düzeltmenin (97186b3a4..fa3c50780) iki dar kontrolü (24.12.2026): dk-olcu-1 (karardan kendi hesabı + rastgele işlemler) ve dk-olcu-2 (günlük iş ay ay + kâr payı, makbuz, ipucu). Ortak kurallar dk-son7-uret.py'nin metinlerinden.
D = "/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/"
t = open(D + "dk-gider-2-istem.txt", encoding="utf-8").read()
bil = t[t.index("## Bilinenler (bulgu sayma)"):]
bil = bil.replace("aynı Alacak Yaz'ın iki taksit kartında sayılması", "kutulu ödemenin kapattığı borcun tarihinin sonradan ödemeden sonraya alınması (çıkış yolu: kutuyu kaldırıp yeniden işaretlemek) · 2.5.4 ile ya da 'Sadece Bakiyeyi Aktar' ile devredilmiş dosyada taksite sayılmış çekin karşılıksızı · aynı Alacak Yaz'ın iki taksit kartında sayılması")
HAZIRLIK = """Kendi ağacın: `git fetch origin claude/ajan-255-aday-ana`, `git reset --hard fa3c50780`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK). Ağaç bütün 2.5.5 kodunu taşır (yayımlanacak program budur); yalnız aşağıdaki fark senin.
"""
ESKI = "   ÖNCEKİ kod: 97186b3a4 (ayrı kopyada). Ondan önceki hâl: 84b0e6e35. Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion(\"v2.5.4\", …)` gerçek kodunu açar; Gider Ödemesi orada yoktur).\n"
KARAR = """## Kararlar
- İSTEĞİN KENDİSİ (KULLANICI, 28.11.2026, AYNEN): "borcu olmayan cariye ödeme girilirken sabit ödeme seçeneği olsun mümkünse o tiki tıklarsa otomatik karşılığını yazıp sıfırlasın program". Kutu "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa (aşan kısım için)" görünür.
- S-PG-3 = A (KULLANICI, 02.12.2026): "açık borç varken otomatik bölme — önce açık borç kapanır, kalan karşılık olur"; "3.000 açık + 12.000 ödeme: karşılık 9.000, bakiye 0". Kuralı: "Karşılık tutarı: ödeme − ödeme tarihinde carinin açık 'ödenecek' kalemlerinin toplamı (alt sınır 0)" · "Açık borcu olmayan caride tam gider ödemesi: bakiye değişmez; Vade Takip / takvim / zil / nakit akışında kalem YOK".
- S-255-37 = A (KULLANICI, 24.12.2026): "cariden ALINMIŞ, geri verilmemiş para Gider Ödemesi'nde açık borç SAYILMAZ … işaretlenirse … alınan para borç olarak kalır; işaretlenmezse ödeme bugünkü gibi borçtan düşer."
- S-PG-6 / S-PG-8 = A (KULLANICI): sonradan karşılık ödemenin KALANI kadar; işaretli ödemenin tutarı değişince açık borca giden kısım SABİT kalır.
- karar (5) = A (KULLANICI): "Bakiyeden Netleşsin"; faturaların Açık / Ödendi durumu yalnız Mahsup Et ile. S95 = A (KULLANICI): bağsız ödeme önce açık karşı satırları kapatır, artarsa ÖNCEKİ günlerde netleşmiş iki belgeyi geri açar — bu, KUTUSUZ ödeme ve tahsilat içindir. S97 = A: aynı günün netleşmesi kesindir.
- BAŞ MİMAR YORUMU (değerlendir): (a) açık borç, o gün AÇIK duran kalemlerdir: birbirini kapatmış kayıtlar (satış ↔ alış, Borç Yaz ↔ Alacak Yaz, satış ↔ kendi iadesi) yeniden açılıp borç sayılmaz; açık borç + alınan para = carinin o günkü alacaklı bakiyesi. (b) Baştan işaretlenen ödeme = işaretsiz girilip hemen işaretlenen ödeme. (c) Ödemeden SONRA alınmış para avansın geri gelmesidir, gider değildir.

## Elle hesaplanmış hücreler (TL; cari "Diğer" ya da "Tedarikçi"; bakiye eksi = biz borçluyuz)
| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| 1 | 01.09 Tahsilat 50.000; 05.09 alış 8.000; 10.09 … 10.12 dört işaretli Ödeme 20.000 | gider 12.000 / 20.000 / 20.000 / 20.000; bakiye hep −50.000 | aynı |
| 2 | 01.09 satış 5.000; 05.09 alış 8.000; 10.09 işaretli Ödeme 10.000 (baştan / sonradan) | gider 7.000; bakiye 0; iki faturanın kalanı 5.000 / 5.000 | gider 2.000; bakiye +5.000 |
| 3 | 01.09 Borç Yaz 5.000; 05.09 Alacak Yaz 5.000; 10.10 işaretli Ödeme 3.000 (baştan / sonradan) | gider 3.000; bakiye 0; Vade Takip boş | kutu yok, gider 0, bakiye +3.000 |
| 4 | 01.09 satış 10.000; 02.09 Tahsilat 6.000 (bağlı / bağsız); 05.09 tam iade; 10.09 işaretli Ödeme 12.000 | gider 6.000; bakiye 0; fatura kapalı | gider 2.000; bakiye +4.000 |
| 5 | 01.09 Tahsilat 10.000; 16.09 kutusuz Ödeme 12.000; 20.09 alış 3.000; Düzelt'ten işaretlenir | gider 10.000; bakiye −11.000; cümle "aldığınız 8.000" | cümle 10.000 |
| 6 | tedarikçi satış 10.000 ↔ alış 10.000; beş ay 3.000 kira | gider 15.000; bakiye 0 | gider 5.000; bakiye +10.000 |

"""
bir = """Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. TEK farkı incelersin: "Gider Ödemesi"nde açık borcun ÖLÇÜSÜ. Bu bir PARA KURALIDIR ve programın para çekirdeğine (tek borç sırası) dokunur. BAKIŞIN: hesabı KARARLARDAN kendin yazarsın, programla rastgele işlemlerde karşılaştırırsın. Yalnız HATA ararsın.

## Kapsam (yalnız bu fark)
""" + HAZIRLIK + """`git diff 97186b3a4..fa3c50780 -- server/lib/obligation-queue.mjs server/lib/expense-payment.mjs server/routes/accounts.mjs test/gider-alinan-para-255.test.mjs`""" + ESKI + "\n" + KARAR + """## Yöntem (sırayla)
1. Kodu OKUMADAN ÖNCE kendi küçük hesabını yaz (Python ya da JS; programdan hiçbir modül içe aktarılmaz): yalnız yukarıdaki kararlardan, cari için bakiye, açık borç, alınan para, gider. 2. Rastgele işlem dizileri (satış, alış, iade, Borç / Alacak Yaz, tahsilat, ödeme; faturaya bağlı ve bağsız; aynı gün ve ayrı gün; kısmi ve tam iade; çek / senet; taksitli) + işaretli ödeme (baştan / sonradan / araya kayıt girdikten sonra); program ↔ senin hesabın. Ayrışan her hâli en küçük örneğe indir. 3. Sonra kodu oku ve iddiaları çürütmeye çalış.

## İddialar (her birine hüküm ver)
(G1) KUTUYU KULLANMAYAN HİÇBİR ŞEY DEĞİŞMEZ: işaretli ödemesi olmayan caride bütün okumalar önceki kodla aynı.
(G2) Açık borç + alınan para = alacaklı bakiye; işaretli ödeme bakiyeyi yalnız açık borç kadar değiştirir ve hiçbir kapalı kalemi yeniden açmaz.
(G3) Baştan = sonradan (hemen); sonradan işaretlemede araya giren borç, para, iade ve öbür ödemelerle sonuç kararlarla açıklanır.
(G4) DEVİRLİ = DEVİRSİZ (geçen yılın netleşmiş çiftleri, alınan parası, iadesi).
(G5) Formdaki cümle = kaydedince olan (tutar ve kalan alınan para).
(G6) Mutabakat Testi yeşil; Mizan dengeli; gider seçilen türün hesabında.
(T1) Yeni testlerin dişi: hangi yanlış kodu geçirirdi?

"""
iki = """Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. BAKIŞIN: muhasebeden anlamayan bir ofis kullanıcısının GÜNLÜK İŞİ. "Gider Ödemesi"nin düzeltilen ölçüsünü günlük işte ay ay yürütürsün; ayrıca üç küçük farkı denersin: ikinci yıl devrinde geçen yılın kâr payı, taksit makbuzunun yerleşimi, taksit kartının + Tahsilat ipucu. Yalnız HATA ararsın.

## Kapsam (yalnız bu fark)
""" + HAZIRLIK + """`git diff 97186b3a4..fa3c50780 -- server client test`""" + ESKI + "\n" + KARAR + """- S-DKDV-1 = B (KULLANICI): Açılış Eşleştirme'yle yıl içinde 590'a yazılan tutar YILIN kârının parçasıdır. S-255-21 = A (KULLANICI): ikinci devirde geçen yılın kârını program 570'e yılıyla aktarır; müşavirin 590'dan 570'e aldığı tutar ikinci kez aktarılmaz. Hücre: 2026 kârı 100.000; 2027'de 590 B 5.000 / 519 A 5.000; 2027 kârı 80.000; ikinci devir → 570.2026 100.000, 590 75.000.

## Günlük işler (her birini GERÇEK programda baştan sona yürüt; en az birini tarayıcıdan, resimlere BAK)
(1) Ev sahibi: her ay kira; bir ay kutu unutulur, sonra Düzelt'ten işaretlenir; bir ay eksik, bir ay fazla ödenir; depozito (kutusuz) verilir; depozito geri gelir.
(2) Hem mal aldığın hem sattığın tedarikçi: iki yönlü faturalar, kısmi ödeme, iade, Mahsup Et; arada kutulu nakliye ödemesi.
(3) Ortak: ofise para verir, maaş alır, borcun bir kısmı geri ödenir; yıl sonu devri; Ocak'ta sürer.
(4) Yanlış girilmiş Borç Yaz'ı Alacak Yaz ile düzeltilmiş kişi; ardından kutulu ödeme, tutar düzeltmesi, silme, geri yükleme.
(5) Karşılığını Yaz listesi (tek ve toplu), Dönem Kilidi, telefondan Ödeme.
(6) Taksit kartı: Alacak Yaz + alış + iade + tahsilat; makbuz ve Taksit Ekstresi PDF'i (uzun ad, büyük tutar): yazılar birbirine biniyor mu; kart başka kayıtlarla kapanınca + Tahsilat ipucu ne diyor.
Her adımda: ekrandaki cümle ↔ kaydedilen ↔ bakiye ↔ Vade Takip ↔ Gider Raporu birbirini tutuyor mu; kullanıcı şaşırır mı, çıkış yolu var mı.

## İddialar (her birine hüküm ver)
(D1) Bakiyesi 0 ya da bize borçlu cariye kutulu ödemenin tamamı gider yazılır, bakiye değişmez, kapanmış kayıt yeniden açılmaz.
(D2) Borcumuz olan cariye önce o borç kapanır; form ne yazacağını kaydetmeden doğru söyler.
(D3) Kutuyu unutup sonradan işaretlemek, baştan işaretlemekle aynı sonucu verir.
(D4) Devirden sonra ve Devri Yenile'den sonra aynı işler aynı sonucu verir.
(D5) Kâr payı, makbuz ve ipucu doğru; öbür makbuzların görünümü değişmemiştir.
(D6) Mutabakat Testi her adımda yeşil.

"""
def metin(govde, ad):
    b = bil.replace("dk-gider-2", ad)
    i = b.index("ANA OTURUM KOŞTU (yeniden koşma):"); j = b.index("\n", i)
    b = b[:i] + "ANA OTURUM KOŞTU (yeniden koşma): farktaki yeni testler iki saat diliminde ve önceki koddaki kırmızıları, gider / devir / makbuz komşu testleri; tam `npm test` şu an koşuyor." + b[j:]
    b = b.replace("ANA YANIT en geç 40 dakikada (makinede tam test de koşuyor: az ama ayırt edici koşu seç)", "ANA YANIT en geç 35 dakikada (makinede tam test de koşuyor: az ama ayırt edici koşu seç)")
    assert "35 dakikada" in b and "dk-gider-2" not in b
    return govde + b
for ad, g in (("dk-olcu-1", bir), ("dk-olcu-2", iki)):
    m = metin(g, ad); open(D + ad + "-istem.txt", "w", encoding="utf-8").write(m); print(ad, len(m))
