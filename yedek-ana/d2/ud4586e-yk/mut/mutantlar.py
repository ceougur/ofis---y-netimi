# ud4586e İş 5 — mutantlar (her biri kendi kopyasında; tam eşleşme, tek geçiş).
import sys
B = "/root/destek-ortam/ana-yk/mut-ud4586e/m-"
INV = "server/routes/invoices.mjs"
PLN = "server/routes/plans.mjs"
M = {
  "m1": [(INV, "        if (cutLog.length && takers.length) {", "        if (false && cutLog.length && takers.length) { // MUTANT m1: kilit kalkınca kesim kaydı yazılmaz")],
  "m2": [(INV, "        const restore = back.length ? back.flatMap(ret => ownCutsOf(ret.j, row.planId)) : null;", "        const restore = null; // MUTANT m2: yeniden konmada kayıt okunmaz")],
  "m3": [(INV, "        for (const ret of back) putOwnCuts(ret.id, row.planId, null);", "        // MUTANT m3: kayıt yeniden konmada silinmez")],
  "m4": [(INV, "    const restore = ownItems && Array.isArray(ownItems[original.planId]) ? ownItems[original.planId] : null;", "    const restore = null; // MUTANT m4: iptal / Düzenle kaydı okumaz")],
  "m5": [(PLN, "    const held = invoices()?.ownCardHeld?.(planId) || null;", "    const held = null; // MUTANT m5: K8 sınırı tutulan payı saymaz")],
  "m6": [(INV, "    if (!row || !lockKeptReturns(row.id).size) return null;\n    const state = coverState(row.id);\n    if (!state) return null;\n    const kept = lockKept(state);",
              "    if (!row) return null; // MUTANT m6: yardımcı kilidi denetlemez — pay bütün işaretli iadelerden, kilit kalkınca da\n    const state = coverState(row.id);\n    if (!state) return null;\n"
              "    const allParts = keptParts(state, store.all(\"SELECT id FROM invoices WHERE original_id = ? AND kind = 'sale_return' AND status = 'issued'\", row.id).map(r => r.id));\n"
              "    const kept = { closed: roundMoney(allParts.reduce((s, p) => s + p.closed, 0)), excess: roundMoney(Math.min(Math.max(0, Number(state.excess) || 0), allParts.reduce((s, p) => s + p.over, 0))), parts: allParts };")],
  "m7": [(PLN, "    const held = invoices()?.ownCardHeld?.(plan.id);\n    if (!held) return view;", "    const held = null; // MUTANT m7: ayrıntı görünümü payı saymaz\n    if (!held) return view;")],
}
for name, edits in M.items():
    for rel, old, new in edits:
        p = B + name + "/" + rel
        s = open(p, encoding="utf-8").read()
        n = s.count(old)
        if n != 1:
            sys.exit(f"{name}: {rel} eşleşme {n}")
        s = s.replace(old, new)
        open(p, "w", encoding="utf-8").write(s)
    print(name, "uygulandı")
