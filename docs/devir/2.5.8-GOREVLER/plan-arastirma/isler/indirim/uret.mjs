// Kullanım: node uret.mjs <ağaç> [süzgeç] — 21. iş: pazarlık indirimi, bütün kart türleri × durumlar × yollar
const [agac, suz = ""] = process.argv.slice(2);
const { boot, pdfText, integrityOf } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat, taksit } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-05"); const side = await boot({ log: createLogger("silent"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company); const api = side.api, w = p.w;
let n = 0; const n0 = x => Number(x) || 0;
const fat = (C, tutar, ilk, ek = {}) => ({ kind: "sale", accountId: C, issueDate: "2026-11-05", lines: [{ name: "Mobilya", unit: "Adet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 6, firstDue: ilk, everyMonths: 1 } }, force: true, cashForce: true, stockForce: true, ...ek });
async function kur(tur, durum) {
  const ilk = durum === "gecikmiş" ? "2026-12-05" : "2026-12-20";
  const a = await p.cari(`Müşteri ${++n}`); const o = { a, tur, ilk };
  if (tur === "FT") { const d = await p.ok("fatura", api.post(w("invoices"), fat(a, 12000, ilk))); o.f = d.id; o.id = (await p.ok("f", api.get(w(`invoices/${d.id}`)))).planId; }
  else { if (tur === "MB") { await p.kayit(a, "debt", 12000, "2026-11-05"); }
    o.id = await p.kart(a, "2026-11-05", 12000, 6, ilk, tur === "MB"); }
  if (durum === "elle vade") { const k = await kart(o); const i = k.items[2]; await p.ok("vade", api.put(w(`plans/${o.id}/items/${i.id}`), { dueDate: "2027-02-27", amount: i.amount, note: "söz verdi" })); }
  return o;
}
const kart = o => p.ok("kart", api.get(w(`plans/${o.id}`)));
const ode = (o, t) => api.post(w(`plans/${o.id}/entries`), { kind: "in", amount: String(t), date: s.now().toISOString().slice(0, 10), method: "cash" }).then(r => (r.status < 300 ? "" : `TAHSİLAT ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`));
const Y = {
  "Düzenle→Toplam": (o, i) => api.put(w(`plans/${o.id}`), { total: String(12000 - i) }),
  "Otomatik Dağıt": (o, i) => api.post(w(`plans/${o.id}/distribute`), { total: String(12000 - i), mode: "auto", count: 6, firstDue: o.ilk, everyMonths: 1 }),
  "Alacak Yaz (İndirim)": (o, i) => api.post(w(`accounts/${o.a}/entries`), { kind: "credit", amount: String(i), date: s.now().toISOString().slice(0, 10), note: "İndirim", reason: "discount" }),
  "taksiti tek tek": async (o, i) => { const k = await kart(o); const acik = k.items.filter(x => n0(x.ownRemaining) > 0); let son; const pay = Math.floor(i / acik.length); for (const [j, x] of acik.entries()) { const kes = j === acik.length - 1 ? i - pay * (acik.length - 1) : pay; son = n0(x.amount) - kes > 0 ? await api.put(w(`plans/${o.id}/items/${x.id}`), { dueDate: x.planDueDate || x.dueDate, amount: String(n0(x.amount) - kes), note: x.note }) : await api.del(w(`plans/${o.id}/items/${x.id}`)); if (son.status >= 300) break; } return son; },
  "tek tek + Toplam": async (o, i) => { const r = await Y["taksiti tek tek"](o, i); return r.status < 300 ? Y["Düzenle→Toplam"](o, i) : r; },
  "Borç Yaz'ı düzelt": async (o, i) => { if (o.tur !== "MB") return null; const c = await p.ok("c", api.get(w(`accounts/${o.a}`))); const e = c.ledger.find(x => x.kind === "debt" || n0(x.debit) === 12000); return api.put(w(`accounts/${o.a}/entries/${String(e.entryId || e.id).replace(/^line:/, "")}`), { kind: "debt", amount: String(12000 - i), date: "2026-11-05", note: "Satış" }); },
  "fatura Düzenle": async (o, i) => { if (o.tur !== "FT") return null; const f = await p.ok("f", api.get(w(`invoices/${o.f}`))); const r = await api.post(w(`invoices/${o.f}/edit`), fat(o.a, 12000 - i, o.ilk, { updatedAt: f.updatedAt, number: f.number })); if (r.status < 300) o.id = (await p.ok("f", api.get(w(`invoices/${o.f}`)))).planId; return r; },
};
async function yaz(o, not) {
  const k = await kart(o); const c = await p.ok("c", api.get(w(`accounts/${o.a}`))); const t = (await p.ok("wa", api.post(w("whatsapp/targets"), { ids: [o.a] }))).recipients[0];
  const T = k.totals; const fark = Math.round((n0(T.remaining) - n0(c.totals.balance)) * 100) / 100;
  console.log(`   ${not}: toplam ${T.total} tahsil ${T.paid} AlacakYaz ${T.nettedNote || 0} KALAN ${T.remaining} | cari ${c.totals.balance}${fark ? ` <<FARK ${fark}>>` : ""} | geciken kart ${T.overdue} cari ${c.totals.overdueDebt} hatırlatma ${t.overdue.amount} | sonraki ${t.next ? `${t.next.dueDate} ${t.next.amount}` : "—"} | uyarı ${T.unplanned}\n       taksit(tutar→kalan) ${k.items.map(i => `${n0(i.amount)}→${n0(i.remaining)}${i.note ? "*" : ""}`).join(" · ")}`);
}
const TUR = { MB: "Mevcut Borç", YB: "Yeni Borç", FT: "Fatura" };
const L = [];
for (const [tutar, durumlar] of [[1200, ["hiç ödenmemiş", "biri ödenmiş", "gecikmiş", "elle vade"]], [2500, ["biri ödenmiş"]], [10000, ["biri ödenmiş"]]])
  for (const durum of durumlar) for (const tur of ["MB", "YB", "FT"]) for (const yol of Object.keys(Y)) {
    const ad = `${tutar} | ${durum} | ${TUR[tur]} | ${yol}`; if (suz && !ad.includes(suz)) continue;
    if ((yol === "Borç Yaz'ı düzelt" && tur !== "MB") || (yol === "fatura Düzenle" && tur !== "FT")) continue;
    L.push({ tutar, durum, tur, yol, ad, o: await kur(tur, durum) });
  }
s.gun("2026-12-08"); for (const x of L) if (x.durum === "biri ödenmiş") await ode(x.o, 2000);
s.gun("2026-12-10"); for (const { tutar, yol, ad, o } of L) {
    const r = await Y[yol](o, tutar);
    console.log(`== ${ad}: ${r.status}${r.status >= 300 ? ` RED ${JSON.stringify(r.data).slice(0, 330)}` : ""}`);
    if (r.status >= 300 && yol !== "taksiti tek tek") continue;
    await yaz(o, "indirimden sonra"); const e = await ode(o, 2000); await yaz(o, `+ 2.000 tahsilat ${e}`);
  }
console.log("Mutabakat Testi:", JSON.stringify(await p.ok("m", api.get(w("ledger/integrity")))).slice(0, 300));
side.server.close(); process.exit(0);
