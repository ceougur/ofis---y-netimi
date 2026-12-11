import sys
p = "/root/destek-ortam/g1/mut/server/routes/ledger.mjs"
old = "const pinned = oldRulePinnedPlans(store, filter ? { ids: [...out.plans.map(plan => plan.id), ...out.planEntries.map(entry => entry.planId)] } : {});"
new = "const pinned = oldRulePinnedPlans(store, filter ? { ids: [...out.plans.map(plan => plan.id), ...out.planEntries.map(entry => entry.planId)], frozenInside: true } : { frozenInside: true });"
s = open(p, encoding="utf-8").read()
a, b = (old, new) if sys.argv[1] == "uygula" else (new, old)
assert s.count(a) == 1, (sys.argv[1], s.count(a))
open(p, "w", encoding="utf-8").write(s.replace(a, b))
print("M1", sys.argv[1])
