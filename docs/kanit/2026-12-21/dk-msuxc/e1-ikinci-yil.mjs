// İKİNCİ YIL devri: 2026 devredilmiş dosyada 2027 devredilir; 2027'nin Devri Yenile oturumunda kilit gidiş gelişi + fiyat / alış; kâhin aynı adımlar ikinci devirden önce. + 001'e dokunulmuyor.
import path from "node:path";
import { ac, acilislar, archiveFileOf, at, bitir, canli, dataDirOf, DEVIR_SOURCE_FILE, dondu, ekranlar, fark, kapat, kosular, liveOf, must, restart, takas, veri, yaz, yenileBaslat, ACIK } from "./ortak.mjs";
const K2 = "2027-12-31", NOW2 = { time: "2028-01-05T10:00:00+03:00", fixed: true };
const url = (side, job) => p => (job ? `${at(p, side.company)}&hofArchive=2027&yenile=${job.id}` : at(p, side.company));
const devir2 = async side => {
  const b = { company: side.company, cutoff: K2, option: "borc-alacak" }; const s = await must("ön izleme", side.api.post("/api/admin/devir/preview", b));
  let p; do { await new Promise(r => setTimeout(r, 30)); p = (await side.api.get(`/api/admin/devir/preview/${s.id}`)).data; } while (p.state === "running");
  const u = await side.api.post("/api/admin/devir/uygula", { ...b, previewId: p.id }); if (u.status !== 200) throw new Error(JSON.stringify(u.data).slice(0, 700));
  let j; do { await new Promise(r => setTimeout(r, 30)); j = (await side.api.get(`/api/admin/devir/uygula/${u.data.id}`)).data; } while (j.state === "running");
  if (j.state !== "done") throw new Error(JSON.stringify(j.nedenler).slice(0, 900)); return j;
};
const kur = async () => {
  const o = await ac(); await veri(o); const d = await takas(o.api, { company: o.company }); if (d.job.state !== "done") throw new Error("devir 1");
  const y = await restart(o, { now: NOW2 }); const s = { ...o, ...y, company: o.company, ids: o.ids, server: { ...y.server, root: o.server.root } };
  const post = (l, u, b) => must(l, s.api.post(at(u, s.company), b));
  await post("alış", `/api/workspace/stock/${s.ids.u1}/moves`, { pay: "cash", note: "2027 alış", kind: "in", qty: "4", unitPrice: "120", date: "2027-05-10", cashForce: true });
  await post("borç", `/api/workspace/accounts/${s.ids.c}/entries`, { kind: "debt", amount: "310", date: "2027-06-10", note: "2027" });
  await post("satış", "/api/workspace/invoices", { kind: "sale", accountId: s.ids.c, issueDate: "2027-07-01", lines: [{ name: "Ürün u2", itemId: s.ids.u2, qty: 2, unitPrice: 90, discountRate: 0, vatRate: 0 }], payment: { ...ACIK, dueDate: "2027-08-01" }, force: true, cashForce: true });
  await post("Ocak 2028", "/api/workspace/cash", { kind: "out", amount: "11", date: "2028-01-04", description: "Ocak 2028" });
  await must("kilit K2", s.api.put(at("/api/admin/period-lock", s.company), { lockedUntil: K2 })); await dondu(s);
  return s;
};
const G = ["2027-09-30", "2027-10-31", "2027-11-30", K2];
const adim = async (s, job) => {
  const u = url(s, job), out = []; const kilit = async g => { const r = await s.api.put(u("/api/admin/period-lock"), { lockedUntil: g }); out.push([g, r.status, r.data?.code || ""]); if (r.status !== 200) out.push(r.data?.error || ""); };
  await kilit("2026-12-30"); await kilit("2027-10-31");
  await must("fiyat", s.api.put(u(`/api/workspace/stock/${s.ids.u1}`), { unitPrice: "133" }));
  await must("gider", s.api.post(u("/api/workspace/cash"), { kind: "out", amount: "40", date: "2027-11-20", description: "geç" })); await kilit("2027-11-30");
  await must("alış", s.api.post(u(`/api/workspace/stock/${s.ids.u3}/moves`), { pay: "cash", note: "geç", kind: "in", qty: "2", unitPrice: "55", date: "2027-12-15", cashForce: true }));
  await must("fiyat", s.api.put(u(`/api/workspace/stock/${s.ids.u1}`), { unitPrice: "144" })); await kilit(K2); await must("fiyat", s.api.put(u(`/api/workspace/stock/${s.ids.u1}`), { unitPrice: "155" }));
  return out;
};
const kah = await kur(), otu = await kur();
const kd = await adim(kah); const kD = kosular(liveOf(kah, kah.company)); const kE = await ekranlar(kah, canli(kah), G); await devir2(kah);
await devir2(otu); const kok = [kosular(liveOf(otu, "sirket-001")), kosular(liveOf(otu, otu.company))]; const job = await yenileBaslat(otu.api, otu.company, { year: "2027" }); console.log("oturum yılı", job.yil, "kesim", job.kesim);
const os = await adim(otu, job); const oE = await ekranlar(otu, url(otu, job), G); const dok = fark(kok, [kosular(liveOf(otu, "sirket-001")), kosular(liveOf(otu, otu.company))]);
const b = await bitir(otu.api, job); const af = s => archiveFileOf(dataDirOf(s, s.company), "2027"); const av = s => p => `${at(p, s.company)}&hofArchive=2027`;
const kay = path.join(path.dirname(af(otu)), DEVIR_SOURCE_FILE);
yaz("ikinci yıl", { kahinDevir: "done", oturumBitir: b.state, durumlar: os.map(x => [].concat(x)), nedenler: b.nedenler, farklar: { durum: fark(kd, os), oturumEkran: fark(kE, oE), canliVe001: dok, ...(b.state === "done" ? { kaynak: fark(kD, kosular(kay)), arsiv: fark(kosular(af(kah)), kosular(af(otu))), arsivEkran: fark(await ekranlar(kah, av(kah), G), await ekranlar(otu, av(otu), G)), yeniEkran: fark(await ekranlar(kah, canli(kah), [K2, "2028-01-05"]), await ekranlar(otu, canli(otu), [K2, "2028-01-05"])), acilis: fark(acilislar(liveOf(kah, kah.company)), acilislar(liveOf(otu, otu.company))) } : {}) } });
await kapat(); process.exit(0);
