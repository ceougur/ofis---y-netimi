// 2.5.4 HIZ — Devri Yenile, 100 bin satırlık DEVREDİLMİŞ dosyada (olc-p345.mjs'in bıraktığı veri). Kullanım: node hiz-yenile.mjs <kod kökü> <veri klasörü> <çıktı.json>
import { readFileSync, writeFileSync } from "node:fs"; import path from "node:path"; import { monitorEventLoopDelay } from "node:perf_hooks"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2), PASS = process.env.PASS || "Kapi-Olcum-2026!", CO = process.env.CO || "sirket-001", KOKTE = CO === "sirket-001";
const W = u => (KOKTE ? u : `${u}${u.includes("?") ? "&" : "?"}hofCompany=${CO}`); // deneme verisi 002'de; ölçümde kök şirket
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" "), out = { kod: root, yukBasta: load(), olcum: {} };
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href), { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const loop = monitorEventLoopDelay({ resolution: 5 }); loop.enable();
const orta = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const yaz = (ad, ms, ek = {}) => { out.olcum[ad] = { ms, medyan: orta(ms), donguEnCok: Math.round(loop.max / 1e6), ...ek }; console.log(`${ad}: ${ms.join(" / ")} ms (orta ${orta(ms)}) · döngü en çok ${out.olcum[ad].donguEnCok} ${JSON.stringify(ek).slice(0, 700)}`); };
async function ac() {
  loop.reset(); const s = performance.now();
  const app = createApp({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false });
  const { port } = await app.listen(0, "127.0.0.1"), client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş"); return { app, client, ms: Math.round(performance.now() - s) };
}
const govde = r => (r.data && typeof r.data === "object" && r.data.ok === true && "data" in r.data ? r.data.data : r.data);
let { app, client, ms } = await ac(); yaz("yenile-acilis", [ms]);
const bekle = async id => { const son = Date.now() + 1_800_000; let x; while (Date.now() < son) { x = govde(await client.get(`/api/admin/devir/yenile/${id}`)); if (x?.state && x.state !== "running") return x; await new Promise(r => setTimeout(r, 200)); } return { ...x, state: "zaman-asimi" }; };
const oku = async (ad, url, n = 3) => { const l = []; let d = 0; loop.reset(); for (let i = 0; i < n; i += 1) { const s = performance.now(), r = await client.get(url); l.push(Math.round(performance.now() - s)); d = r.status; } yaz(ad, l, { durum: d }); };
const B = KOKTE ? app.store.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1").id : govde(await client.get(W("/api/workspace/accounts"))).accounts?.[0]?.id;
loop.reset(); let s = performance.now(); const g = { company: CO, gerekce: "Hız ölçümü", uyari: true };
let r = await client.post("/api/admin/devir/yenile", g); if (r.status === 409) r = await client.post("/api/admin/devir/yenile", { ...g, ikinciOnay: true });
if (r.status !== 200) throw new Error(`yenile başlamadı ${r.status} ${JSON.stringify(r.data).slice(0, 600)}`);
const is = govde(r), O = u => `${u}${u.includes("?") ? "&" : "?"}hofCompany=${CO}&hofArchive=2026&yenile=${is.id}`; let x = await bekle(is.id); yaz("yenile-oturumAc", [Math.round(performance.now() - s)], { durum: x.state });
await oku("yenile-oturumCariListesi", O("/api/workspace/accounts")); await oku("yenile-oturumBuyukCari", O(`/api/workspace/accounts/${B}`)); await oku("yenile-oturumKilit", O("/api/workspace/ledger/lock"));
s = performance.now(); r = await client.post(O(`/api/workspace/accounts/${B}/entries`), { kind: "debt", amount: "10", date: "2026-12-20", note: "Hız düzeltmesi", similarOk: true }); yaz("yenile-oturumBorcYaz", [Math.round(performance.now() - s)], { durum: r.status, ileti: r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 200) });
loop.reset(); s = performance.now(); r = await client.post(`/api/admin/devir/yenile/${is.id}/bitir`, {}); x = r.status === 200 ? await bekle(is.id) : { state: `ret ${r.status} ${JSON.stringify(r.data).slice(0, 300)}` };
yaz("yenile-bitir", [Math.round(performance.now() - s)], { durum: x.state, nedenler: (x.nedenler || []).map(n => `${n.kod}: ${n.neOldu}`) });
await app.close(); ({ app, client, ms } = await ac()); yaz("yenile-sonAcilis", [ms]);
await oku("yenile-sonCariListesi", W("/api/workspace/accounts")); await oku("yenile-sonBuyukCari", W(`/api/workspace/accounts/${B}`)); await oku("yenile-sonAcikFaturalar", W("/api/workspace/report-center/acik-faturalar"));
out.yukSonda = load(); writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(`bitti · yük ${out.yukBasta} → ${out.yukSonda}`); await app.close(); process.exit(0);
