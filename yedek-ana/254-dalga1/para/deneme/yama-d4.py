import sys
r=sys.argv[1]
def ed(f, pairs):
    p=r+"/"+f; s=open(p,encoding="utf-8").read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,"w",encoding="utf-8").write(s)
ed("server/routes/plans.mjs",[
 ("return room ? { ...view, totals: { ...view.totals, collectLeft: room.left } } : view;","return room ? { ...view, collectLeft: room.left } : view;"),
 ("return numberedView(withRoom(plan, view === shaped ? shaped : { ...shaped, ...view }), numbers);","return numberedView(withRoom(plan, withHeld(plan, view === shaped ? shaped : { ...shaped, ...view })), numbers);")])
ed("server/routes/accounts.mjs",[("if (left !== null) plan.totals = { ...plan.totals, collectLeft: left };","if (left !== null) plan.collectLeft = left;")])
ed("client/assets/hof-accounts.js",[("(plan.totals.collectLeft ?? plan.totals.ownRemaining","(plan.collectLeft ?? plan.totals.ownRemaining")])
ed("client/assets/hof-plans.js",[
 ("const ownTotalLeft = plan.totals.collectLeft ??","const ownTotalLeft = plan.collectLeft ??"),
 (": amount ? amountText(amount) : item ?",": amount ? capText(amount) : item ?"),
 ("    const nextRow = ownNext ? plan.items.find(row => row.id === ownNext.id) : null;\n    const nextGap = nextRow ? Math.round((ownNext.remaining - nextRow.remaining) * 100) / 100 : 0;\n",
  """    const cardAdv = Math.max(0, Math.round(((Number(plan.totals.paid) || 0) - (Number(plan.totals.ownPaid) || 0)) * 100) / 100);
    const rowState = row => {
      const gap = Math.round((ownLeft(row) - row.remaining) * 100) / 100;
      if (!(gap > 0.005)) return "";
      const adv = Math.min(gap, cardAdv, Math.max(0, Math.round(((Number(row.paid) || 0) - (Number(row.ownPaid) || 0)) * 100) / 100));
      const ret = Math.min(Math.round((gap - adv) * 100) / 100, Number(row.returned) || 0);
      const other = Math.round((gap - adv - ret) * 100) / 100;
      const by = [ret > 0.005 ? "iade / değersiz" : "", adv > 0.005 ? "carinin avansı" : "", other > 0.005 ? "carinin alacağı" : ""].filter(Boolean);
      const byText = by.length === 1 ? { "iade / değersiz": "iade / değersiz ile", "carinin avansı": "carinin avansıyla", "carinin alacağı": "carinin alacağıyla" }[by[0]] : `${by.slice(0, -1).join(", ")} ve ${by.at(-1) === "carinin avansı" ? "carinin avansıyla" : "carinin alacağıyla"}`;
      return row.remaining <= 0.005 ? `${byText} kapalı görünüyor` : `${money(gap)} kadarı ${byText} kapalı görünüyor`;
    };
    const nextRow = ownNext ? plan.items.find(row => row.id === ownNext.id) : null;
"""),
])
p=r+"/client/assets/hof-plans.js"; s=open(p,encoding="utf-8").read()
a=s.index("    const nextAdv = nextRow ?"); b=s.index("    const coverNote = covered")
s=s[:a]+"    const nextState = !ownNext ? \"\" : (nextRow && rowState(nextRow)) || dayLabel(ownNext.days);\n    const noteAdv = Math.min(covered, cardAdv);\n"+s[b:]
s=s.replace('const coverNote = covered > 0.005 ?','const coverNote = noteAdv > 0.005 ?').replace("${esc(amountText(covered))} TL'sini","${esc(amountText(noteAdv))} TL'sini")
x="kalan ${money(capLeft(ownLeft(row)))}` }))"
assert s.count(x)==1; s=s.replace(x,"kalan ${money(capLeft(ownLeft(row)))}${rowState(row) ? ` (${rowState(row)})` : \"\"}` }))")
open(p,"w",encoding="utf-8").write(s)
