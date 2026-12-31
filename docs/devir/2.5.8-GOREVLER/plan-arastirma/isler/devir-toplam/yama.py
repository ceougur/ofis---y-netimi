import sys
K='/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/devir-toplam/kopya/'
def d(f,a,b,n=1):
    s=open(K+f,encoding='utf-8').read(); assert s.count(a)==n,(f,a[:60],s.count(a)); open(K+f,'w',encoding='utf-8').write(s.replace(a,b))
# ET-01
d('server/lib/doubtful-gl.mjs','''  return { taken: record.amountMinor, collected: Math.max(0, record.amountMinor - remaining), writtenOff: 0, released''','''  const closed = Math.max(0, record.amountMinor - remaining);
  const writtenOff = open === null ? 0 : Math.min(closed, Math.max(0, Number(record.devirWrittenOffMinor) || 0));
  return { taken: record.amountMinor, collected: closed - writtenOff, writtenOff, released''')
d('server/lib/bank/doubtful.mjs','''  const provisions = list
    ? store.all(''','''  addPastWriteOffs(store, records);
  const provisions = list
    ? store.all(''')
d('server/lib/bank/doubtful.mjs','''/**
 * Yevmiyenin ve beklenenlerin kayıtları:''','''/** Devirle gelen kayıtta geçen yıl yazılmış Değersiz (devrin geçmişinden); geçmişi olmayan caride hepsi Tahsil Edilen görünür (önceki davranış). */
function addPastWriteOffs(store, records) {
  const cut = records.filter(record => record.devirDate && record.devirOpenMinor < record.amountMinor);
  if (!cut.length || !hasHistory(store)) return;
  const histories = readHistories(store, cut.map(record => record.party));
  for (const record of cut) {
    const minor = (histories.get(record.party)?.lines || []).reduce((sum, line) => (line.origin === "doubtful" && line.sourceId === record.id ? sum + Math.round((Number(line.credit) || 0) * 100) : sum), 0);
    if (minor > 0) record.devirWrittenOffMinor = minor;
  }
}

/**
 * Yevmiyenin ve beklenenlerin kayıtları:''')
s=open(K+'server/lib/bank/doubtful.mjs',encoding='utf-8').read()
i=s.index('\nimport '); s=s[:i]+'\nimport { hasHistory, readHistories } from "../devir/history.mjs";'+s[i:]; open(K+'server/lib/bank/doubtful.mjs','w',encoding='utf-8').write(s)
# ET-03
d('server/lib/devir/plan.mjs','''  const accounts = [];
  const netByParty = new Map();
''','''  // Şüpheliye alma / çıkarma cari ekstresinde satır değildir: özet satırlar onu saymaz (açık şüpheli tutar kendi satırındadır), 128'e yazılan tahsilat ve Değersiz sayılır. K bakiyeleri değişmez.
  for (const entry of entries) {
    const id = String(entry.id);
    const moved = id.startsWith("doubtful-take:");
    if (id.startsWith("doubtful-release:")) continue;
    for (const line of entry.lines || []) {
      if (line.account !== "128" || !line.party) continue;
      const info = parties.get(line.party);
      const row = chByParty.get(line.party)?.get(CH_OF_TYPE[info?.type] || "120");
      if (!row) continue;
      const minor = moved ? Number(line.debit) || 0 : -(Number(line.credit) || 0);
      row.debit -= minor;
      row.credit -= minor;
    }
  }
  const accounts = [];
  const netByParty = new Map();
''')
# ET-47a
d('server/routes/invoices.mjs','''    const entries = rowsOfKind.map(entry => ({ ...entry, label: entry.kind === "credit" ? "Alacak Yaz" : "Borç Yaz", left: leftOf(entry) }))''','''    const entryLabel = entry => (invoiceItemKey(entry.id) ? `${entry.kind === "credit" ? "Alış" : "Satış"} Faturası ${kalemBelgesi(entry.note).no}`.trim() : entry.kind === "credit" ? "Alacak Yaz" : "Borç Yaz");
    const entries = rowsOfKind.map(entry => ({ ...entry, label: entryLabel(entry), left: leftOf(entry) }))''')
