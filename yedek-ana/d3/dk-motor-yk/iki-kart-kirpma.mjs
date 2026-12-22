// Programın sayısı (karar metniyle karşılaştırma): bir caride iki fatura (900 + 900), iki Mevcut Borç kartı (900 + 900). Kilitliyken F1'in 300'lük iadesi. Kullanım: node iki-kart-kirpma.mjs <kök>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "kk-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login(); const store = a.app.context.store;
const ok = async (n, pr) => { const r = await pr; if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); await new Promise(x => setTimeout(x, 8)); return r.data?.data ?? r.data; };
const cari = ad => ok("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" })).then(x => x.id);
const fatura = async (C, g) => { const f = await ok("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: g, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); return ok("f", api.get(`/api/workspace/invoices/${f.id}`)); };
const kart = async (C, g, v) => { const k = await ok("kart", api.post("/api/workspace/plans", { name: "K", registeredOn: g, total: "900", accountId: C, mode: "auto", count: "3", firstDue: v, coversBalance: true })); return k.id ?? k.plan?.id; };
const iade = async (C, f, g) => { const r = await ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: f.id, issueDate: g, lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true })); const j = JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id=?", r.id).j); return `keptCovers ${JSON.stringify(Object.values(j.keptCovers || {}))} coverCuts ${JSON.stringify(Object.values(j.coverCuts || {}))}`; };
const yaz = async (ad, C, F, K) => { const s = []; for (const [n, k] of K.entries()) { const t = (await ok("p", api.get(`/api/workspace/plans/${k}`))).totals; s.push(`K${n + 1} toplam ${t.total} kendi ${t.ownRemaining} görünen ${t.queueRemaining} sınır ${t.collectLeft}`); } for (const [n, f] of F.entries()) s.push(`F${n + 1} açık ${(await ok("f", api.get(`/api/workspace/invoices/${f.id}`))).open}`); console.log(`  ${ad}: bakiye ${(await ok("c", api.get(`/api/workspace/accounts/${C}`))).totals.balance} · ${s.join(" · ")}`); };
try {
  const kur = async ad => { const C = await cari(ad); return { C }; };
  const Y = await kur("Kilitli"), N = await kur("Kilitsiz");
  for (const o of [Y, N]) o.f1 = await fatura(o.C, "2026-12-01"); for (const o of [Y, N]) o.k1 = await kart(o.C, "2026-12-02", "2027-02-01");
  for (const o of [Y, N]) o.f2 = await fatura(o.C, "2026-12-03"); for (const o of [Y, N]) o.k2 = await kart(o.C, "2026-12-04", "2027-05-01");
  console.log("KİLİTSİZ"); await yaz("başlangıç", N.C, [N.f1, N.f2], [N.k1, N.k2]); console.log("   F1 iade 300:", await iade(N.C, N.f1, "2027-01-20")); await yaz("F1 iadesi sonrası", N.C, [N.f1, N.f2], [N.k1, N.k2]); console.log("   F2 iade 300:", await iade(N.C, N.f2, "2027-01-21")); await yaz("F2 iadesi sonrası", N.C, [N.f1, N.f2], [N.k1, N.k2]);
  const V = await kur("Kartsiz ikinci"); V.f1 = await fatura(V.C, "2026-12-05"); V.k1 = await kart(V.C, "2026-12-06", "2027-02-01"); V.f3 = await fatura(V.C, "2026-12-07");
  await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  console.log("KİLİT VARKEN"); await yaz("başlangıç", Y.C, [Y.f1, Y.f2], [Y.k1, Y.k2]); console.log("   F1 iade 300:", await iade(Y.C, Y.f1, "2027-01-22")); await yaz("F1 iadesi sonrası", Y.C, [Y.f1, Y.f2], [Y.k1, Y.k2]); console.log("   F2 iade 300:", await iade(Y.C, Y.f2, "2027-01-23")); await yaz("F2 iadesi sonrası", Y.C, [Y.f1, Y.f2], [Y.k1, Y.k2]);
  console.log("KİLİT VARKEN — ikinci fatura KARTSIZ"); await yaz("başlangıç", V.C, [V.f1, V.f3], [V.k1]); console.log("   F1 iade 300:", await iade(V.C, V.f1, "2027-01-24")); await yaz("F1 iadesi sonrası", V.C, [V.f1, V.f3], [V.k1]);
  { const r = await ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: V.C, originalId: V.f3.id, issueDate: "2027-01-25", lines: [{ originLineId: V.f3.lines[0].id, qty: 3 }], payment: {}, force: true, cashForce: true })); console.log("   F2 tam iade 900:", JSON.stringify(JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id=?", r.id).j).coverCuts || {}).replace(/plan-[0-9a-f-]+/g, "K1")); } await yaz("F2 tam iadesi sonrası", V.C, [V.f1, V.f3], [V.k1]);
  await ok("kilit kaldır", api.put("/api/admin/period-lock", { lockedUntil: "", force: true })); console.log("KİLİT KALKTI (kilitsiz yazılsaydı: K1 600 / K2 600)"); await yaz("iki kartlı cari", Y.C, [Y.f1, Y.f2], [Y.k1, Y.k2]); await yaz("kartsız ikinci faturalı cari", V.C, [V.f1, V.f3], [V.k1]);
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
