import os
R="/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/"; E=R+"dar11/"; Y=R+"dar12/"
C="/tmp/claude-0/s/464153500745/scratchpad/kabul258/"
P=("gider-sirasi","kalan-dugme")
for p in P: os.makedirs(C+"dar12/"+p+"/tmp",exist_ok=True)
oku=lambda f:open(f,encoding="utf-8").read()
def yaz(f,t): open(f,"w",encoding="utf-8",newline="\n").write(t)
def deg(t,a,b):
    assert t.count(a)>=1,a; return t.replace(a,b)
o=deg(oku(E+"ORTAK.md"),"onuncu dalga (yalnız son düzeltmeler)","on birinci dalga (yalnız hazır bekleyen son düzeltme)")
yaz(Y+"ORTAK.md",o.replace("/dar11/","/dar12/").replace("kabul258/dar11","kabul258/dar12"))
yaz(Y+"kos.sh",oku(E+"kos.sh").replace("kabul258/dar11","kabul258/dar12"))
S=oku("/home/user/ofis---y-netimi/docs/devir/2.5.8-SORULAR-18.md")
def soru(n):
    i=S.index(f"## S-258-{n} "); j=S.find("\n## ",i+5); return "#"+S[i:j].rstrip()+"\n\n**KULLANICIYA SORULDU, YANIT DAHA GELMEDİ.** Ölçü: YENİ ağaç, önerilen A'nın sözünü eksiksiz yapıyor mu, yaparken başka bir sayıyı bozuyor mu?\n"
def parca(t,bas,son=None):
    i=t.index(bas); j=t.index(son,i+5) if son else len(t); return t[i:j].rstrip()+"\n"
BAKMA="- Bu konunun bundan sonra yeni düzeltme turu YOKTUR: yalnız ÖNCEKİ'de doğru olup YENİ'de bozulan sayı ya da sorulan örneklerin A'sında kalan eksik BULGUDUR. ÖNCEKİ'de de aynı yanlış olan başka seyrek sıra `dogrulanmadi` ya da `sonrakiSurume` listesine tek satır yazılır, kovalanmaz."
def bas(ad,baslik,dosya): return f"""# BAĞIMSIZ KONTROL — {ad}: {baslik}

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `{C}birlesim3` (5df9090c1). Bu kod daha programa GİRMEDİ. Yalnız OKUNUR, içine hiçbir şey yazılmaz (orada ekran sınamaları da koşuyor).
- ÖNCEKİ ağaç: `{C}rapor4` (5a69c5bf6; bu farktan hemen önceki ortak ağaç)
- İKİ ÖNCEKİ ağaç: `{C}y8` (4c991e449; 139, 140 ve 141'in düzeltmesinden önceki hâl; gerektiğinde)
- ESKİ ağaç: `{C}teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C {C}birlesim3 diff 5a69c5bf6 5df9090c1 -- {dosya}`
- Fark küçüktür. ÖLÇÜ: düzeltme doğru mu, eksik mi, DÜZELTİRKEN BAŞKA BİR SAYIYI BOZDU MU? Bu konuda önceki üç düzeltme de başka bir sayıyı bozmuştu: GERİLEME ARAMASI en önemli iştir.
{BAKMA}
- Elle seçilmiş örneklerin yanında tohumlu rastgele diziler de koşun (ders 64): aynı dizi YENİ, ÖNCEKİ ve ESKİ ağaçta; ayrılan her satırın doğrusunu elle hesaplayın; düzelen ve BOZULAN sayısını yazın.
"""
g=oku(E+"gider-sirasi.md"); k=oku(E+"kalan-dugme.md")
K="## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)\n\n"
yaz(Y+"gider-sirasi.md",bas("gider-sirasi","Gider Ödemesi kutusunda dört seyrek sıra","server/lib/expense-payment.mjs server/routes/accounts.mjs")
 +"\n"+deg(parca(g,"## BAKILACAK YERLER","## KULLANICIYA SORULACAK METİN"),"146'nın üç satırı","146'nın dört satırı").rstrip()
 +"\n- tutarı küçültülmüş ödeme · tek kutulu ödeme · kutusuz duran ödeme varken unutulan ödemeler · aynı gün birden çok ödeme\n\n## KULLANICIYA SORULAN METİN\n\n"+soru(146)+"\n"+parca(g,K.strip()))
yaz(Y+"kalan-dugme.md",bas("kalan-dugme",'Fatura Düzenle\'de "Kalanın Tamamını" düğmesi',"server/lib/invoice-advance.mjs server/routes/invoices.mjs")
 +"\n"+parca(k,"## BAKILACAK YERLER","## KULLANICIYA SORULACAK METİN").rstrip()
 +"\n- kartlı faturada Düzenle ile tutar büyütülüp küçültülerek · Alacak Yaz / indirim / alışla Mahsup birlikte · yeni kaporalı müşteri · formda plan (peşin + taksit) değiştirilerek\n\n## KULLANICIYA SORULAN METİN\n\n"+soru(145)+"\n"
 +deg(parca(k,K.strip()),"- Kartlı faturada düşülen para, faturanın listede görünen \"Ödenen\"inden (kendi peşini dışında) fazla olamaz; gerisi kartsız faturadaki ölçüdür.","- Kartlı faturada düğme, kart yerindeyken ve faturanın YENİ tutarıyla ölçer: yazılan tutar, kaydedince faturanın kalacak açığıdır.").replace("- İki durumda düğme 2.5.7 ve önceki kodla aynı kalır, bu turun konusu değildir: eski borç açıkken karttan o borç kadar ödenmiş · vadesi taksitlerden sonra olan faturada Alacak Yaz.\n",""))
W=oku(E+"is-akisi.js")
for x,y in (("dar-kontrol-258-onuncu-dalga","dar-kontrol-258-on-birinci-dalga"),("hazır bekleyen üç düzeltmeye, programa girmeden önce dar kontrol; üç bağımsız inceleme","hazır bekleyen iki düzeltmeye, programa girmeden önce dar kontrol; iki bağımsız inceleme"),("/dar11'","/dar12'"),("[['gider-sirasi'], ['ilk-acilis'], ['kalan-dugme']]","[['gider-sirasi'], ['kalan-dugme']]"),('"dar11-${paket}"','"dar12-${paket}"')): W=deg(W,x,y)
yaz(Y+"is-akisi.js",W)
for p in P: print(p,len(oku(Y+p+".md")))
