import os
R="/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/"; E=R+"dar10/"; Y=R+"dar11/"; os.makedirs(Y,exist_ok=True)
C="/tmp/claude-0/s/464153500745/scratchpad/kabul258/"
P=("gider-sirasi","ilk-acilis","kalan-dugme")
for p in P: os.makedirs(C+"dar11/"+p+"/tmp",exist_ok=True)
oku=lambda f:open(f,encoding="utf-8").read()
def yaz(f,t): open(f,"w",encoding="utf-8").write(t)
def deg(t,a,b):
    assert t.count(a)>=1,a; return t.replace(a,b)
o=oku(E+"ORTAK.md")
o=deg(o,"dokuzuncu dalga (yalnız son düzeltmeler)","onuncu dalga (yalnız son düzeltmeler)").replace("/dar10/","/dar11/").replace("kabul258/dar10","kabul258/dar11")
yaz(Y+"ORTAK.md",o); yaz(Y+"kos.sh",oku(E+"kos.sh").replace("kabul258/dar10","kabul258/dar11"))
S=oku("/home/user/ofis---y-netimi/docs/devir/2.5.8-SORULAR-18.md")
def soru(n):
    i=S.index(f"## S-258-{n} "); j=S.find("\n## ",i+5); return "#"+S[i:j if j>0 else len(S)].rstrip()+"\n\n**KULLANICIYA DAHA GÖSTERİLMEDİ, YANIT YOK.** Ölçü: YENİ ağaç, önerilen A'nın sözünü eksiksiz yapıyor mu, yaparken başka bir sayıyı bozuyor mu?\n"
def parca(t,bas,son):
    i=t.index(bas); j=t.index(son,i+5); return t[i:j].rstrip()+"\n"
