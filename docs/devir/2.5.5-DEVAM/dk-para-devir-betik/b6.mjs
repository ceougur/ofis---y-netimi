import { sirket } from "./b3.mjs"; import * as x from "./ortak.mjs"; import { DatabaseSync } from "node:sqlite";
const { kes, sorgu } = x; const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, kart, taksite, tahsilat, faturaya, iade, cek, karsiliksiz, once, elle, supheli, taksitVadesi } = ik;
const H = {
  P30B: [kart("01.12", 2, 300, "10.03"), fatura("05.12", 200, "20.03"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0)],
  P25S: [fatura("01.10", 500), parcaliFatura("02.10", 1000), iade("05.10", 1, 400), supheli("06.10", 500), faturaya("08.01", 1, 600)],
  P25T: [fatura("01.10", 500), parcaliFatura("02.10", 1000), iade("05.10", 1, 400), faturaya("08.01", 1, 600), tahsilat("09.01", 100)],
};
const yil = d => JSON.parse(sorgu(d, "SELECT value v FROM settings WHERE key='devir.years'")[0].v).map(y => `${y.year} at=${y.at}`).join();
await sirket("kök neden", H, { sonra: async ({ yenile, oz, dosya }) => {
  console.log("önce", yil(dosya), await oz()); console.log("Yenile", await yenile()); console.log("sonra", yil(dosya), await oz());
  const db = new DatabaseSync(dosya); const v = JSON.parse(db.prepare("SELECT value v FROM settings WHERE key='devir.years'").get().v); v[0].at = "2027-01-05T10:00:00.000Z"; db.prepare("UPDATE settings SET value=? WHERE key='devir.years'").run(JSON.stringify(v)); db.close();
  console.log("devir anı 05.01'e elle geri konunca", yil(dosya), await oz());
} });
// Silinmiş (iptal değil) Ocak iadesi; ayrıca iade iptali + aynı gün yeniden kesilmesi
const S = { L: [parcaliFatura("01.12", 840, "20.01"), once(iade("03.01", 0, 210)), elle("08.01", async (p, o) => { const r = await p.api.del(p.w(`invoices/${o.i[0].id ?? o.i[0]}`), { force: true }); console.log("  iadeyi sil:", r.status, r.status === 200 ? "" : kes(r.data, 200)); })],
  Y: [parcaliFatura("01.12", 840, "20.01"), once(iade("03.01", 0, 210)), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0])), iade("09.01", 0, 100)] };
await sirket("silinen iade", S, { sonra: async ({ yenile, oz, O, dosya }) => {
  console.log(await oz()); console.log("L faturası iptal:", await yenile(o => o.iptal(O.L.f[0].id))); console.log("Y faturası iptal:", await yenile(o => o.iptal(O.Y.f[0].id))); console.log("Y vadesi:", await yenile(o => o.kayit(O.Y.C, "in", 40, "2026-12-20"))); console.log(await oz());
} });
process.exit(0);
