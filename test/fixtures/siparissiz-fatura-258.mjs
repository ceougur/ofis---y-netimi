// 2.5.8: siparişi olmayan dosyada fatura işleri. Aynı dizi iki kodda (eski ve bugünkü) yürür; her yanıtın gövdesi kimlikler ve kayıt anları sıraya çevrilerek karşılaştırılır.
import { createHash } from "node:crypto";

const W = "/api/workspace";
/** Rastgele kimlik → sıra numarası, kayıt anı → AN. */
const sadelestirici = () => {
  const gorulen = new Map();
  return text => text
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\b[0-9a-f]{16,64}\b/gi, id => gorulen.get(id) || (gorulen.set(id, `#${gorulen.size + 1}`), gorulen.get(id)))
    .replace(/ev-[0-9a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/g, "OLAY")
    .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)?/g, "AN");
};

/** Dönüş: { yanit: [[ad, durum, gövde]], kart: { ad: { mode, taksitler: [[vade, tutar, kalan]], bakiye, gecikmis } }, cikti: [[ad, özet]] }. api: { get, post, put, del, raw? }. */
export async function siparissizYuru(api) {
  const sade = sadelestirici();
  const yanit = [];
  const kart = {};
  const cikti = [];
  const iste = async (ad, istek, durum = 200) => {
    const r = await istek;
    yanit.push([ad, r.status, sade(JSON.stringify(r.data))]);
    if (r.status !== durum) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`);
    return r.data.data ?? r.data;
  };
  const cari = async name => (await iste(`cari ${name}`, api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-09-01" }))).id;
  const kayit = (C, kind, amount, date) => iste(`${kind} ${amount}`, api.post(`${W}/accounts/${C}/entries`, { kind, amount, date, method: "cash", similarOk: true }));
  const urun = (await iste("ürün", api.post(`${W}/stock`, { name: "Dolap", unit: "Adet", salePrice: 6000, vatRate: 0, openingQty: 500, unitPrice: 1000 }))).id;
  const taksitli = (count = 5, ek = {}) => ({ cash: [], cheques: [], endorse: [], rest: "installments", installments: { count, firstDue: "2026-11-05", everyMonths: 1 }, ...ek });
  const govde = (accountId, issueDate, qty, payment = { rest: "open" }, ek = {}) => ({ kind: "sale", profile: "KAGIT", accountId, issueDate, status: "issued", lines: [{ itemId: urun, name: "Dolap", unit: "Adet", qty, unitPrice: 6000, vatRate: 0 }], payment, ...ek });
  const kes = (ad, ...args) => iste(ad, api.post(`${W}/invoices`, govde(...args)));
  const oku = async (ad, id, C) => {
    const f = await iste(`${ad} oku`, api.get(`${W}/invoices/${id}`));
    const planId = f.status === "cancelled" ? "" : f.plan?.id || f.planId; // iptalde kart Silinenler'e gider
    const items = planId ? (await iste(`${ad} kart`, api.get(`${W}/plans/${planId}`))).items : [];
    const c = await iste(`${ad} cari`, api.get(`${W}/accounts/${C}`));
    kart[ad] = { kalan: f.open, taksitler: items.map(item => [item.dueDate, item.amount, item.remaining]), bakiye: c.totals.balance, gecikmis: c.totals.overdueDebt };
    return f;
  };
  const duzenle = async (ad, f, ek = {}) => iste(ad, api.post(`${W}/invoices/${f.id}/edit`, {
    updatedAt: f.updatedAt, kind: f.kind, scenario: f.scenario, profile: f.profile, accountId: f.accountId, issueDate: f.issueDate, issueTime: f.issueTime, currency: f.currency, rate: f.rate, note: f.note,
    lines: f.lines.map(line => ({ itemId: line.itemId, name: line.name, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, vatRate: line.vatRate, discountRate: line.discountRate })),
    payment: { ...f.payment, rest: f.payment?.mode || "open", dueDate: f.dueDate }, ...ek,
  }));

  // Avans taksitten önce alındı; kutu yok: 5 × 6.000, avans ilk taksitten düşer.
  const avansli = await cari("Avanslı");
  await kayit(avansli, "in", 5000, "2026-10-01");
  await iste("hesap", api.post(`${W}/invoices/calc`, govde(avansli, "2026-10-05", 5, taksitli())));
  const a = await kes("avanslı", avansli, "2026-10-05", 5, taksitli());
  await oku("avanslı", a.id, avansli);
  // Eski borcu olan, bir kısmı peşin.
  const borclu = await cari("Borçlu");
  await kayit(borclu, "debt", 3000, "2026-09-15");
  await kayit(borclu, "in", 5000, "2026-10-01");
  const b = await kes("borçlu peşinli", borclu, "2026-10-05", 5, taksitli(4, { cash: [{ method: "cash", amount: 2000 }] }));
  await oku("borçlu peşinli", b.id, borclu);
  // Kaydedildikten sonra ödeme, tutarı büyüten ve küçülten Düzenle, taksit sayısı.
  await kayit(avansli, "in", 1000, "2026-10-06");
  let f = await oku("ödeme sonrası", a.id, avansli);
  await duzenle("dokunmadan", f);
  f = await oku("dokunmadan", a.id, avansli);
  await duzenle("büyüdü", f, { lines: [{ itemId: urun, name: "Dolap", unit: "Adet", qty: 6, unitPrice: 6000, vatRate: 0 }] });
  f = await oku("büyüdü", a.id, avansli);
  await duzenle("küçüldü", f, { lines: [{ itemId: urun, name: "Dolap", unit: "Adet", qty: 4, unitPrice: 6000, vatRate: 0 }] });
  f = await oku("küçüldü", a.id, avansli);
  await duzenle("sekiz taksit", f, { payment: taksitli(8) });
  f = await oku("sekiz taksit", a.id, avansli);
  // İade, iade iptali; açık fatura, sonradan taksitlenir; iptal.
  const iade = await iste("iade", api.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: a.id, issueDate: "2026-10-06", status: "issued", lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: { rest: "open" } }));
  await oku("iade", a.id, avansli);
  await iste("iade iptali", api.post(`${W}/invoices/${iade.id}/cancel`, { reason: "Yanlış" }));
  await oku("iade iptali", a.id, avansli);
  const acik = await cari("Açık");
  const o = await kes("açık", acik, "2026-10-06", 2, { rest: "open", dueDate: "2026-12-01" });
  const of = await oku("açık", o.id, acik);
  await duzenle("sonradan taksit", of, { payment: taksitli(3) });
  await oku("sonradan taksit", o.id, acik);
  await iste("iptal", api.post(`${W}/invoices/${o.id}/cancel`, { reason: "Vazgeçildi" }));
  await oku("iptal", o.id, acik);
  // Taslak: yazılır, düzenlenir, kaydedilir; ikincisi silinir ve geri yüklenir. Dövizli, KDV dahil, iskontolu; alış.
  const t = await kes("taslak", acik, "2026-10-06", 3, taksitli(2), { status: "draft" });
  await iste("taslak kaydı", api.post(`${W}/invoices/${t.id}/issue`, {}));
  await oku("taslak kaydı", t.id, acik);
  const usd = await kes("dövizli", acik, "2026-10-06", 1, { rest: "open" }, { currency: "USD", rate: 41.25, pricesIncludeVat: true, discountRate: 5, lines: [{ itemId: urun, name: "Dolap", unit: "Adet", qty: 3, unitPrice: 199.99, vatRate: 20, discountRate: 10 }] });
  await oku("dövizli", usd.id, acik);
  await kes("alış", acik, "2026-10-06", 2, { rest: "open" }, { kind: "purchase", number: "ABC2026000000001" });
  for (const ad of ["", "/meta", `/last-prices?accountId=${acik}&itemId=${urun}`, `/returnable?accountId=${avansli}`]) await iste(`liste ${ad.split("?")[0]}`, api.get(`${W}/invoices${ad}`));
  // PDF'in üretim anı ve belge kimliği (ikisi de koşudan koşuya değişir) çıkarılır; api.raw olmayan istemcide çıktı okunmaz.
  for (const [ad, id] of !api.raw ? [] : [["taksitli", a.id], ["peşinli", b.id], ["dövizli", usd.id]]) {
    const r = await api.raw("GET", `${W}/invoices/${id}/fatura.pdf`);
    const metin = r.buffer.toString("latin1").replace(/\/(CreationDate|ModDate) ?\([^)]*\)/g, "").replace(/\/ID ?\[[^\]]*\]/g, "");
    cikti.push([`${ad} pdf`, r.status, r.buffer.length, createHash("sha256").update(metin, "latin1").digest("hex")]);
  }
  return { yanit, kart, cikti };
}
