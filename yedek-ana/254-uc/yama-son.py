# yama-son.py <ağaç> — KARTIN ŞÜPHELİ PAYI KENDİ KARTINDA: kart, payın satırında var olan source_id alanına yazılır (satırın kimliği ve şema DEĞİŞMEZ); net ile paylar tek havuzdan dağıtılır
import io,sys
R=sys.argv[1]
def dosya(P, isler):
    s=io.open(R+"/"+P,encoding="utf-8").read()
    for a,b in isler:
        assert s.count(a)==1,(P,s.count(a),a[:120]); s=s.replace(a,b)
    io.open(R+"/"+P,"w",encoding="utf-8").write(s)
dosya("server/lib/devir/plan.mjs",[
('''    out.push({ gun: gun || "", vade: vade || "", minor, tag: kept || own });
''','''    // kart: payın taksit kartı — taksiti yeni yılda silinse de (yeniden dağıtma) pay kendi kartında kalır (apply.mjs satıra yazar; borç sırası oradan okur).
    out.push({ gun: gun || "", vade: vade || "", minor, tag: kept || own, ...(card && !kept ? { kart: item.planId } : {}) });
'''),
('''  const push = (gun, vade, minor, tag) => {
    const last = pieces[pieces.length - 1];
    if (last && last.gun === gun && last.vade === vade && last.tag === tag) last.minor += minor;
    else pieces.push({ gun, vade, minor, tag });
  };''','''  const push = (gun, vade, minor, tag, kart = "") => {
    const last = pieces[pieces.length - 1];
    if (last && last.gun === gun && last.vade === vade && last.tag === tag) last.minor += minor;
    else pieces.push({ gun, vade, minor, tag, kart });
  };'''),
("    push(head.gun, head.vade, take, head.tag);","    push(head.gun, head.vade, take, head.tag, head.kart);"),
("kalem: isItemPiece(piece), ...(piece.gun === piece.vade ? {} : { gun: piece.gun }) }));","kalem: isItemPiece(piece), ...(piece.gun === piece.vade ? {} : { gun: piece.gun }), ...(piece.kart ? { kart: piece.kart } : {}) }));"),
("function cardLimits(cards, netByParty) {","function cardLimits(cards, netByParty, shares) {"),
('''    const pieces = list.flatMap(card => card.pieces);
    for (const part of ["gevsekMinor", "araMinor"]) {
      const limits = new Map(list.map(card => [card.id, card.queueShareMinor + card[part]]));
      const { kept } = keepOnCards(pieces, netByParty.get(party) || 0, limits);
      if (!list.every(card => (kept.get(card.id) || 0) === card.queueShareMinor)) continue;
      for (const [id, minor] of limits) out.set(id, minor);
''','''    const pieces = list.flatMap(card => card.pieces);
    const own = card => shares.get(card.id) || 0;
    const pool = Math.max(0, netByParty.get(party) || 0) + list.reduce((sum, card) => sum + own(card), 0);
    for (const part of ["gevsekMinor", "araMinor"]) {
      const { kept } = keepOnCards(pieces, pool, new Map(list.map(card => [card.id, card.queueShareMinor + own(card) + card[part]])));
      if (!list.every(card => (kept.get(card.id) || 0) === card.queueShareMinor + own(card))) continue;
      for (const card of list) out.set(card.id, card.queueShareMinor + card[part]);
'''),
("  const limits = cardLimits(facts.cards || [], netByParty);",'''  const doubtfulOnCards = new Map();
  for (const { paylar = [] } of doubtfulByParty.values()) for (const { kart, minor } of paylar) if (kart) doubtfulOnCards.set(kart, (doubtfulOnCards.get(kart) || 0) + minor);
  const limits = cardLimits(facts.cards || [], netByParty, doubtfulOnCards);'''),
])
dosya("server/lib/devir/apply.mjs",[
("     VALUES (?, ?, ?, ?, ?, ?, '', '', ?, ?, ?, ?, ?, ?, ?)`,","     VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?)`,"),
('line.aciklama || "Devir", line.vade || "",','line.aciklama || "Devir", "", line.vade || "",'),
('insertEntry.run(piece.kimlik, row.cari, "debt", piece.minor / 100, row.tarih || next, text, piece.vade || "", "", 1, by, dayStart, runId, "");','insertEntry.run(piece.kimlik, row.cari, "debt", piece.minor / 100, row.tarih || next, text, piece.kart || "", piece.vade || "", "", 1, by, dayStart, runId, "");'),
])
dosya("server/lib/obligation-queue.mjs",[
('''  if (!shares.length) return folded;
  const parts = shares.map(line => ({ line, item: cardShareKey(line.id), vade: dueDates.get(line.id) || line.date, left: cents(line.debit), rows: [] }));
  const sorted = [...pieces].sort(pieceOrder);
  const free = new Map(sorted.map(piece => [piece, piece.amount - piece.kept]));''','''  if (!shares.length) return folded;
  const parts = shares.map(line => ({ line, item: cardShareKey(line.id), vade: dueDates.get(line.id) || line.date, left: cents(line.debit), rows: [] }));
  const sorted = [...pieces].sort(pieceOrder);
  const free = new Map(sorted.map(piece => [piece, piece.amount - (piece.kept || 0)]));'''),
('''  const rest = parts.filter(part => part.left > 0).sort((x, y) => text(y.vade, x.vade) || text(y.line.id, x.line.id));
  for (const part of rest) for (const piece of newestFirst) if (piece.planId === cardOfItem.get(part.item)) lay(part, piece);''','''  const cardOf = part => cardOfItem.get(part.item) || part.line.sourceId || "";
  const rest = parts.filter(part => part.left > 0).sort((x, y) => text(y.vade, x.vade) || text(y.line.id, x.line.id));
  for (const part of rest) for (const piece of newestFirst) if (piece.planId === cardOf(part)) lay(part, piece);'''),
("  const lost = rest.filter(part => !cardOfItem.has(part.item));","  const lost = rest.filter(part => !cardOf(part));"),
('''    const { kept, loose } = keepOnCards(pieces, net, new Map(cardLines.map(card => [card.planId, cents(card.devirShare)])));
    for (const [planId, minor] of kept) retained.set(planId, (retained.get(planId) || 0) + minor);
    devirLoose = loose;
    const folded = foldCardShares({ lines: next, cardLines, pieces, schedules: input.schedules, offsets: input.offsets, dueDates: input.dueDates });
    net -= [...retained.entries()].reduce((sum, [planId, value]) => sum + value - (fromItems.get(planId) || 0), 0);
''','''    const total = map => [...map.values()].reduce((sum, minor) => sum + minor, 0);
    const fold = () => foldCardShares({ lines: next, cardLines, pieces, schedules: input.schedules, offsets: input.offsets, dueDates: input.dueDates });
    // 2.5.4 (BM-254-KART-PAYI): kartını taşıyan şüpheli paylar (bu sürümün devri) netle TEK HAVUZDUR — kartın sınırı da payıyla birliktedir (cardLimits havuzu devirde doğrular): taksitler sonradan
    // yeniden dağıtılsa da kartların kalanı devirsizle aynı kurala göre bulunur. 2.5.3'ün payı kartını söylemez: önce net tutulur, pay kalan yere konur (kart tahmin edilmez).
    const shareLines = next.filter(line => cents(line.debit) > 0 && cardShareKey(line.id) !== "");
    const pooled = shareLines.length > 0 && shareLines.every(line => line.sourceId);
    const own = pooled ? fold() : new Map();
    const { kept, loose } = keepOnCards(pieces, Math.max(0, net) + total(own), new Map(cardLines.map(card => [card.planId, cents(card.devirShare) + (own.get(card.planId) || 0)])));
    for (const [planId, minor] of kept) retained.set(planId, (retained.get(planId) || 0) + minor);
    devirLoose = loose;
    const folded = pooled ? new Map() : fold();
    net -= total(kept) - total(own);
'''),
('    const fromItems = new Map(retained);\n',''),
])
