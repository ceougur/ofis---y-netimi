import sys
r=sys.argv[1]
def ed(f, pairs):
    p=r+"/"+f; s=open(p,encoding="utf-8").read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,"w",encoding="utf-8").write(s)
ed("server/lib/devir/plan.mjs",[
 ("(?::\\d+([kf]|t\\.[^:]+))?$/;","(?::\\d+([kf]|[ti]\\.[^:]+))?$/;"),
 ("const card = piece ? (String(piece[1]).startsWith(\"t.\") ? String(piece[1]).slice(2) : \"\") : cardRefOf(item);",
  "const card = piece ? (/^[ti]\\./.test(String(piece[1])) ? String(piece[1]) : \"\") : invoiceItem ? `i.${String(item.key).split(\":\").at(-1)}` : cardRefOf(item) ? `t.${cardRefOf(item)}` : \"\";"),
 ("${piece.card ? `t.${piece.card}` : piece.kalem ? \"k\" : \"f\"}","${piece.card || (piece.kalem ? \"k\" : \"f\")}"),
 ("    if (!(amount > 0)) continue;\n    const receivable = item.side === \"receivable\";",
  "    const zero = amount === 0 && String(item.key).startsWith(\"inv:\") && item.side === \"receivable\" && minorOf(item.doubtful) > 0;\n    if (!(amount > 0) && !zero) continue;\n    const receivable = item.side === \"receivable\";"),
])
ed("server/lib/general-ledger.mjs",[("(?::\\d+(?:[kf]|t\\.[^:]+))?$/.exec(String(row.id));","(?::\\d+(?:[kf]|[ti]\\.[^:]+))?$/.exec(String(row.id));")])
s=open(r+"/server/lib/receivable-aging.mjs",encoding="utf-8").read(); assert s.count("(?:k|t\\.[^:]+)$/")==2
open(r+"/server/lib/receivable-aging.mjs","w",encoding="utf-8").write(s.replace("(?:k|t\\.[^:]+)$/","(?:k|[ti]\\.[^:]+)$/"))
ed("server/lib/obligation-queue.mjs",[
 ("export function withDevir(input) {","""const DEVIR_DOUBTFUL_INVOICE = /^devir-(\\d{4})-supheli-[^:]+:\\d+i\\.([^:]+)$/;
// Devrin şüpheli fatura payı (`i.<fatura>`) faturanın devir kalemiyle TEK yükümlülük olarak kuyruğa girer (devirsizdeki fatura kalemi gibi).
export function joinDevirInvoices(input) {
  const lines = input?.lines || [];
  const parts = lines.filter(line => DEVIR_DOUBTFUL_INVOICE.test(String(line.id)) && cents(line.debit) > 0);
  if (!parts.length) return input;
  const next = lines.map(line => ({ ...line }));
  const byId = new Map(next.map(line => [line.id, line]));
  const kalemOf = new Map();
  const place = new Map();
  for (const line of next) if (DEVIR_INVOICE_ITEM.test(String(line.id))) kalemOf.set(`${line.id.slice(6, 10)}|${line.id.split(":").at(-1)}`, line);
  for (const part of parts) {
    const [, year, ref] = DEVIR_DOUBTFUL_INVOICE.exec(String(part.id));
    const kalem = kalemOf.get(`${year}|${ref}`);
    if (!kalem) continue;
    const row = byId.get(part.id);
    kalem.debit = roundMoney((cents(kalem.debit) + cents(row.debit)) / 100);
    kalem.devirKey = `inv:${kalem.id}`;
    kalem.devirLead = 1;
    if (row.date < kalem.date) Object.assign(kalem, { date: row.date });
    if (!place.has(kalem)) place.set(kalem, row);
    Object.assign(kalem, { at: place.get(kalem).at });
    row.debit = 0;
  }
  // Kalem, ilk şüpheli parçasının yerinde durur (aynı vadede sıra devirsizdeki pay sırasıyla aynı kalsın).
  const atOf = new Map([...place].map(([kalem, row]) => [row, kalem]));
  return { ...input, lines: next.filter(line => !place.has(line)).flatMap(line => (atOf.has(line) ? [atOf.get(line), line] : [line])) };
}
export function withDevir(given) {
  const input = joinDevirInvoices(given);"""),
 ("...(sign > 0 && DEVIR_DOUBTFUL_LINE.test(String(line.id)) ? { lead: 1 } : {})","...(sign > 0 && (line.devirLead || DEVIR_DOUBTFUL_LINE.test(String(line.id))) ? { lead: 1 } : {})"),
 ("  const input = withEditCuts(given); // S241","  const input = joinDevirInvoices(withEditCuts(given)); // S241"),
])
ed("server/lib/obligation-queue.mjs",[
 ("  const input = joinDevirInvoices(withEditCuts(given)); // S241","  const plain = withEditCuts(given);\n  const joined = joinDevirInvoices(plain);\n  const input = joined === plain ? plain : withDevir(joined); // S241"),
])
ed("server/routes/invoices.mjs",[
 ("      .map(entry => ({ ...entry, label: entry.kind === \"credit\" ? \"Alacak Yaz\" : \"Borç Yaz\", left: roundMoney(Number(entry.amount) - (used.get(entry.id) || 0)) }))",
  "      .filter(entry => !/^devir-\\d{4}-supheli-[^:]+:\\d+i\\./.test(entry.id))\n      .map(entry => ({ ...entry, label: entry.kind === \"credit\" ? \"Alacak Yaz\" : \"Borç Yaz\", left: kalemLeft.get(entry.id) ?? roundMoney(Number(entry.amount) - (used.get(entry.id) || 0)) }))"),
 ("    const entryKind = side === \"sale\" ? \"credit\" : \"debt\";\n    const entries = store",
  "    const entryKind = side === \"sale\" ? \"credit\" : \"debt\";\n    const kalemLeft = new Map(devirItemsOf(row.accountId, side === \"sale\" ? \"purchase\" : \"sale\").map(item => [item.id, item.remaining]));\n    const entries = store"),
])
ed("server/lib/devir/plan-reader.mjs",[
 ("    obligations.set(id, withReserved(result.items, reservation, queued));",
  "    obligations.set(id, holdReserved(withReserved(result.items, reservation, queued), reservation, queued));"),
 ("/** Ön denetimin olguları (preflight.mjs;","""// K kuyruğunda yeri kalmayan şüpheli pay, ayrılan payın kalemindedir (devirsizde kayıt o belgenin açığını tutuyordu).
export function holdReserved(items, { reserved }, queued) {
  if (!reserved.size) return items;
  const kurus = value => Math.round((Number(value) || 0) * 100);
  let rest = (queued.doubtfulRecords || []).reduce((sum, row) => sum + Math.max(0, Math.round(Number(row.remainingMinor) || 0)), 0) - items.reduce((sum, item) => sum + kurus(item.doubtful), 0);
  if (!(rest > 0)) return items;
  return items.map(item => {
    if (!(rest > 0) || !reserved.has(item.key) || item.side !== "receivable") return item;
    const take = Math.min(rest, reserved.get(item.key), kurus(item.remaining) - kurus(item.doubtful));
    rest -= take;
    return { ...item, doubtful: (kurus(item.doubtful) + take) / 100 };
  });
}

/** Ön denetimin olguları (preflight.mjs;"""),
])

