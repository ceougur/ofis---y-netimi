import sys
for K in ('kopya','kopya2'):
    f='/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/devir-toplam/'+K+'/server/lib/devir/plan.mjs'
    s=open(f,encoding='utf-8').read()
    a='''      if (line.account !== "128" || !line.party) continue;'''
    b='''      if (!line.party || (moved ? !CH_ACCOUNTS.has(line.account) : line.account !== "128")) continue;'''
    assert s.count(a)==1; s=s.replace(a,b)
    a='const minor = moved ? Number(line.debit) || 0 : -(Number(line.credit) || 0);'
    assert s.count(a)==1; s=s.replace(a,'const minor = moved ? Number(line.credit) || 0 : -(Number(line.credit) || 0);')
    open(f,'w',encoding='utf-8').write(s)
