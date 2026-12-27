// AGAC=<kopya>: §1.10 (devir + avukat) ve §1.8 (iki sayfa, aynı Dosya No)
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const A = process.env.AGAC;
const { apiOf } = await import(`${A}/test/banka-210-ortak.mjs`); const { boot, takas, restart, basicScenario, NOW, must } = await import(`${A}/test/fixtures/devir-d4b2-ortak.mjs`);
const { createUser, startTestServer, loginAdmin } = await import(`${A}/test/helpers.mjs`);
const kisa = (v, n = 260) => JSON.stringify(v)?.slice(0, n);
let side = await boot({ now: NOW });
try {
  const c = (await must("cari", side.api.post("/api/workspace/accounts", { name: "Ödenmiş", type: "customer" }))).id;
  const f = await must("fatura", side.api.post("/api/workspace/invoices", { kind: "sale", accountId: c, issueDate: "2026-11-02", lines: [{ name: "Hizmet", qty: 1, unitPrice: 700, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
  await must("tahsilat", side.api.post(`/api/workspace/accounts/${c}/entries`, { kind: "in", amount: "700", date: "2026-11-05", method: "cash", invoiceId: f.id, similarOk: true, cashForce: true }));
  const bak = async (ad, api) => { const l = await api.get("/api/workspace/ledger/lock"); const i = await api.get(`/api/workspace/invoices?tab=all&account=${c}&limit=8`); const b = await api.get("/api/admin/devir/arsiv-bilgi"); console.log(ad, "| lock", l.status, l.data?.devirBase ?? "", "| invoices", i.status, "total", i.data?.total, "devirBase" in (i.data || {}) ? i.data.devirBase : "(alan yok)", "| arsiv-bilgi", b.status, kisa(b.data)); };
  const av0 = apiOf(await createUser(side.server, side.api.client, { username: "avukat1", role: "avukat" }));
  await bak("devirsiz avukat", av0);
  const t = await takas(side.api); console.log("devir", t.job.state, kisa(t.job.error)); side = await restart(side); console.log("yeniden açıldı");
  for (const r of ["avukat", "muhasebe", "personel"]) { const s2 = r === "avukat" ? null : apiOf(await createUser(side.server, side.api.client, { username: `u-${r}`, role: r })); let api = s2; if (!api) { const cl = side.server.client(); await cl.login("avukat1", "Personel-2026!"); api = apiOf(cl); } await bak(`devirli ${r}`, api); }
  await bak("devirli yönetici", side.api);
} catch (e) { console.log("HATA", e.message.slice(0, 900)); } finally { await side.server.close?.(); }
if (process.env.YALNIZ) process.exit(0);
// §1.8
const server = await startTestServer(); const admin = await loginAdmin(server);
try {
  const stage = (fileName, matrix) => admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName, sheets: [{ name: "Sayfa1", matrix }] });
  const m = (ad) => [["Dosya No", "Müşteri", "Telefon", "Tutar"], ["2026/12", ad, "", "100"], ["2026/13", `${ad} B`, "", "200"], ["2026/14", `${ad} C`, "", "300"]];
  const a = await stage("bir.xlsx", m("Mehmet Başka")); console.log("bir", (await admin.post("/api/workspace/dataset/commit", { stageId: a.data.data.stageId, mode: "replace" })).status);
  const b = await stage("iki.xlsx", m("Nil Er")); console.log("iki", (await admin.post("/api/workspace/dataset/commit", { stageId: b.data.data.stageId, mode: "session", name: "İkinci" })).status);
  const rows = async () => { const r = await admin.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`); return (r.data.result?.data?.json ?? r.data.result?.data).rows; };
  const r2 = await rows(); console.log("ikinci sayfada", kisa(r2.map(x => [x.__hofKey, x["Müşteri"]])));
  const nil = r2.find(x => x["Müşteri"] === "Nil Er");
  console.log("görev", (await admin.post("/api/workspace/tasks", { title: "Nil'i ara", caseKey: nil.__hofKey })).status, "not", (await admin.post(`/api/workspace/cases/${encodeURIComponent(nil.__hofKey)}/notes`, { note: "Nil notu" })).status);
  const list = (await admin.get("/api/workspace/sessions")).data.data.sessions; console.log(kisa(list.map(x => [x.key, x.name])));
  const ilk = list.find(x => x.name !== "İkinci"); await admin.post("/api/workspace/sessions/select", { key: ilk.key });
  const r1 = await rows(); const meh = r1.find(x => x["Dosya No"] === "2026/12"); console.log("birinci sayfada", kisa([meh.__hofKey, meh["Müşteri"]]));
  console.log("GET tasks", kisa((await admin.get("/api/workspace/tasks?status=open")).data.data, 700));
  const d = await admin.get(`/api/workspace/cases/${encodeURIComponent(meh.__hofKey)}/activity`); console.log("Mehmet'in kart geçmişi", d.status, kisa((d.data.data?.items || []).map(x => [x.type, x.title || x.text])));
} catch (e) { console.log("HATA", e.message.slice(0, 600)); } finally { await server.close(); }
