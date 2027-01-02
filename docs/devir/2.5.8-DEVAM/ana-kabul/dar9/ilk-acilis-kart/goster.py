import json,sys,os
from datetime import date,timedelta
d=sys.argv[1]
L=lambda f: json.load(open(f)) if os.path.exists(f) else None
e=L(d+'/O.json'); n=L(d+'-yeni/O.json'); p=L(d+'-onceki/O.json'); uy=L(d+'/yeni.json'); up=L(d+'/onceki.json')
S={'ESKİ':e and e['g1'],'ÖNC':p and p['g1'],'YENİ':n and n['g1'],'yükÖNC':up and up['ilk'],'yükYENİ':uy and uy['ilk']}
for no in sys.argv[2:]:
    c=[x for x in e['O'] if x['no']==no][0]
    print('==',no,c['ad'],'both' if int(no[1:])%5==4 else '')
    for l in c['log']:
        if ' OK' in l:
            g,ad,a=l[:-3].split(' ',2); a=json.loads(a); a['vade']=str(date(2026,9,1)+timedelta(a.pop('v'))); print('  ',g,ad,a['t'],{k:a[k] for k in a if k!='t'})
    for ad,s in S.items():
        if s:
            v=s[no]; print('  %-8s'%ad,v['bakiye'],v['gecikmis'],v['kart'],v['fat'],[r.split('|')[6:8] for r in v['rapor']])
