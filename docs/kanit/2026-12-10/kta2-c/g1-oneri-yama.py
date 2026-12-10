# KTA-2 (c) G1 öneri yaması: ROOT=<kod kopyası> python3 -I g1-oneri-yama.py — ledger-opening.mjs'e frozenInside seçeneği + cari tarafı çağrıları (account-lines ×2, plans.mjs).
import os
root = os.environ["ROOT"]
def edit(rel, pairs):
    p = os.path.join(root, rel)
    s = open(p, encoding="utf-8").read()
    for old, new, count in pairs:
        assert s.count(old) == count, (rel, old[:60], s.count(old))
        s = s.replace(old, new)
    open(p, "w", encoding="utf-8").write(s)
old = "    if (freshInside ? inside.length === legacy.length : inside.length === 0) continue;\n"
new = ("    // KTA-2 (c) G1 öneri (S-DKA611-1 = A'nın 'ikisi de içeride' alt sınıfı): frozenInside (YALNIZ cari tarafı) — iki yerleşim de eski kurallı bölgedeyse ve eski maddelerden biri donmuş\n"
       "    // satırlarda GERÇEKTEN varsa kart cari tarafta da eski yerinde (Ana Defter'in kararı — ruleDiff — DEĞİŞMEZ: Ana Defter bu seçeneği vermez).\n"
       "    if (frozenInside && freshInside && inside.length === legacy.length) {\n"
       "      if (legacy.some(item => present(item.id, item.date))) out.add(card.id);\n"
       "      continue;\n"
       "    }\n" + old)
edit("server/lib/ledger-opening.mjs", [
    ("export function oldRulePinnedPlans(store, { ids = null } = {}) {", "export function oldRulePinnedPlans(store, { ids = null, frozenInside = false } = {}) {", 1),
    (old, new, 1),
])
o = "oldRulePinnedPlans(store, { ids: plans.filter(plan => plan.importId && !plan.coversBalance).map(plan => plan.id) })"
edit("server/lib/account-lines.mjs", [(o, o[:-2] + ", frozenInside: true })", 2)])
o = "oldRulePinnedPlans(store, { ids: rows.filter(plan => imported.has(plan.id) && !plan.coversBalance).map(plan => plan.id) })"
edit("server/routes/plans.mjs", [(o, o[:-2] + ", frozenInside: true })", 1)])
print("ok")
