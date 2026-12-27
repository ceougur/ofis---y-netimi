K='/root/destek-ortam/dk-motor-255'
import os
for d in ('temel','bozuk'):
  for m in ('motor','motor-eski'):
    f=f'{K}/{d}/test/mutabakat/{m}.mjs'; s=open(f,encoding='utf8').read()
    def r(a,b,n=1):
        global s
        assert s.count(a)==n,(f,a,s.count(a)); s=s.replace(a,b)
    r('const pay = R.pick(["cash", "cash", "card", "bank", "account", "none"]);','const pay = R.pick(process.env.DK_HESAP ? ["account", "account", "account", "account", "account", "cash"] : ["cash", "cash", "card", "bank", "account", "none"]);')
    r('pay === "account" && R.chance(0.3) ?','pay === "account" && R.chance(process.env.DK_HESAP ? 0.6 : 0.3) ?')
    i=s.index('  async function trimCovers('); j=s.index('    return cuts;\n  }',i)
    s=s[:j]+'    if (cards.length > 1 && cuts.size) { const k = closed ? "iadeCok" : "iptalCok"; globalThis.DKS ??= {}; globalThis.DKS[k] = (globalThis.DKS[k] || 0) + 1; } else if (cuts.size) { const k = closed ? "iadeTek" : "iptalTek"; globalThis.DKS ??= {}; globalThis.DKS[k] = (globalThis.DKS[k] || 0) + 1; }\n'+s[j:]
    open(f+'.y','w',encoding='utf8').write(s); os.replace(f+'.y',f)
  f=f'{K}/{d}/test/mutabakat/dk-kos.mjs'; s=open(f).read()
  s=s.replace('globalThis.DK = undefined;','globalThis.DK = undefined; globalThis.DKS = undefined;').replace('JSON.stringify(globalThis.DK || null)}`','JSON.stringify(globalThis.DK || null)} kirpma ${JSON.stringify(globalThis.DKS || null)}`')
  open(f+'.y','w').write(s); os.replace(f+'.y',f)
s=open(K+'/toplu.sh').read()
s=s.replace(' T) export',' H) export DK_AGIRLIK="$KART" DK_MUSTERI=2 DK_HESAP=1;; T) export').replace('do set -- $is;','do unset DK_HESAP; set -- $is;')
open(K+'/toplu.sh.y','w').write(s); os.replace(K+'/toplu.sh.y',K+'/toplu.sh')
import fcntl
T=f'bash {K}/toplu.sh'
def g(eng,ms,seed,n=300): return f'{T} '+' '.join(f'"{m}-{eng}-H{seed} {m} {eng} H {n} {seed}"' for m in ms)
with open(K+'/kuyruk.kilit','a') as l:
    fcntl.flock(l,fcntl.LOCK_EX); p=K+'/kuyruk.txt'
    L=[x for x in open(p).read().split('\n') if x.strip()]
    h=[x for x in L if 'hucre' in x]; f=[x for x in L if '"f-yeni-41' in x]; fe=[x for x in L if '"f-eski-41' in x]; t=[x for x in L if '"t2' in x]
    Q=h+[g('yeni',['yok','a','b'],61),g('yeni',['c','d','e','e2','i','h'],61)]+f+t[:1]+[g('eski',['a','b','c','d','e'],61)]+t[1:2]+[g('eski',['e2','i','h','yok'],61)]+t[2:3]+fe+t[3:]
    open(p,'w').write('\n'.join(Q)+'\n')
