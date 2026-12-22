# -*- coding: utf-8 -*-
import json
D='test/bagimsiz/cari/senaryolar/'
A=[]
def f(c,ilk): A.append({"id":"f-"+c,"islem":"fatura","ad":"F"+c,"cari":c,"tutar":"900","tarih":"2026-12-01","adet":3,"taksit":{"sayi":3,"ilkVade":ilk}})
C=["XA","XC","XL","XB","XK","XP"]
for c in C: A.append({"id":"c-"+c,"islem":"cari_ac","ad":c,"isim":"Kb47 "+c,"tarih":"2026-09-01"})
for c in C: f(c,"2026-12-20" if c=="XP" else "2027-02-01")
for c in ("XA","XB"): A.append({"id":"t-"+c,"islem":"tahsilat","cari":c,"tutar":"300","tarih":"2026-12-10"})
A.append({"id":"e-XC","islem":"evrak","ad":"EXC","cari":"XC","tur":"cek","tutar":"300","tarih":"2026-12-10"})
for c in ("XL","XK"): A.append({"id":"t-"+c,"islem":"kart_tahsilat","cari":c,"fatura":"F"+c,"tutar":"300","tarih":"2026-12-10"})
for c in ("XA","XC","XL","XB","XK"): A.append({"id":"d-"+c,"islem":"fatura","ad":"D"+c,"cari":c,"tutar":"200" if c in ("XL","XK") else "1000","tarih":"2026-12-11"})
def i(c,n): A.append({"id":"i-"+c,"islem":"iade","ad":"I"+c,"fatura":"F"+c,"adet":n,"tarih":"2027-01-10"})
def k(n): A.append({"id":n,"islem":"kontrol","gecikmis":True})
i("XA",3); i("XC",3); i("XL",3); k("k1")
A.append({"id":"s-XA","islem":"hareket_sil","hareket":"t-XA"})
A.append({"id":"x-XC","islem":"karsiliksiz","evrak":"EXC","tarih":"2027-01-12"})
k("k2")
A.append({"id":"kilit","islem":"donem_kilitle","tarih":"2026-12-31"})
A.append({"id":"t-XP","islem":"tahsilat","cari":"XP","tutar":"300","tarih":"2027-01-05"})
i("XB",3); i("XK",3); i("XP",1); k("k3")
A.append({"id":"kilit0","islem":"donem_kilitle","tarih":""}); k("k4")
A.append({"id":"s-XB","islem":"hareket_sil","hareket":"t-XB"})
A.append({"id":"s-XP","islem":"hareket_sil","hareket":"t-XP"}); k("k5")
E={}
def b(k,c,top,kal,bak,gec,d=None,ia=0,fa=None):
    E["%s:kart:fatura:F%s:toplam"%(k,c)]=top; E["%s:kart:fatura:F%s:kalan"%(k,c)]=kal
    E["%s:cari:%s:bakiye"%(k,c)]=bak; E["%s:cari:%s:gecikmis"%(k,c)]=gec
    E["%s:fatura:F%s:acik"%(k,c)]=kal
    if d is not None: E["%s:fatura:D%s:acik"%(k,c)]=d
    E["%s:fatura:I%s:acik"%(k,c)]=ia
for x in ("s-XA","x-XC","i-XB","i-XK","i-XP","kilit0","s-XB","s-XP"): E["adim:%s:durum"%x]="ok"
for c in ("XA","XC"):
    b("k1",c,0,0,70000,70000,70000); b("k2",c,0,0,100000,100000,100000)
