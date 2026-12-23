# mutant.py <ağaç> <mutant|liste|denetle> — iki kart SON TUR mutantları: son kod (d1t2-254) ağaca kopyalanmış olmalı; tek yer bozulur
import io,sys
Q="server/lib/obligation-queue.mjs"; V="server/routes/invoices.mjs"
D={
"kendi-tahsilat-sirasi":(Q,"for (const piece of [...own].sort((a, b) => (a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1) : a.sub - b.sub))) {","for (const piece of own) {"),
"pay-geri-konmaz":(Q,"  if (!shares.length) return folded;\n  const parts","  return folded;\n  const parts"),
"acilis-azalmaz":(Q," - (folded.get(card.planId) || 0)) / 100)",") / 100)"),
"esit-vade-yeri-yok":(Q,"      return line ? { lead: 1, place: { date: line.date, at: String(line.at || \"\"), rank: rank.get(line.id) ?? 0 } } : {};","      return {};"),
"yer-yalniz-lead":(Q,"{ lead: 1, place: { date: line.date, at: String(line.at || \"\"), rank: rank.get(line.id) ?? 0 } }","{ lead: 1 }"),
"bagli-pay-da-konur":(Q,"    shares = shares.filter(line => !linked.has(line.id));\n",""),
"sigmayan-da-konur":(Q,"    if (left > 0) continue;\n    line.debit = 0;","    line.debit = 0;"),
"kart-tahmin-edilir":(Q,"(roomy.length === 1 ? roomy[0] : \"\")","(roomy[0] || \"\")"),
"silinen-taksit-yersiz":(Q,"(roomy.length === 1 ? roomy[0] : \"\")","\"\""),
"en-eskiden-konur":(Q,"for (const piece of [...sorted].reverse()) if (piece.planId === planId) lay(part, piece);","for (const piece of sorted) if (piece.planId === planId) lay(part, piece);"),
"tutulan-yer-de-bos":(Q,"new Map(sorted.map(piece => [piece, piece.amount - piece.kept]))","new Map(sorted.map(piece => [piece, piece.amount]))"),
"kendi-taksiti-once-degil":(Q,"  for (const part of parts) for (const piece of sorted) if ((piece.itemId || piece.planId) === part.item) lay(part, piece);\n",""),
"kalan-anahtari":(Q,"(piece.itemId || piece.planId) === part.item","piece.itemId === part.item"),
"iade-kurali-yok":(Q,"    if (card.places) takeBack(poolOf(card.payments.filter(p => !p.line.devirOpening)), true);\n",""),
"iade-kurali-hep":(Q,"    if (card.places) takeBack(poolOf(","    takeBack(poolOf("),
"kilit-izi-kalir":(Q,"takeBack(poolOf(card.payments.filter(p => !p.line.devirOpening)), true);","takeBack(poolOf(card.payments.filter(p => !p.line.devirOpening)));"),
"pay-mahsupta-aday":(V,"!invoiceShareKey(entry.id) && !cardShareKey(entry.id)","!invoiceShareKey(entry.id)"),
"gecikmis-supheliyi-sayar":(Q,None,None),
}
A,m=sys.argv[1:3]
if m=="liste": print(*[k for k in D if D[k][1]]); sys.exit()
if m=="denetle":
    for k,(p,a,b) in D.items():
        if a is None: continue
        n=io.open(f"{A}/{p}",encoding="utf-8").read().count(a); print("TAMAM" if n==1 else f"SAYI {n}",k)
    sys.exit()
p,a,b=D[m]; s=io.open(f"{A}/{p}",encoding="utf-8").read(); assert s.count(a)==1,(m,s.count(a)); io.open(f"{A}/{p}","w",encoding="utf-8").write(s.replace(a,b))
