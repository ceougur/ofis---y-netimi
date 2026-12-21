// DAR KONTROL dk-p1g — (d) arşiv yolu: v2.5.2'nin GERÇEK koduyla devir (ön izleme + uygula + 001 yeniden açılış) yapılmış dosyada asıl faturası arşive taşınmış işaretli iadeler.
// Veri: cari "Devir Karma": F1 kartlı 01.12.2026 (3 × 300, taksit 01.02 / 01.03 / 01.04.2027), F2 kartsız 02.12.2026 (3 × 300); Dönem Kilidi 31.12.2026; R1 → F1 10.01.2027, R2 → F2 11.01.2027
// (ikisi de kilit altında — işaretli). Devir K = 31.12.2026 ('borc-alacak'). Sonra dosyanın kopyası t (56b8dbc6f) ve a (0ef61d15d) ile iki kez açılır: iadelerin bağı, ödeme alanı, Mutabakat Günlüğü.
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { cpSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const ROOTS = { a: "/home/user/ofis---y-netimi/.claude/worktrees/agent-ae25b07562bc51710", t: "/root/destek-ortam/dk-p1g/t" };
const mods = {};
for (const [key, root] of Object.entries(ROOTS)) mods[key] = await import(pathToFileURL(path.join(root, "test", "guvenilirlik", "surumler.mjs")).href);
const NOW = process.env.SAAT || "2027-02-15T10:00:00+03:00";
const K = "2026-12-31";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = (ms = 15) => new Promise(resolve => setTimeout(resolve, ms));
const okOf = async (label, promise) => {
  const res = await promise;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
  return res.data;
};
const ac = async (mod, version, dirs, run) => {
  const booted = await mod.bootVersion(version, { ...dirs, now: NOW, integrityScan: false });
  try {
    return await run(await booted.login(), booted.app.store, booted.app);
  } finally {
    await booted.close();
  }
};
const durum = (store, ids) => ({
  iadeler: ids.R.map(id => store.get("SELECT number, status, original_id AS o, payment_json AS j FROM invoices WHERE id = ?", id)).map(row => (row ? `${row.number} ${row.status} bağ='${row.o}' ödeme=${row.j}` : "YOK")),
  faturalar: Object.entries(ids.F).map(([k, id]) => `${k}: ${store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", id) ? "dosyada" : "dosyada YOK"}`),
  arsivBasvurusu: (() => {
    try {
      return store.all("SELECT src_table AS t, src_id AS s, field AS f, archive_id AS a FROM archive_refs WHERE src_id IN (" + ids.R.map(() => "?").join(",") + ") OR archive_id IN (" + Object.values(ids.F).map(() => "?").join(",") + ")", ...ids.R, ...Object.values(ids.F)).map(row => `${row.t}.${row.f} ${row.s} → ${row.a}`);
    } catch (error) {
      return `okunamadı: ${error.message}`;
    }
  })(),
  mutabakat: store.all("SELECT summary FROM integrity_log WHERE action = 'repair' AND tables = 'invoices' ORDER BY rowid").map(row => row.summary),
});

const tmpRoot = process.env.TMPDIR || tmpdir();
mkdirSync(tmpRoot, { recursive: true });
const root = mkdtempSync(path.join(tmpRoot, "dkp1g-devir-"));
const base = { dataDir: path.join(root, "v252", "data"), backupDir: path.join(root, "v252", "backups") };
const ids = { F: {}, L: {}, R: [] };
try {
  const sonuc = await ac(mods.a, "v2.5.2", base, async (api, store, app) => {
    ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Devir Karma", type: "customer", registeredOn: "2026-09-01" }))).id;
    for (const [key, kartli, tarih] of [["F1", true, "2026-12-01"], ["F2", false, "2026-12-02"]]) {
      const payment = kartli ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } : { ...pay };
      const f = await okOf(key, api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: tarih, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true }));
      ids.F[key] = f.id;
      ids.L[key] = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
    }
    await bekle();
    await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    await bekle();
    await app.ledger?.snapshots?.runPending?.();
    for (const [key, date] of [["F1", "2027-01-10"], ["F2", "2027-01-11"]]) {
      ids.R.push((await okOf(`iade ${key}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F[key], issueDate: date, lines: [{ originLineId: ids.L[key], qty: 1 }], payment: {}, force: true, cashForce: true }))).id);
    }
    const once = durum(store, ids);
    const started = await okOf("ön izleme", api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" }));
    let preview;
    for (let i = 0; i < 4800; i += 1) {
      preview = (await api.get(`/api/admin/devir/preview/${started.id}`)).data;
      if (preview.state !== "running") break;
      await bekle(25);
    }
    const res = await api.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff: K, option: "borc-alacak", previewId: preview.id });
    let job = res.data;
    if (res.status === 200) {
      for (let i = 0; i < 12000; i += 1) {
        job = (await api.get(`/api/admin/devir/uygula/${res.data.id}`)).data;
        if (job.state !== "running") break;
        await bekle(25);
      }
    }
    return { once, previewState: preview.state, previewError: preview.error || null, uygula: res.status, job: JSON.stringify(job).slice(0, 2500) };
  });
  console.log(`devirden önce (v2.5.2): ${JSON.stringify(sonuc.once)}`);
  console.log(`ön izleme: ${sonuc.previewState} ${sonuc.previewError ? JSON.stringify(sonuc.previewError).slice(0, 800) : ""}`);
  console.log(`uygula: HTTP ${sonuc.uygula} iş: ${sonuc.job}`);
  // 001: yeniden açılışta hazırlık uygulanır (v2.5.2 kodu).
  const sonra = await ac(mods.a, "v2.5.2", base, async (api, store) => durum(store, ids));
  console.log(`devirden sonra (v2.5.2 yeniden açılış): ${JSON.stringify(sonra)}`);
  for (const key of ["t", "a"]) {
    const dirs = { dataDir: path.join(root, key, "data"), backupDir: path.join(root, key, "backups") };
    cpSync(base.dataDir, dirs.dataDir, { recursive: true });
    cpSync(base.backupDir, dirs.backupDir, { recursive: true });
    for (const n of [1, 2]) console.log(`[${key}] ${n}.açılış: ${JSON.stringify(await ac(mods[key], mods[key].CURRENT, dirs, async (api, store) => durum(store, ids)))}`);
  }
} catch (error) {
  console.log(`HATA: ${error.stack || error}`);
  process.exitCode = 1;
} finally {
  rmSync(root, { recursive: true, force: true });
}