b("k3","XB",90000,0,70000,70000,70000); b("k4","XB",0,0,70000,70000,70000); b("k5","XB",0,0,100000,100000,100000)
b("k1","XL",30000,0,-10000,0,0)
b("k3","XK",90000,0,-10000,0,0); b("k4","XK",30000,0,-10000,0,0)
b("k3","XP",90000,30000,30000,0); b("k4","XP",60000,30000,30000,0); b("k5","XP",60000,60000,60000,0)
for kk,v in zip(("k1","k2","k3","k4","k5"),(120000,90000,120000,120000,60000)): E[kk+":kasa"]=v
ac=("2.5.3 bakım 47 (KARARLAR §59 Y47-1 / Y47-3 / Y47-5; KULLANICI 22.12.2026 'Önerini uygula, kuralı geri al' — KS41-3 = A geri alındı): taksitli satış iade edildikten SONRA, kart seçilmeden alınmış ödeme kalkarsa (tahsilat silinir / "
"çek karşılıksız çıkar) iade edilmiş mal yeniden borç OLMAZ. F'ler 01.12.2026 900 (3 adet × 300; t1 01.02, t2 01.03, t3 01.04.2027; yalnız XP'de t1 20.12, t2 20.01, t3 20.02); D 11.12 açık hesap 1.000. k1 / k2'de Dönem Kilidi HİÇ yok; sonra "
"kilit 31.12.2026 (k3), kaldırılır (k4), ödeme silinir (k5). Beklenenler ELLE (kâhin koşulmadan). "
"XA (kilitsiz): 10.12 serbest 300, 10.01 tam iade → k1 Toplam 0 / Kalan 0, bakiye 1.000 + 900 − 300 − 900 = 700, gecikmiş 700 (D), iade açık 0; tahsilat silinir → k2 Toplam 0 / Kalan 0, bakiye 1.000, gecikmiş 1.000, D 1.000. "
"XC: aynı kurgu çekle; karşılıksız → aynı sayılar. XB (iade kilit VARKEN, kilit sonra kalkmış): kayıt t2 + t3, k3 Toplam 900 (kilitliyken küçülmez); k4 kayıt 600 + artan 300 → Toplam 0; tahsilat silinir → k5 Toplam 0 / Kalan 0, bakiye 1.000, "
"gecikmiş 1.000. XL (kilitsiz) ve XK (kilit varken → kalkmış): 300 faturanın KENDİ kartına, D 200 → tam iadeden (XK'de kilit kalktıktan) sonra da kartta kalır (Toplam 300, Kalan 0); artan 300 carinin avansı → D 200 kapanır, 100 avans: bakiye 200 + 900 − 300 − 900 = −100, "
"gecikmiş 0, iade belgesi açık 0. XP (Y41-1 (d) — kayıt hangi taksiti kestiğini söyler): kilit, 05.01 serbest 300, 10.01 iade 1 adet → kayıt t1; "
"k4 Toplam 600 / Kalan 300, bakiye 300, gecikmiş 0; tahsilat silinir → k5 Kalan 600, bakiye 600, gecikmiş 0 (t1 iadeyle çıktı; t2'nin vadesi 20.01 = bugün). Kasa 1.200 / 900 / 1.200 / 1.200 / 600. "
"DERS 59 — hangi yanlış kod bu testi geçerdi? Ödenmiş taksiti kilitsiz iadede kartta tutan (499): XA k1 Toplam 300, k2 Kalan 300, D 700, gecikmiş 700 (t1 01.02'de vadeli) → kırmızı; aynı kuralı yalnız kilidi kalkmış iadede sürdüren (500): XB k4 "
"Toplam 300, k5 Kalan 300 → kırmızı; karttan alınmış parayı da çıkaran (kilitsiz 487: XL k1 Toplam 0; kilit kalkınca 501: XK k4 Toplam 0) → kırmızı; aşan kısmı iade belgesinde açık gösteren (kilitsiz 475: IXL 100; kilit kalkınca 483: IXK k4 100) → kırmızı; kilitliyken küçülten (443): k3 Toplam → kırmızı; küçülmeyi kayıt yerine yazıldığı anki kilitsiz plandan kuran (476): XP k5 gecikmiş 300 → "
"kırmızı; 'bugün'ü 21.01 okuyan (gece yarısı İstanbul ↔ UTC): XP k5 gecikmiş 300 → kırmızı. Ayırt edemediği: bakiye her okumada AYNI; serbest paranın açığı AŞMAYAN iadede hangi taksiti kartta tuttuğu (KS47-1) burada kurulmaz.")
json.dump({"dil":"destekofis-cari/3","ad":"k47-01-c5c-ks41-3-geri-alindi-odeme-sonradan-kalkar","bugun":"2027-01-20","aciklama":ac,"dayanak":"KARARLAR §59 Y47-1, Y47-2, Y47-3, Y47-5; §53 Y41-1 (d)","adimlar":A,"elleBeklenen":E},
 open(D+"k47-01-c5c-ks41-3-geri-alindi-odeme-sonradan-kalkar.json","w",encoding="utf8"),ensure_ascii=False,indent=1)
