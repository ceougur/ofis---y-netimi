// B1: Devri Yenile'nin açılışı — yeni yılda iptal edilmiş Ocak iadesi (stok / kasa eksi). Kullanım: node b1.mjs <ağaç>
import path from "node:path";
import { pathToFileURL } from "node:url";
const kok = process.argv[2];
const al = f => import(pathToFileURL(path.join(kok, f)).href);
const { boot } = await al("test/banka-210-ortak.mjs");
const { liveOf } = await al("test/fixtures/devir-d4c1-ortak.mjs");
const { islemler, saat } = await al("test/fixtures/para-254-ortak.mjs");
const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs");
const { waitJob, at } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { createLogger } = await al("server/lib/logger.mjs");
const bos = { cash: [], cheques: [], endorse: [] };
const kes = (x, n = 700) => JSON.stringify(x).slice(0, n);

async function senaryo(ad, kur, sonraki) {
  const s = saat("2026-12-01");
  const uyari = [];
  const log = Object.assign(createLogger("silent"), { warn: (...x) => uyari.push(x.map(String).join(" ").slice(0, 400)) });
  const side = await boot({ log, now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Dene" })).data.company.id;
    const p = islemler(side.api, company);
    const o = { side, company, p, s };
    await kur(o);
    s.gun("2027-01-05");
    const govde = { company, cutoff: "2026-12-31", option: "borc-alacak" };
    const on = await previewOf(side.api, govde);
    const b = await side.api.post("/api/admin/devir/uygula", { ...govde, previewId: on.id });
    const is = await waitJob(side.api, b.data.id);
    if (is.state !== "done") { console.log(ad, "DEVİR DURDU", kes(is.nedenler)); return; }
    s.gun("2027-01-08");
    await sonraki(o);
    s.gun("2027-02-20");
    const r = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });
    console.log(`${ad}: Devri Yenile → ${r.status} state=${r.data?.state} ${r.status === 200 ? "" : kes(r.data, 1500)}`);
    console.log("  günlük:", uyari.slice(-3).join(" | ") || "(uyarı yok)");
    if (r.status === 200) await side.api.post(`/api/admin/devir/yenile/${r.data.id}/vazgec`, {});
  } catch (e) {
    console.log(ad, "HATA", e.message.slice(0, 900));
  } finally {
    await side.server.close();
  }
}
const urunlu = async (o, C, kind, gun, qty, fiyat, ek = {}) => {
  const { p } = o;
  const f = await p.ok(`${kind} ${gun}`, p.api.post(p.w("invoices"), { kind, accountId: C, issueDate: gun, ...(kind === "purchase" ? { number: `A${gun}-${qty}` } : {}), lines: [{ name: "Ürün", itemId: o.u, qty, unitPrice: fiyat, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open", ...(ek.payment || {}) }, force: true, cashForce: true }));
  const okunan = await p.ok("oku", p.api.get(p.w(`invoices/${f.id}`)));
  return { id: f.id, line: okunan.lines[0].id, no: okunan.number };
};
const iade = async (o, C, f, kind, gun, qty, fiyat, payment = { ...bos, rest: "open" }) => (await o.p.ok(`iade ${gun}`, o.p.api.post(o.p.w("invoices"), { kind, accountId: C, originalId: f.id, issueDate: gun, lines: [{ originLineId: f.line, name: "Ürün", itemId: o.u, qty, unitPrice: fiyat, discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true }))).id;

// 1) STOK: 10 al, 10 sat (Aralık); 03.01 5'i iade; 04.01 o 5'i başkasına sat; devir 05.01; 08.01 20 al, iadeyi iptal et.
await senaryo("STOK", async o => {
  const { p, s } = o;
  o.A = await p.cari("Ayşe Müşteri"); o.B = await p.cari("Başka Müşteri"); o.T = await p.cari("Tedarikçi", "supplier");
  o.u = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Ürün", unit: "adet" }))).id;
  await urunlu(o, o.T, "purchase", "2026-12-01", 10, 50);
  s.gun("2026-12-10"); o.f = await urunlu(o, o.A, "sale", "2026-12-10", 10, 100);
  s.gun("2027-01-03"); o.i = await iade(o, o.A, o.f, "sale_return", "2027-01-03", 5, 100);
  s.gun("2027-01-04"); await urunlu(o, o.B, "sale", "2027-01-04", 5, 100);
}, async o => {
  await urunlu(o, o.T, "purchase", "2027-01-08", 20, 50);
  const r = await o.p.api.post(o.p.w(`invoices/${o.i}/cancel`), { reason: "yanlış" });
  console.log("  STOK iade iptali (onaysız, stok yeterli):", r.status, r.status === 200 ? "" : kes(r.data, 300));
});
// 2) KASA: alış iadesi peşin (kasaya 300 girdi 03.01), 04.01 kasadan 300 çıktı; devirden sonra kasaya para girdi, iade iptal edildi.
await senaryo("KASA", async o => {
  const { p, s } = o;
  o.T = await p.cari("Tedarikçi", "supplier"); o.M = await p.cari("Müşteri");
  o.u = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Ürün", unit: "adet" }))).id;
  o.f = await urunlu(o, o.T, "purchase", "2026-12-01", 10, 50);
  s.gun("2027-01-03"); o.i = await iade(o, o.T, o.f, "purchase_return", "2027-01-03", 4, 50, { ...bos, cash: [{ method: "cash", amount: 200 }], rest: "open" });
  s.gun("2027-01-04"); await p.kayit(o.T, "out", 200, "2027-01-04");
}, async o => {
  await o.p.kayit(o.M, "in", 5000, "2027-01-08");
  const r = await o.p.api.post(o.p.w(`invoices/${o.i}/cancel`), { reason: "yanlış" });
  console.log("  KASA iade iptali (onaysız):", r.status, r.status === 200 ? "" : kes(r.data, 300));
});
process.exit(0);
