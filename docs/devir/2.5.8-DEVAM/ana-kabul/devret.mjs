// ANA OTURUM KABUL ARACI (2.5.8): büyük verinin kopyasını verilen kodla GERÇEKTEN devreder (programın kendi uçları, takas ve yeniden açılış dahil). Sonuç klasörü tara.mjs ile okunur:
// aynı veri 2.5.7'nin koduyla ve yeni kodla devredilir, iki dosyanın yanıtları karşılaştırılır (tara-fark.py icerik); kararla değişmeyen hiçbir sayı farklı çıkmaz.
// Kullanım: node devret.mjs <kod kökü> <veri kopyası> [--secenek borc-alacak|sadece-bakiye] [--k 2026-12-31] [--gun 2027-01-10] [--hazir]
// --hazir: verinin taslakları silinmiş, KDV mahsupları yazılmış kopyası (2.5.7 koduyla bir kez hazırlandı; bu adım 5 dakika sürüyor, iki kod da aynı hazır kopyadan başlar).
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [kok, veri, ...ek] = process.argv.slice(2); const sec = (ad, yok) => { const i = ek.indexOf(ad); return i < 0 ? yok : ek[i + 1]; };
const K = sec("--k", "2026-12-31"), gun = sec("--gun", "2027-01-10"), secenek = sec("--secenek", "borc-alacak");
const al = yol => import(pathToFileURL(path.join(kok, yol)).href); const t0 = performance.now(); const yaz = (...x) => console.log(`${((performance.now() - t0) / 1000).toFixed(0).padStart(4)} sn`, ...x);
const PASS = `Devret-${createHash("sha256").update(`${process.pid}${Date.now()}`).digest("hex").slice(0, 12)}-A1!`;
{ const { hashPassword } = await al("server/lib/passwords.mjs"); const db = new DatabaseSync(path.join(veri, "data", "destekofis.sqlite")); const n = db.prepare("UPDATE users SET password_hash=? WHERE username='admin'").run(hashPassword(PASS)); db.close(); if (Number(n.changes) !== 1) throw new Error("admin yok"); }
const { createApp } = await al("server/app.mjs"); const { createClient } = await al("test/helpers.mjs");
let app, c;
const ac = async () => {
  app = createApp({ dataDir: path.join(veri, "data"), backupDir: path.join(veri, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" },
    license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, now: `${gun}T12:00:00+03:00`, moneyStrict: false });
  const { port } = await app.listen(0, "127.0.0.1"); c = createClient(`http://127.0.0.1:${port}`); if ((await c.login("admin", PASS)).status !== 200) throw new Error("giriş");
};
const govde = r => (r.data && typeof r.data === "object" && r.data.ok === true ? r.data.data : r.data);
const iste = async (yol, veriG) => { const r = await c.post(yol, veriG); if (r.status !== 200) throw new Error(`${yol}: ${r.status} ${JSON.stringify(r.data).slice(0, 500)}`); return govde(r); };
const bekle = async yol => { for (;;) { const j = govde(await c.get(yol)); if (j.state !== "running") return j; await new Promise(r => setTimeout(r, 300)); } };
await ac(); yaz("açıldı", kok);
if (!ek.includes("--hazir")) {
const taslak = app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K).map(r => r.id); for (const id of taslak) if ((await c.del(`/api/workspace/invoices/${id}`)).status !== 200) throw new Error(`taslak silinemedi ${id}`);
let mahsup = 0; for (let i = 0; i < 72; i += 1) if ((await c.post("/api/workspace/tax/vat-offset", { month: `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}` })).status === 200) mahsup += 1;
yaz(`taslak silindi ${taslak.length}, KDV mahsubu ${mahsup}`);
}
const company = "sirket-001"; const on = await iste("/api/admin/devir/preview", { company, cutoff: K, option: secenek }); const oj = await bekle(`/api/admin/devir/preview/${on.id}`);
const durdurur = (oj.result?.onDenetim?.durdurur || []).map(x => x.baslik || x.kod); yaz(`ön izleme ${oj.state}, durduran ${durdurur.length}`, durdurur.slice(0, 4).join(" | ")); if (oj.state !== "done" || durdurur.length) process.exit(1);
const uy = await iste("/api/admin/devir/uygula", { company, cutoff: K, option: secenek, previewId: oj.id || on.id }); const uj = await bekle(`/api/admin/devir/uygula/${uy.id}`);
yaz(`uygulama ${uj.state}`, JSON.stringify((uj.nedenler || []).map(x => x.baslik || x)).slice(0, 400)); if (uj.state !== "done") process.exit(1);
await app.close(); await ac();
const ars = govde(await c.get("/api/admin/devir/archives")); yaz("yeniden açıldı · arşiv", JSON.stringify(ars.archives || ars).slice(0, 300));
const sayi = q => app.store.get(q).n; yaz(`yeni dosya: cari satırı ${sayi("SELECT COUNT(*) n FROM account_entries")}, fatura ${sayi("SELECT COUNT(*) n FROM invoices")}, kart ${sayi("SELECT COUNT(*) n FROM plans")} · klasör ${readdirSync(path.join(veri, "data")).join(" ").slice(0, 200)}`);
await app.close(); process.exit(0);
