import sys
r=sys.argv[1]; p=r+"/server/routes/plans.mjs"; s=open(p,encoding="utf-8").read()
a="const open = queue?.get(plan.id);\n        keptShown = roundMoney(keptShown + (open ? [...open.values()].reduce((sum, row) => sum + Math.max(0, Number(row.remaining) || 0), 0) : Math.max(0, (Number(plan.totals?.total) || 0) - Math.max(0, Number(plan.totals?.paid) || 0))));"
assert s.count(a)==1
s=s.replace(a,"""const open = queue?.get(plan.id);
        const own = Math.max(0, (Number(plan.totals?.total) || 0) - Math.max(0, Number(plan.totals?.paid) || 0));
        const shown = open ? [...open.values()].reduce((sum, row) => sum + Math.max(0, Number(row.remaining) || 0), 0) : own;
        keptShown = roundMoney(keptShown + Math.min(shown, Math.max(0, roundMoney(own - pendingOf(plan.id) - (Number(keepShare[plan.id]) || 0)))));""")
a="left: Math.min(Number(row.total) || 0, Math.max(0, (Number(plan.totals?.total) || 0) - Math.max(0, Number(plan.totals?.paid) || 0))) });"
assert s.count(a)==1
s=s.replace(a,"left: Math.min(Number(row.total) || 0, Math.max(0, roundMoney((Number(plan.totals?.total) || 0) - Math.max(0, Number(plan.totals?.paid) || 0) - pendingOf(plan.id)))) });")
a='function trimCovers(accountId, user, note = "", { closed = true, keep = [] } = {}) {'
assert s.count(a)==1
s=s.replace(a,'function trimCovers(accountId, user, note = "", { closed = true, keep = [], keepShare = {} } = {}) {')
a="    const kept = new Set(keep);\n"; assert s.count(a)==1
s=s.replace(a,a+"    let pending = null;\n    const pendingOf = planId => (pending ||= invoices()?.pendingCoverCuts?.(accountId) || new Map()).get(planId) || 0;\n")
open(p,"w",encoding="utf-8").write(s)
p=r+"/server/routes/invoices.mjs"; s=open(p,encoding="utf-8").read()
a="keptIds.length ? { keep: keptIds } : {}"; assert s.count(a)==1
s=s.replace(a,"keptIds.length ? { keep: keptIds, keepShare: keptCovers } : {}")
a="  function relockCovers(actor, note) {"; assert s.count(a)==1
s=s.replace(a,"""  function pendingCoverCuts(accountId) {
    const out = new Map();
    const rows = store.all("SELECT r.issue_date AS date, r.payment_json AS j, o.issue_date AS od FROM invoices r JOIN invoices o ON o.id = r.original_id WHERE r.account_id = ? AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%keptCovers%'", accountId);
    if (!rows.length) return out;
    for (const row of rows) {
      const payment = parseJson(row.j, {});
      const kept = payment.keptCovers;
      if (!kept || typeof kept !== "object" || Array.isArray(kept)) continue;
      const done = keptCutOf(payment);
      for (const [planId, amount] of Object.entries(kept)) if (!done[planId]) out.set(planId, roundMoney((out.get(planId) || 0) + (Number(amount) || 0)));
    }
    return out;
  }
"""+a)
a="  return { openItems, dueItems,"; assert s.count(a)==1
s=s.replace(a,"  return { pendingCoverCuts, openItems, dueItems,")
open(p,"w",encoding="utf-8").write(s)
