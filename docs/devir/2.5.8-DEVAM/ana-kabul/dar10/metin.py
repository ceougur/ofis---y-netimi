import os,re
R="/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/"; E=R+"dar9/"; Y=R+"dar10/"; os.makedirs(Y,exist_ok=True)
C="/tmp/claude-0/s/464153500745/scratchpad/kabul258/"
for p in ("gider-sirasi","ilk-acilis-avans"): os.makedirs(C+"dar10/"+p+"/tmp",exist_ok=True)
oku=lambda f:open(f,encoding="utf-8").read()
def yaz(f,t): open(f,"w",encoding="utf-8").write(t)
o=oku(E+"ORTAK.md"); assert "sekizinci dalga" in o
yaz(Y+"ORTAK.md",o.replace("sekizinci dalga","dokuzuncu dalga (yalnız son düzeltmeler)").replace("/dar9/","/dar10/").replace("kabul258/dar9","kabul258/dar10"))
yaz(Y+"kos.sh",oku(E+"kos.sh").replace("kabul258/dar9","kabul258/dar10"))
S=oku("/home/user/ofis---y-netimi/docs/devir/2.5.8-SORULAR-17.md")
def soru(n):
    i=S.index(f"## S-258-{n} "); j=S.find("\n## ",i+5); return "#"+S[i:j if j>0 else len(S)].rstrip()+"\n\n**KULLANICININ YANITI: A**\n"
def parca(t,bas,son=None):
    i=t.index(bas); j=t.index(son,i+5) if son else len(t); return t[i:j].rstrip()+"\n"
bas=lambda ad,baslik,dosya:f"""# BAĞIMSIZ KONTROL — {ad}: {baslik}

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `{C}rapor4` (5a69c5bf6; içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `{C}y8` (4c991e449; bu farktan hemen önceki ortak ağaç. Yalnız okunur ve betikle koşulur, içine hiçbir şey yazılmaz: orada tam test sürüyor.)
- ESKİ ağaç: `{C}teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C {C}rapor4 diff 4c991e449 5a69c5bf6 -- {dosya}`
- Fark küçüktür. ÖLÇÜ: düzeltme doğru mu, eksik mi, DÜZELTİRKEN BAŞKA BİR SAYIYI BOZDU MU?
"""
sinir="""- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115, 119, 121'in 4. ve 5. satırı, 123, 129, 131, 135, 137 · S-258-142 (iki faturası TEK taksit kartında olan müşteride, yıl açıkken iade öbür işin taksidinden düşebilir) · S-258-143 (hem alıp hem satılan müşteride
  yıl kilitliyken malın tamamı geri gelince kartında borç kalabilir)"""
