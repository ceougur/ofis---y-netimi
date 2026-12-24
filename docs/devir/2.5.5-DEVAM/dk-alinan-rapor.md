YÜKSEK / ORTA bulgu VAR: 3 YÜKSEK (B-1, B-2, B-3), 2 ORTA (B-4, B-5), 1 DÜŞÜK (B-6)

# Dar kontrol — Gider Ödemesi ve cariden alınan para (3586de4c6..84b0e6e35)

Yeni kod 84b0e6e35, önceki kod 3586de4c6 (ayrı kopya), devir için ayrıca v2.5.4'ün gerçek kodu. Betikler ve ham çıktılar `/root/destek-ortam/dk-alinan/` altında: `betik/hucre.mjs` (yeni.txt / eski.txt),
`hucre2.mjs` (yeni2 / eski2), `hucre3.mjs` (y3 / e3), `g1.mjs` (g1y / g1e), `devir.mjs` (devir-yeni, devir-254), `ekran.mjs` ve `ekran2.mjs` (ekran-yeni / ekran-eski, ek2y / ek2e; görüntüler ekran-yeni/). Hükme esas koşular çıkış 0.

## B-1 YÜKSEK (para) — işaretli ödemenin borca giden kısmı borcu kapatmıyor; aynı borç her ödemede yeniden sayılıyor, gider eksik yazılıyor
Aykırı: hücre 3 ve 4, G2, G4, G5, S-PG-3. ŞART 3: (1) cariden para alınmış, (2) sonra alış faturası / Alacak Yaz doğmuş, (3) işaretli ödeme (yanlış gider ikinci ödemede görünür).
01.09 Tahsilat 50.000; 05.09 alış 8.000; her ayın 10'unda 20.000 maaş, işaretli (hucre2 M1):

| Ödeme | gider yazılan (beklenen) | bakiye (beklenen) | fatura kalanı (beklenen) |
|---|---|---|---|
| 10.09 | 12.000 (12.000) | −50.000 (−50.000) | 8.000 (0) |
| 10.10 | 12.000 (20.000) | −42.000 (−50.000) | 8.000 (0) |
| 10.11 | 12.000 (20.000) | −34.000 (−50.000) | 8.000 (0) |
| 10.12 | 12.000 (20.000) | −26.000 (−50.000) | 8.000 (0) |

Dört ayda toplam gider 56.000 (beklenen 80.000; alışın 8.000'i dahil). Fatura Açık Faturalar'da 8.000, 90+ gün. Hücre 4'te Alacak Yaz 5.000 ödendikten sonra da Vade Takip'te; ikinci 7.000'de gider yine 2.000.
Düzelt'ten sırayla işaretlemede de aynı (hucre3 S3: üç 10.000'lik ödemede 2.000 / 2.000 / 2.000; beklenen 2.000 / 10.000 / 10.000). Formda ikinci ay "Bu caride açık borcunuz 8.000,00 TL" yazıyor (ekran).
Borç alınan paradan ÖNCE doğmuşsa doğru (M2b: 2.000, sonra 7.000). Önceki kod: fatura orada da geç kapanıyordu ama gider hesabı aynı sırayı kullandığı için tutarlıydı.
Devir: aynı cari devredilmişse borç önce kapanıyor, devredilmemişse kapanmıyor → araya 5.000 işaretsiz ödeme girince 20.000 işaretlide gider devirli 20.000 / devirsiz 17.000, bakiye −48.000 / −45.000 (2.5.5 devri ve v2.5.4 devri aynı).
Kök neden: `server/lib/expense-payment.mjs:74` borcu türüne göre ayırıyor, ama ödemenin kalan kısmı (`server/lib/expense-pairs.mjs:39`) borç sırasına sıradan bağsız ödeme olarak giriyor ve en eskiyi, yani alınan parayı kapatıyor.
Öneri: işaretli ödemenin kalan satırı işaretlensin, borç sırası onu yalnız `kind !== "payment"` borçlara dağıtsın; işaretsiz ödemenin sırası değişmesin.

## B-2 YÜKSEK (para) — iade borcu "alınan para" sayılıyor
Aykırı: S-PG-3 (iade borcu eskisi gibi önce kapanır), G2. ŞART 4: (1) Diğer / Tedarikçi cariye satış, (2) tahsilat faturaya bağlanmadan girilmiş, (3) satış iadesi, (4) iade parası verilmeden işaretli ödeme.
Satış 10.000, Tahsilat 10.000, iade 10.000; Ödeme 12.000 işaretli (hucre3 S1): önceki kod gider 2.000, bakiye 0. Yeni kod: tahsilat bağsızsa gider 12.000, bakiye −10.000; faturaya bağlıysa gider 2.000, bakiye 0.
Aynı iş, tahsilatın nasıl girildiğine göre farklı gider. Para sayısı bozulduğu için uç durum elemesine girmez. Kök neden `expense-payment.mjs:74`: iade satışı kapatınca serbest kalan tahsilat `kind "payment"` borç kalemi oluyor.
İptal edilen satışın tahsilatı da aynı sınıfa düşüyor (S2: önce 10.000 açık borç, şimdi 0 / 10.000). Öneri: received'dan, iade / iptalle serbest kalan tutar düşülüp open'a eklensin.

