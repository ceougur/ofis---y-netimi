// 2.5.8 Sipariş ve yıl sonu devri testlerinin işlemleri (test/siparis-devir-258.test.mjs). Tutarlar TL, miktar adet; yalnız programın kendi API'si. Beklenen sayılar testlerdedir.
import assert from "node:assert/strict";
import { faturaGovdesi } from "./siparis-fatura-258.mjs";

/** Uyarı ve eksi sorularının onayı (bu testlerin konusu değil — ders 34). */
export const TAMAM = { force: true, cashForce: true, stockForce: true };
/** p: para-254-ortak islemler(). Fatura kimlikleri { id, line, kind, fiyat, no, kart } olarak döner (p.iade ve p.iptal aynı nesneyi kullanır). */
export function siparisIsleri(p) {
  const { api, ok, w } = p;
  const oku = id => ok("sipariş oku", api.get(w(`offers/${id}`)));
  const bitmis = async id => {
    const f = await ok("fatura oku", api.get(w(`invoices/${id}`)));
    return { id: f.id, line: f.lines[0].id, kind: "sale", fiyat: f.lines[0].unitPrice, no: f.number, kart: f.planId || "" };
  };
  const govde = (s, miktarlar, gun, { taksit = 0, ilkVade = "", pesin = 0, avans, ...extra } = {}) => faturaGovdesi(s, miktarlar, {
    issueDate: gun, ...TAMAM,
    payment: {
      cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest: taksit ? "installments" : "open",
      ...(taksit ? { installments: { count: taksit, firstDue: ilkVade, everyMonths: 1 }, ...(avans === undefined ? {} : { deductAdvance: avans }) } : {}),
    },
    ...extra,
  });
  return {
    oku, govde, bitmis,
    /** KDV %0: yapılmamış Aralık mahsubu devri durdurur. satirlar: [[ad, miktar, fiyat] …]. */
    teklif: (C, gun, satirlar, ek = {}) => ok(`teklif ${gun}`, api.post(w("offers"), { kind: "offer", issueDate: gun, accountId: C, lines: satirlar.map(([name, qty, unitPrice]) => ({ name, qty, unit: "Adet", unitPrice, vatRate: 0 })), ...ek })),
    siparis: (C, gun, satirlar, ek = {}) => ok(`sipariş ${gun}`, api.post(w("offers"), { kind: "order", issueDate: gun, accountId: C, lines: satirlar.map(([name, qty, unitPrice]) => ({ name, qty, unit: "Adet", unitPrice, vatRate: 0 })), ...ek })),
    /** Siparişten fatura (red beklenirse faturaDene). */
    fatura: async (s, miktarlar, gun, ek) => bitmis((await ok(`siparişten fatura ${gun}`, api.post(w("invoices"), govde(s, miktarlar, gun, ek)))).id),
    faturaDene: (s, miktarlar, gun, ek) => api.post(w("invoices"), govde(s, miktarlar, gun, ek)),
    taslak: async (s, miktarlar, gun, ek) => (await ok(`siparişten taslak ${gun}`, api.post(w("invoices"), { ...govde(s, miktarlar, gun, ek), status: "draft" }))).id,
    durum: (id, yol) => ok(`sipariş ${yol}`, api.post(w(`offers/${id}/${yol}`), {})),
    /** Siparişin görünen hâli: "durum | satır başına faturalanan/taslakta/kalan". */
    ozet: async id => {
      const d = await oku(id);
      return `${d.stateLabel} | ${d.lines.map(line => `${line.invoiced}/${line.draft}/${line.remaining}`).join(" · ")}`;
    },
    /** Siparişler listesinde aynı siparişin durumu (toplu okuma yolu). */
    listede: async id => {
      const { items } = await ok("sipariş listesi", api.get(w("offers?kind=order&limit=500")));
      const row = items.find(item => item.id === id);
      assert.ok(row, "sipariş listede yok");
      return row.stateLabel || row.state;
    },
  };
}
