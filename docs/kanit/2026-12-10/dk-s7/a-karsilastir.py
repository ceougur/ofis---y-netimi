import json,sys
def load(p): return json.load(open(p))
for tz in ['UTC','Istanbul']:
    a=load(f'/root/destek-ortam/dk-s7/a/a-eski-{tz}.json'); b=load(f'/root/destek-ortam/dk-s7/a/a-yeni-{tz}.json')
    print('==',tz,'log eşit',a['log']==b['log'], 'uç', len(a['dump']), len(b['dump']))
    def diff(x,y,path,out):
        if type(x)!=type(y): out.append((path,repr(x)[:150],repr(y)[:150])); return
        if isinstance(x,dict):
            for k in sorted(set(x)|set(y)):
                if k not in x: out.append((path+'/'+k,'YOK',repr(y[k])[:150]))
                elif k not in y: out.append((path+'/'+k,repr(x[k])[:150],'YOK'))
                else: diff(x[k],y[k],path+'/'+k,out)
        elif isinstance(x,list):
            if len(x)!=len(y): out.append((path,'len %d'%len(x),'len %d'%len(y)))
            for i,(p,q) in enumerate(zip(x,y)): diff(p,q,f'{path}[{i}]',out)
        elif x!=y: out.append((path,repr(x)[:150],repr(y)[:150]))
    for k in a['dump']:
        out=[]; diff(a['dump'][k], b['dump'].get(k), k, out)
        if out:
            print('#',k,len(out))
            for o in out[:int(sys.argv[1]) if len(sys.argv)>1 else 6]: print('   ',o)
