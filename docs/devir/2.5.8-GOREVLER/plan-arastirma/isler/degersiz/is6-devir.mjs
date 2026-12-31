// İş 6, devredilmiş dosya: 2026'da tam değersiz + başka borç 5.000; Şubat 2027'de 600 iade. Devirli ve devirsiz ikiz.
import { agac } from "./ortak.mjs";
const { previewOf } = await import(`${agac}/test/fixtures/devir-d4b1-ortak.mjs`); const { at, waitJob } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const { degersiz } = await import(`${agac}/test/fixtures/degersiz-kdv-255-ortak.mjs`); const { dosyaAc, islemler } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const D = await dosyaAc("2026-04-01"); D.tik();
const company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
const F = { devirli: company, devirsiz: "sirket-001" }, p = {}, k = {};
for (const [ad, id] of Object.entries(F)) { const q = p[ad] = degersiz(islemler(D.srv.app, D.api, { adres: u => at(u, id) })); k[ad] = {};
  for (const [kim, kutu] of [["kutulu", 1], ["kutusuz", 0]]) { const C = await q.cari(kim); const f = await q.fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10 }); await q.kayit(C, "debt", 5000, "2026-04-01", { dueDate: "2027-12-01" }); k[ad][kim] = { C, f, line: (await q.oku(`invoices/${f}`)).lines[0].id, kutu }; } }
D.gun("2026-09-01"); for (const ad in F) for (const x of Object.values(k[ad])) await p[ad].degersiz(x.C, await p[ad].supheliAl(x.C, 1200, "2026-09-01"), 1200, "2026-09-01", x.kutu ? { vatShare: true } : {});
D.gun("2027-01-02"); for (const ad in F) for (const m of ["2026-04", "2026-09"]) await p[ad].mahsup(m);
D.gun("2027-01-05"); const pr = await previewOf(D.api, { company, cutoff: "2026-12-31" }); const st = await D.api.post("/api/admin/devir/uygula", { company, cutoff: "2026-12-31", option: "borc-alacak", previewId: pr.id }); const j = await waitJob(D.api, st.data.id); console.log("devir", j.state);
D.gun("2027-02-12");
for (const ad in F) for (const [kim, x] of Object.entries(k[ad])) { const r = await p[ad].dene("invoices", { kind: "sale_return", accountId: x.C, originalId: ad === "devirli" ? `arsiv:2026:${x.f}` : x.f, issueDate: "2027-02-12", lines: [{ originLineId: x.line, name: "Hizmet", qty: 5, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }); console.log(ad, kim, r.status, r.code || "", "bakiye", (await p[ad].oku(`accounts/${x.C}`)).totals.balance, (r.error || "").slice(0, 160)); }
for (const ad in F) console.log(ad, "Şubat KDV:", (await p[ad].kdv("2027-02-01", "2027-02-28")).satirlar.join(" ; "));
await D.close(); process.exit(0);
