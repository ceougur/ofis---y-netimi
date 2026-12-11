// son-o1 İş 0 — tabanda / yenide ölçüm (S-DKSON-1 = A; O-1). Programın kendi API'si, sahte saat (ders 13). ROOT_KOD = ölçülen ağaç.
// Senaryolar (hepsi: Kasım satış 1.000 + 200 ve mahsup; Aralık satış 500 + 100, alış 300 + 60 ve mahsup — aşağıdaki değişiklik bundan SONRA ya da belirtilen yerde):
//   hes-artis   — 28.12 satış 100 + 20 (Hesaplanan 100 → 120)
//   hes-azalis  — Aralık satışı iptal (Hesaplanan 100 → 0)
//   ind-artis   — 28.12 alış 100 + 20 (İndirilecek 60 → 80)
//   ind-azalis  — Aralık alışı iptal (İndirilecek 60 → 0)  [O-1]
//   karsilanmis — Kasım alış 200 + 40 Kasım mahsubuna girer, Kasım mahsubundan SONRA Aralık mahsubundan ÖNCE iptal (Aralık mahsubu −40'ı düşer)
//   c2          — Kasım alışı Kasım mahsubundan sonra iptal, Aralık mahsupsuz
//   onceki-K    — 2025-12 satış 100 + 20, alış 50 + 10, 2025-12 mahsubu; 2026 Kasım / Aralık mahsuplu; SONRA 2025 alışı iptal (önceki yıl kaynağı, K yılı mahsupları sonra)
//   onceki-yalniz — 2025-12 satış 100 + 20, alış 50 + 10, 2025-12 mahsubu; SONRA 2025 alışı iptal; 2026'da KDV yok
//   ocak-once   — ind-azalis + devirden ÖNCE Ocak satış 200 + 40 ve Ocak mahsubu (azalış Ocak mahsubunda düşülür); devir 05.02.2027'de
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.env.ROOT_KOD || process.cwd();
const imp = rel => import(pathToFileURL(path.join(R, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const OCAK = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const SUBAT = { time: "2027-02-05T10:00:00+03:00", fixed: true };
const sides = [];
let seq = 0;
const inv = (api, kind, accountId, issueDate, price, name) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}-${price}-${(seq += 1)}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
const cancel = (api, id) => must(`iptal ${id}`, api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`));
const offset = (api, month) => must(`mahsup ${month}`, api.post("/api/workspace/tax/vat-offset", { month }));
async function previewOf(api) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { state: job.state, durdurur: (job.result?.onDenetim?.durdurur || []).map(r => ({ kod: r.kod, neOldu: r.neOldu })), uyarir: (job.result?.onDenetim?.uyarir || []).map(r => ({ kod: r.kod, neOldu: r.neOldu })) };
    await new Promise(r => setTimeout(r, 50));
  }
  return { state: "bitmedi" };
}
async function kur(kip) {
  const now = kip === "ocak-once" ? SUBAT : OCAK;
  const side = await boot({ now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  sides.push(side);
  const api = side.api;
  const m = await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  let eski = null;
  if (kip.startsWith("onceki")) {
    await inv(api, "sale", m.id, "2025-12-10", 100, "2025 Aralık");
    eski = await inv(api, "purchase", t.id, "2025-12-11", 50, "2025 Aralık alış");
    await offset(api, "2025-12");
    if (kip === "onceki-yalniz") {
      await cancel(api, eski.id);
      return { side, m, t, now };
    }
  }
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  let kasimAlis = null;
  if (kip === "karsilanmis" || kip === "c2") kasimAlis = await inv(api, "purchase", t.id, "2026-11-12", 200, "Kasım alış");
  await offset(api, "2026-11");
  if (kip === "karsilanmis" || kip === "c2") await cancel(api, kasimAlis.id);
  const satis = await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık");
  const alis = await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış");
  if (kip === "c2") return { side, m, t, now };
  await offset(api, "2026-12");
  if (kip === "hes-artis") await inv(api, "sale", m.id, "2026-12-28", 100, "Geç satış");
  if (kip === "hes-azalis") await cancel(api, satis.id);
  if (kip === "ind-artis") await inv(api, "purchase", t.id, "2026-12-28", 100, "Geç alış");
  if (kip === "ind-azalis" || kip === "ocak-once") await cancel(api, alis.id);
  if (kip === "onceki-K") await cancel(api, eski.id);
  if (kip === "ocak-once") {
    await inv(api, "sale", m.id, "2027-01-03", 200, "Ocak");
    await offset(api, "2027-01");
  }
  return { side, m, t, now };
}
async function yeniYil(api, m, side, kip) {
  side.server.clock.set("2027-02-05T10:00:00+03:00");
  if (kip !== "ocak-once") {
    await inv(api, "sale", m.id, "2027-01-03", 200, "Ocak");
    const r = await api.post("/api/workspace/tax/vat-offset", { month: "2027-01" });
    if (r.status !== 200) return { ocak: [r.status, JSON.stringify(r.data).slice(0, 300)] };
  }
  const list = await api.get("/api/workspace/tax/vat-offset?month=2027-01");
  const ocak = (list.data?.offsets || []).find(o => o.month === "2027-01" && o.status === "active");
  return { ocakOdenecek: ocak ? ocak.payableMinor : null, ocakIn: ocak ? ocak.inMinor : null, mahsuplar: (list.data?.offsets || []).filter(o => o.status === "active").map(o => [o.month, o.outMinor, o.inMinor, o.payableMinor]) };
}
async function mizan(api) {
  const r = await api.get("/api/workspace/ledger?from=2027-01-01&to=2027-02-28");
  const rows = r.data?.trial?.accounts || [];
  return Object.fromEntries(rows.filter(x => ["191", "391", "360", "190"].includes(String(x.code))).map(x => [x.code, x.balance]));
}
const kips = (process.env.KIPLER || "hes-artis,hes-azalis,ind-artis,ind-azalis,karsilanmis,c2,onceki-K,onceki-yalniz,ocak-once").split(",");
const out = { tz: process.env.TZ || "", kok: R };
for (const kip of kips) {
  const row = {};
  try {
    const a = await kur(kip);
    row.onizleme = await previewOf(a.side.api);
    const e = await kur(kip);
    await must("kilit", e.side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    row.devirsiz = { ...(await yeniYil(e.side.api, e.m, e.side, kip)), mizan: await mizan(e.side.api) };
    try {
      const d = await devirliKur(a.side, { K, now: a.now });
      sides.push(d);
      row.vat_openings = d.store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> ''").map(r => [r.account, r.period, r.minor]);
      row.devirli = { ...(await yeniYil(d.api, a.m, d, kip)), mizan: await mizan(d.api) };
    } catch (err) {
      const msg = String(err?.message || err);
      row.devirli = { durdu: /on-denetim/.test(msg), hata: msg.slice(0, 300) };
    }
  } catch (err) {
    row.hata = String(err?.stack || err).slice(0, 800);
  }
  out[kip] = row;
}
for (const s of sides.reverse()) await s.server?.close?.().catch?.(() => {});
console.log(JSON.stringify(out, null, 1));
