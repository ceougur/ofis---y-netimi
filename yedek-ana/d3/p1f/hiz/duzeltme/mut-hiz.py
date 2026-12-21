import subprocess, sys, os
root='/root/destek-ortam/ana-yk/p1f-hiz-mut'
inv=os.path.join(root,'server/routes/invoices.mjs')
orig=open(inv,encoding='utf-8').read()
M={
 'M1-lockKeptReturns-dizin': ("WHERE +kind = 'sale_return' AND +status = 'issued' AND original_id = ?", "WHERE kind = 'sale_return' AND status = 'issued' AND original_id = ?"),
 'M2-pre-null-arsivsiz': ("    if (!row) return archivedCardHeld(planId);\n    if (!lockKeptReturns(row.id).size) return null;", "    if (!row) return pre ? null : archivedCardHeld(planId);\n    if (!lockKeptReturns(row.id).size) return null;"),
 'M3-toplu-isaretsiz': ('store.all(heldInvoiceSql("i.plan_id IN (SELECT value FROM json_each(?))"), JSON.stringify(list))', 'store.all("SELECT i.plan_id AS planId, i.id FROM invoices r CROSS JOIN invoices i ON i.id = r.original_id WHERE r.kind = \'sale_return\' AND r.status = \'issued\' AND i.status = \'issued\' AND i.plan_id IN (SELECT value FROM json_each(?)) ORDER BY i.kind, i.rowid", JSON.stringify(list))'),
 'M4-toplu-iptal-sayar': ('store.all(heldInvoiceSql("i.plan_id IN (SELECT value FROM json_each(?))"), JSON.stringify(list))', 'store.all("SELECT i.plan_id AS planId, i.id FROM invoices r CROSS JOIN invoices i ON i.id = r.original_id WHERE r.kind = \'sale_return\' AND i.status = \'issued\' AND i.plan_id IN (SELECT value FROM json_each(?)) AND (CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, \'$.lockAwareReturn\') END) = \'true\' ORDER BY i.kind, i.rowid", JSON.stringify(list))'),
 'M5-tek-kart-fatura-tarafi': ('store.get(`${heldInvoiceSql("i.plan_id = ?")} LIMIT 1`, planId)', 'store.get("SELECT i.id FROM invoices i WHERE i.plan_id = ? AND i.status = \'issued\' AND EXISTS (SELECT 1 FROM invoices r WHERE r.original_id = i.id AND +r.kind = \'sale_return\' AND +r.status = \'issued\' AND (CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, \'$.lockAwareReturn\') END) = \'true\') ORDER BY i.kind, i.rowid LIMIT 1", planId)'),
}
out=[]
try:
  for name,(a,b) in M.items():
    assert orig.count(a)==1, (name, orig.count(a))
    open(inv,'w',encoding='utf-8').write(orig.replace(a,b,1))
    env=dict(os.environ, TZ='UTC', HUKUK_LICENSE_URL='http://127.0.0.1:9')
    p=subprocess.run(['node','--test','test/p1f-tutulan-kart-hiz-253.test.mjs'],cwd=root,env=env,capture_output=True,text=True,timeout=900)
    txt=p.stdout+p.stderr
    open(f'/tmp/claude-0/s/464153500745/scratchpad/prof/mut-{name}.txt','w').write(txt)
    summ=' '.join(l for l in txt.splitlines() if l.startswith('# pass') or l.startswith('# fail'))
    errs=[l.strip()[:260] for l in txt.splitlines() if l.strip().startswith(('devirsiz:','devirli:','devirli A','toplu okuma','kartın kendi')) or 'error: \'' in l]
    out.append(f'{name}: çıkış {p.returncode} · {summ} · {errs[:2]}')
finally:
  open(inv,'w',encoding='utf-8').write(orig)
print('\n'.join(out))
