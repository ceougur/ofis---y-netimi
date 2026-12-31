import { kur, xmlAd, pdfMetin, W, BUYER_VKN } from "./ortak.mjs";
const EB = process.argv[3] !== "kagit"; console.log(EB ? "=== e-Belge açık ===" : "=== e-Belge kapalı (kâğıt) ===");
const o = await kur({ edoc: EB }); const { api, ok } = o;
const LINES = [{ name: "Terzilik Hizmeti", qty: 1, unitPrice: 500, vatRate: 20 }];
const kart = id => ok("fatura", api.get(`${W}/invoices/${id}`));
const adlar = async (id, ad) => {
  const f = await kart(id); const p = await o.c.raw("GET", `${W}/invoices/${id}/fatura.pdf`);
  const x = await api.get(`${W}/invoices/${id}/ubl.xml`); const xml = typeof x.data === "string" ? x.data : x.text || "";
  const buf = p.buffer || p.bytes || p.body || p.data; let pm = `pdf okunamadı ${p.status}`; try { pm = pdfMetin(Buffer.isBuffer(buf) || buf instanceof Uint8Array ? buf : Buffer.from(buf), ad).split("\n").filter(l => /Yanl|Yılmaz|Doğru|Özel|Kart|Şti/.test(l)).map(l => l.trim().replace(/\s+/g, " ")).join(" | "); } catch (e) { pm += " " + e.message.slice(0, 80); }
  return { no: f.number, tur: f.profile, eDurum: f.eStatus, partyAdi: f.party?.name, partyAdres: f.party?.address, listeAdi: f.accountName, kalan: f.open ?? f.remaining, pdf: pm.slice(0, 260), ubl: xmlAd(xml).slice(0, 220) || `(${x.status} ${JSON.stringify(x.data).slice(0, 160)})` };
};
const cari = async g => (await ok("cari", api.post(`${W}/accounts`, { type: "customer", partyKind: "person", city: "Ankara", district: "Çankaya", address: "Eski Sokak 1", ...g }))).id;
const duzelt = async (id, g) => { const k = await ok("kart", api.get(`${W}/accounts/${id}`)); const a = k.account || k; return ok("cari düzelt", api.put(`${W}/accounts/${id}`, { ...a, ...g })); };
const duzenle = async (id, ek = {}) => { const f = await kart(id); return api.post(`${W}/invoices/${id}/edit`, { scenario: f.scenario, kind: f.kind, accountId: f.accountId, issueDate: f.issueDate, lines: LINES, payment: { rest: "open" }, note: "düzeltildi", updatedAt: f.updatedAt, force: true, ...ek }); };
for (const [ad, g, body] of [["A kâğıt, vergi no'suz", { name: "Yanlış Ahmed Yılmaz", taxNo: "" }, {  }], ["B 11111111111 e-Arşiv, Kes Sonra Gönder", { name: "Yanlış Ahmed Yılmaz", taxNo: "11111111111" }, { eSend: "later" }], ["C vergi no'lu ikiz, e-Arşiv, Kes Sonra Gönder", { name: "Yanlış Ahmed Yılmaz", taxNo: "10000000146" }, { eSend: "later" }], ["D vergi no'suz TASLAK", { name: "Yanlış Ahmed Yılmaz", taxNo: "" }, { status: "draft" }]]) {
  try {
    const c = await cari(g); const r = await api.post(`${W}/invoices`, { scenario: "service_sale", accountId: c, lines: LINES, payment: { rest: "open" }, force: true, ...body });
    if (r.status !== 200) { console.log(ad, "fatura", r.status, JSON.stringify(r.data).slice(0, 300)); continue; }
    const id = r.data.id;
    await duzelt(c, { name: "Doğru Ahmet Yılmaz", firstName: "", familyName: "", address: "Yeni Sokak 2" });
    console.log(ad, "\n  cari düzeldi, fatura dokunulmadı:", JSON.stringify(await adlar(id, "x1")));
    const e = body.status === "draft" ? await api.post(`${W}/invoices/${id}/issue`, { ...body, status: undefined, scenario: "service_sale", accountId: c, lines: LINES, payment: { rest: "open" }, updatedAt: (await kart(id)).updatedAt, force: true }) : await duzenle(id, body.eSend ? { eSend: "later" } : {});
    console.log("  Düzenle ›", e.status, e.status === 200 ? "" : JSON.stringify(e.data).slice(0, 250), JSON.stringify(await adlar(id, "x2")));
    if (body.eSend) { const s = await api.post(`${W}/invoices/${id}/send`, { updatedAt: (await kart(id)).updatedAt }); const g2 = o.edm.state?.sent?.at(-1) || {}; console.log("  Gönder", s.status, JSON.stringify(s.data).slice(0, 120), "\n  EDM'ye giden alıcı:", xmlAd(g2.xml || g2.content || g2.ubl || "").slice(0, 220), Object.keys(g2).join()); }
  } catch (e) { console.log(ad, "HATA", e.message); }
}
// S1b özel alıcı adı → iade
{
  const ret = await ok("nihai", api.post(`${W}/invoices/retail-account`, {}));
  for (const [ad, hes, buyer] of [["E nihai tüketici + belgeye özel ad", ret.id, { name: "Özel Alıcı Can Kaya", address: "Özel Sokak 5" }], ["F kart adı sonradan düzeltilen, vergi no'suz", await cari({ name: "Yanlış Ahmed Yılmaz", taxNo: "" }), null]]) {
    const s = await ok("satış", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: hes, lines: LINES, payment: { rest: "open" }, force: true, ...(buyer ? { buyer } : {}) }));
    if (!buyer) await duzelt(hes, { name: "Doğru Ahmet Yılmaz", firstName: "", familyName: "" });
    const f = await kart(s.id);
    const i = await api.post(`${W}/invoices`, { kind: "sale_return", scenario: "sale_return", originalInvoiceId: s.id, originalId: s.id, accountId: hes, lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: { rest: "open" }, force: true });
    console.log(ad, "\n  satış:", JSON.stringify(await adlar(s.id, "e1")), "\n  iade", i.status, i.status === 200 ? JSON.stringify(await adlar(i.data.id, "e2")) : JSON.stringify(i.data).slice(0, 300));
  }
}
await o.son(); process.exit(0);
