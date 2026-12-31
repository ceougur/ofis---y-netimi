import json,sys,re
a,b=[json.load(open(p,encoding='utf8')) for p in sys.argv[1:3]]
for k in a:
    x=re.split(r'(?=<)',a[k]); y=re.split(r'(?=<)',b.get(k,''))
    print(k,'AYNI' if a[k]==b.get(k) else 'FARKLI',len(a[k]),len(b.get(k,'')))
    if a[k]!=b.get(k):
        import difflib
        d=[l for l in difflib.unified_diff(x,y,lineterm='',n=0) if l[0] in '+-' and l[:3] not in('+++','---')]
        print('  fark satırı',len(d)); [print('   ',l[:200]) for l in d[:8]]
