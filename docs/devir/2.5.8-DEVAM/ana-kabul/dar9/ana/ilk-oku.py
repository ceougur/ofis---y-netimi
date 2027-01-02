import sys
bas='';g={}
for l in sys.stdin:
    if l.startswith('=='): bas=l.strip(); continue
    if l.startswith('RED') or 'Error' in l: print(l.strip()[:200]); continue
    p=l.split()
    if len(p)<4 or not p[0].startswith('20'): continue
    gun,ad,*k=p; tur=k[0] if k[0] in('ilk','yerli','yeniden') else ''; k=k[1:] if tur else k
    g.setdefault((bas,gun),{})[tur or 'eski']=' '.join(k)
for (b,gun),v in g.items():
    d='AYNI' if v.get('ilk')==v['eski'] else 'YERLİ GİBİ' if v.get('ilk')==v.get('yerli') else 'AYRI'
    if v.get('yeniden') not in (None, v.get('ilk')): d+=' YENİDEN AÇILIŞ FARKLI'
    print(b,gun,d, '' if d=='AYNI' else '\n    eski '+v['eski']+'\n    ilk  '+str(v.get('ilk'))+'\n    yrl  '+str(v.get('yerli')))
