import { basla, T, UST, W, satir, duz } from "./ortak.mjs";
const x = await basla("a"); const { o, api, store, post } = x;
try {
const stk = (name, code, more={}) => post("/stock", { name, code, unit: "Adet", unitPrice: 100, salePrice: 1000, vatRate: 20, openingQty: 10, ...more });
const masa = await stk("Yemek Masası", "8690001", { vatRate: 10 });
const kumas = await stk("Kumaş", "KMS", { unit: "Mt" });
const silinecek = await stk("Eski Ürün", "ESK");
const hizmet = await stk("Montaj Hizmeti", "MNT", { kind: "service" }).catch(e => (console.log("hizmet:", e.message), null));
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67", email: "ayse@ornek.test", address: "Uzun Sok. 5", city: "İzmir", district: "Bornova", taxOffice: "Bornova", taxNo: "1234567890", postalCode: "35000", country: "Türkiye" });
const satirlar = [
  { itemId: masa.id, name: "Yemek Masası", unit: "Adet", qty: "2", unitPrice: "10.000,1255", discountRate: "12,5", vatRate: 10, description: "240 × 90 \"özel\" <b>" },
  { itemId: kumas.id, name: "Kumaş", unit: "Mt", qty: "1.234,567", unitPrice: "0,0375", vatRate: 20 },
  { itemId: silinecek.id, name: "Eski Ürün", unit: "Adet", qty: 1, unitPrice: 55.55, vatRate: 1 },
  { name: "Özel ölçü & iş", code: "SRB-1", unit: "Takım", qty: "0,5", unitPrice: "1234567,89", discountRate: "33,33", vatRate: 0 },
  { itemId: masa.id, name: "Yemek Masası (indirimli ad)", unit: "Adet", qty: 1, unitPrice: 0, vatRate: 20 },
];
const ortak = { issueDate: "2026-09-30", deliveryDate: "2027-01-15", paymentTerms: "Siparişte %30, \"kalan\" teslimde", deliveryTerms: "20 gün\\ montaj", note: "Satır 1\nSatır 2\n\n  girintili <i>", lines: satirlar };
const belgeler = {
  "elle, döviz, dahil, iskonto": { kind: "offer", party: { name: "Yıldız & Oğlu", contact: "Selim", phone: "0500 1112233", email: "s@y.test", taxNo: "1234567890", taxOffice: "Kadıköy", address: "Bağdat Cad. 5 \"A\"", district: "Kadıköy", city: "İstanbul" }, validUntil: "2026-12-31", currency: "USD", rate: "43,123456", pricesIncludeVat: true, discountRate: "7,75", ...ortak },
  "elle, posta kodlu, süresiz": { kind: "offer", party: { name: "Posta Kodlu", postalCode: "34000", country: "Türkiye" }, validUntil: "", ...ortak },
  "cariden, kursuz EUR": { kind: "offer", accountId: ayse, party: { contact: "Muhasebe" }, currency: "EUR", validUntil: "2026-12-31", ...ortak },
  "sipariş TL": { kind: "order", accountId: ayse, party: { contact: "Depo" }, discountRate: 10, ...ortak },
};
const cikan = {};
for (const [ad, b] of Object.entries(belgeler)) cikan[ad] = (await post("/offers", b)).id;
// tekliften doğan sipariş (elle yazılan alıcı bilgisi sonra)
const t2 = await post("/offers", { kind: "offer", party: { name: "Kabul Firma", contact: "K. Yetkili", phone: "0500 111 22 33", email: "k@f.test" }, validUntil: "2026-12-31", currency: "USD", rate: 40, pricesIncludeVat: true, discountRate: 5, ...ortak });
const kabul = await post(`/offers/${t2.id}/accept`, { updatedAt: t2.updatedAt, requestId: "abcdefabcdefabcdef12", orderDate: "2026-11-05", lines: [] });
cikan["tekliften sipariş"] = kabul.order.id;
const res = await api.del(`${W}/stock/${silinecek.id}`); console.log("stok sil", res.status, JSON.stringify(res.data).slice(0,200));
const resim = id => JSON.stringify({ d: { ...store.get("SELECT * FROM trade_docs WHERE id=?", id), updated_at: 0, updated_by: 0 }, l: store.all("SELECT * FROM trade_doc_lines WHERE doc_id=? ORDER BY seq", id) });
const damga = id => store.get("SELECT updated_at u FROM trade_docs WHERE id=?", id).u;
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
for (const [ad, id] of Object.entries(cikan)) {
  await o.kapat();
  const once = resim(id), d1 = damga(id);
  await page.evaluate(v => void window.HOF.offers.open({ id: v }), id);
  await page.waitForSelector(`${T} .hof-offer-doc-lines`);
  const kartTop = duz(await o.metin(`${T} .hof-inv-sum`));
  await o.shot(`a-kart-${ad.slice(0,8)}`);
  await page.click(`${T} [data-act="edit"]`);
  await page.waitForFunction(s => /Genel Toplam/.test(document.querySelector(s)?.textContent || ""), `${T} [data-totals]`);
  const formTop = duz(await o.metin(`${T} [data-totals]`));
  await o.shot(`a-form-${ad.slice(0,8)}`);
  o.ok(kartTop === formTop, `${ad}: kart toplamı = form toplamı | ${kartTop} | ${formTop}`);
  await page.click(`${T} [data-act="save"]`);
  await page.waitForTimeout(900);
  const hata = await o.metin(`${T} [data-form-error]`);
  const kart = Boolean(await page.$(`${T} .hof-offer-doc-lines`));
  const son = resim(id);
  o.ok(kart && !hata && son === once, `${ad}: dokunmadan kaydet; kart ${kart}, hata "${hata}", damga ${d1===damga(id)?"aynı":"DEĞİŞTİ"}`);
  if (son !== once) { const a = JSON.parse(once), b = JSON.parse(son); for (const k in a.d) if (a.d[k] !== b.d[k]) console.log("   ", k, a.d[k], "→", b.d[k]); a.l.forEach((l,i)=>{ for (const k in l) if (l[k] !== b.l[i]?.[k]) console.log("    satır", i, k, l[k], "→", b.l[i]?.[k]); }); }
}
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); }
await x.bitir();
