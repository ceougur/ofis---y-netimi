# kose-o.py — 117 C9'dan eksiltilmiş köşe: şüpheli cari + Ocak'ta TAMAMI ödenen fatura + aynı faturaya iade. Her durum ayrı şirket (duran devir ötekini gizlemesin).
import json,subprocess,os,sys
D='/root/destek-ortam/254-hazirlik/d1t2'; A='/root/destek-ortam/ana-yk'
F=lambda ad,qty,vade,gun:dict(tur='fatura',c='C0',gun=gun,ad=ad,qty=qty,vade=vade,pesin=0)
S=lambda oran,gun='2026-12-20':dict(tur='supheli',c='C0',gun=gun,oran=oran)
T=lambda t,hedef='F1',gun='2027-01-03':dict(tur='tahsilat',c='C0',gun=gun,t=t,hedef=hedef)
I=lambda gun='2027-01-04',hedef='F1',qty=1:dict(tur='iade',c='C0',gun=gun,hedef=hedef,qty=qty)
UC=[F('F0',12,'2026-12-08','2026-07-21'),F('F1',2,'2026-12-28','2026-10-26'),F('F2',5,'2026-12-15','2026-10-28')]
V=[('tek fatura 200, 100 şüpheli; 200 ödenir, 1 iade',[F('F1',2,'2026-12-28','2026-10-26'),S(.9),T(200),I()]),
 ('üç fatura, 900 şüpheli; F1 tam ödenir, 1 iade',UC+[S(.5),T(200),I()]),
 ('üç fatura, 1900 (hepsi) şüpheli; F1 tam ödenir, 1 iade',UC+[S(1),T(200),I()]),
 ('aynısı, iade devirden SONRA',UC+[S(1),T(200),I('2027-01-08')]),
 ('aynısı, tahsilat BAĞSIZ, 1 iade',UC+[S(1),T(200,''),I()]),
 ('aynısı, önce iade sonra kalan 100 ödenir',UC+[S(1),I('2027-01-02'),T(100)]),
 ('şüpheli YOK; F1 tam ödenir, 1 iade',UC+[T(200),I()])]
if os.environ.get('SET')=='s': # iade + iki bağlı ödeme (117 C9'un küçüğü): devirden önce / sonra; kilitli devirsiz ikiz
    IKI=[S(.5),S(.9,'2026-12-22')]; TEK=[S(1)]
    V=[('Ocak: 200 → F1, F1 iade, 900 → F0 (iki kayıt)',UC+IKI+[T(200),I('2027-01-03'),T(900,'F0','2027-01-04')]),
     ('devirden SONRA aynısı (iki kayıt)',UC+IKI+[T(200,gun='2027-01-08'),I('2027-01-09'),T(900,'F0','2027-01-10')]),
     ('devirden SONRA, tek kayıt 1.800',UC+[S(.95)]+[T(200,gun='2027-01-08'),I('2027-01-09'),T(900,'F0','2027-01-10')]),
     ('devirden SONRA, yalnız 200 → F1 ve iade, sonra kalan',UC+IKI+[T(200,gun='2027-01-08'),I('2027-01-08')]),
     ('devirden SONRA önce iade sonra 200 → F1',UC+IKI+[I('2027-01-08'),T(200,gun='2027-01-09')])]
if os.environ.get('SET')=='g': # iade ÖNCE, sonra faturanın açığından fazla bağlı ödeme
    IKI=[S(.5),S(.9,'2026-12-22')]
    V=[('Ocak: F1 iade 100, sonra 200 → F1 (açığı 100), 900 → F0',UC+IKI+[I('2027-01-02'),T(200,gun='2027-01-03'),T(900,'F0','2027-01-04')]),
     ('devirden SONRA aynısı',UC+IKI+[I('2027-01-07'),T(200,gun='2027-01-08'),T(900,'F0','2027-01-10')]),
     ('devirden SONRA, 900 yok',UC+IKI+[I('2027-01-07'),T(200,gun='2027-01-08')]),
     ('şüpheli yok, Ocak',UC+[I('2027-01-02'),T(200,gun='2027-01-03'),T(900,'F0','2027-01-04')]),
     ('Ocak: iade yok; 600 → F1 (açığı 200), 900 → F0',UC+IKI+[T(600,gun='2027-01-03'),T(900,'F0','2027-01-04')])]
