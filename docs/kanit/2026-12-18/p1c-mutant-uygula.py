import sys, pathlib
root = pathlib.Path(sys.argv[1]); name = sys.argv[2]
M = {
 "m1": ("server/routes/plans.mjs", "const shownRule = kept !== null && toMinor(kept.left) < toMinor(left);", "const shownRule = false;"),
 "m2": ("server/routes/invoices.mjs", "for (const [key, row] of map) if (key !== \"back\") sum += Math.max(0, Number(row?.remaining) || 0);", "for (const [key, row] of map) if (key !== \"back\") sum += Math.max(0, Number(row?.remaining) || 0) + Math.max(0, Number(row?.collected) || 0);"),
 "m3": ("server/routes/plans.mjs", "const cut = roundMoney(Math.min(Number(amount) || 0, plan.total));", "const cut = roundMoney(Math.min(Number(amount) || 0, plan.total - Math.max(0, netPaid(planId))));"),
 "m4a": ("server/routes/plans.mjs", "if (!frozen && all.get(plan.accountId)?.avansSplit?.has(plan.id)) shown = splitShown(ledger.totals, remaining, shown);", "if (false) shown = splitShown(ledger.totals, remaining, shown);"),
 "m4b": ("server/lib/obligation-queue.mjs", "let move = Math.round(money);", "let move = 0;"),
 "m5": ("server/lib/obligation-queue.mjs", "      payer.left += splitOut;\n", "\n"),
 "m6": ("server/lib/obligation-queue.mjs", "if (!invoice.keptSplits || invoice.kind !== \"sale_return\") continue;", "if (!invoice.keptSplits || invoice.kind !== \"sale_return\" || invoice.status !== \"issued\") continue;"),
}
f, old, new = M[name]
p = root / f; s = p.read_text()
assert s.count(old) == 1, (name, s.count(old))
p.write_text(s.replace(old, new)); print(name, f, "uygulandı")
