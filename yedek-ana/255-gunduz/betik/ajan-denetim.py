# Kodu görmeyen ajanın araç kaydı: hangi yolları açtı? Kullanım: python3 -I ajan-denetim.py <ajan kimliği> [desen]
import sys,json,re,subprocess,io
kim=sys.argv[1]
yol=subprocess.run(['find','/root/.claude/projects','-name','agent-%s.jsonl'%kim],capture_output=True,text=True).stdout.split()
print(yol)
n=0; ad={}; supheli=[]
YASAK=re.compile(r'(?<![\w/.-])(server/|client/|tools/|bulut/|docs/2\.\d|docs/devir/(?!2\.5\.5-DEVAM/(mb-1|is-emri|kahin|kod-mb))|test/(?!bagimsiz/muhasebe(/|\b))|muhasebe-surucu|IS-LISTESI|KAYIT\.md|255-dalga1|254-hazirlik|ana-yedek|ana-yk|guvenlik|hd-)')
for l in io.open(yol[0],encoding='utf-8',errors='replace'):
    try: o=json.loads(l)
    except Exception: continue
    m=o.get('message') or {}
    for c in (m.get('content') or []) if isinstance(m.get('content'),list) else []:
        if c.get('type')=='tool_use':
            n+=1; ad[c['name']]=ad.get(c['name'],0)+1
            t=json.dumps(c.get('input') or {},ensure_ascii=False)
            if c['name'] in ('Edit','Write'): t=json.dumps({'file_path':c['input'].get('file_path')},ensure_ascii=False)
            b=[x.group(0) for x in YASAK.finditer(t)]
            if b: supheli.append((n,c['name'],sorted(set(b)),t[:420]))
print('araç çağrısı',n,ad); print('kuşkulu',len(supheli))
for s in supheli: print(s[0],s[1],s[2],s[3]); print()
