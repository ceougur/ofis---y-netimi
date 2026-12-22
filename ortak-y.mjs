// D2 (Devri Yenile) gizli kabulünün yardımcıları. Uydurma veri; sayılar elle; kâhin = AYNI düzeltme devirden ÖNCE yapılmış ikiz kurulumun kendi devri.
import { ac, al, say } from "./ortak.mjs";
export const { yenileBaslat, bitir, oturum, yenileBekle } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
export const T = (count, firstDue) => ({ rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
/** Düzeltme oturumunun yüzü: d'nin aynı işlevleri, istekler oturum adresine gider. */
export async function duzeltmeOturumu(d) {
  const is = await yenileBaslat(d.api, d.co()), W = u => (u.startsWith("/") ? u : `/api/workspace/${u}`);
  const ham = async (m, u, b) => { const r = await d.api[m === "delete" ? "del" : m](oturum(W(u), d.co(), is), b); await new Promise(x => setTimeout(x, 3)); return r; };
  const ok = async (ad, m, u, b) => { const r = await ham(m, u, b); if (r.status > 299) throw new Error(`oturumda ${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 260)} ${r.error || ""}`); return r.data?.data ?? r.data; };
  const bos = { cash: [], cheques: [], endorse: [] };
  return {
    is, ham, ok,
    iade: async (f, g, adet) => (await ok("iade", "post", "invoices", { kind: "sale_return", accountId: f.C, originalId: f.id, issueDate: g, lines: [{ originLineId: f.line, name: "Hizmet", qty: adet, unitPrice: f.fiyat, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true })).id,
    iptal: id => ok("iptal", "post", `invoices/${id}/cancel`, { reason: "düzeltme", force: true, cashForce: true, stockForce: true }),
    kasa: async (kind, amount, date, description) => { const r = await ok("kasa", "post", "cash", { kind, amount: String(amount), date, description, cashForce: true, similarOk: true }); return r.id || r.entry?.id || r.item?.id; },
    kasaSil: id => ok("kasa sil", "delete", `cash/${id}`, {}), kasaDuzelt: (id, b) => ok("kasa düzelt", "put", `cash/${id}`, b),
    bitir: async () => { const s = await bitir(d.api, is); return { durum: s.state, kod: (s.nedenler || []).map(n => n.kod).join("+"), n: s.nedenler || [], ham: s, metin: (s.nedenler || []).map(n => [n.baslik, n.neOldu, n.neden, ...(n.neYapmali || []), n.nereye?.ekran || ""].join(" § ")).join(" || ") }; },
    vazgec: () => d.ok("vazgeç", "post", `/api/admin/devir/yenile/${is.id}/vazgec`, {}),
  };
}
const kurus = v => say(v);
/** Kart: "toplam/kalan [vade:tutar:kalan …]" — kimliksiz, vade sırasıyla. */
export const kartYaz = async (d, id) => { const k = await d.kartOku(id); return `${kurus(k.totals.total)}/${kurus(k.totals.queueRemaining ?? k.totals.remaining)} [${[...k.items].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map(i => `${i.dueDate.slice(5)}:${kurus(i.amount)}:${kurus(i.remaining)}`).join(" ")}]`; };
export const cariYaz = async (d, C) => { const c = await d.cariOku(C), K = []; for (const p of c.plans || []) K.push(await kartYaz(d, p.id)); return `bak ${kurus(c.totals.balance)} gec ${kurus(c.totals.overdueDebt)} | ${K.sort().join(" ; ") || "kart yok"}`; };
export const mizan = async d => ((await d.ok("defter", "get", "ledger")).trial?.accounts || []).map(t => `${t.code}=${kurus(t.balance)}`).join(" ");
export { ac, al, say };
export const dosyalar = d => d.s;
