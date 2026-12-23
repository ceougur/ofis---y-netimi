# Eski (p2b, 13.12) ve yeni koşunun yazdığı ilk 200 fark satırı: aynı senaryoda aynı mı? (sınıf sayısı aynı kalıp içeriği değişen fark var mı)
import re
def oku(p):
    r={}; ac=False
    for l in open(p,encoding='utf8',errors='replace'):
        if l.startswith('FARKLAR ('): ac=True; print(p.split('/')[-1], l.strip()); continue
        if ac and l.startswith('  s') or ac and l.startswith('  gp') or ac and l.startswith('  rast'):
            m=re.match(r'\s+(\S+) \[(\S+?)\] (.*)',l)
            if m: r.setdefault(m[1]+' '+m[2],set()).add(re.sub(r'(devir[-:]\S*|id=\S+)','',m[3]).strip())
        elif ac and l.strip()=='' : break
    return r
a=oku('/root/destek-ortam/ana-yedek/yedek-ana/d3/p2b/surucu-muhasebe-UTC.out'); b=oku('/root/destek-ortam/254-kapi/son/out/surucu-muhasebe.out')
ks=sorted(set(a)|set(b))
for k in ks:
    if 'UTC' not in k: continue
    x,y=a.get(k,set()),b.get(k,set())
    if x==y: continue
    print(k,'· eski',len(x),'· yeni',len(y))
    for t in sorted(x-y)[:3]: print('    − ',t[:240])
    for t in sorted(y-x)[:3]: print('    + ',t[:240])
