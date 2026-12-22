import io
R = "/root/destek-ortam/ana-yk/para254-d1/"
def oku(p): return io.open(R + p, encoding="utf-8", newline="").read()
def yaz(p, s): io.open(R + p, "w", encoding="utf-8", newline="").write(s)
def ed(p, ciftler):
    s = oku(p)
    for a, b in ciftler:
        assert s.count(a) == 1, (p, s.count(a), a[:120])
        s = s.replace(a, b)
    yaz(p, s)

ed("server/lib/plan-item-no.mjs", [
  ('import { compareItems } from "./plans.mjs";\n', 'import { compareItems } from "./plans.mjs";\nimport { isEmptyInvoiceItem } from "./devir/doubtful-piece.mjs";\n'),
  (" * YALNIZ gösterim yollarında (cari kartı ekranı, ekstre PDF / Excel, WhatsApp ekstresi, Tüm Cari Hareketleri); kuyruğun girdisi bu işlevden GEÇMEZ.\n",
   " * YALNIZ gösterim yollarında (shownLines); kuyruğun girdisi bu işlevden GEÇMEZ.\n"),
  (" * Cari defterinin GÖSTERİLEN satırları (aynı gösterim yolları): numaralı metin, devrin 0,00 TL'lik fatura kalemi hariç (2.5.4 D1 — tutarı ayrı satırdaki şüpheli alacakta; satır yalnız bağ\n * hedefidir, okuyana bir şey söylemez). Kuyruğun girdisi ham satırlardır.\n",
   " * Cari defterinin GÖSTERİLEN satırları (cari kartı ekranı, ekstre PDF / Excel, WhatsApp ekstresi, Tüm Cari Hareketleri): görünen taksit numarasıyla ve devrin 0,00 TL'lik fatura kalemi\n * olmadan (2.5.4 D1 — o faturanın tutarı şüpheli alacak satırındadır; kalem yalnız bağ hedefidir). Kuyruğun girdisi ham satırlardır.\n"),
])
ed("server/routes/accounts.mjs", [
  ('import { itemNumbers, numberedLines, numbersOfPlans, planItemNumbers, withNo } from "../lib/plan-item-no.mjs";', 'import { itemNumbers, numbersOfPlans, planItemNumbers, shownLines, withNo } from "../lib/plan-item-no.mjs";'),
  ("      ledger: withRemaining ? numberedLines(ledger.lines, numbersOfPlans(planList)) : ledger.lines,\n", "      ledger: withRemaining ? shownLines(ledger.lines, numbersOfPlans(planList)) : ledger.lines,\n"),
  ("plans: summaries, ledger: numberedLines(ledger.lines, numbersOfPlans(planList)), totals:", "plans: summaries, ledger: shownLines(ledger.lines, numbersOfPlans(planList)), totals:"),
  ("lines.set(id, numberedLines(list, numbers));", "lines.set(id, shownLines(list, numbers));"),
])
P = "server/routes/report-center.mjs"
s = oku(P)
i = s.index('import { devirOpenInvoiceItems'); print(s[i:s.index("\n", i)])
yaz(P, s)
ed(P, [
  ("""        const sum = side => roundMoney(list.filter(item => item.side === side).reduce((total, item) => total + item.open, 0));
        return {
          subtitle: `${dayText(day)} itibarıyla · taksitli faturalar taksit kartında izlenir`,
""", """        const sum = side => roundMoney(list.filter(item => item.side === side).reduce((total, item) => total + item.open, 0));
        // 2.5.4 D1 (S-254-D1 = A): önceki sürümün devrinde faturası yazılmamış şüpheli alacak — eksik satırın nedeni ve çözümü.
        const notes = unlistedDoubtful(store, query.account || "").map(({ year, amount }) => `${fromYear(year)} devreden ${money(amount)} şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › Devri Yenile.`);
        return {
          subtitle: `${dayText(day)} itibarıyla · taksitli faturalar taksit kartında izlenir`,
          notes,
"""),
])
s = oku(P)
i = s.index("    return { id: report.id, group: report.group, title: result.title || report.title,"); j = s.index("\n", i); line = s[i:j]
assert line.count("query, ...(Array.isArray(result.rowMarks)") == 1, line[-400:]
s = s[:i] + line.replace("query, ...(Array.isArray(result.rowMarks)", "query, ...(result.notes?.length ? { notes: result.notes } : {}), ...(Array.isArray(result.rowMarks)") + s[j:]
yaz(P, s)
print(line[-420:])
