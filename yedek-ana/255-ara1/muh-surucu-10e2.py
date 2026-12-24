# Sürücü bakımı 10e (2): düzensiz vadeli Excel kartı modele programa girilen hâliyle (ilk vade + n ay) verilir; iki muafiyet kuralı kalkar.
import json,re
D='/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/muhasebe-surucu/'
t=open(D+'karsilastir.py',encoding='utf-8').read()
a='''# ------------------------------------------------------------------------------------------------ 1. bugünkü kural değişimleri (DEĞİŞİM tablosu)
'''
assert t.count(a)==1
b='''# SÜRÜCÜ BAKIMI 10e — EXCEL KARTININ VADE DÜZENİ: Excel / Sheets yüklemesi kartı "Toplam + Taksit Sayısı + İlk Vade"den AYLIK taksitlerle kurar; düzensiz vadeli kart programa girilemez.
# Modele programa GERÇEKTEN girilen kart verilir (ilk vade + n ay, tutarlar aynı) ve beklenen raporlar modelin kendi koşusundan alınır (öz denetim yukarıda senaryonun kendi hâliyle koştu;
# yalnız bellekteki kopya, kâhinin dosyasına yazılmaz). Önceki bakımlar bu satırları ÖLÇÜLEMEDİ sayıyordu.
def ay_sonrasi(gun, n):
    y, a, g = (int(x) for x in gun.split("-"))
    y, a = y + (a - 1 + n) // 12, (a - 1 + n) % 12 + 1
    son = [31, 29 if y % 4 == 0 and (y % 100 or y % 400 == 0) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][a - 1]
    return f"{y:04d}-{a:02d}-{min(g, son):02d}"


VADE_ESLE = {}
for i_, o_ in enumerate(S["olaylar"], start=1):
    t_ = o_.get("taksitler") or []
    y_ = [dict(x_, vade=ay_sonrasi(t_[0]["vade"], n_)) for n_, x_ in enumerate(t_)]
    if o_["tur"] == "taksit_excel" and y_ != t_:
        VADE_ESLE[i_] = {"senaryo": [x_["vade"] for x_ in t_], "programa_girilen": [x_["vade"] for x_ in y_]}
        S["olaylar"][i_ - 1] = dict(o_, taksitler=y_)
if VADE_ESLE:
    for d_ in list(B["dallar"]):
        B["dallar"][d_] = dict(B["dallar"][d_], **json.loads(json.dumps(M.Model(json.loads(json.dumps(S)), M.Kurallar.etiketten(d_)).kos())))

'''
t=t.replace(a,b+a)
c='    "redler": redler, "adim_farklari": adim_farklari,'
assert t.count(c)==1
t=t.replace(c,'    **({"vade_esleme": VADE_ESLE} if VADE_ESLE else {}),\n'+c)
open(D+'karsilastir.py','w',encoding='utf-8').write(t)
s=open(D+'siniflama.json',encoding='utf-8').read(); n0=len(json.loads(s)['kurallar'])
yeni=[x for x in s.split('\n') if not re.search(r'"kod": "OLC-S1(26|47)-EXCEL-DUZENSIZ-VADE',x)]
y='\n'.join(yeni); k=len(json.loads(y)['kurallar']); print('kural',n0,'→',k)
open(D+'siniflama.json','w',encoding='utf-8').write(y)
