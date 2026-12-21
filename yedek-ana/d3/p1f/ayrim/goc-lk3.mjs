// 2.5.3 P1f DÜZELTME SINAMASI (goc-lk2 + S8 kart tahsilatlı iptalli + aday anahtarı okuması). Önceki başlık: 2.5.3 P1f AYRIM (21.12.2026; kullanıcı "Nedeni Araştır"): dk-p1 goc.mjs (akan saat) AYNEN + S7 = kâhin k40-05 LK2 kurgusu (bağsız 300 10.12, D 1000 11.12, kilit 31.12, tek iade 10.01).
// DAR KONTROL P1 — yorum (5) göç 68: aynı işlemler (a) v2.5.2'nin GERÇEK koduyla yazılıp güncel kodla açılınca (göç 68) ve (b) doğrudan güncel kodla yazılınca aynı sonucu veriyor mu?
// Kullanım: TZ=UTC node goc.mjs <yazan ağaç> <okuyan ağaç> <etiket>  (ör. v2.5.2 → t253-p1e = göç; t253-p1e → t253-p1e = yerli; v2.5.1 → v2.5.1 = 2.5.1 kâhini)
//   goc  : eski ağaçla yaz → kapat → yeni ağaçla aç (göç 68) → oku → kilit kaldır → oku → kapat → yeni ağaçla İKİNCİ açılış → oku
//   yerli: yeni ağaçla yaz → kapat → yeni ağaçla aç → (aynı okumalar)
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [oldTree, newTree, mode] = [path.resolve(process.argv[2]), path.resolve(process.argv[3]), process.argv[4]];
const bootOf = async tree => (await import(pathToFileURL(path.join(tree, "test/guvenilirlik/surumler.mjs")).href));
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const must = async (label, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const bekle = () => new Promise(resolve => setTimeout(resolve, 30));
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp1goc-"));
const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
const out = { mode, oldTree, newTree, phases: {} };
const SCEN = [
  { ad: "S1 bagsiz300 R1", pay: "bagsiz", D: "", rets: ["2027-01-10"], cancel: [] },
  { ad: "S2 hayalet7 D1000 R1 R2 iptalR1", pay: "", D: "eski", rets: ["2027-01-10", "2027-01-20"], cancel: [0] },
  { ad: "S3 bagsiz300 D1000yeni R1 R2 iptalR1", pay: "bagsiz", D: "yeni", rets: ["2027-01-10", "2027-01-20"], cancel: [0] },
  { ad: "S4 kart300 R1 R2", pay: "kart", D: "", rets: ["2027-01-10", "2027-01-20"], cancel: [] },
  { ad: "S5 bagsiz300 R1 R2", pay: "bagsiz", D: "", rets: ["2027-01-10", "2027-01-20"], cancel: [] },
  { ad: "S6 bagsiz300 D1000eski R1", pay: "bagsiz", D: "eski", rets: ["2027-01-10"], cancel: [] },
  { ad: "S7 bagsiz300 D1000yeni R1 (kahin k40-05 LK2)", pay: "bagsiz", D: "yeni", rets: ["2027-01-10"], cancel: [] },
  { ad: "S8 kart300 D1000yeni R1 R2 iptalR1 (F-5 = A olay sirasi)", pay: "kart", D: "yeni", rets: ["2027-01-10", "2027-01-20"], cancel: [0] },
];
const ids = [];
async function write(tree) {
  const { CURRENT, bootVersion } = await bootOf(tree);
  const a = await bootVersion(CURRENT, { ...dirs, now: { time: "2027-01-26T09:00:00+03:00" }, integrityScan: false });
  try {
    const api = await a.login();
    for (const s of SCEN) ids.push({ s, C: (await must("cari", api.post("/api/workspace/accounts", { name: `GOC ${s.ad}`, type: "customer", registeredOn: "2026-09-01" }))).id, R: [] });
    for (const x of ids) if (x.s.D === "eski") await must("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: x.C, issueDate: "2026-11-01", lines: [{ name: "Eski", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }));
    for (const x of ids) {
      const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: x.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
      x.F = f.id; x.P = f.planId || f.plan?.id; x.line = f.lines?.[0]?.id || (await must("F", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
    }
    for (const x of ids) {
      if (x.s.pay === "kart") await must("kart", api.post(`/api/workspace/plans/${x.P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
      if (x.s.pay === "bagsiz") await must("bagsiz", api.post(`/api/workspace/accounts/${x.C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
    }
    for (const x of ids) if (x.s.D === "yeni") await must("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: x.C, issueDate: "2026-12-11", lines: [{ name: "Yeni", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }));
    await bekle();
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await bekle();
    for (const day of ["2027-01-10", "2027-01-20"]) {
      for (const x of ids) {
        if (!x.s.rets.includes(day)) continue;
        x.R.push((await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: x.C, originalId: x.F, issueDate: day, lines: [{ originLineId: x.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id);
        await bekle();
      }
    }
    for (const x of ids) for (const i of x.s.cancel) { await must("iptal", api.post(`/api/workspace/invoices/${x.R[i]}/cancel`, { reason: "deneme" })); await bekle(); }
  } finally {
    await a.close();
  }
}
async function read(api, store, tag) {
  const res = {};
  for (const x of ids) {
    const plan = (await api.get(`/api/workspace/plans/${x.P}`)).data || {};
    const acc = (await api.get(`/api/workspace/accounts/${x.C}`)).data?.totals || {};
    const rets = [];
    for (const r of x.R) {
      const inv = (await api.get(`/api/workspace/invoices/${r}`)).data || {};
      const j = JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", r)?.j || "{}");
      rets.push({ durum: inv.status, acik: inv.open, kayit: j.heldCutItems ? Object.values(j.heldCutItems)[0].map(c => `${c.dueDate}:${c.take}`).join(",") : null, legacy: j.heldLegacy || null, aday: j.heldReplay || null });
    }
    res[x.s.ad] = { toplamDB: store.get("SELECT total FROM plans WHERE id = ?", x.P)?.total, odenen: plan.totals?.paid, kalan: plan.totals?.remaining, taksit: (plan.items || []).map(i => `${i.dueDate}:${i.amount}/${i.paid ?? "-"}${i.accountPaid ? `/ap${i.accountPaid}` : ""}`).join(" "), F: (await api.get(`/api/workspace/invoices/${x.F}`)).data?.open, bakiye: acc.balance, gecikmisBorc: acc.overdueDebt, gecikmisEski: acc.overdue, iade: rets };
  }
  res._mutabakatGunlugu = store.all("SELECT summary FROM integrity_log WHERE action = 'repair' ORDER BY rowid").map(r => r.summary.slice(0, 300));
  out.phases[tag] = res;
}
async function open(tag, now, fn) {
  const { CURRENT, bootVersion } = await bootOf(newTree);
  const a = await bootVersion(CURRENT, { ...dirs, now: { time: now, fixed: false }, integrityScan: false });
  try {
    const api = await a.login();
    await fn(api, a.app.store);
  } finally {
    await a.close();
  }
}
try {
  await write(oldTree);
  await open("acilis1", "2027-02-15T10:00:00+03:00", async (api, store) => {
    await read(api, store, "1-acilis-1502");
  });
  await open("acilis2", "2027-03-15T10:00:00+03:00", async (api, store) => {
    await read(api, store, "2-ikinci-acilis-1503");
    await bekle();
    await must("kilit kaldır", api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
    await bekle();
    await read(api, store, "3-kilit-kalkti-1503");
    await must("kilit yeniden", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await bekle();
    await read(api, store, "4-kilit-yeniden-1503");
  });
} catch (e) {
  out.HATA = String(e.stack || e).slice(0, 800);
} finally {
  rmSync(root, { recursive: true, force: true });
}
process.stdout.write(JSON.stringify(out, null, 1));
