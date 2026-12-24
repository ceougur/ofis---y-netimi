import json,glob,sys,datetime
IDS={'gunluk':'ad1a523a2c610e943','tablo-m':'a0a536f99d2c64548','para-1':'aafe20be2f3e02f57','go-sunucu':'ac2d3485dae560123','dk-zemin':'ae0adea5e9e43173a','tablo-b':'aeb02bd3cbb7b6293'}
sec=sys.argv[1].split(',') if len(sys.argv)>1 else IDS
n=int(sys.argv[2]) if len(sys.argv)>2 else 500
for ad in sec:
    k=IDS.get(ad,ad)
    fs=glob.glob(f'/root/.claude/projects/**/agent-{k}.jsonl',recursive=True)
    if not fs: print(ad,'kayıt yok'); continue
    son='';mod=set();t='';arac=''
    for l in open(fs[0],errors='replace'):
        try: d=json.loads(l)
        except Exception: continue
        t=d.get('timestamp',t)
        m=d.get('message') or {}
        if m.get('role')=='assistant':
            if m.get('model'): mod.add(m['model'])
            for c in m.get('content') or []:
                if isinstance(c,dict):
                    if c.get('type')=='text' and c['text'].strip(): son=c['text']
                    if c.get('type')=='tool_use': arac=(c.get('input') or {}).get('description') or str(c.get('input'))[:160]
    print('==',ad,t[11:19],'model sayısı',len(mod),'aynı' if len(mod)==1 else '');print('  metin:',son.replace('\n',' ')[:n]);print('  son araç:',arac[:200])