ed("server/lib/devir/plan.mjs",[("        acikKalemSayisi: out.open.length,","        acikKalemSayisi: out.open.filter(row => row.amount > 0).length,"),
 ("  const invoiceLines = openLines.filter(line => line.kalemSinifi === \"fatura\");","  const invoiceLines = openLines.filter(line => line.kalemSinifi === \"fatura\" && line.tutarMinor > 0);")])
p=r+"/server/lib/devir/open-items.mjs"; s=open(p,encoding="utf-8").read()
i=s.index("const note = NOTE.exec(String(row.note"); j=s.index("const payableMinor = cents(Math.abs(Number(row.amount) || 0));",i)
s=s[:j]+"const payableMinor = Math.max(openMinor, cents(Math.abs(Number(row.amount) || 0)));"+s[j+len("const payableMinor = cents(Math.abs(Number(row.amount) || 0));"):]
open(p,"w",encoding="utf-8").write(s)
ed("server/routes/invoices.mjs",[("total: totalMinor / 100, remaining: remainingMinor / 100, label: `Arşiv","total: Math.max(totalMinor, remainingMinor) / 100, remaining: remainingMinor / 100, label: `Arşiv")])
ed("server/routes/accounts.mjs",[("ledger: withRemaining ? numberedLines(ledger.lines, numbersOfPlans(planList)) : ledger.lines,","ledger: withRemaining ? numberedLines(ledger.lines, numbersOfPlans(planList)).filter(line => line.debit || line.credit || !/^devir-\\d{4}-kalem-inv:/.test(line.id)) : ledger.lines,")])
ed("server/lib/devir/renew.mjs",[
 ("  // 0. Ön koşullar: önceki devrin satırları bu dosyada (devir.years aynı çalışma).\n","  // Önceki devrin boşalttığı bağlar (başvurusu yazılmış) — başvurular aşağıda silinmeden okunur.\n  const emptied = new Set(has(store, \"archive_refs\") ? store.all(\"SELECT src_table AS t, src_id AS i, field AS f FROM main.archive_refs WHERE devir_run = ? AND src_table <> 'cheques'\", oldRunId).map(row => `${row.t}|${row.i}|${row.f}`) : []);\n  // 0. Ön koşullar: önceki devrin satırları bu dosyada (devir.years aynı çalışma).\n"),
 ("if (current === null || (wrote !== null && current !== wrote)) {","if (current === null || (wrote !== null && current !== wrote && !(current === \"\" && emptied.has(`${link.tablo}|${link.satir}|${link.alan}`)))) {"),
])
ed("server/routes/report-center.mjs",[
 ("          summary: [[\"Açık Alacak\", money(sum(\"sale\"))], [\"Açık Borç\", money(sum(\"purchase\"))]],\n          // 2.4.3 UX24","          summary: [[\"Açık Alacak\", money(sum(\"sale\"))], [\"Açık Borç\", money(sum(\"purchase\"))]],\n          ...oldDoubtfulNotes(query.account),\n          // 2.4.3 UX24"),
 ("      id: \"acik-faturalar\",\n","      id: \"acik-faturalar\",\n"),
])
p=r+"/server/routes/report-center.mjs"; s=open(p,encoding="utf-8").read()
k=s.index('id: "acik-faturalar",'); j=s.index("        const day = today();",k)
s=s[:j]+"""  // Eski sürümün devrinde faturasına ayrılmamış şüpheli pay (satır eki `k` ya da eksiz): listede faturası yok; Devri Yenile tamamlar.
  const oldDoubtfulNotes = account => {
    const rows = store.all("SELECT id, amount FROM account_entries WHERE id LIKE 'devir-____-supheli-%' AND kind = 'debt' AND devir_run <> '' AND (?1 = '' OR account_id = ?1)", account || "").filter(row => /^devir-\\d{4}-supheli-[^:]+(?::\\d+k)?$/.test(row.id));
    if (!rows.length) return {};
    const byYear = new Map();
    for (const row of rows) byYear.set(row.id.slice(6, 10), roundMoney((byYear.get(row.id.slice(6, 10)) || 0) + Number(row.amount)));
    return { notes: [...byYear].map(([year, total]) => `${year}'dan devreden ${money(total)} şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › Devri Yenile.`) };
  };
"""+s[j:]
open(p,"w",encoding="utf-8").write(s)
p=r+"/server/routes/report-center.mjs"; s=open(p,encoding="utf-8").read(); a="total: result.rows.length, footer, footers,"; assert s.count(a)==1
open(p,"w",encoding="utf-8").write(s.replace(a,a+" ...(result.notes?.length ? { notes: result.notes } : {}),"))