## B-3 YÜKSEK (para; olasılığı düşük) — aynı gün iki ödemenin ilki sonradan işaretlenince gider eksik
Aykırı: baş mimar yorumu (sonradan = baştan). ŞART 5: (1) alınan para, (2) aynı gün iki ödeme, (3) toplamları alınan paranın kalanını aşıyor, (4) ikisi de işaretsiz, (5) önce girilen Düzelt'ten işaretleniyor.
Tahsilat 10.000; 10.12'de 8.000 + 8.000; ilki işaretlenir (hucre B1): gider 2.000, bakiye +4.000; baştan işaretlide gider 8.000, bakiye −2.000. 10.000 + 10.000'de gider 0 ve "açık borcu kapattı" bildirimi.
İkinci ödeme ayrı gündeyse ya da ikincisi işaretlenirse doğru. Çıkış yolu: ödemeyi silip işaretli girmek. Kök neden `markableOf` (`expense-payment.mjs:84-88`): alınan payı "ödeme varken / yokken" farkından ölçüyor; ödeme çıkınca yerini aynı günün öbür ödemesi alıyor.
Öneri: ödemenin kendi kapattığı kalemlerden (closures) okunsun.

## B-4 ORTA — Düzelt penceresindeki cümle yanlış
Aykırı: G5. ŞART 3: (1) Diğer / Tedarikçi cariden herhangi bir gün tahsilat / çek alınmış (satış bedeli olsa da), (2) işaretsiz ödeme, (3) Düzelt'ten kutu işaretlenir. Gerçek ekranda, dört örneğin dördünde de cümle
"Açık borcunuzu aşan kısım gider karşılığı yazılır; bu cariden aldığınız para borcunuz olarak kalır.":
- Satış 10.000 tamamen tahsil edilmiş, avans 3.000: kaydedince bakiye 0, borç yok. Önceki cümle doğruydu: "Ödemenin 3.000,00 TL'si gider karşılığı yazılır."
- Avans 9.000, 4.000'i geri gelmiş: gider 5.000, bakiye 0, borç yok. Önceki cümle doğruydu ("5.000,00 TL'si").
- Ödeme 05.10, 50.000 tahsilat 10.10: kaydedince gider 0, bakiye −30.000. Önceki cümle: "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz."
- Alacak Yaz'ı kapatmış 3.000'lik ödeme: gider 0. Önceki cümle yine doğruydu.
`client/assets/hof-accounts.js:1291` ve `:1327` (`took` yalnız defterde tahsilat satırı var mı diye bakıyor). Öneri: işaretlenince yazılacak tutar ve kalacak alınan para sunucudan gelsin; cümle yalnız kalan > 0 ise eklensin.

## B-5 ORTA — "hep işaretli" caride alınan borcun geri ödemesi, kutuya dokunulmadan gider yazılıyor
Aykırı: G1 (kutuya dokunmayan değişmez). ŞART 3: (1) cari "hep işaretli" (ev sahibi), (2) ondan para alınmış, (3) para geri ödeniyor. Ekrandan (ekran2): 05.10'da 50.000 alındı, 20.10'da 50.000 ödendi, kutuya dokunulmadı.
Önceki kod: kutu görünmez, bakiye 0, gider artmaz. Yeni kod: kutu işaretli gelir, 50.000 gider yazılır, bakiye −50.000. Form cümlesi bunu söylüyor, ama hazır gelen seçim yanlış. Karar metni bu hâli anmıyor → soru 1.

## B-6 DÜŞÜK — işaretsiz cümle eksik ya da geçmiş günde yanıltıcı (`hof-accounts.js:1313`)
Tahsilat 50.000, Ödeme 70.000 işaretsiz: "50.000,00 TL borcunuzdan düşer" deniyor, 20.000'in verilen avans olacağı söylenmiyor. 50.000 alınıp 20.10'da geri ödenmiş caride 10.10 tarihli 10.000 ödemede de aynı cümle; sonuç cari 10.000 borçlu.

