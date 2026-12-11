// Ana oturum (BM-DKMB-0) — dar kontrolün soru adayını KENDİ küçük verimle yeniden üretir.
// Kullanım: ROOT=<kod kökü> TZ=<dilim> node probe.mjs > <çıktı.json>
// Veri yalnız programın API'siyle kurulur: A Grubu; Excel'den 1.200 TL / 4 taksit, Ödenen 300 (açılış) → karttan 200 tahsilat;
// ikinci cari doğrudan 100 nakit tahsilat. Beklenen (03.10 kararının okuması): dönem tahsilatı 300, açılış 300.
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.env.ROOT;
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(ROOT, "test/helpers.mjs")).href);
const TODAY = "2026-10-20";
let at = Date.parse(`${TODAY}T12:00:00+03:00`);
const server = await startTestServer({ now: () => (at += 7), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const client = await loginAdmin(server);
const un = r => ({ status: r.status, data: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
const get = async u => un(await client.get(u));
const post = async (u, b) => un(await client.post(u, b));
const put = async (u, b) => un(await client.put(u, b));
const out = { root: ROOT, tz: process.env.TZ, red: [] };
const must = (label, r) => { if (r.status !== 200) out.red.push(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`); return r.data; };

must("banka kurulum", await post("/api/workspace/bank/setup/dismiss", {}));
const gA = must("grup", await post("/api/workspace/plans/groups", { name: "A Grubu" }));
const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen"], ["Excel Veli", "0533 777 30 01", "1.200", "4", "05.09.2026", "300"]];
const prev = must("önizleme", await post("/api/workspace/plans/import/preview", { matrix }));
must("içe aktarım", await post("/api/workspace/plans/import", { matrix, headerAt: prev.headerAt, roles: prev.roles, fileName: "taksit.xlsx" }));
const accs = must("cari listesi", await get("/api/workspace/accounts?period=thisYear"));
const ev = (accs.accounts || accs.rows || []).find(a => a.name === "Excel Veli");
out.excelCari = ev ? { id: ev.id, phone: ev.phone } : null;
must("Excel Veli → A", await put(`/api/workspace/accounts/${ev.id}`, { name: "Excel Veli", type: "customer", registeredOn: ev.registeredOn || "2026-01-05", phone: ev.phone, groupId: gA.id }));
const plans = must("kartlar", await get("/api/workspace/plans"));
const pl = (plans.plans || plans.rows || plans).find?.(p => p.name === "Excel Veli" || p.accountName === "Excel Veli");
out.kart = pl ? { id: pl.id } : null;
must("kart tahsilat 200", await post(`/api/workspace/plans/${pl.id}/entries`, { kind: "in", amount: "200", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
const c2 = must("cari 2", await post("/api/workspace/accounts", { name: "Nakit Naci", type: "customer", registeredOn: "2026-01-05", phone: "0532 777 40 99", groupId: gA.id }));
must("cari 2 tahsilat 100", await post(`/api/workspace/accounts/${c2.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));

const rep = async id => {
  const r = must(id, await get(`/api/workspace/report-center/${id}?preset=thisYear`));
  return { keys: r && Object.keys(r), columns: (r?.columns ?? r?.headers ?? r?.head)?.map?.(c => c?.label ?? c?.title ?? c), rows: r?.rows, totals: r?.totals ?? r?.totalRow ?? r?.footer };
};
out.grup = await rep("grup-tahsilat-gecikme");
out.cariTahsilat = await rep("cari-tahsilat");
out.taksitTahsilat = await rep("taksit-tahsilatlari");
const gs = must("Grup Özeti", await get("/api/workspace/accounts/group-summary?period=thisYear"));
out.grupOzeti = { groups: gs?.groups?.map(g => { const { subgroups, ...rest } = g; return rest; }), totals: gs?.totals };
process.stdout.write(JSON.stringify(out, null, 1));
await server.close?.();
process.exit(0);
