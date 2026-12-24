// 2.5.5 go — Gider Ödemesi, Alacak Yaz'ın nedeni ve karşılığı girilmemiş ödeme kabul testlerinin ortak düzeneği: GERÇEK program, kendi API'si, sahte saat (ders 13). Bugün = 05.11.2026.
// Beklenen sayılar iş emrinin kabul hücrelerinden (docs/devir/2.5.5-DEVAM/go-sunucu-girdi.md §5; elle hesap) — programın kodundan türetilmedi (ders 5). (Bu dosya test değildir.)
import assert from "node:assert/strict";
import { boot, integrityOk, must } from "./banka-210-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export { integrityOk, must };
export const TODAY = "2026-11-05";
export const NOW = { time: `${TODAY}T10:00:00+03:00`, fixed: true };
export const ACC = "/api/workspace/accounts";
export const AVANS = "Verilen Avans (Karşılığı Girilmedi)";
export const TAHSIL = "Tahsil Edilecek Borç";

export async function bootGO(options = {}) {
  const ctx = await boot({ now: NOW, ...options });
  return duzenek(ctx);
}
let sira = 0;
export function duzenek(ctx) {
  const { api, store } = ctx;
  const go = {
    ...ctx,
    cari: async (name, type = "other", extra = {}) => (await must(`cari ${name}`, api.post(ACC, { name, type, registeredOn: "2026-01-02", ...extra }))).id,
    /** Hareket isteği (ham yanıt): Kasa eksi sorusu ve benzer işlem onaylı. */
    iste: (id, body) => api.post(`${ACC}/${id}/entries`, { cashForce: true, similarOk: true, method: "cash", ...body, amount: String(body.amount) }),
    yaz: (id, body) => must(`${body.kind} ${body.amount}`, go.iste(id, body)),
    borc: (id, amount, date, extra = {}) => go.yaz(id, { kind: "debt", amount, date, ...extra }),
    alacak: (id, amount, date, extra = {}) => go.yaz(id, { kind: "credit", amount, date, ...extra }),
    odeme: (id, amount, date, extra = {}) => go.yaz(id, { kind: "out", amount, date, ...extra }),
    gider: (id, amount, date, expenseCode = "rent", extra = {}) => go.yaz(id, { kind: "out", amount, date, expense: true, expenseCode, ...extra }),
    duzeltIste: (id, entryId, body) => api.put(`${ACC}/${id}/entries/${entryId}`, { cashForce: true, ...body, ...(body.amount !== undefined ? { amount: String(body.amount) } : {}) }),
    duzelt: (id, entryId, body) => must(`düzelt ${JSON.stringify(body)}`, go.duzeltIste(id, entryId, body)),
    sil: (id, entryId) => must("sil", api.del(`${ACC}/${id}/entries/${entryId}?cashForce=1`)),
    kart: id => must("cari kartı", api.get(`${ACC}/${id}`)),
    bakiye: async id => (await go.kart(id)).totals.balance,
    /** Ödemenin karşılık satırları (veri tabanından; ders 3). */
    karsilik: paymentId => store.all("SELECT id, account_id AS accountId, amount, date, kind, note, gl_reason AS tur FROM account_entries WHERE source = 'expense' AND source_id = ?", paymentId),
    tutar: paymentId => go.karsilik(paymentId).reduce((sum, row) => sum + row.amount, 0),
    satirlar: id => store.all("SELECT id, kind, amount, date, source FROM account_entries WHERE account_id = ? ORDER BY date, created_at, rowid", id),
    /** Ana Defter: "770" (alt hesapsız), "770.90" gibi alt hesap; borç − alacak (TL). */
    hesap: code => {
      const [main, sub] = code.includes(".") ? [code.split(".")[0], code] : [code, ""];
      let minor = 0;
      for (const entry of ctx.app.ledger.build()) for (const line of entry.lines) if (line.account === main && (line.sub || "") === sub) minor += line.debit - line.credit;
      return minor / 100;
    },
    /** Mizan: ana hesap bakiyesi (alt hesapları dahil). */
    mizan: async code => (await must("mizan", api.get("/api/workspace/ledger"))).trial.accounts.find(row => row.code === code)?.balance ?? 0,
    kasa: async () => (await must("Kasa", api.get("/api/workspace/cash"))).totals.balance,
    vade: async (id, query = "preset=open") => (await must("Vade Takip", api.get(`/api/workspace/overview/vade-takip?${query}`))).rows.filter(row => row.source === "account" && (!id || row.ref?.id === id)),
    alis: async (id, amount, date, extra = {}) => {
      sira += 1;
      return must("alış faturası", api.post("/api/workspace/invoices", { kind: "purchase", accountId: id, number: `AL${sira}`, issueDate: date, pricesIncludeVat: false, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0, expenseCode: "rent", ...extra }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
    },
    satis: (id, amount, date) => must("satış faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: date, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })),
    faturaKalan: async invoiceId => (await must("fatura", api.get(`/api/workspace/invoices/${invoiceId}`))).open,
    cek: (id, amount, date) => {
      sira += 1;
      return must("verilen çek", api.post("/api/workspace/cheques", { direction: "out", instrument: "cheque", serialNo: `V${sira}`, bank: "Akbank", amount: String(amount), issueDate: date, dueDate: "2026-12-30", accountId: id }));
    },
    adaylar: (query = "") => must("adaylar", api.get(`${ACC}/expense-candidates${query}`)),
    karsiliginiYaz: (items, extra = {}) => api.post(`${ACC}/expense-offsets`, { items, ...extra }),
    copler: () => must("Silinenler", api.get("/api/admin/trash")),
    geriAl: async ref => {
      const item = (await go.copler()).find(row => row.ref === ref);
      assert.ok(item, `Silinenler'de öğe yok (${ref})`);
      return must("geri al", api.post("/api/admin/trash/restore", { id: item.id, cashForce: true }));
    },
    rapor: (id, query = "") => must(`rapor ${id}`, api.get(`/api/workspace/report-center/${id}${query}`)),
    kilit: async date => {
      await must(`kilit ${date}`, api.put("/api/admin/period-lock", { lockedUntil: date }));
    },
    mutabakat: label => integrityOk(api, label),
  };
  return go;
}
export const esit = (gercek, beklenen, ileti) => assert.deepEqual(gercek, beklenen, ileti);
/** Reddedilen istek: durum + kod; varsa cümle AYNEN (go-sozlesme.md §6). */
export function red(res, status, code, cumle = "") {
  assert.equal(res.status, status, `beklenen ${status} ${code}, gelen ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  assert.equal(res.code, code);
  if (cumle) assert.equal(res.error, cumle);
}
