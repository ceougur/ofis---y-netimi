// ET-01, 02, 03, 47: iki dosya (31.12 kilitli ikiz ve devredilen). node dene.mjs <ağaç> [option]
const [agac, option = "borc-alacak"] = process.argv.slice(2);
const m = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const { g, kos, fatura, parcaliFatura, taksitliFatura, alis, borcYaz, tahsilat, iade, supheli, supheliyiCoz, elle, kart, taksite } = m;
const degersiz = (gun, t) => elle(gun, (p, o) => p.degersiz(o.C, t, g(gun)));
const adaylar = (gun, sira) => elle(gun, async (p, o) => { const r = await p.api.get(p.w(`invoices/${o.f[sira].id}/offsets`)); (o.not ||= []).push(`Mahsup adayları: ${r.status === 200 ? [...r.data.invoices.map(x => `fatura ${x.number} ${x.open}`), ...r.data.entries.map(x => `${x.label} (${x.note}) ${x.left}`)].join(" · ") : r.data.error}`); });
const kdvli = gun => elle(gun, async (p, o) => { const f = await p.ok("f", p.api.post(p.w("invoices"), { kind: "sale", accountId: o.C, issueDate: g(gun), lines: [{ name: "H", qty: 1, unitPrice: 2500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })); o.f.push({ id: f.id }); });
const H = {
  A5: { adim: [borcYaz("01.11", 3600), tahsilat("02.11", 50), supheli("10.11", 3000), degersiz("11.11", 500), tahsilat("28.01", 700)] },
  KISMI: { adim: [borcYaz("01.11", 6000), supheli("05.11", 3000), tahsilat("10.11", 800), degersiz("12.11", 500)] },
  COZ: { adim: [borcYaz("01.11", 2000), supheli("05.11", 700), supheliyiCoz("08.11"), supheli("09.11", 900)] },
  TAMAM: { adim: [borcYaz("01.11", 1000), supheli("05.11", 1000), degersiz("10.11", 400), degersiz("15.01", 600)] },
  FAT: { adim: [fatura("01.11", 1500, "20.11"), supheli("05.11", 1500), degersiz("10.11", 500)] },
  KDV: { adim: [kdvli("01.11"), supheli("05.11", 3000), degersiz("10.11", 1000), m.once(elle("05.01", async (p) => { for (const ay of ["2026-11"]) await p.ok("mahsup", p.api.post(p.w("tax/vat-offset"), { month: ay })); })) ] },
  K1: { adim: [fatura("05.11", 800, "05.02")] },
  K2: { adim: [fatura("05.11", 300, "05.12"), fatura("06.11", 500, "10.12"), tahsilat("20.12", 100)] },
  AL: { adim: [alis("05.11", 650, "05.12")] },
  TK: { adim: [taksitliFatura("05.11", 900, 3, "05.12"), tahsilat("06.12", 100)] },
  NET: { adim: [fatura("05.11", 400, "20.12"), alis("10.11", 400, "20.12")] },
  YENI: { adim: [fatura("05.11", 200, "20.12"), alis("10.11", 100, "20.12"), fatura("09.01", 900, "20.02"), alis("10.01", 70, "20.02"), adaylar("11.01", 2), adaylar("11.01", 3)] },
  IAD: { adim: [parcaliFatura("05.11", 600, "20.12"), iade("10.01", 0, 200)] },
};
const top = async (p, q) => { const r = await p.ok("liste", p.api.get(p.w(`invoices?${q}&limit=1`))); const c = r.carried || { count: 0, open: 0, overdue: 0 }; return `${r.total + c.count} belge açık ${r.totals.open + c.open} gecikmiş ${r.totals.overdue + c.overdue}`; };
const sonra = async ({ p, O, side }) => {
  const out = {};
  for (const [no, o] of Object.entries(O)) {
    const c = await p.ok("c", p.api.get(p.w(`accounts/${o.C}`))); const t = c.totals;
    const l = (await p.ok("l", p.api.get(p.w("accounts?limit=500")))).accounts.find(x => x.id === o.C);
    const d = await p.ok("d", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
    const v = [];
    for (const r of d.records) { v.push(`${r.amountMinor / 100}: tahsil ${r.collectedMinor / 100} değersiz ${r.writtenOffMinor / 100} kalan ${r.remainingMinor / 100} ${r.statusLabel}`); if (no === "KDV") { const w = await p.api.get(p.w(`accounts/${o.C}/doubtful/${r.id}/write-off?date=2027-02-20&amount=600`)); v.push(`KDV payı(600) ${w.data.vatShareMinor / 100}`); } }
    out[no] = { "kart B/A": `${t.debit}/${t.credit} = ${t.balance}`, "liste B/A": `${l.debit}/${l.credit}`, supheli: v.join(" | "), "satış açık": await top(p, `tab=sale&pay=open&account=${o.C}`), "alış açık": await top(p, `tab=purchase&pay=open&account=${o.C}`), "tümü": await top(p, `tab=all&account=${o.C}`), not: (o.not || []).join(" / ") };
  }
  const r = await p.rapor("supheli-alacaklar", "from=2026-01-01&to=2027-12-31&status=all"); out.rapor = { toplam: JSON.stringify(r.footer || r.foot || r.totals || r.summary) };
  out.kutu = { satis: await top(p, "tab=sale&pay=open"), alis: await top(p, "tab=purchase&pay=open"), gecen: await top(p, "tab=sale&pay=overdue"), kismi: await top(p, "tab=sale&pay=partial"), yil26: await top(p, "tab=sale&pay=open&from=2026-01-01&to=2026-12-31") };
  const mz = await p.ok("mizan", p.api.get(p.w("ledger"))); out.mizan = Object.fromEntries(mz.trial.accounts.filter(a => ["120", "128", "129", "320", "659"].includes(String(a.code))).map(a => [a.code, a.balance]));
  return out;
};
const r = {};
for (const devirli of [false, true]) r[devirli] = (await kos({ devirli, option, hucreler: H, okumalar: [m.SUBAT], raporlu: false, sonra })).ek;
for (const [no, x] of Object.entries(r.false)) { console.log(`\n${no}`); for (const [k, v] of Object.entries(x)) { const y = r.true[no][k]; console.log(`  ${k}: ${v}${String(v) === String(y) ? "" : `\n  ${" ".repeat(k.length)}  devirli ${y}   <<< FARK`}`); } }
process.exit(0);
