// İş 3 — çözümün komşuları: bağ sil / Silinenler'den geri yükle, mahsubu kaldır, çek bağı, FAZLA tutar, Devri Yenile (düzeltmesiz), ikinci devir, ikinci yılda Devri Yenile. node is3b.mjs <ağaç>
import { ikiYil, yaz } from "./ortak4.mjs";
const agac = process.argv[2];
const { bitir, yenileBaslat } = await import(`${agac}/test/fixtures/d4c2-yenile-ortak.mjs`);
const fat = (gun, tutar, kind, vade) => [gun, async (p, o) => { o.f.push(await p.fatura(o.C, gun, 1, { rest: "open" }, { kind, fiyat: tutar, vade })); }];
const sec = async (p, o, sira) => { const f = o.f[sira]; const r = (await p.secici(o.C, f.kind === "purchase" ? "purchase" : "sale")).find(x => x.no === f.no); return r?.id || ""; };
const bagli = (gun, sira, kind, tutar) => [gun, async (p, o) => { const id = await sec(p, o, sira); if (!id) return o.not.push(`${gun} aday yok`); const r = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind, amount: String(tutar), date: gun, note: "bağlı", method: "cash", similarOk: true, cashForce: true, invoiceId: id }); o.not.push(`${gun} ${kind} ${tutar}: ${r.status}`); o.e = r.data.entry?.id || r.data.entryId || r.data.id; }];
const mahsup = (gun, yeni, eski, tutar) => [gun, async (p, o) => { const id = await sec(p, o, eski); if (!id) return o.not.push(`${gun} aday yok`); const r = await p.api.post(p.w(`invoices/${o.f[yeni].id}/offsets`), { counterType: id.startsWith("devir-") ? "entry" : "invoice", counterId: id, amount: String(tutar), date: gun }); o.not.push(`${gun} mahsup ${tutar}: ${r.status} ${r.status === 200 ? "" : r.data.error}`); }];
const cek = (gun, sira, tutar) => [gun, async (p, o) => { const id = await sec(p, o, sira); if (!id) return o.not.push(`${gun} aday yok`); const r = await p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, invoiceId: id, amount: String(tutar), issueDate: gun, dueDate: "2027-06-15", serialNo: `S${o.C.slice(-4)}`, bank: "Örnek", similarOk: true }); o.not.push(`${gun} çek ${tutar}: ${r.status}`); }];
const sil = gun => [gun, async (p, o) => { if (!o.e) return; const r = await p.api.del(p.w(`accounts/${o.C}/entries/${o.e}`)); o.not.push(`${gun} sil: ${r.status}`); }];
const geri = gun => [gun, async (p, o) => { if (!o.e) return; const { at } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`); const liste = await p.ok("Silinenler", p.api.get(at("/api/admin/trash", p.company))); const row = liste.find(x => x.ref === o.e || String(x.id).endsWith(o.e)); if (!row) return o.not.push("Silinenler'de yok"); const r = await p.api.post(at(`/api/admin/trash/${encodeURIComponent(row.id)}/restore`, p.company), {}); o.not.push(`${gun} geri yükle: ${r.status} ${JSON.stringify(r.data?.message || r.data?.note || "").slice(0, 200)}`); }];
const cift = [fat("2026-12-05", 400, "sale", "2026-12-20"), fat("2026-12-10", 400, "purchase", "2026-12-20")];
const H = {
  sade: { ad: "bağlı 400 tahsilat", adim: [...cift, bagli("2027-01-11", 0, "in", 400)] },
  fazla: { ad: "bağlı 1.000 tahsilat (fazlası avans)", adim: [...cift, bagli("2027-01-11", 0, "in", 1000)] },
  eksik: { ad: "bağlı 150 tahsilat", adim: [...cift, bagli("2027-01-11", 0, "in", 150)] },
  silgeri: { ad: "bağlı 400, sil, geri yükle", adim: [...cift, bagli("2027-01-11", 0, "in", 400), sil("2027-01-12"), geri("2027-01-13")] },
  sil: { ad: "bağlı 400, sil", adim: [...cift, bagli("2027-01-11", 0, "in", 400), sil("2027-01-12")] },
  mahsup: { ad: "yeni satış 2.000, eski alışla Mahsup Et 400", adim: [...cift, fat("2027-01-09", 2000, "sale", "2027-02-20"), mahsup("2027-01-11", 2, 1, 400)] },
  yil2: { ad: "2028 Ocak'ta ilk kez seçilir (ikinci devirden sonra)", adim: [...cift, bagli("2028-01-11", 0, "in", 400)] },
  cek: { ad: "alınan çek 400 satışa bağlı", adim: [...cift, cek("2027-01-11", 0, 400)] },
  acik: { ad: "yalnız açık satış 900", adim: [fat("2026-12-05", 900, "sale", "2026-12-20")] },
  yok: { ad: "seçilmedi", adim: [...cift] },
};
const G = ["2027-01-20", "2028-01-20"];
// 1. Devri Yenile (düzeltmesiz) 25.01.2027: ilk yılın yenilemesi bağları taşımalı.
H.sade.adim.push(["2027-01-25", async (p, o) => { if (o.f[0].arsiv) { const job = await bitir(p.api, await yenileBaslat(p.api, p.company)); console.log("ilk yılda Devri Yenile:", job.state, JSON.stringify(job.nedenler || "").slice(0, 2500)); if (job.state !== "done") { const v = await p.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); console.log("vazgeç", v.status); } o.not.push(`Devri Yenile: ${job.state} ${job.state === "done" ? "" : JSON.stringify(job.nedenler || job).slice(0, 900)}`); } }]);
if (process.argv[3]) { const sec2 = process.argv[3].split(","); const yen = H.sade.adim.at(-1); for (const k of Object.keys(H)) if (!sec2.includes(k) && k !== "acik") delete H[k]; if (!H.sade) Object.values(H)[0].adim.push(yen); }
const r = await ikiYil(agac, H, { okumalar: ["2027-01-20", "2027-01-28", "2028-01-10", "2028-01-20"], bitiste: async ({ devirli, dosya, p, O }) => {
  if (!devirli) return; const { sorgu } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
  console.log("sahipsiz bağ", JSON.stringify([["account_entries", "invoice_id"], ["cheque_events", "invoice_id"], ["invoice_offsets", "counter_id"]].flatMap(([t, a]) => sorgu(dosya, `SELECT '${t}' AS t, ${a} AS hedef FROM ${t} WHERE ${a} LIKE 'devir-%' AND ${a} NOT IN (SELECT id FROM account_entries)`))));
  const job = await bitir(p.api, await yenileBaslat(p.api, p.company)).catch(e => ({ state: e.message.slice(0, 600) })); console.log("ikinci yılda Devri Yenile:", job.state, job.state === "done" ? "" : JSON.stringify(job.nedenler || "").slice(0, 900));
  if (job.state === "done") for (const [no, o] of Object.entries(O)) { const { rows, headers } = await p.rapor("acik-faturalar", `account=${o.C}`); console.log(`  ${no}: bakiye ${(await p.oku(o.C)).bakiye / 100}, açık ${rows.map(x => `${x[headers.indexOf("Taraf")]} ${x[headers.indexOf("Kalan")]}`).sort().join(" | ")}`); }
} });
yaz(H, r); process.exit(0);
