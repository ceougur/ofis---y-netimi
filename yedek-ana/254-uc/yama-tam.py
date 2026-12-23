# yama-tam.py <ağaç> — ATILACAK KOPYA (yama-kart.py 'kart' uygulanmış ağaca): net ile kartların şüpheli payları TEK HAVUZ; kartın sınırı devirde havuzla doğrulanır, yeni yılda havuz aynı işlevle dağıtılır
import io,sys
R=sys.argv[1]
def dosya(P, isler):
    s=io.open(R+"/"+P,encoding="utf-8").read()
    for a,b in isler:
        assert s.count(a)==1,(P,s.count(a),a[:110]); s=s.replace(a,b)
    io.open(R+"/"+P,"w",encoding="utf-8").write(s)
dosya("server/lib/devir/plan.mjs",[
("function cardLimits(cards, netByParty) {","function cardLimits(cards, netByParty, shares) {"),
('''    const pieces = list.flatMap(card => card.pieces);
    for (const part of ["gevsekMinor", "araMinor"]) {
      const limits = new Map(list.map(card => [card.id, card.queueShareMinor + card[part]]));
      const { kept } = keepOnCards(pieces, netByParty.get(party) || 0, limits);
      if (!list.every(card => (kept.get(card.id) || 0) === card.queueShareMinor)) continue;
      for (const [id, minor] of limits) out.set(id, minor);
''','''    const pieces = list.flatMap(card => card.pieces);
    const own = new Map(list.map(card => [card.id, shares.get(card.id) || 0]));
    const pool = Math.max(0, netByParty.get(party) || 0) + [...own.values()].reduce((sum, minor) => sum + minor, 0);
    for (const part of ["gevsekMinor", "araMinor"]) {
      const limits = new Map(list.map(card => [card.id, card.queueShareMinor + own.get(card.id) + card[part]]));
      const { kept } = keepOnCards(pieces, pool, limits);
      if (!list.every(card => (kept.get(card.id) || 0) === card.queueShareMinor + own.get(card.id))) continue;
      for (const [id, minor] of limits) out.set(id, minor - own.get(id));
'''),
("  const limits = cardLimits(facts.cards || [], netByParty);",'''  const cardShares = new Map();
  for (const row of doubtfulByParty.values()) for (const share of row.paylar || []) {
    const card = cardOfShare(`devir-${year}-supheli-x:1${share.tag}`);
    if (card) cardShares.set(card, (cardShares.get(card) || 0) + share.minor);
  }
  const limits = cardLimits(facts.cards || [], netByParty, cardShares);'''),
])
s=io.open(R+"/server/lib/devir/plan.mjs",encoding="utf-8").read()
import re
m=re.search(r'import \{([^}]*)\} from "\./doubtful-piece\.mjs";',s); assert m,"içe aktarma"
if "cardOfShare" not in m.group(1): s=s.replace(m.group(0),m.group(0).replace("{","{ cardOfShare,",1),1)
io.open(R+"/server/lib/devir/plan.mjs","w",encoding="utf-8").write(s)
dosya("server/lib/obligation-queue.mjs",[
('''    const { kept, loose } = keepOnCards(pieces, net, new Map(cardLines.map(card => [card.planId, cents(card.devirShare)])));
    for (const [planId, minor] of kept) retained.set(planId, (retained.get(planId) || 0) + minor);
    devirLoose = loose;
    const folded = foldCardShares({ lines: next, cardLines, pieces, schedules: input.schedules, offsets: input.offsets, dueDates: input.dueDates });
    net -= [...retained.entries()].reduce((sum, [planId, value]) => sum + value - (fromItems.get(planId) || 0), 0);
''','''    const total = map => [...map.values()].reduce((sum, minor) => sum + minor, 0);
    const fold = () => foldCardShares({ lines: next, cardLines, pieces, schedules: input.schedules, offsets: input.offsets, dueDates: input.dueDates });
    const shareRows = next.filter(line => cents(line.debit) > 0 && cardShareKey(line.id) !== "");
    const pooled = shareRows.length > 0 && shareRows.every(line => cardOfShare(line.id));
    for (const piece of pieces) piece.kept = 0;
    const first = pooled ? fold() : new Map();
    const { kept, loose } = keepOnCards(pieces, Math.max(0, net) + total(first), new Map(cardLines.map(card => [card.planId, cents(card.devirShare) + (first.get(card.planId) || 0)])));
    for (const [planId, minor] of kept) retained.set(planId, (retained.get(planId) || 0) + minor);
    devirLoose = loose;
    const folded = pooled ? new Map() : fold();
    net -= total(kept) - total(first);
'''),
])