def bas(ad,baslik,dosya): return f"""# BAĞIMSIZ KONTROL — {ad}: {baslik}

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `{C}birlesim3` (825465441). Bu kod daha programa GİRMEDİ; sizin bulgunuz kullanıcıya sorulacak metni belirler. İçinde sürümün öbür paketleri de var; onlar konu değildir, ama bir hata onlarla birlikteyken çıkıyorsa yine bulgudur.
- ÖNCEKİ ağaç: `{C}rapor4` (5a69c5bf6; bu farktan hemen önceki ortak ağaç)
- İKİ ÖNCEKİ ağaç: `{C}y8` (4c991e449; 139, 140 ve 141'in düzeltmesinden önceki hâl; gerektiğinde. Yalnız okunur, içine hiçbir şey yazılmaz: orada tam test sürüyor.)
- ESKİ ağaç: `{C}teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C {C}birlesim3 diff 5a69c5bf6 825465441 -- {dosya}`
- Fark küçüktür. ÖLÇÜ: düzeltme doğru mu, eksik mi, DÜZELTİRKEN BAŞKA BİR SAYIYI BOZDU MU? Bu konuda önceki iki düzeltme de başka bir sayıyı bozmuştu: GERİLEME ARAMASI en önemli iştir.
- Elle seçilmiş örneklerin yanında tohumlu rastgele diziler de koşun (ders 64): aynı dizi YENİ, ÖNCEKİ ve ESKİ ağaçta; ayrılan her satırın doğrusunu elle hesaplayın; düzelen ve BOZULAN sayısını yazın.
"""
g=oku(E+"gider-sirasi.md"); a=oku(E+"ilk-acilis-avans.md")
K="## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)\n\n"
SORULAN="## KULLANICIYA SORULACAK METİN\n\n"
yaz(Y+"gider-sirasi.md",bas("gider-sirasi","Gider Ödemesi kutusunda üç seyrek sıra","server/lib/expense-payment.mjs server/routes/accounts.mjs")+"""
## BAKILACAK YERLER (yön verir, sınırlamaz)
- 146'nın üç satırı, sayıları ve sırası değiştirilerek: kutu kaldırma (en eski / ortadaki / en yeni), iki ve üç unutulan ödeme, kutusu sonradan konan ödemeden sonra işaretli yeni ödeme (aynı gün, araya mal / para / çek girerek, başka cariye taşıyarak)
- 139'un beş satırı ve 136'nın tablosu YENİ'de de doğru mu · hiç dokunulmamış öbür ödemenin gideri değişti mi
- formun "açık borç / alınan para" cümlesi (GET …/open-payable) = kaydın yazdığı; yeni ödeme, düzeltme ve cari değiştirme yollarında · toplu ödeme, Excel'den yükleme ve fatura formundan gelen ödeme de aynı işlevi kullanıyor mu
- 770 toplamı = karşılık satırları · Mutabakat tamam · Kasa / Banka değişmez · cariden para alınmamış ya da TEK işaretli ödemesi olan kişide ÖNCEKİ ve ESKİ ile hiçbir sayı ayrılmaz · iadesi olan kişi · kilitli dönem · devredilmiş dosya · 2.5.7'de işaretlenmiş eski ödemeler

"""+SORULAN+soru(146)+"\n"+K+parca(g,"### S-258-139","## BAŞ MİMAR YORUMLARI")+"""
## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 146'nın 2. satırı: programı görmeyen ayrı bir cari modeli bu örnekte 5.000 diyor (136'yı bilmiyor); karar metinlerinden elle hesap 7.000 veriyor. Hangisi karar metnine uyuyor, KENDİNİZ elle hesaplayıp yazın.
"""+parca(g+"\n## SON","- Kural değişmedi: S-255-37","## SON"))
yaz(Y+"ilk-acilis.md",bas("ilk-acilis","güncelleme günü iki taksit kartlı müşteride Gecikmiş Borç","server/routes/plans.mjs")+"""
## BAKILACAK YERLER (yön verir, sınırlamaz)
- ESKİ ağacın koduyla veri klasörü üretin (test/helpers.mjs startTestServer, dataDir; sunucu kapanmadan önce kopyalanır, `-shm` dosyası kopyalanmaz), AYNI klasörü ÖNCEKİ ve YENİ ile açın. Ölçü: kart açıldıktan sonra önceki faturası iade görmüş, iptal edilmiş ya da Düzenle ile değişmiş müşteride her gün ESKİ ile aynı Gecikmiş;
  hiçbir değişikliği OLMAYAN müşteride ÖNCEKİ ile aynı (S-258-81 = A'nın sonucu kaybolmamalı).
- müşteri çeşitleri: bir / iki / üç kart; fatura, Borç Yaz ve stok satışından borç; iade silinmiş ya da iptal edilmiş; fatura iptal edilip yeniden kesilmiş; Düzenle yalnız notu / vadeyi değiştirmiş (tutar aynı); Düzenle iki kez yapılıp tutar eski hâline dönmüş; kartı silinip geri yüklenmiş; kapanmış kart; başka cariye taşınmış fatura; alış faturası
- güncellemeden SONRA aynı müşteride iade / ödeme / Düzenle / yeni kart · ikinci açılışta hiçbir şey değişmez · devredilmiş dosya ve Devri Yenile · binlerce cari olan dosyada ilk açılış süresi (yalnız saniye düzeyi)

"""+SORULAN+soru(144)+"\n"+K+parca(a,"### S-258-140","### S-258-141")+"\n"+parca(a,"### S-258-81","### S-258-124")+"""
## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Kartın tutarı değişmişse ya da kart açıldıktan sonra müşterinin ondan önceki bir faturası iade görmüş / Düzenle ile tutarı değişmişse o müşterinin BÜTÜN eski Mevcut Borç kartları "borcu bilinmiyor" sayılır; 2.5.7'deki sayı sürer. Karttan SONRA kesilmiş faturanın değişmesi kartı bilinmez yapmaz.
"""+parca(a+"\n## SON","- BİLİNEN SINIR ya da","## SON"))
yaz(Y+"kalan-dugme.md",bas("kalan-dugme",'Fatura Düzenle\'de "Kalanın Tamamını" düğmesi',"server/lib/invoice-advance.mjs server/routes/invoices.mjs")+"""
## BAKILACAK YERLER (yön verir, sınırlamaz)
- Mevcut Borç kartına bölünmüş faturayı Düzenle'de açınca düğme (POST …/invoices/calc, askCredit: true, existingId → `credit` ve `owed`) ile kaydedince kalan bakiye: eski borç ödenmiş / ödenmemiş, kart yalnız faturanın / iki borcun, taksidi karttan ya da cariden ödenmiş, para alınıp geri verilmiş, indirim / Alacak Yaz, peşinli, çekli,
  avansı olan müşteri, faturanın vadesi taksitlerden önce / sonra, fatura tutarı Düzenle'de değiştirilerek, iki kartı olan müşteri, Mahsup Et yapılmış fatura
- KARTI OLMAYAN ve kendi formundan taksitli faturada, yeni faturada (existingId yok), alış faturasında ve makbuzda (SMM) İKİ ÖNCEKİ ile hiçbir sayı ayrılmamalı
- `owed` (alacağı düşülen) ile `credit` aynı parayı iki kez düşüyor mu · düğmenin yazdığı + yanındaki cümle = kalan · ekranda `credit` / `owed` / `toOffset` kullanan her yer

"""+SORULAN+soru(145)+"\n"+K+parca(a,"### S-258-141","### S-258-81")+"\n"+parca(a,"### S-258-124","## BAŞ MİMAR YORUMLARI")+"""
### S-258-111 (yanıtın sözü, AYNEN)
"25.000 yazsın, yanında '5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et' desin."
### S-258-92 (yanıtın sözü, AYNEN)
"Düğme, düşecek avansı çıkarıp 25.000 yazsın…"
### S-258-102 (yanıtın sözü, AYNEN)
"Son bir tur: kapora silinmişse program onu düşmesin, taksitlerin toplamı faturayı aşmasın."

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Kartlı faturada düşülen para, faturanın listede görünen "Ödenen"inden (kendi peşini dışında) fazla olamaz; gerisi kartsız faturadaki ölçüdür.
- İki durumda düğme 2.5.7 ve önceki kodla aynı kalır, bu turun konusu değildir: eski borç açıkken karttan o borç kadar ödenmiş · vadesi taksitlerden sonra olan faturada Alacak Yaz.
"""+parca(a+"\n## SON","- BİLİNEN SINIR ya da","## SON"))
W=oku(E+"is-akisi.js")
for x,y in (("dar-kontrol-258-dokuzuncu-dalga","dar-kontrol-258-onuncu-dalga"),("S-258-139, 140, 141 düzeltmelerine dar kontrol; iki bağımsız inceleme","hazır bekleyen üç düzeltmeye, programa girmeden önce dar kontrol; üç bağımsız inceleme"),("/dar10'","/dar11'"),("[['gider-sirasi'], ['ilk-acilis-avans']]","[['gider-sirasi'], ['ilk-acilis'], ['kalan-dugme']]"),('"dar10-${paket}"','"dar11-${paket}"')): W=deg(W,x,y)
yaz(Y+"is-akisi.js",W)
for p in P: print(p,len(oku(Y+p+".md")))
