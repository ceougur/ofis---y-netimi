import sys
kok, ad = sys.argv[1], sys.argv[2]
def yama(yol, eski, yeni):
    p = f"{kok}/{yol}"
    s = open(p, encoding="utf-8").read()
    assert s.count(eski) == 1, (yol, eski[:60])
    open(p, "w", encoding="utf-8").write(s.replace(eski, yeni))
RE = '''  function reheld(originalId) {
    const original = store.get("SELECT id, account_id AS accountId, plan_id AS planId FROM invoices WHERE id = ?", originalId);
    if (!original?.planId) return;
    const rets = store.all("SELECT id, payment_json AS j FROM invoices WHERE kind = 'sale_return' AND status = 'issued' AND original_id = ? ORDER BY rowid", originalId).filter(r => heldOf(r.j, original.planId));
    for (const r of rets) { const pay = parseJson(r.j, {}); delete pay.heldCutItems; store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(pay), r.id); }
    for (const r of rets) captureHeld(original, r.id);
  }
  function reheldPlan(planId) {
    const o = store.get("SELECT id FROM invoices WHERE plan_id = ? AND status = 'issued'", planId);
    if (o) reheld(o.id);
  }
  const HELD_KEY = "heldCutItems";'''
if ad == "a":
    yama("server/lib/obligation-queue.mjs", "    const held = heldOf(link);\n    if (!held) continue;", "    const held = null;\n    if (!held) continue;")
elif ad == "b":
    yama("server/routes/invoices.mjs", '  const HELD_KEY = "heldCutItems";', RE)
    yama("server/routes/invoices.mjs", 'undoReturnCuts(user, invoice, touched, `İade iptali ${invoice.number}`, { ownWithoutRecord: true });', 'undoReturnCuts(user, invoice, touched, `İade iptali ${invoice.number}`, { ownWithoutRecord: true }), reheld(invoice.originalId);')
elif ad == "c":
    yama("server/routes/invoices.mjs", '  const HELD_KEY = "heldCutItems";', RE)
    yama("server/routes/invoices.mjs", "relockOwnCards, ownCardHeld,", "relockOwnCards, ownCardHeld, reheldPlan,")
    yama("server/routes/plans.mjs", '        store.run("DELETE FROM plan_entries WHERE id = ?", previous.id);', '        store.run("DELETE FROM plan_entries WHERE id = ?", previous.id);\n        invoices()?.reheldPlan?.(params.id);')
elif ad == "d1":
    # göç iptal edilmiş iadeleri hiç görmez (yalnız bugün yürürlükte olanlarla kurar — hayalet7'de 1.000)
    yama("server/lib/held-replay.mjs", "const sorted = returns.slice().sort(", "const sorted = returns.filter(row => row.status === \"issued\").sort(")
elif ad == "d2":
    # göç iptal ANINI yok sayar (iptal edilen iade her zaman yürürlükte)
    yama("server/lib/held-replay.mjs", "cancel: cancel ? cancel.seq : Infinity,", "cancel: Infinity,")
else:
    raise SystemExit("bilinmeyen mutant " + ad)
print("uygulandı", ad)
