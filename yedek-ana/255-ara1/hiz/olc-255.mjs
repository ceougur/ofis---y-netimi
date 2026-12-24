// 2.5.5 HIZ KABULÜ — bu sürümde yanıtı ya da okuduğu hesap değişen yollar (ders 47 / 53 (a)). Aynı betik 2.5.4'te ve yeni kodda, aynı veri kopyasıyla koşar (hiz-255.sh).
// Okuma üç kez (medyan, ilk = soğuk, olay döngüsü en çok); yazma üç ayrı hedefte. Yeni kodda olup 2.5.4'te olmayan rapor 'yeni' diye yazılır.
// Kullanım: node olc-255.mjs <kod kökü> <veri kopyası> <çıktı.json> [HIZLI=1: her okuma bir kez (betik denemesi)]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
if (!root || !dir || !outFile) throw new Error("kullanım: node olc-255.mjs <kod kökü> <veri kopyası> <çıktı.json>");
const KEZ = process.env.HIZLI ? 1 : 3;
const PASS = "Kapi-Olcum-2026!"; // temiz-100k'yı üreten aracın SABİT test parolası (olc-p345 ile aynı)
const GUN = "2027-01-10";
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), olcum: {} };
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const bas = performance.now();
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: `${GUN}T12:00:00+03:00`, fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
out.olcum.acilis = { ms: [Math.round(performance.now() - bas)] };
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const orta = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const yaz = (tag, ms, loops, status, ek = {}) => {
  out.olcum[tag] = { status, ms, ilk: ms[0], medyan: orta(ms), donguEnCok: Math.max(...loops), ...ek };
  console.log(`${tag}: ${status} · ms ${ms.join(" / ")} · döngü ${Math.max(...loops)}${ek.not ? ` · ${ek.not}` : ""}`);
};
const sure = async is => {
  loop.reset();
  const s = performance.now();
  const res = await is();
  return [Math.round(performance.now() - s), Math.round(loop.max / 1e6), res];
};
const W = "/api/workspace/";
async function oku(tag, url) {
  const ms = [], loops = [];
  let res;
  for (let i = 0; i < KEZ; i += 1) {
    const [m, l, r] = await sure(() => client.get(url));
    ms.push(m); loops.push(l); res = r;
  }
  const data = body(res);
  yaz(tag, ms, loops, res.status, { satir: Array.isArray(data?.rows) ? data.rows.length : null, not: res.status === 200 ? "" : String(res.error || data?.error || "").slice(0, 160) });
  return data;
}
async function yazim(tag, isler) {
  const ms = [], loops = [], durum = [];
  let not = "";
  for (const is of isler) {
    const [m, l, r] = await sure(is);
    ms.push(m); loops.push(l); durum.push(r.status);
    if (r.status >= 300) not = String(r.error || r.data?.error || "").slice(0, 200);
  }
  if (ms.length) yaz(tag, ms, loops, durum.join(","), { not });
  else console.log(`${tag}: HEDEF YOK`);
}
const db = app.store;
const buyuk = db.get("SELECT e.account_id AS id FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL AND a.type = 'customer' GROUP BY e.account_id ORDER BY COUNT(*) DESC LIMIT 1")?.id;
const kart = db.get("SELECT p.id FROM plans p JOIN plan_items i ON i.plan_id = p.id WHERE p.deleted_at IS NULL AND p.account_id <> '' GROUP BY p.id ORDER BY COUNT(*) DESC LIMIT 1")?.id;
out.buyukSatir = db.get("SELECT COUNT(*) AS n FROM account_entries WHERE account_id = ?", buyuk).n;
console.log(`kalabalık cari ${out.buyukSatir} satır · açılış ${out.olcum.acilis.ms[0]} ms · yük ${load()}`);

