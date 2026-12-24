// Y3: duran cümlenin yazdığı yol sonuç veriyor mu. (a) oturumda ad değişikliği geri alınır, (b) oturumda iade kesilip iptal edilir, (c) reddedilen iptal (faturanın çeki devirden önce tahsil edilmiş, yeni yılda geri alınıp iade iptal edilmiş).
import { A, yurut, yenile, iste, oturum, islemler, yenileBekle, g } from "./surucu.mjs"; const bos = { cash: [], cheques: [], endorse: [] };
const tf = (gun, tutar, n, ilk) => A.fatura(gun, tutar, "", { taksit: n, ilk });
const taban = [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.vade("09.01", 0, 2, "20.03")];
const H = { W1: taban, W2: taban, W3: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0)], W4: { tip: "supplier", adim: [A.fatura("10.11", 500, "10.12", { tur: "purchase" }),
  ["03.01", "çekli alış iadesi", async (p, o) => { const f = o.f[0]; const r = await iste(p, "post", "invoices", { kind: "purchase_return", accountId: o.C, originalId: f.id, issueDate: g("03.01"), lines: [{ originLineId: f.line, name: "Hizmet", qty: 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open", cheques: [{ instrument: "cheque", amount: "100", dueDate: "2027-01-04", serialNo: "W4-1", bank: "Ziraat" }] }, force: true, cashForce: true }); o.i.push({ id: r.id, yil: "2027" }); const d = await iste(p, "get", `invoices/${r.id}`); o.c.push(d.cheques?.[0]?.id); }],
  A.cekIs("04.01", 0, "collect"),
  ["07.01", "çekin tahsilini geri al", async (p, o) => { await iste(p, 'post', `cheques/${o.c[0]}/undo`, { cashForce: true }); }],
  A.iadeIptal("08.01", 0)] } };
const d = await yurut({ devirli: true, hucreler: H, okumalar: ["10.01"], son: async ({ side, company, p, O }) => {
  const ac = async () => { const b = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true, ikinciOnay: true }); return b.data.state === "oturum" || b.status !== 200 ? b.data : yenileBekle(side.api, b.data.id, x => x.state !== "running"); };
  const bitir = async id => { await side.api.post(`/api/admin/devir/yenile/${id}/bitir`, {}); return yenileBekle(side.api, id); }; const kisa = j => `${j.state} ${(j.nedenler || []).map(n => `[${n.kod || ""}] ${n.neOldu} | NEDEN ${n.neden} | YAP ${(n.neYapmali || []).join(" / ")}`).join(" || ")}`;
  let job = await ac(); console.log("açılış", kisa(job));
  if (job.state !== "oturum") { console.log("ikinci deneme", kisa(await ac())); return; }
  const q = islemler(side.api, company, url => oturum(url, company, job)); await q.ok("kilit", side.api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-09-30", force: true }));
  const k = await iste(q, "get", `plans/${O.W1.k[0]}`); await iste(q, "put", `plans/${O.W1.k[0]}`, { name: "Geçici", note: k.note, groupId: k.groupId || "" });
  const f = O.W2.f[0]; const iade = await iste(q, "post", "invoices", { kind: "sale_return", accountId: O.W2.C, originalId: f.id, issueDate: "2026-12-20", lines: [{ originLineId: f.line, name: "Hizmet", qty: 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true });
  console.log("1. bitir", kisa(await bitir(job.id)));
  await iste(q, "put", `plans/${O.W1.k[0]}`, { name: k.name, note: k.note, groupId: k.groupId || "" }); console.log("2. bitir (ad geri)", kisa(await bitir(job.id)));
  const j2 = (await side.api.get(`/api/admin/devir/yenile/${job.id}`)).data; if (j2.state !== "done") { await iste(q, "post", `invoices/${iade.id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }); console.log("W2 oturumdaki kart", JSON.stringify((await iste(q, "get", `plans/${O.W2.k[0]}`)).items.map(i => [i.dueDate, i.amount]))); console.log("3. bitir (iade iptal)", kisa(await bitir(job.id))); }
  const j3 = (await side.api.get(`/api/admin/devir/yenile/${job.id}`)).data; if (j3.state !== "done") { await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); console.log("vazgeç + yeniden", JSON.stringify(await yenile(side, company)).slice(0, 700)); }
  for (const no of ["W1", "W2", "W3"]) console.log(no, JSON.stringify((await iste(p, "get", `plans/${O[no].k[0]}`)).items.map(i => [i.dueDate, i.amount, i.remaining])));
} });
console.log(JSON.stringify(d.yanit, null, 1), d.mutabakat, d.uyarilar.map(x => x.slice(0, 500)));
