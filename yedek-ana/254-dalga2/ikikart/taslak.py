# Tasarım denemesi (ATILACAK kopyada): iş emrinin 4. bölümü en dar hâliyle. Kullanım: python3 -I taslak.py <kopya>
import io,sys
D=sys.argv[1]
def duz(yol, *ciftler):
    p=f"{D}/{yol}"; s=io.open(p,encoding="utf-8").read()
    for eski,yeni in ciftler:
        assert s.count(eski)==1, (yol, s.count(eski), eski[:90]); s=s.replace(eski,yeni)
    io.open(p,"w",encoding="utf-8").write(s)
duz("server/lib/devir/plan-reader.mjs",
 ("  const installments = new Map();\n  const offsetRows = [];", "  const installments = new Map();\n  const queueShare = new Map();\n  const offsetRows = [];"),
 ("    for (const [planId, map] of result.installments) {\n      const list = [];", "    for (const [planId, map] of result.installments) {\n      let share = 0;\n      for (const [itemId, row] of map) if (itemId !== \"back\") share += Math.max(0, minor(row.remaining));\n      queueShare.set(planId, share);\n      const list = [];"),
 ("  for (const card of cards) card.installments = installments.get(card.id) || [];", "  for (const card of cards) { card.installments = installments.get(card.id) || []; card.queueShareMinor = queueShare.get(card.id) || 0; }"))
duz("server/lib/devir/plan.mjs",
 ("  const cards = [];\n  for (const card of [...(facts.cards || [])]", "  const cards = [];\n  const doubtfulOf = new Map();\n  for (const record of doubtful) for (const piece of record.parcalar || []) { const ref = /:\\d+t\\.([^:]+)$/.exec(piece.kimlik)?.[1]; if (ref) doubtfulOf.set(ref, (doubtfulOf.get(ref) || 0) + piece.minor); }\n  for (const card of [...(facts.cards || [])]"),
 ("      taksitler: (card.installments || []).map(inst =>", "      siraPayiMinor: Math.max(0, (card.queueShareMinor || 0) - (doubtfulOf.get(card.id) || 0) - (card.installments || []).reduce((sum, inst) => sum + (doubtfulOf.get(inst.itemId) || 0), 0)),\n      taksitler: (card.installments || []).map(inst =>"))
duz("server/lib/devir/apply.mjs", ("    markPlan.run(runId, row.kalanMinor || 0, row.kart);", "    markPlan.run(runId, (row.cari ? row.siraPayiMinor : row.kalanMinor) || 0, row.kart);"))
duz("server/lib/account-lines.mjs", ("close_rule AS closeRule, import_id AS importId FROM plans WHERE deleted_at IS NULL AND account_id <> ''\");\n    if (!plans.length) return out;\n    const seqs", "close_rule AS closeRule, import_id AS importId, devir_open_minor AS devirOpenMinor FROM plans WHERE deleted_at IS NULL AND account_id <> ''\");\n    if (!plans.length) return out;\n    const seqs"))
duz("server/routes/plans.mjs", ("p.closed_at AS closedAt, p.close_rule AS closeRule,\n      p.invoice_id AS invoiceId,", "p.closed_at AS closedAt, p.close_rule AS closeRule, p.devir_open_minor AS devirOpenMinor,\n      p.invoice_id AS invoiceId,"))
p=f"{D}/server/lib/accounts.mjs"; s=io.open(p,encoding="utf-8").read(); i=s.index("lines.push({ id: `plan:${plan.id}`, origin: \"plan\", planId: plan.id, kind: \"plan\", covers,"); s=s[:i]+s[i:].replace("kind: \"plan\", covers,","kind: \"plan\", ...(devirCard ? { devirShare: Math.max(0, Number(plan.devirOpenMinor) || 0) } : {}), covers,",1); io.open(p,"w",encoding="utf-8").write(s)
duz("server/lib/obligation-queue.mjs", ("""    for (const piece of [...pieces].sort(order).reverse()) {
      if (!(keep > 0)) break;
      const take = Math.min(piece.amount, keep);
      keep -= take;
      piece.kept = take;
      retained.set(piece.planId, (retained.get(piece.planId) || 0) + take);
    }
""", """    const share = new Map(cardLines.map(card => [card.planId, Math.max(0, Number(card.devirShare) || 0)]));
    const latest = [...pieces].sort(order).reverse();
    for (const own of [true, false]) {
      for (const piece of latest) {
        if (!(keep > 0)) break;
        const take = Math.min(piece.amount - (piece.kept || 0), keep, own ? share.get(piece.planId) : Infinity);
        if (!(take > 0)) continue;
        keep -= take;
        piece.kept = (piece.kept || 0) + take;
        if (own) share.set(piece.planId, share.get(piece.planId) - take);
        retained.set(piece.planId, (retained.get(piece.planId) || 0) + take);
      }
    }
"""))
print("uygulandı")
