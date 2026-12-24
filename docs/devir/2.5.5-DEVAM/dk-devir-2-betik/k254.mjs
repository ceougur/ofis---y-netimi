// (B) taksite sayılmış çek 2027'de karşılıksız, ikinci devirden sonra kartın tahsilat sınırı: devirli ↔ ikiz. P = portföyde devreden, C = ciro edilmiş devreden çek.
const R = process.env.KOK;
const { dosyaAc, islemler, klasor } = await import(`${R}/test/fixtures/fatura-255-ortak.mjs`);
const { previewOf } = await import(`${R}/test/fixtures/devir-d4b1-ortak.mjs`);
const { at, waitJob } = await import(`${R}/test/fixtures/devir-d4b2-ortak.mjs`);
const EK = { similarOk: true, force: true, cashForce: true }; const yer = klasor(); let D = await dosyaAc("2026-11-02", { yer, surum: "v2.5.4" });
const sirket = (await D.ok("ş", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
const L = [];
for (const co of [sirket, ""]) {
  const adres = u => (co ? at(u, co) : u); const p = co ? islemler(D.srv.app, D.api, { adres }) : D; const o = { ad: co ? "devirli " : "devirsiz", p, adres, h: {} }; L.push(o); D.gun("2026-11-02"); D.tik();
  const T = await p.cari("Tedarikçi", "supplier"); await p.kayit(T, "credit", 5000, "2026-11-02");
  for (const h of ["P", "C"]) { const C = await p.cari(`Müşteri ${h}`); const k = await p.kart(C, "2026-11-02", 3000, 3, "2026-12-15", false); const it = (await p.oku(`plans/${k}`)).items; D.tik();
    const c = (await D.ok("çek", D.api.post(adres("/api/workspace/cheques"), { direction: "in", instrument: "cheque", issueDate: "2026-11-02", dueDate: "2027-02-10", bank: "A", drawer: "K", serialNo: h, planId: k, itemId: it[0].id, amount: "1000", ...EK }))).id; o.h[h] = { C, k, c };
    if (h === "C") { D.tik(); await D.ok("ciro", D.api.post(adres(`/api/workspace/cheques/${c}/actions`), { action: "endorse", date: "2026-11-02", accountId: T, ...EK })); } }
}
async function devret(cutoff) { const b = { company: sirket, cutoff, option: "borc-alacak" }; const o = await previewOf(D.api, b); const r = await D.api.post("/api/admin/devir/uygula", { ...b, previewId: o.id }); const j = await waitJob(D.api, r.data.id); if (j.state !== "done") throw Error(JSON.stringify(j.nedenler || j)); await D.ok("kilit", D.api.put("/api/admin/period-lock", { lockedUntil: cutoff, force: true })); }
async function yaz(ad) { console.log(`\n== ${ad}`); for (const h of ["P", "C"]) for (const o of L) { const t = (await o.p.oku(`plans/${o.h[h].k}`)).totals; console.log(`  ${h} ${o.ad} ödenen ${t.paid} kalan ${t.remaining} kendi ${t.ownPaid}/${t.ownRemaining} bakiye ${(await o.p.oku(`accounts/${o.h[h].C}`)).totals.balance}`); } }
D.gun("2027-01-04"); await devret("2026-12-31"); await D.close(); D = await dosyaAc("2027-01-10", process.env.HEP254 ? { yer, surum: "v2.5.4" } : { yer }); for (const o of L) o.p = o.ad === "devirsiz" ? D : islemler(D.srv.app, D.api, { adres: o.adres });
for (const o of L) for (const h of ["P", "C"]) { D.tik(); const r = await D.api.post(o.adres(`/api/workspace/cheques/${o.h[h].c}/actions`), { action: "bounce", date: "2027-01-10", ...EK }); console.log(`${h} ${o.ad} karşılıksız ${r.status} ${r.error || ""}`); }
await yaz("Ocak 2027"); for (const h of ["P", "C"]) for (const o of L) { const r = await o.p.dene(`plans/${o.h[h].k}/entries`, { kind: "in", amount: "2500", method: "cash", date: "2027-01-10", ...EK }); console.log(`  ${h} ${o.ad} karttan 2.500 → ${r.status} ${r.code || ""} ${(r.error || "").slice(0, 120)}`); }
for (const h of ["P", "C"]) for (const o of L) { const k = await o.p.oku(`plans/${o.h[h].k}`); console.log(`  ${h} ${o.ad} taksitler ${k.items.map(i => `${i.dueDate} ${i.state} ${i.paid}/${i.remaining}`).join(" · ")}`); }
await D.close(); process.exit(0);