g=oku(E+"gider-sirasi.md")
yaz(Y+"gider-sirasi.md",bas("gider-sirasi","Gider Ödemesi kutusundaki beş yanlışın düzeltmesi","server/lib/expense-payment.mjs server/routes/accounts.mjs")+"""
## BU PAKETTEKİ SATIRLAR
- 139 (bu turun yeni kodu). 35 ve 136 dayandığı onaylı kuraldır, 137 böyle kalır.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 139'un beş satırı, sayıları ve sırası değiştirilerek: aynı gün iki / üç ödeme, not ya da tür düzeltip sonra silme, başka cariye taşıma, kutusuz yazıp sonra işaretleme (küçük ve büyük tutarla), ikisini birden silip iki sırayla geri yükleme, aynı kişide üçüncü / dördüncü işaretli ödeme
- hiç dokunulmamış öbür ödemenin gideri değişti mi (değişmemeliyse hatadır) · payı, kendisinden sonraki ödeme yokken ölçülen paya uyan ödeme yerinde kalır: bu kural bir ödemeyi YANLIŞ payda tutuyor mu?
- ekranın kaydetmeden önce söylediği = kaydın yazdığı · 770 toplamı = karşılık satırları · Mutabakat tamam · Kasa / Banka değişmez · cariden para alınmamış ya da TEK işaretli ödemesi olan kişide ÖNCEKİ ve ESKİ ile hiçbir sayı ayrılmaz · kilitli dönem, devredilmiş dosya (programın kendi devri), 2.5.7'de işaretlenmiş eski ödemeler

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

"""+soru(139)+"\n"+parca(g,"### S-258-35 ","## BAŞ MİMAR YORUMLARI").replace(parca(g,"### S-258-138 ","## BAŞ MİMAR YORUMLARI"),"")+"\n"+parca(g,"## BAŞ MİMAR YORUMLARI","- BİLİNEN SINIR")+"""- 139: geri yüklenen ödeme, silinmeden önce bu kuralla yazılmışsa sıradaki yerinde yeniden ölçülür. Kutuyu koyup kaldırmak, daha önce kutusuz yazıldığı için bayat kalmış öbür ödemenin payını da sıraya uydurur (ilk hâline dönmez, doğruya gider).
"""+sinir+""" · işaretli ödemenin tarihini ya da tutarını, cariden alınan parayı ya da mal borcunu SONRADAN düzeltmek öbür ödemeleri yeniden ölçmez · 240'tan çok işaretli ödemesi olan kişide hız.
""")
k=oku(E+"ilk-acilis-kart.md")
yaz(Y+"ilk-acilis-avans.md",bas("ilk-acilis-avans","güncelleme günü Gecikmiş Borç ve Fatura Düzenle'de \"Kalanın Tamamını\"","server/routes/plans.mjs server/lib/invoice-advance.mjs server/routes/invoices.mjs")+"""
## BU PAKETTEKİ SATIRLAR
- 140 ve 141 (bu turun yeni kodu). 81, 92 ve 124 dayandığı onaylı kurallardır.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 140: ESKİ ağacın koduyla veri klasörü üretip (test/helpers.mjs startTestServer, dataDir; `-shm` dosyası kopyalanmaz) AYNI klasörü YENİ ağaçla açın; ölçü: bakiye ve Gecikmiş her gün ESKİ ile aynı (S-258-81 = A'nın kendi sonucu dışında: iadesi / düzeltmesi OLMAYAN müşteride kartın tutarı tek bir faturaya
  eşitse kart o faturanındır, Gecikmiş buna göre değişir). Müşteri çeşitleri: güncellemeden önce iade, faturası büyütülmüş / küçültülmüş, kart tutarı düzeltilmiş ya da indirimli, iadesi silinmiş, iki / üç kart, kapanmış kart, kartı silinip geri yüklenmiş, faturası iptal edilmiş, stok satışlı kart; güncellemeden SONRA aynı
  müşteride iade / ödeme / Düzenle; devredilmiş dosya ve Devri Yenile. İadesi OLMAYAN müşteri yanlışlıkla kuralın dışında kalıyor mu?
- 141: Mevcut Borç kartına bölünmüş faturayı Düzenle'de açınca düğme (`credit` yanıtı) ile kaydedince kalan bakiye: eski borç ödenmiş / ödenmemiş, kart yalnız faturanın / iki borcun, taksidi karttan ya da cariden ödenmiş, avansı olan müşteri, faturanın vadesi taksitlerden önce / sonra, fatura tutarı Düzenle'de
  değiştirilerek; kartı olmayan ve kendi formundan taksitli faturada ÖNCEKİ ile hiçbir sayı ayrılmamalı. Aynı ölçü alış faturası ve makbuzda.

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

"""+soru(140)+"\n"+soru(141)+"\n"+parca(k,"### S-258-81 ","### S-258-126")+"\n"+parca(k,"### S-258-124 ","### S-258-31")+"""
## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- GERİLEME ARAMASI en önemli ölçüdür: 2.5.7'de ya da ÖNCEKİ ağaçta doğru olan bir sayı YENİ'de yanlışsa uç durum bile olsa yazın.
- 140: güncellemeden önce kartlarından birinin tutarı değişmiş ya da kartın faturasından iade yazılmış müşterinin BÜTÜN eski Mevcut Borç kartları "borcu bilinmiyor" sayılır; 2.5.7'deki sayı sürer. Bu müşteride S-258-81'in yeni kuralı eski kartlara uygulanmaz.
- 141: düğme, faturayı kendi gününde ve kendi tutarıyla ölçer; o faturayı taksitlendiren Mevcut Borç kartı ölçüde bu faturanın kartıdır.
"""+sinir+""" · süren taksidi olan müşterinin aynı gün verdiği kapora (124'ün bedeli) · silinmiş borcun güncellemeden sonra geri yüklenmesinde kart izi (doğrulanmadı).
""")
j=oku(C+"dar9/is-akisi.js")
j=j.replace("sekizinci-dalga","dokuzuncu-dalga").replace("2.5.8: S-258-133, 134, 136 ve 2.5.7 verisinin ilk açılışı; üç bağımsız inceleme (son)","2.5.8: S-258-139, 140, 141 düzeltmelerine dar kontrol; iki bağımsız inceleme").replace("/dar9'","/dar10'").replace("[['sira-iade'], ['ilk-acilis-kart'], ['gider-sirasi']]","[['gider-sirasi'], ['ilk-acilis-avans']]").replace('"dar9-','"dar10-')
yaz(C+"dar10/is-akisi.js",j); yaz(Y+"is-akisi.js",j)
