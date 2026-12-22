#!/bin/bash
# D1b denemesinin dişi: her mutant ayrı ağaçta; hücreler V (254-d1b), W (hucre2) ve kilitliyken yazılmış iade.
P=/root/destek-ortam/254-hazirlik/dalga1/para; cd $P; F=server/lib/devir/plan-reader.mjs; G=server/lib/obligation-queue.mjs
mut() { cp -p kopya/$F mut/$F; cp -p kopya/$G mut/$G; python3 -I - "$1" <<'PY'
import sys
m=sys.argv[1]; F='mut/server/lib/devir/plan-reader.mjs'; G='mut/server/lib/obligation-queue.mjs'
def d(p,a,b):
    s=open(p,encoding='utf-8').read(); assert s.count(a)==1,(m,s.count(a)); open(p,'w',encoding='utf-8').write(s.replace(a,b))
if m=='m1-kilit-suzgecsiz': d(F,'lateNotes.has(row.id) && !Number(row.lockMark) && docs','lateNotes.has(row.id) && docs')
if m=='m2-yalniz-kes': d(F,'    cut.set(key, (cut.get(key) || 0) + take);\n    reserved.set(key, (reserved.get(key) || 0) + take);\n  }\n  if (!cut.size)','    cut.set(key, (cut.get(key) || 0) + take);\n  }\n  if (!cut.size)')
if m=='m3-erken-donus': d(F,'if (!later.length && !returns.length) return','if (!later.length) return')
if m=='m4-iade-tutari': d(F,'const take = Math.round(returnShares.get(row.id)?.get(key) || 0);','const take = Math.round(Number(row.payable || 0) * 100);')
if m=='m5-ilk-iade': d(F,'  for (const row of returns) {\n    const key = `inv:${row.originalId}`;','  for (const row of returns.slice(0, 1)) {\n    const key = `inv:${row.originalId}`;')
PY
}
for m in m1-kilit-suzgecsiz m2-yalniz-kes m3-erken-donus m4-iade-tutari m5-ilk-iade; do mut $m || { echo "$m UYGULANAMADI"; continue; }; O=$P/tmp/$m; bash /root/destek-ortam/yuk-yer.sh timeout -k 5 250 bash /root/destek-ortam/ana-yedek/yedek-ana/254-d1b/kos.sh $P/mut $O > deneme/$m-v.out 2>&1; bash /root/destek-ortam/yuk-yer.sh timeout -k 5 250 bash deneme/hucre2-kos.sh $P/mut $m > deneme/$m-w.out 2>&1; KILIT_ONCE=1 KIPLER="devirsiz devirli" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 250 bash deneme/hucre2-kos.sh $P/mut kilit-$m > deneme/$m-k.out 2>&1; done
python3 -I - <<'PY'
import json,re
sade=lambda s: re.sub(r' \| seçici .*$','',s or '')
def oku(p): return {k:json.load(open(f'{p}/{k}.json')) for k in('devirsiz','kilitli','devirli')}
def f3(r,kar=lambda s:s): return sorted({x for x in r['devirsiz'] if not x.startswith('_') for g in r['devirsiz'][x] if kar(r['devirli'].get(x,{}).get(g)) not in (kar(r['devirsiz'][x][g]),kar(r['kilitli'][x][g]))})
bosV=set(f3(oku('tmp/d1b-1'),lambda s: re.sub(r'açık \[.*?\]','',s or '')))
for m in ('m1-kilit-suzgecsiz','m2-yalniz-kes','m3-erken-donus','m4-iade-tutari','m5-ilk-iade'):
    try:
        v=[x for x in f3(oku('tmp/'+m),lambda s: re.sub(r'açık \[.*?\]','',s or '')) if x not in bosV]; w=[x for x in f3(oku('tmp/h2-'+m),sade) if x!='W3']
        k={t:json.load(open(f'tmp/h2-kilit-{m}/{t}.json')) for t in('devirsiz','devirli')}; kk=sorted({x for x in k['devirsiz'] if not x.startswith('_') for g in k['devirsiz'][x] if sade(k['devirsiz'][x][g])!=sade(k['devirli'].get(x,{}).get(g))})
        mut=[oku('tmp/'+m)['devirli'].get('_mutabakat','')[:40],oku('tmp/h2-'+m)['devirli'].get('_mut'),oku('tmp/'+m)['devirli'].get('_dur'),oku('tmp/h2-'+m)['devirli'].get('_dur'),k['devirli'].get('_dur')]
        print(m,'V:',v,'W:',w,'KİLİT:',kk,'mutabakat / durma:',mut)
    except Exception as e: print(m,'OKUNAMADI',repr(e)[:200])
PY
