import path from "node:path"; import { writeFileSync } from "node:fs";
const KOK = process.env.KOK, AD = process.env.AD, D = process.env.D; const I = p => import(path.join(KOK, p));
const { bootGO } = await I("test/gider-odemesi-255-ortak.mjs"); const { pdfYazilar } = await import("/home/user/ofis---y-netimi/.claude/worktrees/wf_bbd273ef-664-2/test/banka-210-ortak.mjs"); const go = await bootGO(); const { api } = go; const W = "/api/workspace";
const must = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${r.error || JSON.stringify(r.data)}`); return r.data; };
const uzun = "Abdurrahman Gazi Karaosmanoğlu Uluslararası Taşımacılık ve Lojistik Hizmetleri Sanayi Ticaret Limited Şirketi"; const izler = {};
const pdf = async (ad, url) => { const r = await api.raw("GET", url); writeFileSync(`${D}/${AD}-${ad}.pdf`, r.buffer); izler[ad] = pdfYazilar(r.buffer).map(y => `${y.text}@${y.x},${y.y},${y.size}`).join("\n"); };
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
for (const [ad, kapanan, denk] of [["duz", 0, false], ["bakiye", 0, true], ["kapali", 1, false]]) {
  const c = await go.cari(`${uzun} ${ad}`, "customer"); if (denk) await go.borc(c, 1234567, "2026-09-01");
  const p = await must("k", api.post(`${W}/plans`, { accountId: c, name: uzun, total: "1234567", mode: "auto", count: "12", firstDue: "2026-12-01", registeredOn: "2026-09-02", coversBalance: denk })); const id = p.id ?? p.plan.id;
  if (kapanan) { await go.alacak(c, 123456, "2026-10-01"); const f = await go.satis(c, 5000, "2026-10-02"); const k = await must("f", api.get(`${W}/invoices/${f.id}`)); await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: c, originalId: f.id, issueDate: "2026-10-03", lines: [{ originLineId: (k.invoice || k).lines[0].id, qty: 1 }], payment: bos, force: true })); }
  await must("t", api.post(`${W}/plans/${id}/entries`, { kind: "in", method: "cash", amount: "102880", date: "2026-11-05", similarOk: true, cashForce: true })); const k = await must("k", api.get(`${W}/plans/${id}`));
  await pdf(ad, `${W}/plans/${id}/entries/${k.entries.find(r => r.kind === "in").id}/makbuz.pdf`); await pdf(`${ad}-ekstre`, `${W}/plans/${id}/ekstre.pdf`);
}
writeFileSync(`${D}/iz-${AD}.json`, JSON.stringify(izler)); await go.server.close(); process.exit(0);
