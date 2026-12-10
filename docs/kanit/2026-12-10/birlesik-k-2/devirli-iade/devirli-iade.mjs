// Birleşik tur K — dk-s7 (b) DENEME (kalıcı test değil): satış iadesi işaretli / işaretsiz × devirli / devirsiz — devirli = devirsiz mi?
// Kullanım: KOK=<program kökü> TZ=<tz> node devirli-iade.mjs  — sayılar API yanıtından (ders 3). Saat sahte (ders 13).
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.env.KOK;
const imp = rel => import(pathToFileURL(path.join(KOK, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
// Saat AKAR (d81 testindeki gibi): yazım anı ile kilit kaydının sırası ayırt edilsin (sabit saatte kilit geçmişi ile iadenin anı aynı olur).
const NOW = { time: "2027-01-20T10:00:00+03:00" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const K = "2026-12-31";
const kurus = v => Math.round((Number(v) || 0) * 100);
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const sale = (accountId, issueDate, qty, unitPrice) => ({ kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty, unitPrice, discountRate: 0, vatRate: 0 }], payment: open, force: true });
const lockTo = async (api, day) => {
  await bekle();
  const r = await must(`kilit ${day}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
  return r;
};

const side = await boot({ now: NOW });
const api = side.api;
const ids = {};
// W1 (≤K, d79 sınıfı): SKF 01.12 900, Mevcut Borç kartı 600, 10.12 tahsilat 300 — devir / kilit K'den sonra iade 10.01 (kilit VARKEN yazılır).
ids.S = (await must("S", api.post("/api/workspace/accounts", { name: "Devir İade S", type: "customer", registeredOn: "2026-09-01" }))).id;
ids.SKF = (await must("SKF", api.post("/api/workspace/invoices", sale(ids.S, "2026-12-01", 3, 300)))).id;
ids.SKFline = (await must("SKF oku", api.get(`/api/workspace/invoices/${ids.SKF}`))).lines[0].id;
const ks = await must("KS", api.post("/api/workspace/plans", { name: "Devir İade S", registeredOn: "2026-12-02", total: "600", accountId: ids.S, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
ids.KS = ks.id ?? ks.plan?.id;
await must("S tahsilat", api.post(`/api/workspace/accounts/${ids.S}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
// W2 (yeni yıl, d81 / d79 sınıfı): T — her şey K'den sonra; iade kilitsiz yazılır, kilit 10.01 SONRA (d81); U — kilit 10.01 VARKEN iade (d79). Yeni yıl kayıtları devirden SONRA iki dosyada AYRI AYRI girilir.
ids.T = (await must("T", api.post("/api/workspace/accounts", { name: "Yeni Yıl İade T", type: "customer", registeredOn: "2026-09-01" }))).id;
ids.U = (await must("U", api.post("/api/workspace/accounts", { name: "Yeni Yıl İade U", type: "customer", registeredOn: "2026-09-01" }))).id;
const devirli = await devirliKur(side, { K, now: NOW });
await lockTo(api, K);
const sides = { devirsiz: side, devirli };
const out = {};
for (const [ad, s] of Object.entries(sides)) {
  const a = s.api;
  const r = {};
  // Fatura serisi tarih sırası: önce 02.01 faturaları ve kartlar, sonra 05.01 / 09.01, sonra iadeler (10.01, 12.01, 12.01).
  const tSkf = (await must("T SKF", a.post("/api/workspace/invoices", sale(ids.T, "2027-01-02", 3, 300)))).id;
  const tLine = (await must("T SKF oku", a.get(`/api/workspace/invoices/${tSkf}`))).lines[0].id;
  const uSkf = (await must("U SKF", a.post("/api/workspace/invoices", sale(ids.U, "2027-01-02", 3, 300)))).id;
  const uLine = (await must("U SKF oku", a.get(`/api/workspace/invoices/${uSkf}`))).lines[0].id;
  const tKs = await must("T KS", a.post("/api/workspace/plans", { name: "Yeni Yıl İade T", registeredOn: "2027-01-03", total: "600", accountId: ids.T, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
  r.tKS = tKs.id ?? tKs.plan?.id;
  const uKs = await must("U KS", a.post("/api/workspace/plans", { name: "Yeni Yıl İade U", registeredOn: "2027-01-03", total: "600", accountId: ids.U, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
  r.uKS = uKs.id ?? uKs.plan?.id;
  await must("T tahsilat", a.post(`/api/workspace/accounts/${ids.T}/entries`, { kind: "in", amount: "300", date: "2027-01-04", method: "cash", cashForce: true, similarOk: true }));
  await must("U tahsilat", a.post(`/api/workspace/accounts/${ids.U}/entries`, { kind: "in", amount: "300", date: "2027-01-04", method: "cash", cashForce: true, similarOk: true }));
  r.SKF2 = (await must("SKF2", a.post("/api/workspace/invoices", sale(ids.S, "2027-01-05", 1, 300)))).id;
  r.tSKF2 = (await must("T SKF2", a.post("/api/workspace/invoices", sale(ids.T, "2027-01-09", 1, 300)))).id;
  r.uSKF2 = (await must("U SKF2", a.post("/api/workspace/invoices", sale(ids.U, "2027-01-09", 1, 300)))).id;
  // W1: iade 10.01 asıl SKF'ye (devirlide arşiv kimliği) — kilit K VARKEN.
  const list = await must("iade arama", a.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.S}`));
  const hit = list.invoices.find(row => row.id === ids.SKF || row.id === `arsiv:2026:${ids.SKF}`);
  await bekle();
  const ret = await a.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.S, originalId: hit?.id || ids.SKF, issueDate: "2027-01-10", lines: [{ originLineId: ids.SKFline, qty: 1 }], payment: {}, force: true });
  r.w1IadeDurum = ret.status;
  r.w1IadeHata = ret.status === 200 ? "" : JSON.stringify(ret.data).slice(0, 300);
  // W2 T (d81): iade 12.01 kilitsiz yazılır (kilit K), SONRA kilit 08.01 (T SKF ≤ 08.01 < iade).
  await bekle();
  r.tIade = await a.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.T, originalId: tSkf, issueDate: "2027-01-12", lines: [{ originLineId: tLine, qty: 1 }], payment: {}, force: true }).then(x => x.status);
  await lockTo(a, "2027-01-08");
  // W2 U (d79): kilit 08.01 VARKEN iade 12.01.
  r.uIade = await a.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.U, originalId: uSkf, issueDate: "2027-01-12", lines: [{ originLineId: uLine, qty: 1 }], payment: {}, force: true }).then(x => x.status);
  // işaretler (veri tabanından)
  r.isaret = s.store.all("SELECT issue_date AS d, json_extract(payment_json, '$.lockAwareReturn') AS m FROM invoices WHERE kind = 'sale_return' ORDER BY issue_date, rowid").map(x => `${x.d}:${x.m}`);
  // okuma
  const own = async id => { const inv = await a.get(`/api/workspace/invoices/${id}`); return inv.status === 200 ? kurus("ownOpen" in inv.data ? inv.data.ownOpen : inv.data.open) : `http ${inv.status}`; };
  const kart = async id => { const p = await must("kart", a.get(`/api/workspace/plans/${id}`)); const t = p.totals || p.plan?.totals || {}; return [kurus(t.total), kurus(t.remaining), kurus(t.paid)]; };
  const cari = async id => { const t = (await must("cari", a.get(`/api/workspace/accounts/${id}`))).totals; return [kurus(t.balance), kurus(t.overdueDebt)]; };
  out[ad] = {
    W1_S: { kart: await kart(ids.KS).catch(e => String(e).slice(0, 80)), SKF2: await own(r.SKF2), cari_bakiye_gecikmis: await cari(ids.S), iade: r.w1IadeDurum, hata: r.w1IadeHata },
    W2_T_d81: { kart: await kart(r.tKS), SKF2: await own(r.tSKF2), cari_bakiye_gecikmis: await cari(ids.T), iade: r.tIade },
    W2_U_d79: { kart: await kart(r.uKS), SKF2: await own(r.uSKF2), cari_bakiye_gecikmis: await cari(ids.U), iade: r.uIade },
    isaret: r.isaret,
  };
}
console.log(JSON.stringify({ tz: process.env.TZ || "", kok: KOK, out }, null, 1));
const fark = ["W1_S", "W2_T_d81", "W2_U_d79"].filter(k => JSON.stringify({ ...out.devirli[k], hata: "" }) !== JSON.stringify({ ...out.devirsiz[k], hata: "" }));
console.log(`DEVIRLI-IADE-SONUC ${JSON.stringify({ tz: process.env.TZ || "", farkli: fark })}`);
await side.server.close().catch(() => {});
await devirli.server.close().catch(() => {});
removeTestDir(devirli.root);
process.exit(0);
