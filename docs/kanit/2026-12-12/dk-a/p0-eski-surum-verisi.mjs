// DAR KONTROL A (2.5.3) — P0 (b): ESKİ SÜRÜMÜN GERÇEK KODUYLA üretilmiş dosyanın yeni kodla ilk açılışı ve sonraki kilit değişimleri. Üretici sürüm (P0_URETICI: t253-taban = v2.5.2 kodu
// ya da v2.5.1) veriyi kendi API'siyle yazar (kilit 31.12 altında iadeler — 2.5.2 işaretler, 2.5.1 işaretlemez), kapanır. Dosya iki kopyaya ayrılır: A'yı taban kod (t253-taban), B'yi
// guncel açar; aynı adımlar (açılış → kilit 30.11 → kilit 10.12 → kaldır → 31.12 → kapat-aç) iki kopyada yürür; her adımda kartların ham durumu (sıra numarasıyla) karşılaştırılır.
// Kullanım: TZ=… P0_URETICI=… node p0-eski-surum-verisi.mjs <depo-kökü>
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const REPO = process.argv[2];
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(REPO, "test/guvenilirlik/surumler.mjs")).href);
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-03-15T10:00:00+03:00", fixed: true };
const URETICI = process.env.P0_URETICI || "t253-taban";
const TABAN = "t253-taban";
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const ok = async (label, p) => {
  const res = await p;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "dka-p0eski-"));
const dir = name => ({ dataDir: path.join(root, name, "data"), backupDir: path.join(root, name, "backups") });
const F = [
  ["A", 0, "2026-11-01", ["2027-01-10"]],
  ["B", 1, "2026-12-01", ["2027-01-10", "2027-01-12"]],
  ["C", 1, "2026-12-15", ["2027-01-10"]],
  ["D", 2, "2026-12-10", ["2027-01-10"]],
  ["E", 2, "2026-12-20", ["2027-02-01"]],
];
let order = [];
try {
  // 1) Üretici sürüm veriyi yazar.
  const u = await bootVersion(URETICI, { ...dir("u"), now: NOW, integrityScan: false });
  try {
    const api = await u.login();
    const cari = [];
    for (const n of [0, 1, 2]) cari.push((await ok("cari", api.post("/api/workspace/accounts", { name: `DKA Eski ${n}`, type: "customer", registeredOn: "2026-09-01" }))).id);
    await ok("eski borç", api.post("/api/workspace/invoices", { kind: "sale", accountId: cari[1], issueDate: "2026-10-20", lines: [{ name: "Eski", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    const ids = {};
    for (const [ad, c, gun] of [...F].sort((x, y) => (x[2] < y[2] ? -1 : 1))) {
      const f = await ok(`taksitli ${ad}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: cari[c], issueDate: gun, lines: [{ name: `Hizmet ${ad}`, qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
      const line = f.lines?.[0]?.id || (await ok("f", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
      ids[ad] = { id: f.id, planId: f.planId || f.plan?.id, line, cari: cari[c] };
      await ok("kart tahsilatı", api.post(`/api/workspace/plans/${ids[ad].planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-28", cashForce: true }));
    }
    await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const rets = F.flatMap(([ad, , , days]) => days.map(day => [ad, day])).sort((x, y) => (x[1] < y[1] ? -1 : 1));
    for (const [ad, day] of rets) await ok(`iade ${ad}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids[ad].cari, originalId: ids[ad].id, issueDate: day, lines: [{ originLineId: ids[ad].line, qty: 1 }], payment: {}, force: true, cashForce: true }));
    // paralı iade (kilit altında) D'ye
    await ok("paralı iade D", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.D.cari, originalId: ids.D.id, issueDate: "2027-02-03", lines: [{ originLineId: ids.D.line, qty: 1 }], payment: { cash: [{ amount: 150, method: "cash" }], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
    order = F.map(([ad]) => ids[ad].planId);
  } finally {
    await u.close();
  }
  cpSync(path.join(root, "u"), path.join(root, "a"), { recursive: true });
  cpSync(path.join(root, "u"), path.join(root, "b"), { recursive: true });
  const ham = store => Object.fromEntries(order.map((planId, i) => [F[i][0], `${kurus(store.get("SELECT total FROM plans WHERE id = ?", planId)?.total)}|${store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", planId).map(r => `${r.d}:${kurus(r.amount)}`).join(" ")}`]));
  const isaretli = store => store.get("SELECT COUNT(*) AS n FROM invoices WHERE kind = 'sale_return' AND json_extract(payment_json, '$.lockAwareReturn') = 1")?.n;
  const adimlar = ["açılış", "2026-11-30", "2026-12-10", "", "2026-12-31", "yeniden açılış"];
  const yurut = async (version, name) => {
    const out = [];
    let a = await bootVersion(version, { ...dir(name), now: NOW, integrityScan: false });
    try {
      let api = await a.login();
      for (const step of adimlar) {
        if (step === "açılış") {
          out.push({ step, ham: ham(a.app.store), isaretli: isaretli(a.app.store), relock: a.app.context.ownCardRelock ? { rebuilt: a.app.context.ownCardRelock.rebuilt, mode: a.app.context.ownCardRelock.mode, touched: (a.app.context.ownCardRelock.touched || []).length } : null });
          continue;
        }
        if (step === "yeniden açılış") {
          await a.close();
          a = await bootVersion(version, { ...dir(name), now: NOW, integrityScan: false });
          api = await a.login();
          out.push({ step, ham: ham(a.app.store), relock: a.app.context.ownCardRelock ? { rebuilt: a.app.context.ownCardRelock.rebuilt, mode: a.app.context.ownCardRelock.mode } : null });
          continue;
        }
        await ok(`kilit ${step}`, api.put("/api/admin/period-lock", { lockedUntil: step, force: true }));
        out.push({ step: `kilit ${step || "kaldır"}`, ham: ham(a.app.store) });
      }
    } finally {
      await a.close();
    }
    return out;
  };
  const taban = await yurut(TABAN, "a");
  const yeni = await yurut(CURRENT, "b");
  const fark = yeni.map((row, i) => ({ step: row.step, ayni: JSON.stringify(row.ham) === JSON.stringify(taban[i].ham), ...(JSON.stringify(row.ham) === JSON.stringify(taban[i].ham) ? {} : { yeni: row.ham, taban: taban[i].ham }) }));
  console.log(JSON.stringify({ uretici: URETICI, tz: process.env.TZ || "", isaretliIade: yeni[0].isaretli, acilisYeni: yeni[0].relock, yenidenAcilisYeni: yeni.at(-1).relock, fark, yeniIlk: yeni[0].ham }, null, 1));
  console.log(`OZET uretici=${URETICI} tz=${process.env.TZ || ""} isaretli=${yeni[0].isaretli} adim=${fark.length} farkli=${fark.filter(r => !r.ayni).length} acilis=${JSON.stringify(yeni[0].relock)} yenidenAcilis=${JSON.stringify(yeni.at(-1).relock)}`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