// 1. Okumalar
const RAPOR = `${W}report-center/`;
await oku("mizanTum", `${RAPOR}mizan?preset=all`);
await oku("mizanGenel", `${W}ledger`);
await oku("kdvOzeti2026", `${RAPOR}kdv-ozeti?from=2026-01-01&to=2026-12-31`);
await oku("kdvOzetiTum", `${RAPOR}kdv-ozeti?preset=all`);
await oku("yevmiye2026", `${RAPOR}yevmiye?from=2026-01-01&to=2026-12-31`);
await oku("gelirTablosu2026", `${RAPOR}gelir-tablosu?from=2026-01-01&to=2026-12-31`);
await oku("bilanco2026", `${RAPOR}bilanco?date=2026-12-31&from=2026-01-01&to=2026-12-31`);
for (const hesap of ["120", "100", "320"]) await oku(`buyukDefter${hesap}`, `${RAPOR}buyuk-defter?from=2026-01-01&to=2026-12-31&glAccount=${hesap}`);
await oku("maliGelir", `${W}financial-statements/income-statement?from=2026-01-01&to=2026-12-31`);
await oku("maliBilanco", `${W}financial-statements/balance-sheet?date=2026-12-31`);
await oku("cariListesi", `${W}accounts`);
await oku("raporCariListesi", `${RAPOR}cari-listesi`);
await oku("cariKarti", `${W}accounts/${buyuk}`);
await oku("taksitler", `${W}plans`);
await oku("taksitKartiRaporu", `${RAPOR}taksit-kartlari?preset=all`);
if (kart) await oku("taksitKarti", `${W}plans/${kart}`);
await oku("mutabakat", `${W}ledger/integrity`);

// 2. Davalık alacak (kalabalık cari): form okuması, tahsilat, değersiz yazımı
const bakiye = Math.floor(Number((await client.get(`${W}accounts/${buyuk}`)).data?.data?.totals?.balance) || 0);
if (bakiye > 3000) {
  const kayit = await client.post(`${W}accounts/${buyuk}/doubtful`, { amount: String(Math.min(bakiye - 1000, 50000)), date: GUN, reason: "lawsuit" });
  const did = body(kayit)?.record?.id;
  console.log(`şüpheli ${kayit.status} ${String(kayit.error || "").slice(0, 160)} · bakiye ${bakiye}`);
  if (did) {
    await oku("degersizFormu", `${W}accounts/${buyuk}/doubtful/${did}/write-off?date=${GUN}&amount=100`);
    await yazim("tahsilatDavalik", [1, 2, 3].map(n => () => client.post(`${W}accounts/${buyuk}/entries`, { kind: "in", amount: String(n), method: "cash", date: GUN, note: "ölçüm", similarOk: true })));
    await yazim("degersizYazim", [100, 200, 300].map(n => () => client.post(`${W}accounts/${buyuk}/doubtful/${did}/write-off`, { amount: String(n), date: GUN })));
  }
} else console.log(`davalık ölçümü YOK: bakiye ${bakiye}`);

// 3. Fatura iptali (S-MMI-1: iptal ayında ters kayıt) ve iptalden sonra aynı okumalar
const iptal = db.all("SELECT id FROM invoices WHERE status = 'issued' AND kind IN ('sale', 'purchase') AND COALESCE(plan_id, '') = '' AND issue_date BETWEEN '2026-10-01' AND '2026-12-31' ORDER BY issue_date DESC, id LIMIT 3").map(row => row.id);
await yazim("faturaIptal", iptal.map(id => () => client.post(`${W}invoices/${id}/cancel`, { reason: "ölçüm", force: true, cashForce: true, stockForce: true })));
await oku("iptaldenSonraMizan", `${RAPOR}mizan?preset=all`);
await oku("iptaldenSonraKdv", `${RAPOR}kdv-ozeti?preset=all`);

out.yukSonda = load();
out.gecerli = Number(out.yukBasta.split(" ")[0]) <= 2 ? "evet" : "HAYIR (1 dk yük > 2)";
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`bitti · geçerli ${out.gecerli} · yük başta ${out.yukBasta} · sonda ${out.yukSonda}`);
await app.close();
process.exit(0);
