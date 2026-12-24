# Bakım 4'ün iki görev metni (cari 53 / kb-5, muhasebe 26 / mb-4): bakım 3'ün metinlerinden; kullanım: python3 -I kahin-uret-4.py <taban commit (iki kâhinin birleşik ağacı)> <girdi commit'i>
import sys
D="/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/"; TABAN,GIRDI=sys.argv[1:3]
def degis(t,cift):
    for a,b in cift:
        assert t.count(a)>=1,a[:120]; t=t.replace(a,b)
    return t
ortak=[("ac3fc719d",TABAN),("yuk-yer.sh timeout","yuk-yer.sh timeout")]
kb=open(D+"kod-kb-4-istem.txt",encoding="utf-8").read()
kb=degis(kb,[("kb-4","kb-5"),("CARİ KÂHİNİ BAKIMI 52","CARİ KÂHİNİ BAKIMI 53"),("Gider Ödemesi'nin borç sırasındaki yeri ve ölçüsü (girdinin §6'sı)","Gider Ödemesi'nin ÖLÇÜSÜ (bakım 52'de sana yanlış verilen yorumun düzeltilmesi)"),("HEDEF SÜRE: ana yanıt 40 dakikada","HEDEF SÜRE: ana yanıt 30 dakikada"),("ANA YANIT ≤ 40 dk","ANA YANIT ≤ 30 dk"),
 ("show 248f0cc6c:docs/devir/2.5.5-DEVAM/kahin-3-girdi.md`, yalnız başlığı, OKUMA KURALI ve §6 (öbür bölümler muhasebe kâhininindir, okunmaz)",f"show {GIRDI}:docs/devir/2.5.5-DEVAM/kahin-4-girdi.md` (TAMAMI) ve onun andığı `git -C /home/user/ofis---y-netimi show 248f0cc6c:docs/devir/2.5.5-DEVAM/kahin-3-girdi.md` dosyasının yalnız §6'sı"),
 ("§61 Y49-5 … Y49-7 ve dizinin","§61 Y49-5 … Y49-7, §64 (bakım 52) ve dizinin"),("'## 64. 2.5.5 — Cari kâhini bakımı 52 (Gider Ödemesi: önce açık borç, en son alınan para)'","'## 65. 2.5.5 — Cari kâhini bakımı 53 (Gider Ödemesi: açık borç, o gün AÇIK duran kalemlerdir)'"),
 ("girdinin altı örneği `gp08` … (biri ay ay dört ödeme; her kontrolde bakiye, gider, Alacak Yaz'ın / faturanın kalanı)","girdinin DEĞİŞEN 2. örneği (var olan senaryosu elle yeniden yazılır, eski beklenen yorumda durur) ve yeni 7 – 10. örnekleri (`gp15` …; baştan ve sonradan; her kontrolde bakiye, gider, faturanın kalanı, açık kalemler)"),
 ("en az iki yeni mutant","en az üç yeni mutant (biri kapanmış çifti yeniden açan, biri iadenin tamamını borç sayan)")])
mb=open(D+"kod-mb-3-istem.txt",encoding="utf-8").read()
mb=degis(mb,[("mb-3","mb-4"),("MUHASEBE KÂHİNİ BAKIMI 25 / K-D 13","MUHASEBE KÂHİNİ BAKIMI 26 / K-D 14"),("Bu, 2.5.5'in üçüncü bakımıdır: modele hiç verilmemiş ya da eksik okunmuş kararlar (TOPLU KÂHİN BAKIMI); önceki bakımların üstüne yalnız girdideki bölümler eklenir. HEDEF SÜRE: ana yanıt 60 dakikada.","Bu KÜÇÜK bir düzeltmedir: TEK konu, Gider Ödemesi'nin ÖLÇÜSÜ (bakım 25'te sana yanlış verilen yorumun düzeltilmesi). HEDEF SÜRE: ana yanıt 35 dakikada."),("ANA YANIT ≤ 60 dk","ANA YANIT ≤ 35 dk"),
 ("girdin (tamamı): `git -C /home/user/ofis---y-netimi show 248f0cc6c:docs/devir/2.5.5-DEVAM/kahin-3-girdi.md` (başındaki OKUMA KURALI bağlayıcı)",f"girdin (tamamı): `git -C /home/user/ofis---y-netimi show {GIRDI}:docs/devir/2.5.5-DEVAM/kahin-4-girdi.md` (başındaki OKUMA KURALI bağlayıcı) ve onun andığı `git -C /home/user/ofis---y-netimi show 248f0cc6c:docs/devir/2.5.5-DEVAM/kahin-3-girdi.md` dosyasının yalnız §6'sı"),
 ("girdinin konularının bölümleri: İ15-1, İ21-6, İ22-2, İ22-5, İ23-14, Ü15, W18)","Gider Ödemesi'nin bölümleri: bakım 15 İ15-1 ve bakım 25'in §6 maddeleri)"),("'## Kâhin bakımı 25 / K-D 13 (2.5.5)'","'## Kâhin bakımı 26 / K-D 14 (2.5.5)'"),
 (" §1 için s160'ın verisiyle yalnız İLERİ alınan kilit senaryosu, §6 için girdinin altı örneği ayrı senaryolar olur; değişen eski beklenti (s67, s127, s159, 'Biten Ay Mahsupsuz' ve 'Kural Farkı Düzeltildi' satırları, s150) elle yeniden yazılır, eski satır yorumda durur."," Girdinin DEĞİŞEN 2. örneğinin var olan senaryosu elle yeniden yazılır (eski satır yorumda durur), yıl sınırı hâli kilitli, devirli ve ikisi de olmayan üç senaryoyla; yeni 7 – 10. örnekler ayrı senaryolar olur (baştan ve sonradan)."),
 ("+ her bölüme en az bir yeni mutant","+ en az üç yeni mutant (biri kapanmış çifti yeniden açan, biri iadenin tamamını borç sayan)")])
for ad,m in (("kb-5",kb),("mb-4",mb)):
    m=m.replace("ac3fc719d",TABAN).replace("bash /root/destek-ortam/yuk-yer.sh","YER=4 bash /root/destek-ortam/yuk-yer.sh")
    assert "kb-4" not in m and "mb-3" not in m and TABAN in m and GIRDI in m
    open(D+f"kod-{ad}-istem.txt","w",encoding="utf-8").write(m); print(ad,len(m))
