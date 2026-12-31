import { kur, xmlAd, W, agac } from "./ortak.mjs";
const o = await kur(); const LINES = [{ name: "Hizmet", qty: 1, unitPrice: 100, vatRate: 20 }];
for (const ulke of ["", "Türkiye", "Almanya"]) { const c = await o.ok("cari", o.api.post(`${W}/accounts`, { name: "Hans Müller", type: "customer", partyKind: "person", taxNo: "11111111111", country: ulke, city: "Berlin", district: "Mitte", address: "Musterstr. 1", phone: "+49 151 11122233" })); const k = await o.ok("k", o.api.get(`${W}/accounts/${c.id}`));
  const f = await o.api.post(`${W}/invoices`, { scenario: "service_sale", accountId: c.id, lines: LINES, payment: { rest: "open" }, force: true, eSend: "later" }); const x = f.status === 200 ? await o.api.get(`${W}/invoices/${f.data.id}/ubl.xml`) : { data: JSON.stringify(f.data) };
  console.log(`ülke kayıtta "${(k.account || k).country}" → e-Belge gövdesi:`, xmlAd(String(x.data)) || String(x.data).slice(0, 200)); }
const { e164Of, waNumber } = await import(`${agac}/server/lib/whatsapp/alici.mjs`); console.log("WhatsApp: +49 151 11122233 →", JSON.stringify([waNumber("+49 151 11122233"), e164Of("+49 151 11122233")]), "(ülke alanı işleve verilmiyor)");
const { readdirSync, readFileSync } = await import("node:fs"); const d = `${agac}/server/lib/whatsapp`; console.log("WhatsApp kodunda ülke alanı okunuyor mu:", readdirSync(d).filter(f => /\.country\b/.test(readFileSync(`${d}/${f}`, "utf8"))).join() || "hiçbir dosyada yok");
await o.son(); process.exit(0);
