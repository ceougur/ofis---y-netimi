// dk-p345f — dk-p345e'nin n-matris.mjs'i (6fa9ebcca) + dk-p345f hücreleri (P / Q / L1x: parçasız devir kartı, ders 59) + mobil liste okumaları. Programın API'si; devirsiz dosya + programın takaslı devriyle devirli dosya (devirliKur);
// K = 31.12.2026, sahte saat 05.01.2027 10:00 (+03); ikinci devir 31.12.2027, sahte saat 05.01.2028. Kullanım:
//   ROOT=<kod kopyası> TZ=<tz> TMPDIR=/root/destek-ortam/dk-p345f/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 node n-matris.mjs > çıktı.json
// Ölçü (girdi §A ORTAK İLKE): devirli = devirsiz (yaşlandırma, cari kartı, Taksit Kartları, Nakit Akış, takvim, Geciken Taksitler, WhatsApp, Mizan); ikinci devirde iki kez = hiç.
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { hesapMizani } = await imp("test/fixtures/devir-d4a9-ortak.mjs");
const { restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const NOW2 = { time: "2028-01-05T10:00:00+03:00", fixed: true };
const K2 = "2027-12-31";
const SADECE = process.env.SADECE ? process.env.SADECE.split(",") : null;
const IKINCI = process.env.IKINCI !== "0";

const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const hizmet = unitPrice => [{ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate: 0 }];
const satis = async (api, label, accountId, issueDate, price, dueDate) => (await must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate, lines: hizmet(price), payment: { ...open, dueDate }, force: true, cashForce: true }))).id;
const supheli = (api, label, accountId, amount) => must(label, api.post(`/api/workspace/accounts/${accountId}/doubtful`, { amount: String(amount), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
const kartOku = async (api, planId) => { const p = await must("Taksit Kartı", api.get(`/api/workspace/plans/${planId}`)); return { plan: p.plan || p, items: p.items || p.plan?.items || [] }; };
async function kart(api, c, ad, registeredOn, total, items) {
  const r = await must(`${c.kod} ${ad}`, api.post("/api/workspace/plans", { accountId: c.id, name: `${c.kod} ${ad}`, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${c.kod} ${ad} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  for (const item of (await kartOku(api, id)).items) c.t[`${ad}@${item.dueDate}`] = item.id;
  c.kartlar.push(id);
  return id;
}
const tahsil = (api, planId, amount, date, extra = {}) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
const iade = (api, planId, amount, date, extra = {}) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "out", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
const cariTahsil = (api, c, amount, date, extra = {}) => api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
const cek = (api, c, seri, extra) => api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", amount: "400", issueDate: "2027-01-03", dueDate: "2027-02-01", drawer: "Keşideci", serialNo: `DKE-${c.kod}-${seri}`, bank: "Ziraat", planId: c.k, ...extra });
const karsiliksiz = (api, cheque) => api.post(`/api/workspace/cheques/${cheque?.id || cheque?.cheque?.id}/actions`, { action: "bounce", date: "2027-01-04" });
const taksitDegis = async (api, planId, due, body) => {
  const item = (await kartOku(api, planId)).items.find(i => i.dueDate === due);
  return api.put(`/api/workspace/plans/${planId}/items/${item?.id}`, { dueDate: body.dueDate || due, amount: String(body.amount ?? item?.amount), rowVersion: item?.rowVersion });
};
const taksitEkle = (api, planId, dueDate, amount) => api.post(`/api/workspace/plans/${planId}/items`, { dueDate, amount: String(amount) });
const taksitSil = async (api, planId, due) => { const item = (await kartOku(api, planId)).items.find(i => i.dueDate === due); return api.del(`/api/workspace/plans/${planId}/items/${item?.id}`); };
const sil = (api, planId, entry) => api.del(`/api/workspace/plans/${planId}/entries/${entry?.entryId}`);

const R1 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); }, supheli: 1000 };
const R2 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2027-02-20", 1000]]); }, supheli: 2000 };
const R3 = {
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
    await must(`${c.kod} K bağlı 300`, tahsil(api, c.k, 300, "2026-11-25", { itemId: c.t["kart@2026-11-20"] }));
  },
  supheli: 1000,
};
const R3b = {
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-12-20", 1000]]);
    await must(`${c.kod} K bağlı 300`, tahsil(api, c.k, 300, "2026-11-25", { itemId: c.t["kart@2026-11-20"] }));
  },
  supheli: 1000,
};
const R8 = {
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-10-20", 1000], ["2026-11-20", 1000]]);
    await must(`${c.kod} bağsız`, cariTahsil(api, c, 1000, "2026-11-01"));
  },
  supheli: 1000,
};
const R4R9 = {
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
    await must(`${c.kod} bağsız`, cariTahsil(api, c, 1000, "2026-12-01"));
  },
  fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
  supheli: 1000,
};
const i1 = c => c.t["kart@2026-11-20"];
const i2 = c => c.t["kart@2027-01-20"];
const ikiKart = (vA, vB, extra = {}) => ({
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-09-01", 1000, [[vA, 1000]]);
    c.kB = await kart(api, c, "kart B", "2026-09-02", 1000, [[vB, 1000]]);
    if (extra.C) c.kC = await kart(api, c, "kart C", "2026-09-03", 1000, [[extra.C, 1000]]);
  },
});

