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
    yama("server/routes/invoices.mjs", "relockOwnCards, settleLegacyHeld, ownCardHeld,", "relockOwnCards, settleLegacyHeld, ownCardHeld, reheldPlan,")  # ee444dab8 sonrası dışa aktarım listesi
    yama("server/routes/plans.mjs", '        store.run("DELETE FROM plan_entries WHERE id = ?", previous.id);', '        store.run("DELETE FROM plan_entries WHERE id = ?", previous.id);\n        invoices()?.reheldPlan?.(params.id);')
elif ad == "f":
    # kaydın taksiti kartta yokken en eski açığa düşme kaldırılır (P1'in ilk hâli: kayıt tek kaynak)
    yama("server/lib/obligation-queue.mjs", "let cap = link.heldDone ? link.heldMissing || 0 : Infinity;", "let cap = link.heldDone ? 0 : Infinity;")
elif ad == "g":
    # B 263: geri gelen taksit hep eski sıra numarasıyla
    yama("server/routes/plans.mjs", "const seq = taken ? (store.get(", "const seq = false ? (store.get(")
elif ad == "h":
    # B 259: liste kartın kendi kalanında tutulan payı düşmez
    yama("server/routes/accounts.mjs", "planOwnRemaining += Math.max(0, held ?? total - paid);", "planOwnRemaining += Math.max(0, total - paid);")
elif ad == "n3":
    # B 257: uzantının yazım kilidi koşulu düşer (alış iadesi de satış iadesinin uzantısına girer)
    s0 = open(f"{kok}/server/lib/obligation-queue.mjs", encoding="utf-8").read()
    assert s0.count(" && link.writeLock === undefined && (!link.heldDone") == 2
    open(f"{kok}/server/lib/obligation-queue.mjs", "w", encoding="utf-8").write(s0.replace(" && link.writeLock === undefined && (!link.heldDone", " && (!link.heldDone"))
elif ad == "d1":
    # göç iptal edilmiş iadeleri hiç görmez (yalnız bugün yürürlükte olanlarla kurar — hayalet7'de 1.000)
    yama("server/lib/held-replay.mjs", "const sorted = returns.slice().sort(", "const sorted = returns.filter(row => row.status === \"issued\").sort(")
elif ad == "d2":
    # göç iptal ANINI yok sayar (iptal edilen iade her zaman yürürlükte)
    yama("server/lib/held-replay.mjs", "cancel: cancel ? cancel.seq : Infinity,", "cancel: Infinity,")
elif ad == "e":
    # motorun K8 dalı tutulan iade payını düşmez (2.5.2 motoru: Toplam − ödenen)
    yama("test/mutabakat/motor.mjs", "  return Math.max(0, plan.total - paid - kept);", "  return Math.max(0, plan.total - paid);")
else:
    raise SystemExit("bilinmeyen mutant " + ad)
print("uygulandı", ad)
