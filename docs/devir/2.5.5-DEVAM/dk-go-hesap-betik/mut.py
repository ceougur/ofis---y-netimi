import sys,os,subprocess,shutil
W='/home/user/ofis---y-netimi/.claude/worktrees/agent-a65b6154ea98d31b4'; D='/root/destek-ortam/dk-go-hesap/mut'
P='server/lib/expense-payment.mjs'; R='server/routes/accounts.mjs'; L='server/lib/bank/doubtful.mjs'; J='server/lib/general-ledger.mjs'
M={'m1':(P,"row.remaining + pairRows(row.id).reduce((sum, pair) => sum + cents(pair.amount), 0)","row.remaining"),
'm2':(P,"    settle.offsets = (settle.offsets || []).filter(offset => offset.date <= date);\n",""),
'm3':(P,"new Date(time - 1)","new Date(time)"),
'm4':(R,"glReason, createdAt: payload.expense.createdAt });","glReason });"),
'm5':(R,"const openMinor = cariChange ? Math.min(","const openMinor = false ? Math.min("),
'm6':(P,"if (lock && row.date <= lock)","if (lock && row.date < lock)"),
'm7':(P,"return pos.size ? found.filter(item => !pos.has(item.lineId)) : found;","return found;"),
'm8':(R,"    if (after >= 0) return;\n    const creditBalance","    if (after > 0) return;\n    const creditBalance"),
'm9':(L,"e.source NOT IN ('invoice', 'expense')","e.source <> 'invoice'"),
'm10':(J,"      if (out.length > n) out[out.length - 1].doubtful = { skip: true };\n",""),
'm11':(P," && !(line.origin === \"expense\" && exceptId && line.sourceId === exceptId)",""),
'm12':(R,"if (!allowed || raw !== \"discount\")","if (raw !== \"discount\")")}
k=sys.argv[1]; d=f'{D}/{k}'
if os.path.exists(d): shutil.rmtree(d)
os.makedirs(d)
subprocess.run(f"git -C {W} archive 3b2a12b9a server client test package.json tools docs/devir/2.5.5-DEVAM 2>/dev/null | tar -x -C {d}",shell=True,check=True)
os.symlink('/home/user/ofis---y-netimi/node_modules',d+'/node_modules')
f,a,b=M[k]; s=open(f'{d}/{f}').read(); n=s.count(a); assert n==1,(k,n); open(f'{d}/{f}','w').write(s.replace(a,b))
r=subprocess.run(['node','--test','--test-reporter=tap','test/gider-odemesi-255.test.mjs','test/gider-odemesi-toplu-255.test.mjs','test/alacak-nedeni-255.test.mjs','test/avans-hatirlatma-255.test.mjs'],cwd=d,capture_output=True,text=True)
o=r.stdout; g=lambda x:[l for l in o.splitlines() if l.startswith('# '+x)]
print(k,'çıkış',r.returncode,g('tests'),g('fail'),[l.strip()[:110] for l in o.splitlines() if l.strip().startswith('not ok')][:4],flush=True); shutil.rmtree(d)
