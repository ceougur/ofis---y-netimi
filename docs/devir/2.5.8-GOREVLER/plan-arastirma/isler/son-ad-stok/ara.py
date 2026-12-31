import json,re,glob
for f in ['tarama/sonuc.json']+glob.glob('/home/user/ofis---y-netimi/docs/devir/2.5.8-GOREVLER/plan-arastirma/tarama/*.md'):
    t=open(f).read()
    if f.endswith('json'):
        d=json.loads(t)
        def w(o):
            if isinstance(o,dict):
                s=json.dumps(o,ensure_ascii=False)
                if any(isinstance(v,str) and v in('T1-23','T1-24','T1-25','T2-76','T4-26','T2-17','ET-22','ET-51') for v in o.values()): print(s[:1500]);return
                for v in o.values(): w(v)
            elif isinstance(o,list):
                for v in o: w(v)
        w(d)
    else:
        for l in t.splitlines():
            if re.search(r'(T1-2[345]|T2-76|T4-26|T2-17)\b',l): print(f[-30:],l[:900])
