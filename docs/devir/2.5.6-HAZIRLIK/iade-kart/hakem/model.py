# Hakem: programı görmeden yazılmış cari modeli. Kullanım: model.py <diziler.json> <çıktı.json> [model klasörü]
import sys,json,importlib.util
K=sys.argv[3] if len(sys.argv)>3 else '/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/cari'
s=importlib.util.spec_from_file_location('m',K+'/model.py'); M=importlib.util.module_from_spec(s); sys.dont_write_bytecode=True; s.loader.exec_module(M)
from datetime import date,timedelta
g=lambda n:(date(2026,8,1)+timedelta(days=n)).isoformat()
out=[]
for E in json.load(open(sys.argv[1])):
    A=[dict(id='z',islem='cari_ac',ad='X',isim='Hakem',tarih='2026-07-01',tur='diger')]; O=[]
    for i,e in enumerate(E):
        t,n,d=e['tur'],e['n'],g(e['gun'])
        if t in('satis','alis'): A.append(dict(id=f'f{i}',islem='fatura',ad=f'F{i}',cari='X',tur=t,tutar=str(n*1000),adet=n,tarih=d))
        elif t=='iade': A.append(dict(id=f'i{i}',islem='iade',ad=f'R{i}',fatura=f"F{e['ref']}",adet=n,tarih=d))
        elif t in('borc','alacak'): A.append(dict(id=f'b{i}',islem=t,cari='X',tutar=str(n*1000),tarih=d))
        elif t=='in': A.append(dict(id=f't{i}',islem='tahsilat',cari='X',tutar=str(n*1000),tarih=d))
        else:
            A.append(dict(id=f'o{i}',islem='odeme',cari='X',tutar=str(n*1000),tarih=d,**({'gider':True} if t=='G' else {})))
            if t=='M': A.append(dict(id=f'y{i}',islem='odeme_duzenle',odeme=f'o{i}',gider=True))
            if t in 'GM': O.append((i,n))
    try:
        m=M.Model(dict(dil='destekofis-cari/3',ad='h',bugun='2026-12-20',adimlar=A),0,'2.5.0'); m.kos()
        out.append(dict(gider=[n*1000-(m.odemeler[f'o{i}'].get('acik') or 0)//100 for i,n in O],bakiye=m.bakiye('X')//100,sus=bool(m.sus_dkm)))
    except Exception as x: out.append(dict(hata=repr(x)[:200]))
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False); print(len(out),'sus',sum(1 for x in out if x.get('sus')),'hata',sum(1 for x in out if 'hata' in x),[x['hata'] for x in out if 'hata' in x][:2])
