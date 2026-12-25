import re,sys
def sub(p,a,b):
    t=open(p,encoding='utf8').read(); assert t.count(a)==1,(p,t.count(a),a[:80]); open(p,'w',encoding='utf8').write(t.replace(a,b))
sub('server/lib/obligation-queue.mjs','Math.min(cents(line.coverTotal), scheduled || cents(line.coverTotal))','Math.min(cents(line.coverTotal), scheduled)')
I='server/lib/integrity.mjs'
sub(I,'ok: problems.length === 0, count: problems.length, sample: problems.slice(0, 5).map(item => item.sample), ...(writeOffs','ok: problems.length === 0, count: problems.length, keys: problems.map(item => item.key), sample: problems.slice(0, 5).map(item => item.sample), ...(writeOffs')
sub(I,'    baseline = new Set(drifts.map(signature));\n','    baseline = new Set(drifts.map(signature));\n    baseKeys = keysOf(drifts);\n')
sub(I,'          baseline = new Set(pending.failures.map(signature));\n','          baseline = new Set(pending.failures.map(signature));\n          baseKeys = keysOf(pending.failures);\n')
sub(I,'  let baseline = new Set();\n','  let baseline = new Set();\n  let baseKeys = new Set();\n  const keysOf = list => new Set(list.flatMap(item => item.code === "doubtful:records" ? item.keys : []));\n')
sub(I,'!baseline.has(signature(item))));','!baseline.has(signature(item)) && !(item.code === "doubtful:records" && item.keys.every(key => baseKeys.has(key)))));')
D='server/lib/bank/doubtful.mjs'
sub(D,'const assertNoConflict = (party, what, verb = "silinemez") => {\n    const problems = doubtfulProblems(store, { parties: [party] });','const assertNoConflict = (party, what, verb = "silinemez", once = null) => {\n    const problems = doubtfulProblems(store, { parties: [party] }).filter(item => !once?.has(item.key));')
sub(D,'    accounts().doubtfulEntry.remove(entry.id);\n','    const once = new Set(doubtfulProblems(store, { parties: [record.party] }).map(item => item.key));\n    accounts().doubtfulEntry.remove(entry.id);\n')
sub(D,'assertNoConflict(record.party, "Değersiz Alacak satırı");','assertNoConflict(record.party, "Değersiz Alacak satırı", "silinemez", once);')
V='server/routes/invoices.mjs'
sub(V,'...(kalemler.length ? { devirKalemleri: kalemler } : {}) });','...(kalemler.length ? { devirKalemleri: kalemler } : {}), ...(period?.devirBase?.() ? { devirBase: period.devirBase() } : {}) });')
sub(V,'if (!plan || plan.status !== "active" || store.get("SELECT 1 AS found FROM plan_entries WHERE plan_id = ? LIMIT 1", plan.id)) return null;\n    const saved','if (!plan || !["active", "closed"].includes(plan.status) || store.get("SELECT 1 AS found FROM plan_entries WHERE plan_id = ? LIMIT 1", plan.id)) return null;\n    const saved')
sub(V,'return { id: plan.id, total: Number(plan.total) || 0, installments: saved.installments };','return { id: plan.id, total: Number(plan.total) || 0, installments: saved.installments, closed: plan.status === "closed" };')
sub(V,'if (!keep || !edit || payment.mode','if (!keep || keep.closed || !edit || payment.mode')