const KB500 = async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); };
// D01: 2027'de iki dosyada AYRI açılan kart (kimlikler dosyaya göre farklı) — kartın kimliği dosya başına tutulur.
const kartApi = async (api, c, ad, registeredOn, total, items) => { const r = await must(`${c.kod} ${ad}`, api.post("/api/workspace/plans", { accountId: c.id, name: `${c.kod} ${ad}`, total: String(total), mode: "manual", registeredOn })); const id = r.id || r.plan?.id; for (const [dueDate, amount] of items) await must("taksit", api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) })); return id; };
export const HUCRELER = [
  // (2) bağlı tahsilat + iade / karşılıksız — farkın matrisinde olmayan sıralamalar
  { kod: "N01", ad: "Bagsiz Bagli Sonra Iade", ...R1, isle: async (api, c, adim) => { await adim("kart 300", tahsil(api, c.k, 300, "2027-01-02")); await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "N02", ad: "Bagli Iade Iade Silinir", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); const r = await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); await adim("iade sil", sil(api, c.k, r)); } },
  { kod: "N03", ad: "Bagli Iade Yeniden Bagli", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); await adim("bağlı 1. taksit 300", tahsil(api, c.k, 300, "2027-01-05", { itemId: i1(c) })); } },
  { kod: "N04", ad: "Iki Bagli Birinin Iadesi", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-02", { itemId: i1(c) })); await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 300", iade(api, c.k, 300, "2027-01-04")); } },
  { kod: "N05", ad: "Bagli Iade Fazla", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("iade 600", iade(api, c.k, 600, "2027-01-04", { force: true, overpay: true })); } },
  { kod: "N06", ad: "Bagli Iki Taksit Iade Arada", ...R1, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-02", { itemId: i2(c) })); await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("iade 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "N07", ad: "Bagli Tam Iade Tam Sonra Kart", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 1000", tahsil(api, c.k, 1000, "2027-01-02", { itemId: i1(c) })); await adim("iade 1000", iade(api, c.k, 1000, "2027-01-03")); await adim("kart 200", tahsil(api, c.k, 200, "2027-01-04")); } },
  { kod: "N08", ad: "Bagli Cek Karsiliksiz Sonra Nakit", ...R1, isle: async (api, c, adim) => { const ch = await adim("bağlı çek 400", cek(api, c, 1, { itemId: i1(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-05", { itemId: i1(c) })); } },
  { kod: "N09", ad: "Bagli Iade Sonra Taksit Azalir", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); await adim("1. taksit 600", taksitDegis(api, c.k, "2026-11-20", { amount: 600 })); } },
  { kod: "N10", ad: "Bagli Kismi Iade Bagsiz", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 700", tahsil(api, c.k, 700, "2027-01-02", { itemId: i1(c) })); await adim("iade 300", iade(api, c.k, 300, "2027-01-03")); await adim("kart 500", tahsil(api, c.k, 500, "2027-01-04")); } },
  // (1) taksit değişikliklerinin farkın matrisinde olmayan türleri
  { kod: "N11", ad: "Taksit Buyur", ...R1, isle: async (api, c, adim) => { await adim("1. taksit 1400", taksitDegis(api, c.k, "2026-11-20", { amount: 1400 })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "N12", ad: "Kart Tutari Artar", ...R1, isle: async (api, c, adim) => { const { plan } = await kartOku(api, c.k); await adim("kart tutarı 2500", api.put(`/api/workspace/plans/${c.k}`, { ...plan, total: "2500" })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "N13", ad: "Taksit Vade Geri", ...R1, isle: async (api, c, adim) => { await adim("1. taksit vade 05.10", taksitDegis(api, c.k, "2026-11-20", { dueDate: "2026-10-05" })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "N14", ad: "Ikinci Taksit One", ...R1, isle: async (api, c, adim) => { await adim("2. taksit vade 01.11.2026", taksitDegis(api, c.k, "2027-01-20", { dueDate: "2026-11-01" })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "N15", ad: "Ikinci One Bagli Birinci Iade", ...R1, isle: async (api, c, adim) => { await adim("2. taksit vade 01.11.2026", taksitDegis(api, c.k, "2027-01-20", { dueDate: "2026-11-01" })); await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "N16", ad: "Taksit Bolunur Sona", ...R1, isle: async (api, c, adim) => { await adim("1. taksit 500", taksitDegis(api, c.k, "2026-11-20", { amount: 500 })); await adim("yeni taksit 500 (20.02.2027)", taksitEkle(api, c.k, "2027-02-20", 500)); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "N17", ad: "Birinci Silinir Bagli Iade", ...R1, isle: async (api, c, adim) => { await adim("1. taksit sil", taksitSil(api, c.k, "2026-11-20")); await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i2(c) })); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "N18", ad: "Taksit Kucul Bagli Iade", ...R1, isle: async (api, c, adim) => { await adim("1. taksit 600", taksitDegis(api, c.k, "2026-11-20", { amount: 600 })); await adim("yeni taksit 400 (05.12.2026)", taksitEkle(api, c.k, "2026-12-05", 400)); await adim("bağlı yeni taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemIdVade: "2026-12-05" })); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); } },
  // r2 iki parça
  { kod: "N20", ad: "Iki Parca Iki Bagli Iade", ...R2, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 500", tahsil(api, c.k, 500, "2027-01-02", { itemId: c.t["kart@2026-09-20"] })); await adim("bağlı 2. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: c.t["kart@2026-10-20"] })); await adim("iade 700", iade(api, c.k, 700, "2027-01-04")); } },
  { kod: "N21", ad: "Iki Parca Birinci Silinir", ...R2, isle: async (api, c, adim) => { await adim("1. taksit sil", taksitSil(api, c.k, "2026-09-20")); await adim("kart 600", tahsil(api, c.k, 600, "2027-01-03")); } },
  { kod: "N22", ad: "Iki Parca Ikinci Kucul", ...R2, isle: async (api, c, adim) => { await adim("2. taksit 300", taksitDegis(api, c.k, "2026-10-20", { amount: 300 })); await adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")); } },
  { kod: "N23", ad: "Iki Parca Ucuncu One", ...R2, isle: async (api, c, adim) => { await adim("3. taksit vade 01.09.2026", taksitDegis(api, c.k, "2027-02-20", { dueDate: "2026-09-01" })); await adim("kart 500", tahsil(api, c.k, 500, "2027-01-03")); } },
  { kod: "N24", ad: "Iki Parca Bagli Iade Sonra Vade", ...R2, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 600", tahsil(api, c.k, 600, "2027-01-02", { itemId: c.t["kart@2026-10-20"] })); await adim("iade 600", iade(api, c.k, 600, "2027-01-03")); await adim("2. taksit vade 20.08.2026", taksitDegis(api, c.k, "2026-10-20", { dueDate: "2026-08-20" })); } },
  // r3 kısmen ödenmiş (K'de bağlı 300) — kilitli dönemin bağı
  { kod: "N30", ad: "K Bagli Sonra Bagli Iade", ...R3, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: i1(c) })); await adim("iade 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "N31", ad: "K Bagli Sonra Bagli Iade Fazla", ...R3, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i1(c) })); await adim("iade 500", iade(api, c.k, 500, "2027-01-04", { force: true, overpay: true })); } },
  { kod: "N32", ad: "K Bagli Sonra Bagli Tam Iade Yarim", ...R3, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 700", tahsil(api, c.k, 700, "2027-01-03", { itemId: i1(c) })); await adim("iade 350", iade(api, c.k, 350, "2027-01-04")); } },
  // r3' — AYIRT EDİCİ (ders 59): 2. taksit 2027 içinde (20.12.2027) — ikinci devirde 2. taksit payının kalanının günü 2028 yaşlandırmasında AYRIŞIR
  { kod: "N33", ad: "K Bagli Ikinci Gec Bagli Iade", ...R3b, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: i1(c) })); await adim("iade 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "N34", ad: "K Bagli Ikinci Gec Bagli", ...R3b, isle: async (api, c, adim) => adim("bağlı 1. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: i1(c) })) },
  { kod: "N37", ad: "K Bagli Ikinci Gec Islemsiz", ...R3b },
  { kod: "N38", ad: "K Bagli Kart 200 Iade 400", ...R3, isle: async (api, c, adim) => { await adim("kart 200", tahsil(api, c.k, 200, "2027-01-03")); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "N39", ad: "K Bagli Yalniz Iade 200", ...R3, isle: async (api, c, adim) => adim("iade 200", iade(api, c.k, 200, "2027-01-04")) },
  // şüphesiz devir kartı (yalnız açılış — K'de kart tahsilatı): yeni 'reserve' bloğu parçasız kartta da çalışır
  { kod: "N45", ad: "Supheliz Kart Bagli Iade Fazla", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "N46", ad: "Supheliz Kart Bagli Birinci Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i1(c) })); await adim("iade 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "N47", ad: "Supheliz Kart Iki Bagli Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-02", { itemId: i2(c) })); await adim("bağlı 1. taksit 200", tahsil(api, c.k, 200, "2027-01-03", { itemId: i1(c) })); await adim("iade 300", iade(api, c.k, 300, "2027-01-04")); } },
  { kod: "N48", ad: "Supheliz Kart Bagli Cek Karsiliksiz", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { const ch = await adim("bağlı çek 2. taksit 400", cek(api, c, 1, { itemId: i2(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); } },
  { kod: "N49", ad: "Supheliz Kart Bagli Cek Nakit Karsiliksiz", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 200", tahsil(api, c.k, 200, "2027-01-02", { itemId: i1(c) })); const ch = await adim("bağlı çek 2. taksit 400", cek(api, c, 1, { itemId: i2(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); } },
  { kod: "N52", ad: "Supheliz Kart Bagsiz Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
  // (b) KİLİT: 2027 bağlı tahsilattan sonra Dönem Kilidi 03.01.2027'ye (iki dosyada), sonra iade / düzenle / sil (isle2)
  { kod: "L01", ad: "Kilit Bagli Sonra Iade", ...R1, isle: async (api, c, adim) => { (c.e ||= new Map()).set(api.get, await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) }))); }, isle2: async (api, c, adim) => { const e = c.e.get(api.get); await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); await adim("kilitli bağlı düzenle 300", api.put(`/api/workspace/plans/${c.k}/entries/${e?.entryId}`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true, itemId: i1(c) })); await adim("kilitli bağlı sil", sil(api, c.k, e)); await adim("kilitli güne yeni tahsilat", tahsil(api, c.k, 100, "2027-01-02")); } },
  { kod: "L02", ad: "Kilit K Bagli Bagli Sonra Iade", ...R3, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: i1(c) })); }, isle2: async (api, c, adim) => { await adim("iade 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "L03", ad: "Kilit Supheliz Bagli Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); }, isle2: async (api, c, adim) => { await adim("iade 300", iade(api, c.k, 300, "2027-01-04")); } },
  { kod: "L04", ad: "Kilit Bagli Bagsiz Iade", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-02", { itemId: i1(c) })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); }, isle2: async (api, c, adim) => { await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "L05", ad: "Kilit Bagli Ikinci Iade", ...R1, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i2(c) })); }, isle2: async (api, c, adim) => { await adim("iade 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "L06", ad: "Kilit Supheliz Bagli Birinci Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i1(c) })); }, isle2: async (api, c, adim) => { await adim("iade 300", iade(api, c.k, 300, "2027-01-04")); } },
  { kod: "N53", ad: "Supheliz Kart Bagli Esit Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 300", iade(api, c.k, 300, "2027-01-04")); } },
  // r8 K öncesi bağsız kapanmış
  { kod: "N35", ad: "K Oncesi Kapanan Buyur", ...R8, isle: async (api, c, adim) => { await adim("2. taksit 1200", taksitDegis(api, c.k, "2026-11-20", { amount: 1200 })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "N36", ad: "K Oncesi Kapanan Bagli Birinci Iade", ...R8, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: c.t["kart@2026-10-20"], overpay: true })); await adim("iade 300", iade(api, c.k, 300, "2027-01-04")); } },
  // (5) iki / üç devir kartı
  { kod: "N40", ad: "Uc Kart C One", ...ikiKart("2026-11-20", "2026-11-20", { C: "2026-11-20" }), supheli: 2500, isle: async (api, c, adim) => { await adim("kart C vade 20.10", taksitDegis(api, c.kC, "2026-11-20", { dueDate: "2026-10-20" })); await adim("kart A 200", tahsil(api, c.k, 200, "2027-01-03")); } },
  { kod: "N41", ad: "Iki Kart Parcasiz B One", ...ikiKart("2026-11-20", "2026-12-20"), supheli: 1000, isle: async (api, c, adim) => { await adim("kart B vade 20.10", taksitDegis(api, c.kB, "2026-12-20", { dueDate: "2026-10-20" })); await adim("kart B 300", tahsil(api, c.k ? c.kB : c.kB, 300, "2027-01-03")); } },
  { kod: "N42", ad: "Iki Kart A Geri", ...ikiKart("2026-11-20", "2026-11-20"), supheli: 1500, isle: async (api, c, adim) => { await adim("kart A vade 20.02.2027", taksitDegis(api, c.k, "2026-11-20", { dueDate: "2027-02-20" })); await adim("kart B 300", tahsil(api, c.kB, 300, "2027-01-03")); } },
  { kod: "N43", ad: "Iki Kart B Taksit Silinir", ...ikiKart("2026-11-20", "2026-11-20"), supheli: 1500, isle: async (api, c, adim) => { await adim("kart B taksit sil", taksitSil(api, c.kB, "2026-11-20")); await adim("kart A 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "N44", ad: "Iki Kart B One Bagsiz", ...ikiKart("2026-11-20", "2026-11-20"), supheli: 1500, isle: async (api, c, adim) => { await adim("kart B vade 20.10", taksitDegis(api, c.kB, "2026-11-20", { dueDate: "2026-10-20" })); await adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-03")); } },
  // (4) fatura payı parçası tamamen kapanır / kart payı
  { kod: "N50", ad: "Fatura Parcasi Tam Kapanir", ...R4R9, isle: async (api, c, adim) => adim("bağsız 1500", cariTahsil(api, c, 1500, "2027-01-03")) },
  { kod: "N51", ad: "Fatura Parcasi Kart 1000", ...R4R9, isle: async (api, c, adim) => adim("kart 1000", tahsil(api, c.k, 1000, "2027-01-03")) },

  // ===== dk-p345f hücreleri: PARÇASIZ devir kartı (beklenti t253-p345f = t253-p345d) =====
  // K'de bağsız kart tahsilatı 500 (N45 ailesi) — farklı işlem / sıralar
  { kod: "P10", ad: "Parcasiz Bagli Iade Silinir", kur: KB500, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); const r = await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); await adim("iade sil", sil(api, c.k, r)); } },
  { kod: "P11", ad: "Parcasiz Ayni Gun Iki Bagli Iade", kur: KB500, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("bağlı 1. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i1(c) })); await adim("iade 400 (aynı gün)", iade(api, c.k, 400, "2027-01-03")); } },
  { kod: "P12", ad: "Parcasiz Iade Once Bagli Sonra", kur: KB500, isle: async (api, c, adim) => { await adim("iade 200", iade(api, c.k, 200, "2027-01-02")); await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); } },
  { kod: "P13", ad: "Parcasiz Bagli Cek Birinci Karsiliksiz Nakit", kur: KB500, isle: async (api, c, adim) => { const ch = await adim("bağlı çek 1. taksit 400", cek(api, c, 1, { itemId: i1(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-05", { itemId: i2(c) })); } },
  { kod: "P14", ad: "Parcasiz Taksit Bolunur Bagli Iade", kur: KB500, isle: async (api, c, adim) => { await adim("2. taksit 600", taksitDegis(api, c.k, "2027-01-20", { amount: 600 })); await adim("yeni taksit 400 (20.02.2027)", taksitEkle(api, c.k, "2027-02-20", 400)); await adim("bağlı yeni taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemIdVade: "2027-02-20" })); await adim("iade 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "P15", ad: "Parcasiz Birinci Silinir Bagli Iade", kur: KB500, isle: async (api, c, adim) => { await adim("1. taksit sil", taksitSil(api, c.k, "2026-11-20")); await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "P16", ad: "Parcasiz Bagli Duzenlenir Iade", kur: KB500, isle: async (api, c, adim) => { const e = await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("bağlı düzenle 1. taksit 400", api.put(`/api/workspace/plans/${c.k}/entries/${e?.entryId}`, { kind: "in", amount: "400", date: "2027-01-03", method: "cash", cashForce: true, itemId: i1(c) })); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "P17", ad: "Parcasiz Bagli Fazla Iade Overpay", kur: KB500, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 900", iade(api, c.k, 900, "2027-01-04", { force: true, overpay: true })); } },
  // K'de TAKSİTE BAĞLI (P01 ailesi — KARARLA KABUL sınıfı; f = d beklenir) ve CARİ tahsilatıyla kapanmış (M45 ailesi)
  { kod: "P01", ad: "K Bagli Parcasiz Bagli Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K bağlı 500`, tahsil(api, c.k, 500, "2026-12-01", { itemId: c.t["kart@2026-11-20"] })); }, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "P02", ad: "K Bagli Parcasiz Cek Karsiliksiz", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K bağlı 500`, tahsil(api, c.k, 500, "2026-12-01", { itemId: c.t["kart@2026-11-20"] })); }, isle: async (api, c, adim) => { const ch = await adim("bağlı çek 2. taksit 400", cek(api, c, 1, { itemId: i2(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); } },
  { kod: "M45", ad: "K Cari Kapanmis Parcasiz Bagli Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K cari 500`, cariTahsil(api, c, 500, "2026-12-01")); }, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 300", iade(api, c.k, 300, "2027-01-04")); } },
  // AYIRT EDİCİ: aynı caride şüpheli PARÇALI kart A + PARÇASIZ kart B (B'de bağlı + iade) — koşul kart başına mı
  { kod: "Q01", ad: "Parcali A Parcasiz B Bagli Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-09-01", 1000, [["2026-11-20", 1000]]); c.kB = await kart(api, c, "kart B", "2026-10-01", 2000, [["2026-11-25", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K B kart 500`, tahsil(api, c.kB, 500, "2026-12-01")); }, supheli: 1000, isle: async (api, c, adim) => { await adim("B bağlı 2. taksit 300", tahsil(api, c.kB, 300, "2027-01-03", { itemId: c.t["kart B@2027-01-20"] })); await adim("B iade 600", iade(api, c.kB, 600, "2027-01-04")); } },
  { kod: "Q02", ad: "Parcali A Bagli Iade Parcasiz B", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); c.kB = await kart(api, c, "kart B", "2026-10-01", 2000, [["2026-11-25", 1000], ["2027-01-25", 1000]]); await must(`${c.kod} K B kart 500`, tahsil(api, c.kB, 500, "2026-12-01")); }, supheli: 1000, isle: async (api, c, adim) => { await adim("A bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: c.t["kart@2026-11-20"] })); await adim("A iade 400", iade(api, c.k, 400, "2027-01-04")); await adim("B bağlı 2. taksit 300", tahsil(api, c.kB, 300, "2027-01-03", { itemId: c.t["kart B@2027-01-25"] })); await adim("B iade 600", iade(api, c.kB, 600, "2027-01-04")); } },
  // şüpheli kısmen tahsil edilmiş (parça tükenir) — parça KAPANMIŞ kartta koşul yine doğru mu
  { kod: "Q03", ad: "Parca Tukenir Sonra Bagli Iade", ...R1, isle: async (api, c, adim) => { await adim("kart 1000 (parça kapanır)", tahsil(api, c.k, 1000, "2027-01-02")); await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
  // KİLİT (yorum 2): parçasız devir kartı, kilitli güne bağlı tahsilat; kilitten sonra düzenle / sil / iade / kilitli güne yeni
  { kod: "L10", ad: "Kilit Parcasiz Bagli Duzenle Sil", kur: KB500, isle: async (api, c, adim) => { (c.e ||= new Map()).set(api.get, await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) }))); }, isle2: async (api, c, adim) => { const e = c.e.get(api.get); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); await adim("kilitli bağlı düzenle 200", api.put(`/api/workspace/plans/${c.k}/entries/${e?.entryId}`, { kind: "in", amount: "200", date: "2027-01-03", method: "cash", cashForce: true, itemId: i2(c) })); await adim("kilitli bağlı sil", sil(api, c.k, e)); await adim("kilitli güne yeni tahsilat", tahsil(api, c.k, 100, "2027-01-02")); await adim("kilitli güne iade", iade(api, c.k, 100, "2027-01-02")); } },
  { kod: "L11", ad: "Kilit K Bagli Parcasiz Iade", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K bağlı 500`, tahsil(api, c.k, 500, "2026-12-01", { itemId: c.t["kart@2026-11-20"] })); }, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i1(c) })); }, isle2: async (api, c, adim) => { await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); await adim("bağlı 2. taksit 200", tahsil(api, c.k, 200, "2027-01-05", { itemId: i2(c) })); } },
  { kod: "L12", ad: "Kilit Parcasiz Iki Bagli Iade", kur: KB500, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 200", tahsil(api, c.k, 200, "2027-01-02", { itemId: i1(c) })); await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i2(c) })); }, isle2: async (api, c, adim) => { await adim("iade 700", iade(api, c.k, 700, "2027-01-04")); } },
  // devirsiz cari (devir satırı yok — yorum 4): 2027'de açılan kart
  { kod: "D02", ad: "K Yilinda Bagsiz Bagli Iade Parcasiz", kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); await must(`${c.kod} K bağlı 2. 300`, tahsil(api, c.k, 300, "2026-12-02", { itemId: c.t["kart@2027-01-20"] })); await must(`${c.kod} K iade 600`, iade(api, c.k, 600, "2026-12-03")); } },
  { kod: "D01", ad: "Devirsiz Kart Bagli Iade", isle: async (api, c, adim) => { c.k = await kartApi(api, c, "kart", "2027-01-01", 2000, [["2027-01-02", 1000], ["2027-02-20", 1000]]); await adim("kart 500", tahsil(api, c.k, 500, "2027-01-02")); await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemIdVade: "2027-02-20" })); await adim("iade 600", iade(api, c.k, 600, "2027-01-04")); } },
];

async function kur(api, liste) {
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "500000", date: "2026-01-01" }));
  const hucre = {};
  for (const def of liste) {
    const c = { kod: def.kod, t: {}, kartlar: [] };
    c.id = (await must(def.kod, api.post("/api/workspace/accounts", { name: `${def.kod} ${def.ad}`, type: "customer", registeredOn: "2026-01-01" }))).id;
    if (def.kur) await def.kur(api, c);
    hucre[def.kod] = c;
  }
  const satislar = liste.flatMap(def => (def.fatura || []).map(([key, issueDate, price, dueDate]) => ({ def, key, issueDate, price, dueDate }))).sort((a, b) => (a.issueDate < b.issueDate ? -1 : a.issueDate > b.issueDate ? 1 : 0));
  for (const x of satislar) hucre[x.def.kod][x.key] = await satis(api, `${x.def.kod} satış`, hucre[x.def.kod].id, x.issueDate, x.price, x.dueDate);
  for (const def of liste) if (def.supheli) await supheli(api, `${def.kod} şüpheli`, hucre[def.kod].id, def.supheli);
  return hucre;
}
async function isle(api, hucre, liste) {
  const log = {};
  for (const def of liste) {
    if (!def.isle) continue;
    const c = hucre[def.kod];
    log[def.kod] = [];
    // N18: yeni taksitin kimliği dosyaya göre farklı — vadeyle okunur.
    const fix = async extra => (extra?.itemIdVade ? { itemId: (await kartOku(api, c.k)).items.find(i => i.dueDate === extra.itemIdVade)?.id } : extra);
    const adim = async (label, promise) => {
      const r = await promise;
      log[def.kod].push([label, r.status, r.status >= 300 ? String(r.data?.error || r.error || JSON.stringify(r.data)).slice(0, 300) : ""]);
      return r.data;
    };
    const apiX = { ...api, post: async (url, body) => api.post(url, body?.itemIdVade ? { ...body, ...(await fix(body)), itemIdVade: undefined } : body) };
    await def.isle(apiX, c, adim);
  }
  return log;
}
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const kurus = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Math.round(Number(t) * 100) : 0; };
const tl = v => Math.round(Number(v || 0) * 100) / 100;
async function oku(side, hucre, from, liste) {
  const api = side.api;
  const kodOf = s => liste.map(d => d.kod).find(k => String(s || "").startsWith(`${k} `));
  const ay = await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const na = await must("Nakit Akış", api.get(`/api/workspace/overview/nakit-akisi?from=${from}&to=${from.slice(0, 4)}-06-30&overdue=1`));
  const du = await must("Takvim", api.get("/api/workspace/dues"));
  const gt = await must("Geciken Taksitler", api.get("/api/workspace/report-center/geciken-taksitler"));
  const wa = await must("WhatsApp", api.post("/api/workspace/whatsapp/targets", { ids: Object.values(hucre).map(c => c.id), kind: "message" }));
  const yil = from.slice(0, 4);
  const miz = (await hesapMizani(api, `${yil}-01-01`, `${yil}-12-31`)).rows;
  const nakitSatir = [...(na.rows || []), ...(na.overdue?.items || na.overdue?.rows || (Array.isArray(na.overdue) ? na.overdue : []))];
  const takvimSatir = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])];
  const al = await must("cari listesi (mobil)", api.get("/api/workspace/accounts?limit=500"));
  const alRows = al.items || al.rows || al.accounts || (Array.isArray(al) ? al : []);
  const pl = await must("kart listesi", api.get("/api/workspace/plans"));
  const plSay = await must("kart özeti (mobil)", api.get("/api/workspace/plans?count=1"));
  const plRows = pl.items || pl.rows || pl.plans || (Array.isArray(pl) ? pl : []);
  const sayilar = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => /overdue|gecik|remaining|paid|balance|debt/i.test(k) && (typeof v === "number" || typeof v === "string" && /^-?[\d.]+$/.test(v))));
  const out = { hucre: {}, kartOzet: plSay.totals, ozet: ay.summary, mizan: Object.fromEntries(["120", "128", "129"].map(code => [code, miz[code]?.balance ?? null])) };
  for (const def of liste) {
    const c = hucre[def.kod];
    const ad = `${def.kod} ${def.ad}`;
    const row = ay.rows.find(r => r[0] === ad);
    const card = await must("cari", api.get(`/api/workspace/accounts/${c.id}`));
    const kartlar = {};
    for (const planId of c.kartlar) {
      const { plan, items } = await kartOku(api, planId);
      kartlar[String(plan.name || planId).slice(def.kod.length + 1)] = { odenen: tl(plan.totals?.paid ?? plan.paid), kalan: tl(plan.totals?.remaining ?? plan.remaining), taksit: items.map(i => `${i.dueDate} ${tl(i.amount)} ${tl(i.paid)} ${tl(i.remaining)} ${tl(i.returned)} ${i.state}`) };
    }
    const r = (wa.recipients || []).find(x => x.id === c.id) || {};
    out.hucre[def.kod] = {
      dilim: row ? SUTUN.map(h => kurus(row[ay.headers.indexOf(h)]) / 100) : null,
      cari: [tl(card.totals?.balance ?? card.balance), tl(card.totals?.overdueDebt)],
      kartlar,
      nakit: nakitSatir.filter(x => kodOf(x.party) === def.kod).map(x => `${x.date} ${tl(x.amount)}`).sort(),
      nakitTam: nakitSatir.filter(x => kodOf(x.party) === def.kod).map(x => `${x.date} ${tl(x.amount)} ${x.source || ""} ${x.label || ""}`).sort(),
      takvim: takvimSatir.filter(i => JSON.stringify(i).includes(`"${def.kod} `)).map(i => `${i.date || i.dueDate || ""} ${tl(i.amount)}`).sort(),
      geciken: (gt.rows || []).filter(x => kodOf(x[0]) === def.kod || kodOf(x[1]) === def.kod).map(x => x.join(" | ")).sort(),
      wa: { next: r.next || null, overdue: r.overdue || null, balance: r.balance ?? null, last: r.lastPayment || null },
      mobilCari: sayilar(alRows.find(x => x.id === c.id)),
      mobilKart: (c.kartlar || []).map(id => { const x = plRows.find(y => y.id === id || y.planId === id); return x ? sayilar({ ...x, ...(x.totals || {}) }) : "liste satırı yok"; }),
    };
  }
  return out;
}
const bozukDegismez = (x) => Object.entries(x.kartlar).flatMap(([ad, k]) => k.taksit.filter(t => { const [, tutar, od, kal, ia] = t.split(" ").map(Number); return Math.abs(tutar - (od + kal + ia)) > 0.005; }).map(t => `${ad} ${t}`));
function farklar(a, b) {
  const out = {};
  for (const alan of ["dilim", "cari", "kartlar", "nakit", "takvim", "geciken", "mobilCari", "mobilKart"]) if (JSON.stringify(a[alan]) !== JSON.stringify(b[alan])) out[alan] = { devirsiz: a[alan], devirli: b[alan] };
  const w = x => [x.wa.next, x.wa.overdue, x.wa.balance];
  if (JSON.stringify(w(a)) !== JSON.stringify(w(b))) out.wa = { devirsiz: w(a), devirli: w(b) };
  return out;
}
async function devirYap(api, cutoff) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" }));
  let preview;
  for (let i = 0; i < 1200 && !preview; i += 1) { const job = await must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`)); if (job.state !== "running") preview = job; else await new Promise(r => setTimeout(r, 50)); }
  const go = await api.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff, option: "borc-alacak", previewId: preview?.id });
  if (go.status !== 200) return { job: { state: `uygula ${go.status}`, nedenler: go.data }, preview };
  for (let i = 0; i < 6000; i += 1) { const job = (await api.get(`/api/admin/devir/uygula/${go.data.id}`)).data; if (job.state !== "running") return { job, preview }; await new Promise(r => setTimeout(r, 25)); }
  return { job: { state: "bitmedi" }, preview };
}

const liste = SADECE ? HUCRELER.filter(d => SADECE.includes(d.kod)) : HUCRELER;
const devirsiz = await boot({ now: NOW });
const hucre = await kur(devirsiz.api, liste);
const rows = (await hesapMizani(devirsiz.api, "2026-01-01", "2026-12-31")).rows;
const net = Object.entries(rows).filter(([code]) => /^[67]/.test(code)).reduce((t, [, r]) => t + Math.round(Number(r.balance || 0) * 100), 0);
if (net) await must("dönem sonucu sıfır", devirsiz.api.post("/api/workspace/cash", { kind: net < 0 ? "out" : "in", amount: String(Math.abs(net) / 100), date: "2026-12-30", description: "Dönem sonucu sıfırlama" }));
const devirli = await devirliKur(devirsiz, { K, now: NOW });
await must("kilit", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
const kodById = Object.fromEntries(Object.values(hucre).map(c => [c.id, c.kod]));
const parca = devirli.store.all("SELECT account_id AS a, id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id").map(r => [kodById[r.a], r.id.replace(/^devir-\d{4}-supheli-[^:]+/, "").replace(/t\.[^:]+$/, "t"), r.amount, r.vade]).sort();
const log = { devirsiz: await isle(devirsiz.api, hucre, liste), devirli: await isle(devirli.api, hucre, liste) };
const liste2 = liste.filter(d => d.isle2).map(d => ({ ...d, isle: d.isle2 }));
if (liste2.length) {
  const kilit = {};
  for (const [ad, side] of [["devirsiz", devirsiz], ["devirli", devirli]]) {
    const r = await side.api.put("/api/admin/period-lock", { lockedUntil: "2027-01-03", force: true });
    kilit[ad] = [r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : ""];
    const l2 = await isle(side.api, hucre, liste2);
    for (const [k, v] of Object.entries(l2)) log[ad][k] = [...(log[ad][k] || []), ["— kilit 03.01.2027 —", r.status, ""], ...v];
  }
  log.kilit = kilit;
}
const s27 = { devirsiz: await oku(devirsiz, hucre, "2027-01-05", liste), devirli: await oku(devirli, hucre, "2027-01-05", liste) };
const sonuc = { root: ROOT, tz: process.env.TZ, parca, log, fark27: {}, degismez27: {}, ozet27: null, mizan27: null, hucre27: s27 };
for (const def of liste) {
  const f = farklar(s27.devirsiz.hucre[def.kod], s27.devirli.hucre[def.kod]);
  if (Object.keys(f).length) sonuc.fark27[def.kod] = f;
  const d = [...bozukDegismez(s27.devirsiz.hucre[def.kod]).map(x => `devirsiz ${x}`), ...bozukDegismez(s27.devirli.hucre[def.kod]).map(x => `devirli ${x}`)];
  if (d.length) sonuc.degismez27[def.kod] = d;
}
if (JSON.stringify(s27.devirsiz.ozet) !== JSON.stringify(s27.devirli.ozet)) sonuc.ozet27 = { devirsiz: s27.devirsiz.ozet, devirli: s27.devirli.ozet };
if (JSON.stringify(s27.devirsiz.mizan) !== JSON.stringify(s27.devirli.mizan)) sonuc.mizan27 = { devirsiz: s27.devirsiz.mizan, devirli: s27.devirli.mizan };
if (IKINCI) {
  const hic = await restart(devirsiz, { now: NOW2 });
  const bir = await restart(devirli, { now: NOW2 });
  const d2 = await devirYap(bir.api, K2);
  const iki = d2.job.state === "done" ? await restart(bir, { now: NOW2 }) : bir;
  await must("kilit K2", hic.api.put("/api/admin/period-lock", { lockedUntil: K2, force: true }));
  const s28 = { hic: await oku(hic, hucre, "2028-01-05", liste), iki: await oku(iki, hucre, "2028-01-05", liste) };
  sonuc.devir2 = { durum: d2.job.state, durdurur: d2.preview?.result?.onDenetim?.durdurur || [], uyarir: (d2.preview?.result?.onDenetim?.uyarir || []).map(u => u.metin || u.neOldu || JSON.stringify(u).slice(0, 200)), nedenler: d2.job.nedenler || null };
  sonuc.parca2 = iki.server.app.store.all("SELECT account_id AS a, id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-2027-%' AND (id LIKE '%supheli%' OR id LIKE '%kalem-line%') ORDER BY id").map(r => [kodById[r.a], r.id.replace(/^devir-\d{4}-(supheli|kalem-line:devir-\d{4}-supheli)-[^:]+/, "$1").replace(/t\.[^:]+$/, "t"), r.amount, r.vade]).sort();
  sonuc.fark28 = {};
  for (const def of liste) {
    const [a, b] = [s28.hic.hucre[def.kod], s28.iki.hucre[def.kod]];
    const f = {};
    for (const alan of ["dilim", "cari", "nakit", "takvim", "kartlar", "geciken", "mobilCari", "mobilKart"]) if (JSON.stringify(a[alan]) !== JSON.stringify(b[alan])) f[alan] = { hic: a[alan], iki: b[alan] };
    const w = x => [x.wa.next, x.wa.overdue, x.wa.balance];
    if (JSON.stringify(w(a)) !== JSON.stringify(w(b))) f.wa = { hic: w(a), iki: w(b) };
    if (Object.keys(f).length) sonuc.fark28[def.kod] = f;
  }
  sonuc.ozet28 = JSON.stringify(s28.hic.ozet) === JSON.stringify(s28.iki.ozet) ? "aynı" : { hic: s28.hic.ozet, iki: s28.iki.ozet };
  sonuc.mizan28 = JSON.stringify(s28.hic.mizan) === JSON.stringify(s28.iki.mizan) ? "aynı" : { hic: s28.hic.mizan, iki: s28.iki.mizan };
  sonuc.hucre28 = Object.fromEntries(liste.map(d => [d.kod, { hic: s28.hic.hucre[d.kod], iki: s28.iki.hucre[d.kod] }]));
}
console.log(JSON.stringify(sonuc, null, 1));
process.exit(0);
