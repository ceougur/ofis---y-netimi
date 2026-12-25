# Bağımsız cari modeli (bakım 53) iade + alınan para hücrelerinde ne diyor? (programa bakmadan yazılmış model)
import sys,json,importlib.util
s=importlib.util.spec_from_file_location('m','/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/cari/model.py'); M=importlib.util.module_from_spec(s); s.loader.exec_module(M)
def sat(i,ad,t,g): return dict(id=i,islem='fatura',ad=ad,cari='X',tur='satis',tutar=str(t),tarih=g)
def al(i,ad,t,g): return dict(id=i,islem='fatura',ad=ad,cari='X',tur='alis',tutar=str(t),tarih=g)
def iade(i,ad,f,g,t=None):
    d=dict(id=i,islem='iade',ad=ad,fatura=f,tarih=g)
    if t: d['tutar']=str(t)
    return d
def p(i,tur,t,g,**k): return dict(id=i,islem=tur,cari='X',tutar=str(t),tarih=g,**k)
H={
 'B-1 satış10 iade10 al50 G20':[sat('a','F',10000,'2026-09-01'),iade('b','R','F','2026-09-05'),p('c','tahsilat',50000,'2026-09-10')],
 'B-5 al50 satış10 iade10 G20':[p('c','tahsilat',50000,'2026-08-20'),sat('a','F',10000,'2026-09-01'),iade('b','R','F','2026-09-05')],
 'T8 satış10 iade4 al10 G12':[sat('a','F',10000,'2026-09-01'),iade('b','R','F','2026-09-05',4000),p('c','tahsilat',10000,'2026-09-06')],
 'T10 satış10 iade1 al9 al50 G20':[sat('a','F',10000,'2026-09-01'),iade('b','R','F','2026-09-05',1000),p('c','tahsilat',9000,'2026-09-06'),p('d','tahsilat',50000,'2026-09-08')],
 'örnek9 satış10 al6 iade10 G12':[sat('a','F',10000,'2026-09-01'),p('c','tahsilat',6000,'2026-09-02'),iade('b','R','F','2026-09-05')],
 'B-6 al6 alış12 alışiade3 G20':[p('c','tahsilat',6000,'2026-09-01'),al('a','F',12000,'2026-09-05'),iade('b','R','F','2026-09-10',3000)],
 'kısmi al50 sonra satış10 iade4 G20':[p('c','tahsilat',50000,'2026-08-20'),sat('a','F',10000,'2026-09-01'),iade('b','R','F','2026-09-05',4000)],
}
G={'B-1 satış10 iade10 al50 G20':20000,'B-5 al50 satış10 iade10 G20':20000,'T8 satış10 iade4 al10 G12':12000,'T10 satış10 iade1 al9 al50 G20':20000,'örnek9 satış10 al6 iade10 G12':12000,'B-6 al6 alış12 alışiade3 G20':20000,'kısmi al50 sonra satış10 iade4 G20':20000}
for ad,A in H.items():
    A=[dict(id='z',islem='cari_ac',ad='X',isim='Hücre',tarih='2026-08-01',tur='diger')]+A
    out=[]
    for yol in ('baştan','sonradan'):
        ek=[p('o','odeme',G[ad],'2026-09-20',gider=True)] if yol=='baştan' else [p('o','odeme',G[ad],'2026-09-20'),dict(id='y',islem='odeme_duzenle',odeme='o',gider=True)]
        try:
            m=M.Model(dict(dil='destekofis-cari/3',ad='h',bugun='2026-12-20',adimlar=A+ek),0,'2.5.0'); m.kos(); a=m.odemeler['o'].get('acik')
            out.append(f"{yol}: açık {None if a is None else a/100:g} gider {None if a is None else G[ad]-a/100:g} bakiye {m.bakiye('X')/100:g}{' SUS' if m.sus_dkm else ''}")
        except Exception as e: out.append(f'{yol}: HATA {e!r}'[:200])
    print(ad,'|',' | '.join(out))
