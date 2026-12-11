// ANA OTURUM (11.12.2026) — S-DKDUZ-1 = C kararından sonra, teslim notu yazılırken doğan kuşku (ders 6: önce yeniden üret, sonra yaz):
// AYNI KÖKÜN İKİNCİ YOLU — Aralık İndirilecek azalışı Ocak mahsubundan ÖNCE girilir; Ocak mahsubu azalışı taşır ('karşılanmış azalış' → devir
// doğru biçimde durmaz). Devirden SONRA yeni yılda Ocak yeniden mahsup edilirse (ör. Ocak'a geç alış girdiği için) Aralık'tan taşınan azalış kaybolur mu?
// GERÇEK programda (001, programın API'si); düzen ajanın p-kusku.test.mjs betiğinden (dk-duz, 0fcfb8cd4) alındı, yalnız sıra ve okuma değişti.
// Veri ve beklenen (elle; programın kodundan TÜRETİLMEDİ):
//   Kasım 2026 satış 1.000 + 200, mahsup (ödenecek 200). Aralık satış 500 + 100, alış 300 + 60, mahsup (ödenecek 40).
//   Aralık alışı iptal (Aralık İ 60 → 0) — Aralık mahsubundan SONRA, Ocak mahsubundan ÖNCE.
//   Ocak 2027 satış 200 + 40 (03.01), Ocak mahsubu: İ 0 + taşınan −60 → ödenecek 40 + 60 = 100 (azalış Ocak'ta düşülür).
//   Kip Y (geç Ocak alışının KDV'si; 0 = alış yok): devirden SONRA (devirsiz eşte aynı noktada) Ocak'a 20.01 tarihli alış, sonra Ocak Geri Al + yeniden mahsup.
//     Y = 20 (alış 100 + 20) — DEVİRSİZ: İ 20 − 60 = −40 → ödenecek 80; 191 0; 360 −(200 + 40 + 80) = −320 (Hesaplanan 340 − İndirilecek 20).
//                            DEVİRLİ, taşınan kaybolursa: İ 20 → ödenecek 20; 191 −60; 360 −260 (60 TL kayıp).
//     Y = 0  — DEVİRSİZ: ödenecek 100; DEVİRLİ, taşınan kaybolursa: ödenecek 40, 191 −60.
//   Devirli dosyada yeniden mahsuptan ÖNCE taşınan Ocak fişi de okunur (ödenecek 100 beklenir).
import "../../../../test/fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, it } from "node:test";
import { boot, must } from "../../../../test/banka-210-ortak.mjs";
import { K } from "../../../../test/fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "../../../../test/fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "../../../../test/helpers.mjs";

const SUBAT = { time: "2027-02-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), `p-kusku-b-${process.env.ETIKET || "x"}-${(process.env.TZ || "yerel").replace(/\//g, "-")}.json`);
const sides = [];
const roots = [];
const sonuc = {};
after(async () => {
  writeFileSync(OUT, JSON.stringify(sonuc, null, 1));
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});
let seq = 0;
const inv = (api, kind, accountId, issueDate, price, name) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}-${(seq += 1)}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
const cancel = (api, id) => must(`iptal ${id}`, api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`));
const offset = async (api, month) => (await must(`mahsup ${month}`, api.post("/api/workspace/tax/vat-offset", { month }))).offset;
const offsets = async api => (await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset"))).offsets || [];
const minorAlanlari = row => Object.fromEntries(Object.entries(row || {}).filter(([k]) => /Minor$/.test(k)));
async function previewOf(api) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { durdurur: job.result?.onDenetim?.durdurur || [], uyarir: job.result?.onDenetim?.uyarir || [] };
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}
async function kur() {
  const side = await boot({ now: SUBAT, env: ENV });
  sides.push(side);
  const api = side.api;
  const m = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  await offset(api, "2026-11");
  await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık");
  const alis = (await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış")).id;
  await offset(api, "2026-12");
  await cancel(api, alis);
  await inv(api, "sale", m.id, "2027-01-03", 200, "Ocak");
  const ocak = await offset(api, "2027-01");
  return { side, ocakIlk: { odenecek: ocak?.payableMinor, ham: minorAlanlari(ocak) } };
}
async function tedarikci(api) {
  const list = (await must("cari listesi", api.get("/api/workspace/accounts?limit=50"))).accounts || [];
  const row = list.find(a => a.name === "KDV Tedarikçisi");
  if (row) return { id: row.id, yeni: false };
  const yeni = await must("tedarikçi (yeni yıl)", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi 2", type: "supplier" }));
  return { id: yeni.id, yeni: true };
}
async function yeniYil(side, Y) {
  const api = side.api;
  const once = (await offsets(api)).find(row => row.month === "2027-01" && row.status === "active");
  const r = { ocakTasinan: { odenecek: once?.payableMinor, stale: once?.stale, ham: minorAlanlari(once) } };
  if (Y > 0) {
    const t = await tedarikci(api);
    r.tedarikciYeniAcildi = t.yeni;
    await inv(api, "purchase", t.id, "2027-01-20", Y * 5, "Ocak geç alış");
    const sonra = (await offsets(api)).find(row => row.month === "2027-01" && row.status === "active");
    r.gecAlistanSonra = { stale: sonra?.stale };
  }
  await must("Ocak Geri Al", api.post(`/api/workspace/tax/vat-offset/${once.id}/reverse`, {}));
  const yeni = await offset(api, "2027-01");
  r.ocakYeni = { odenecek: yeni.payableMinor, ham: minorAlanlari(yeni) };
  const trial = (await must("mizan", api.get("/api/workspace/ledger?from=2027-01-01&to=2027-02-28"))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(row => String(row.code) === code)?.balance) || 0) * 100);
  r.m191 = bal("191");
  r.m190 = bal("190");
  r.m360 = bal("360");
  return r;
}
for (const Y of [20, 0]) {
  describe(`(b) Aralık azalışı Ocak mahsubundan önce; devirden sonra Ocak yeniden mahsup (geç alış KDV ${Y})`, () => {
    it("devirli: ön izleme + devir + yeni yılda Ocak yeniden mahsup", async () => {
      const { side, ocakIlk } = await kur();
      const view = await previewOf(side.api);
      sonuc[`Y${Y}`] = { ocakIlk, durdurur: view.durdurur.map(row => row.kod), uyarir: view.uyarir.map(row => row.kod) };
      if (view.durdurur.length) return;
      const d = await devirliKur(side, { K, now: SUBAT });
      sides.push(d);
      roots.push(d.root);
      sonuc[`Y${Y}`].kdvAcilis = d.store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> '' AND minor <> 0 ORDER BY account, period");
      sonuc[`Y${Y}`].devirli = await yeniYil(d, Y);
    });
    it("devirsiz eş (Dönem Kilidi 31.12)", async () => {
      const { side, ocakIlk } = await kur();
      await must("Dönem Kilidi 31.12", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
      sonuc[`Y${Y}`] = { ...(sonuc[`Y${Y}`] || {}), devirsizOcakIlk: ocakIlk, devirsiz: await yeniYil(side, Y) };
    });
  });
}
