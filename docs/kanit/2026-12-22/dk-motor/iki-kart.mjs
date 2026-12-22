// (b) Kör nokta: aday kartta motor iki sayıyı da (kendi kalan / görünen Kalan) kabul eder. Üç kurgu; aynı betik temiz ve mutant kopyada. Kullanım: node iki-kart.mjs <kök>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const { heldCoverCandidate, heldCoverRoom } = await import(pathToFileURL(path.resolve("test/mutabakat/motor.mjs")).href);
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "ik-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login();
const ok = async (n, pr) => { const r = await pr; if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); await new Promise(x => setTimeout(x, 8)); return r.data?.data ?? r.data; };
const cari = ad => ok("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" })).then(x => x.id);
const fatura = async (C, g) => { const f = await ok("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: g, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); return ok("f", api.get(`/api/workspace/invoices/${f.id}`)); };
const kart = async (C, g, t, v) => { const k = await ok("kart", api.post("/api/workspace/plans", { name: "K", registeredOn: g, total: String(t), accountId: C, mode: "auto", count: "3", firstDue: v, coversBalance: true })); return k.id ?? k.plan?.id; };
const iade = (C, f, g) => ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: f.id, issueDate: g, lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }));
const bak = async (ad, K, own, karar, dene, faturalar, order, C) => {
  const t = (await ok("p", api.get(`/api/workspace/plans/${K}`))).totals;
  const inv = faturalar.flatMap((f, i) => [{ id: `F${i}`, kind: "sale", status: "issued", accountId: C, planId: "", rest: 90000, date: f.date }, ...(f.iade ? [{ id: `R${i}`, kind: "sale_return", status: "issued", accountId: C, originalId: `F${i}`, lockKept: true, planSeqAt: 9 }] : [])]);
  const plan = { accountId: C, covers: true, total: own * 100, paid: 0, order, registeredOn: "2026-12-05" };
  const aday = heldCoverCandidate(plan, inv); const room = heldCoverRoom(own * 100, t);
  const r = await api.post(`/api/workspace/plans/${K}/entries`, { kind: "in", amount: String(dene), method: "bank", date: "2027-02-15", similarOk: true });
  const yeni = aday ? room.left / 100 : own; const eski = Math.min(own, t.queueRemaining);
  const g = r.status < 300 ? "KABUL" : `RET ${r.data?.code || r.code}`;
  const uyar = s => ((dene > s) === (r.status >= 400) ? "geçer" : "KIRMIZI");
  console.log(`${ad}: karar sınırı ${karar} | program SINIR ${t.collectLeft} (kendi ${t.ownRemaining}, görünen ${t.queueRemaining}) ${t.collectLeft === karar ? "doğru" : "YANLIŞ"}; ${dene} → ${g} | yeni motor (aday ${aday}, sorun "${room.problem}") sınır ${yeni} → ${uyar(yeni)} | eski motor sınır ${eski} → ${uyar(eski)}`);
};
try {
  const X = await cari("X"), x1 = await fatura(X, "2026-12-01"), kx1 = await kart(X, "2026-12-02", 900, "2027-05-01"); await ok("borç", api.post(`/api/workspace/accounts/${X}/entries`, { kind: "debt", amount: "1000", date: "2026-12-04" })); const kx2 = await kart(X, "2026-12-05", 1000, "2027-02-01");
  const Y = await cari("Y"), y1 = await fatura(Y, "2026-12-01"), ky1 = await kart(Y, "2026-12-02", 900, "2027-02-01"), y2 = await fatura(Y, "2026-12-03"); await kart(Y, "2026-12-04", 900, "2027-05-01");
  const Z = await cari("Z"), z1 = await fatura(Z, "2026-12-03"), kz = await kart(Z, "2026-12-04", 900, "2027-02-01"); await ok("kart tahsilat", api.post(`/api/workspace/plans/${kz}/entries`, { kind: "in", amount: "100", method: "bank", date: "2026-12-05", similarOk: true }));
  for (const C of [X, Y]) await ok("borç 2", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "debt", amount: "2000", date: "2026-12-06", dueDate: "2027-12-01" })); // kartlar carinin borcuna kırpılmasın
  await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await ok("in", api.post(`/api/workspace/accounts/${X}/entries`, { kind: "in", amount: "400", method: "bank", date: "2027-01-05", similarOk: true }));
  await iade(X, x1, "2027-01-20"); await iade(Y, y1, "2027-01-20"); await iade(Y, y2, "2027-01-21"); await iade(Z, z1, "2027-01-22");
  await bak("X — aynı caride iki kart; sınıfta olmayan K2 (elle borç 1.000; bağsız 400)", kx2, 1000, 1000, 800, [{ date: "2026-12-01", iade: true }], 2, X);
  await bak("Y — iki fatura, iki kart, iki iade; ilk kart K1 (iadeler en eski taksite: S-KLDK-2 = A)", ky1, 900, 300, 750, [{ date: "2026-12-01", iade: true }, { date: "2026-12-03", iade: true }], 1, Y);
  await bak("Z — karttan 100 tahsil edilmiş, sonra iade", kz, 800, 500, 650, [{ date: "2026-12-03", iade: true }], 1, Z);
  void kx1;
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
