// Eşdeğerlik (hız düzeltmesi — ders 47): aynı temiz-100k kopyasında Cari Listesi, WhatsApp alıcı listesi (mesaj / ekstre) ve cari ayrıntısı yanıtları; düzeltmeli kodda ayrıca
// her kart için ownCardHeld / heldOwnRemaining tek kart okuması = liste yolunun TEK sorgusu (heldInvoicesOf) ile okuma.
// Kullanım: node eq-big.mjs <kod kökü> <veri kopyası> <çıktı öneki>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outPrefix] = process.argv.slice(2);
const PASS = "Kapi-Olcum-2026!";
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const ZAMAN = /(^|_)(at|time|created|updated|generated|now)$|At$|Time$/i;
const temiz = value => JSON.parse(JSON.stringify(value, (key, v) => (ZAMAN.test(key) ? undefined : v)));
const sha = value => createHash("sha256").update(JSON.stringify(temiz(value))).digest("hex").slice(0, 16);
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const out = { kod: root, yanit: {}, sha: {} };
async function al(ad, fn) {
  const t = performance.now();
  const res = await fn();
  if (res.status < 200 || res.status >= 300) throw new Error(`${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  out.yanit[ad] = temiz(body(res));
  out.sha[ad] = sha(body(res));
  console.log(ad, out.sha[ad], Math.round(performance.now() - t), "ms");
}
await al("cariListesi", () => client.get("/api/workspace/accounts"));
await al("cariListesiHepsi", () => client.get("/api/workspace/accounts?status=all&sort=balance"));
await al("waMesaj", () => client.post("/api/workspace/whatsapp/targets", { all: true, kind: "message", status: "active" }));
await al("waEkstre", () => client.post("/api/workspace/whatsapp/targets", { all: true, kind: "statement", status: "active" }));
const store = app.store;
const inv = app.context.invoices;
const kept = [...inv.keptPlanIds()];
out.tutulanKart = kept.length;
const sahipler = [...new Set(store.all("SELECT DISTINCT account_id AS a FROM plans WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(kept)).map(r => r.a))].slice(0, 40);
const buyuk = store.get("SELECT account_id AS id FROM plans GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1").id;
for (const id of [buyuk, ...sahipler]) await al(`cari:${id}`, () => client.get(`/api/workspace/accounts/${id}`));
if (inv.heldInvoicesOf) {
  const plansMod = app.context.plans;
  const ids = store.all("SELECT id FROM plans").map(r => r.id);
  const all = [...ids, "plan-yok-boyle-bir-kart", ""];
  const map = inv.heldInvoicesOf(all);
  let fark = 0;
  let dolu = 0;
  const ornek = [];
  for (const id of all) {
    const pre = { invoiceId: map.get(id) ?? null };
    const a = JSON.stringify(inv.ownCardHeld(id));
    const b = JSON.stringify(inv.ownCardHeld(id, pre));
    const c = JSON.stringify(plansMod.heldOwnRemaining(id));
    const d = JSON.stringify(plansMod.heldOwnRemaining(id, pre));
    if (a !== "null") dolu++;
    if (a !== b || c !== d) {
      fark++;
      if (ornek.length < 5) ornek.push({ id, a, b, c, d });
    }
  }
  out.modul = { kart: all.length, tutulanPayli: dolu, fark, ornek };
  console.log("modül eşdeğerliği", JSON.stringify(out.modul));
}
writeFileSync(`${outPrefix}.json`, JSON.stringify(out));
writeFileSync(`${outPrefix}-sha.json`, JSON.stringify({ kod: root, sha: out.sha, tutulanKart: out.tutulanKart, modul: out.modul }, null, 1));
await app.close?.();
process.exit(0);
