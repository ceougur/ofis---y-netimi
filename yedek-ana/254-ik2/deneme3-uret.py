import io,re,sys
src='/tmp/claude-0/s/464153500745/scratchpad/q-head.mjs'; out=sys.argv[1]
s=io.open(src,encoding='utf-8').read()
def degis(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90])
    s=s.replace(a,b)
# F1 — kartın kendi tahsilatı en eski VADEDEN
degis("  for (const piece of own) {\n    const cut = Math.min(piece.amount, closed);",
      "  for (const piece of [...own].sort((a, b) => (a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1) : a.sub - b.sub))) {\n    const cut = Math.min(piece.amount, closed);")
degis("(paid) en eski taksitten düşülür;","(paid) en eski VADEDEN düşülür;")
# (2b) — pay kartın kendi taksitinde
i=s.index("      const byCard = new Map();\n      for (const part of cardParts) {"); j=s.index("    net -= [...retained.entries()]",i)
s=s[:i]+'''      for (const part of cardParts) {
        if (part.left > 0) {
          for (const row of part.rows) free.set(row.piece, free.get(row.piece) + row.minor);
          continue;
        }
        const share = next.find(line => line.id === part.id);
        share.debit = 0;
        for (const { piece, minor } of part.rows) {
          shares.set(piece.planId, (shares.get(piece.planId) || 0) + minor);
          if (!places.has(piece.planId)) places.set(piece.planId, new Map());
          const rows = places.get(piece.planId);
          if (!rows.has(piece.itemId)) rows.set(piece.itemId, share.id);
        }
      }
      for (const card of cardLines) if (places.has(card.planId)) card.devirPlaces = places.get(card.planId);
    }
'''+s[j:]
degis("    const cardParts = [];\n    for (const line of next) {","    const cardParts = [];\n    const shares = new Map(); // kart → karta geri konan şüpheli pay\n    const places = new Map(); // kart → (taksit → payın satırı: eşit vadede sırası)\n    for (const line of next) {")
degis("      if (opening) opening.credit = roundMoney((total - (retained.get(card.planId) || 0)) / 100);",
      "      if (opening) opening.credit = roundMoney((total - (retained.get(card.planId) || 0) - (shares.get(card.planId) || 0)) / 100);")
# s2 — yer
degis('''const s2 = (a, b) =>
  a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1)
  : (a.lead || 0) !== (b.lead || 0) ? (b.lead || 0) - (a.lead || 0)
''','''const s2 = (a, b) =>
  a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1)
  : (a.lead || 0) !== (b.lead || 0) ? (b.lead || 0) - (a.lead || 0)
  : a.place || b.place ? byPlace(a.place || a, b.place || b) || a.sub - b.sub
''')
degis("const s2 = (a, b) =>\n","const byPlace = (a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.at !== b.at ? (a.at < b.at ? -1 : 1) : a.rank - b.rank);\nconst s2 = (a, b) =>\n")
# taksitler
degis("    let room = cap;\n    let sub = 1;\n    for (const row of list) {",'''    let room = cap;
    let sub = 1;
    const placeOf = itemId => {
      const line = card.places ? lineById.get(card.places.get(itemId)) : null;
      return line ? { lead: 1, place: { date: line.date, at: String(line.at || ""), rank: rank.get(line.id) ?? 0 } } : {};
    };
    for (const row of list) {''')
degis("cls: card.kind === \"cover\" ? 2 : 0, born: date }));\n    }\n    if (room > 0)","cls: card.kind === \"cover\" ? 2 : 0, born: date, ...placeOf(row.id) }));\n    }\n    if (room > 0)")
degis("sub: sub++, cls: card.kind === \"cover\" ? 2 : 0, born: date }));\n  };","sub: sub++, cls: card.kind === \"cover\" ? 2 : 0, born: date, ...placeOf(\"\") }));\n  };")
degis("...(line.devirParts ? { devirParts: line.devirParts } : {}) });","...(line.devirPlaces ? { places: line.devirPlaces } : {}) });")
# 1c — parça yolu kalkar
i=s.index("    // 2.5.3 P345c (S-DKP345B-1 = A; withDevir (2b)): devir kartının şüpheliye alınmış taksit payı devrin"); j=s.index("    const targets = [];\n    for (const p of card.payments) {",i)
s=s[:i]+s[j:]
degis("      if (devirParts.length && !p.line.devirOpening) p.viaParts = toParts(p, p.amount, devirParts.filter(row => row.itemId === p.line.itemId));\n      let take = Math.min(Math.max(0, inst.left - (openingShare.get(inst) || 0)), p.amount - (p.viaParts || 0));","      let take = Math.min(inst.left, p.amount);")
i=s.index("    // 2.5.3 P345e (dar kontrol dk-p345d YÜKSEK-1; S-DKP345B-1 = A, F-4 = A \"devirli = devirsiz\"): kartın açılış DIŞINDAKİ"); j=s.index("    let net = card.payments.reduce((sum, p) => sum + p.amount - (p.targeted || 0) - (p.viaParts || 0), 0);",i)
s=s[:i]+s[j:]
degis("    let net = card.payments.reduce((sum, p) => sum + p.amount - (p.targeted || 0) - (p.viaParts || 0), 0);","    let net = card.payments.reduce((sum, p) => sum + p.amount - (p.targeted || 0), 0);")
degis("p.amount - (p.targeted || 0) - (p.viaParts || 0) - bound","p.amount - (p.targeted || 0) - bound")
degis("        let take = Math.min(Math.max(0, inst.left - (reserve.get(inst) || 0)), payer.left);","        let take = Math.min(inst.left, payer.left);")
# assemble — görünüm yamaları kalkar
i=s.index("  // 2.5.3 P345d (dar kontrol dk-p345c ORTA-1 / ORTA-2; S-DKP345C-1 = A, KULLANICI 17.12.2026"); j=s.index("  // gecikmiş(t) = Σ açık BORÇ kalemi, vade < t (EK-1 §1 adım 5, M1f).",i)
s=s[:i]+s[j:]
i=s.index("    const rows = devirRows.size ?"); j=s.index("  };\n",i)
s=s[:i]+'''    const list = viewItems.filter(item => item.side === "receivable" && item.vade < day && item.remaining - item.doubtful > 0.005);
    const amount = roundMoney(list.reduce((sum, item) => sum + item.remaining - item.doubtful, 0));
    return { amount, count: list.length, since: list.reduce((min, item) => (!min || item.vade < min ? item.vade : min), ""), items: list };
'''+s[j:]
io.open(out,'w',encoding='utf-8').write(s)