# ET-02
d('server/routes/invoices.mjs','''  // Sekme sayıları (cari kartından açıldıysa o carininkiler).
''','''  /** Geçen yıldan devreden açık faturalar ({ count, open, overdue }): listede satırı yoktur (belge arşivde), Açık Bakiye'de ve Fatura kutusunda sayılır. Süzgeç listeninkiyle aynı. */
  function carriedOf(query) {
    if (legacyClosing || query.ids?.length || query.item || query.profile || query.kind || !["", "issued"].includes(query.status) || !["", "all", "sale", "purchase", "returns"].includes(query.tab) || !hasHistoryOrItems()) return null;
    const cards = carriedCards();
    const day = today();
    const items = devirOpenInvoiceItems(store, day, { entryStates: () => allEntryStates(), returns: ["", "all", "returns"].includes(query.tab) });
    for (const card of cards) {
      const states = [...(allObligations()?.get(card.accountId)?.installments.get(card.planId)?.entries() || [])];
      const open = roundMoney(states.reduce((sum, [, state]) => sum + (Number(state.remaining) || 0), 0));
      const late = states.some(([itemId, state]) => state.remaining > 0.005 && card.dues.get(itemId) && card.dues.get(itemId) < day);
      if (open > 0.005) items.push({ ...card, side: "sale", open, state: late ? "overdue" : open < card.payable - 0.005 ? "partial" : "open" });
    }
    const needle = String(query.q || "").toLocaleLowerCase("tr-TR").trim();
    const rows = items.filter(item =>
      (!query.side || (item.side === query.side && !item.isReturn)) && (query.tab === "returns" ? item.isReturn : !["sale", "purchase"].includes(query.tab) || item.side === query.tab) &&
      (!query.account || item.accountId === query.account) && (!query.from || item.issueDate >= query.from) && (!query.to || item.issueDate <= query.to) &&
      (!needle || `${item.number} ${item.accountName}`.toLocaleLowerCase("tr-TR").includes(needle)) &&
      (!query.pay || query.pay === "open" || item.state === (query.pay === "unpaid" ? "open" : query.pay)));
    const sum = list => roundMoney(list.reduce((total, item) => total + item.open, 0));
    return rows.length ? { count: rows.length, open: sum(rows), overdue: sum(rows.filter(item => item.state === "overdue")) } : null;
  }
  const hasHistoryOrItems = () => Boolean(period?.devirBase?.());
  // Taksitli faturanın kartı yeni yıldadır, faturası arşivde (archive_refs).
  function carriedCards() {
    const cards = store.all(`SELECT p.id AS planId, p.account_id AS accountId, p.total AS payable, a.name AS accountName, r.doc_no AS number, r.doc_date AS issueDate
      FROM archive_refs r JOIN plans p ON p.id = r.src_id AND p.deleted_at IS NULL JOIN accounts a ON a.id = p.account_id AND a.deleted_at IS NULL WHERE r.src_table = 'plans' AND r.field = 'invoice_id' AND r.archive_id <> ''`);
    const dues = cards.length ? store.all("SELECT id, plan_id AS planId, due_date AS dueDate FROM plan_items WHERE plan_id IN (SELECT value FROM json_each(?))", JSON.stringify(cards.map(card => card.planId))) : [];
    return cards.map(card => ({ ...card, dues: new Map(dues.filter(item => item.planId === card.planId).map(item => [item.id, item.dueDate])) }));
  }
  // Sekme sayıları (cari kartından açıldıysa o carininkiler).
''')
d('server/routes/invoices.mjs','''    const out = { invoices: withArchivedOriginals(invoices), totals, tabCounts''','''    const carried = page && !page.offset ? carriedOf(query) : null;
    const out = { ...(carried ? { carried } : {}), invoices: withArchivedOriginals(invoices), totals, tabCounts''')