if os.environ.get('SET')=='b': # duran iki sınıfta çözüm: bağ kaldırılınca devir geçiyor mu
    IKI=[S(.5),S(.9,'2026-12-22')]; AL=lambda q,gun,ad='A0':dict(tur='alis',c='C0',gun=gun,qty=q,ad=ad)
    CS=[AL(5,'2026-04-25'),F('F1',9,'2026-12-03','2026-07-12'),F('F0',3,'2026-10-01','2026-08-04'),I('2026-12-03','F1'),S(.7)]
    V=[('iadeli F1, 200 BAĞSIZ, 900 → F0',UC+IKI+[I('2027-01-02'),T(200,'','2027-01-03'),T(900,'F0','2027-01-04')]),
     ('iadeli F1, 100 → F1 + 100 BAĞSIZ, 900 → F0',UC+IKI+[I('2027-01-02'),T(100,'F1','2027-01-03'),T(100,'','2027-01-03'),T(900,'F0','2027-01-04')]),
     ('alışlı müşteri: 400 → F1',CS+[T(400,'F1','2027-01-03')]),
     ('alışlı müşteri: 400 BAĞSIZ',CS+[T(400,'','2027-01-03')]),
     ('alışlı müşteri: 300 → F1 + 100 bağsız',CS+[T(300,'F1','2027-01-03'),T(100,'','2027-01-03')]),
     ('alışlı müşteri: 400 → F1 devirden SONRA',CS+[T(400,'F1','2027-01-08')])]
kod={'yeni':f'{A}/d1t2-254','v253':f'{A}/son3'}
if len(sys.argv)>1: V=[V[int(x)] for x in sys.argv[1].split(',')]
os.makedirs(f'{D}/cikti-t',exist_ok=True)
for i,(ad,L) in enumerate(V):
    o={}
    for k,(agac,dev,kilitsiz) in {'ikiz':(kod['yeni'],0,1),**({'kilitli':(kod['yeni'],0,0)} if os.environ.get('SET') in ('s','g','b') else {}),'yeni':(kod['yeni'],1,0),'v253':(kod['v253'],1,0)}.items():
        tmp=f'{D}/tmp/kose-{i}-{k}'; os.makedirs(tmp,exist_ok=True); c=f'{D}/cikti-t/kose-{i}-{k}.json'
        if os.path.exists(c): os.remove(c)
        e=dict(os.environ,TMPDIR=tmp,ISLER=json.dumps(L),KILITSIZ=str(kilitsiz),HUKUK_LICENSE_URL='http://127.0.0.1:9',NODE_NO_WARNINGS='1',TZ='Europe/Istanbul')
        r=subprocess.run(['timeout','-k','5','120','node','--no-warnings',f'{D}/kos.mjs',agac,str(dev),'1','1',c,'0'],env=e,capture_output=True,text=True)
        o[k]=json.load(open(c)) if os.path.exists(c) else {'hata':(r.stdout+r.stderr)[-300:]}
    print(f'== {ad}')
    for k,x in o.items():
        n=[(y.get('baslik'),(y.get('neOldu') or '')[-330:]) for y in (x.get('devir') or {}).get('nedenler') or []]
        d=' || '.join((f"{et}: "+str({a:((x.get('oku') or {}).get(et) or {}).get('C0',{}).get(a) for a in('bakiye','gecikmis','supheli','af')})) for et in('once','sonra'))
        g=(x.get('genel') or {}).get('sonra') or {}; kr=' M:'+str(g.get('mutabakat'))[:160]+' H:'+str(g.get('hesaplar'))
        ad_=[(q[3:],v) for q,v in (x.get('adim') or {}).items() if not str(v).startswith('ok')]
        if os.environ.get('SET') in ('s','g','b'): d+=kr+(' RET:'+str(ad_)[:300] if ad_ else '')
        print('  ',k.ljust(5),'DURDU '+str(n)[:420] if n else d[:900], str(x.get('hata') or '')[:200])
