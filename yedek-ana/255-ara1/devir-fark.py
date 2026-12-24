# devir-fark.py <joker> [öneki,…] [satır sayısı]: devirli koşunun açıklanmamış / program / kâhin satırları; devirden sonraki raporlar (yeni_yil) ayrı sayılır
import json,glob,sys,collections
KOTU={"SINIFLANMADI","P","K","R"}
sec=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2]!='-' else None; N=int(sys.argv[3]) if len(sys.argv)>3 else 6
T=collections.Counter(); say=collections.Counter()
for f in sorted(glob.glob(sys.argv[1])):
    d=json.load(open(f,encoding='utf-8')); ad=f.split('/')[-1][:-10]; r=[]
    if sec and not any(ad.startswith(x) for x in sec): continue
    for rn,rp in (d.get('raporlar') or {}).items():
        y='YY ' if rp.get('yeni_yil') else ''
        for s in rp.get('satirlar') or []:
            if y: say['yeni yıl satırı '+s['sinif']]+=1
            if set(str(s.get('sinif')).split('/'))&KOTU: r.append((y+rn,s.get('alan'),str(s.get('anahtar'))[:40],s['sinif'],str(s.get('kahin'))[:90],str(s.get('program'))[:90],(s.get('aciklama') or '')[:60]))
    for s in d.get('son') or []:
        if set(str(s.get('sinif')).split('/'))&KOTU: r.append(('SON',s.get('alan'),s.get('anahtar'),s['sinif'],s.get('kahin'),s.get('program'),''))
    for s in d.get('redler') or []:
        if s['sonuc']!='AYNI' and s.get('sinif') not in ('U','OLCULEMEDI'): r.append(('RED '+str(s['no'])+' '+s['tur'],s['sonuc'],s.get('sinif') or '-','',str(s.get('kahin'))[:120],str(s.get('program'))[:260],''))
    for s in d.get('adim_farklari') or []:
        if s['sinif'] in KOTU: r.append(('ADIM '+str(s['no']),s['olay_turu'],s.get('id'),s['sinif'],'',str(s['degisim'])[:150],''))
    for k,v in d['degismezler'].items():
        if v is False and not k.startswith('kahin'): r.append(('DEGISMEZ',k,'','-','','',''))
    b=sum(1 for u in d.get('uygulanamayan') or [] if u['durum']=='bekleyen')
    u=[(x['no'],x['tur'],x['durum'],x.get('sinif'),str(x.get('neden'))[:110]) for x in d.get('uygulanamayan') or [] if x['durum']!='bekleyen' and x.get('sinif')!='U']
    say['bekleyen olay']+=b; say['senaryo']+=1
    if r or u: T[ad]=len(r); print(f"## {ad}: {len(r)} · bekleyen {b}")
    for x in r[:N]: print('   ',x)
    for x in u[:3]: print('    OLAY',x)
print(dict(say)); print(sum(T.values()),'satır',len(T),'senaryo')