## İddialar
- G1: sunucuda DOĞRU (kutusuz 420 rastgele işlem, 24 cari: kartlar, Açık Faturalar 14 satır, Alacak Yaşlandırma 16, Mizan 24, Vade Takip iki kodda birebir aynı); formda ÇÜRÜTÜLDÜ (B-5).
- G2: ÇÜRÜTÜLDÜ (B-1, B-2). Doğru çıkanlar: borç alınan paradan önce, kısmen geri verilmiş alınan para, iki ayrı alınan para, çekle alınan para, ileri vadeli alış, aynı gün Alacak Yaz.
- G3: tutar / tarih / cari değişimi, silme, geri yükleme, işareti kaldırma, Dönem Kilidi, karşılıksız çek: hayalet ya da çift gider YOK. Sonradan işaretlemede B-1 ve B-3; Karşılığını Yaz ile Düzelt farklı sonuç veriyor (soru 3).
- G4: ÇÜRÜTÜLDÜ (B-1). Denenen öbür 7 cari türünde devirli = devirsiz, v2.5.4 ile devredilmiş dosyada da.
- G5: ÇÜRÜTÜLDÜ (B-4, B-6). Yeni ödemede işaretli cümlenin tutarı yazılanla aynı çıktı.
- G6: Mutabakat Testi bütün adımlarda yeşil; B-1'i YAKALAMIYOR.
- Hücreler: 1, 2, 5, 6, 7, 8 (cümlesi open-payable yanıtı 0 / 0 üzerinden), 9 doğru; 3 ve 4'te gider ve bakiye doğru, borç kapanmıyor; 10 işaretli ödemede doğru.
- T1: test yalnız tek ödemenin giderini ve bakiyesini okuyor; B-1 (borcun kalanı ve ikinci ödeme), B-2, B-3 ve B-4'ü (form testi `took` cümlesini doğru sayıyor) geçiriyor. "2 sonra" ve "5 sonra" hücrelerine ikinci ödeme + Vade Takip eklenmesi yeterli.

## Karar çelişkisi
S-PG-3 = A ile çelişen uygulama: B-1 ve B-2. Kayıttaki metin (docs/2.5.2-IS-LISTESI.md:397): "S-PG-3 = A (açık borç varken otomatik bölme — önce açık borç kapanır, kalan karşılık olur)". S-PG-5, S-PG-6 ve S-PG-8 ile çelişki görülmedi.
Aranan: GECMIS-KARARLAR, 2.5.2-IS-LISTESI, BANKA-MODULU-PLAN, C7B-FATURA-TASARIM (anahtar sözcükle). Öbür `docs/2.*-IS-LISTESI.md` dosyaları aranmadı.

## KULLANICIYA SORULMALI
1. Ev sahibinden 50.000 borç aldınız, geri ödüyorsunuz; caride "hep işaretli gelsin" açık. A (öneri): cariden alınmış para varken kutu görünür ama işaretsiz gelir. B: işaretli gelsin (şimdiki hâl).
2. Ortağa 05.10'da 20.000 ödediniz (işaretsiz), 10.10'da o size 50.000 verdi; kutuyu sonradan işaretlediniz. Bugün gider 0, borç 30.000; baştan işaretli girilse gider 20.000, borç 50.000.
   A (öneri): böyle kalsın — program sonradan gelen parayı avansın iadesinden ayıramaz; yalnız cümle düzelsin. B: gider 20.000 yazılsın (o zaman 9.000 avansın geri gelen 4.000'i de gider olur).
3. 10.000 alınmış caride 30.000 işaretsiz ödeme: Karşılığını Yaz 20.000 gider yazar (bakiye 0), Düzelt'ten işaretlemek 30.000 (bakiye −10.000). Önceki kodda ikisi de 20.000'di.
   A (öneri): böyle kalsın — liste yalnız açık kalan avansı yazar ve tutarı ekranda gösterir (BİLİNEN SINIR). B: liste de 30.000 yazsın.

## Hangi günlük işi bozar?
Hem para veren hem mal / hizmet satan ortağa ya da tedarikçiye her ay maaş / kira ödemek (B-1); kira sahibinden alınan borcun geri ödenmesi (B-5).

## SONRAKİ SÜRÜME
Yok.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Devri Yenile ve Devri Geri Al; hücre 10'un işaretsiz ikizi 20.000 ile (5.000 ile denendi); telefondan gerçek ödeme (yalnız kod okundu: aynı uç); havale ve kredi kartı ile ödeme / tahsilat; taksitli alış; aynı isteğin iki kez gönderilmesi;
formda tarih / tutarın çok hızlı değişmesi (yalnız kod okundu); hız ölçümü; TZ=UTC / İstanbul ayrımı.
