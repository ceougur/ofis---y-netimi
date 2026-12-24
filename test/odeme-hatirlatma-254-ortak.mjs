// 2.5.4 oh — Ödeme Hatırlatma kabul testlerinin ortak düzeneği: GERÇEK program + yerel sahte Meta (test/whatsapp-248-ortak.mjs; ders 30), elle sürülen işçi (ders 20), sahte saat (ders 13).
// Bugün = 08.10.2026. Veri programın kendi API'siyle; numaralar uydurma (0500 …). BEKLENEN sayılar karar metninden ELLE (docs/devir/C5C-ILKE-TASLAK.md + docs/devir/2.5.4-DEVAM/oh-girdi.md),
// programın kodundan türetilmedi (ders 5).
import assert from "node:assert/strict";
import { OFFICE, URLS, startWa } from "./whatsapp-248-ortak.mjs";

export { OFFICE, URLS };
export const TODAY = "2026-10-08";
export const REMINDER = "destekofis_odeme_hatirlatma";
export const SUPHELI = "Şüpheli Alacağı Var";
export const SOZ = "Ödeme Sözü Var";
export const DAY = 86_400_000;
const ACC = "/api/workspace/accounts";
export const metaError = (code, message = "Test") => ({ status: 400, body: { error: { message, type: "OAuthException", code, error_data: { messaging_product: "whatsapp", details: message }, fbtrace_id: "x" } } });

export async function bootOH(options = {}) {
  const ctx = await startWa({ now: { time: `${TODAY}T10:00:00+03:00`, fixed: true }, ...options });
  let seq = 0;
  const must = async (label, pending) => {
    const res = await pending;
    assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data.data;
  };
  const oh = {
    ctx,
    must,
    /** Cari; döndürülen nesne: { id, name, phone, to }. */
    async cari(name, extra = {}) {
      seq += 1;
      const phone = extra.phone || `0500 100 ${String(10 + Math.floor(seq / 100)).padStart(2, "0")} ${String(seq % 100).padStart(2, "0")}`;
      const row = await must(`cari ${name}`, ctx.api.post(ACC, { type: "customer", registeredOn: "2026-07-01", ...extra, name, phone }));
      return { id: row.id, name, phone, to: `+90${phone.replace(/\D/g, "").slice(1)}` };
    },
    entry: (c, body) => must(`${c.name} kayıt ${body.kind}`, ctx.api.post(`${ACC}/${c.id}/entries`, { cashForce: true, similarOk: true, ...body, amount: String(body.amount) })),
    /** Borç Yaz: vade / söz boş bırakılabilir. */
    borc: (c, amount, { date = "2026-08-01", vade = "", soz = "" } = {}) => oh.entry(c, { kind: "debt", amount, date, ...(vade ? { dueDate: vade } : {}), ...(soz ? { expectedDate: soz } : {}), note: "Satış" }),
    odeme: (c, amount, date = TODAY, extra = {}) => oh.entry(c, { kind: "in", amount, date, method: "cash", ...extra }),
    fatura: (c, amount, { date = "2026-08-20", vade = "", taksit = null } = {}) =>
      must(`${c.name} fatura`, ctx.api.post("/api/workspace/invoices", {
        kind: "sale", accountId: c.id, issueDate: date, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }],
        payment: { cash: [], cheques: [], endorse: [], rest: taksit ? "installments" : "open", ...(vade ? { dueDate: vade } : {}), ...(taksit ? { installments: taksit } : {}) }, force: true, cashForce: true,
      })),
    supheli: (c, amount, date = TODAY) => must(`${c.name} şüpheli`, ctx.api.post(`${ACC}/${c.id}/doubtful`, { amount, date, reason: "other", note: "icra" })),
    supheliListe: async c => (await must(`${c.name} şüpheli liste`, ctx.api.get(`${ACC}/${c.id}/doubtful`))).records,
    supheliCikar: async c => {
      for (const record of await oh.supheliListe(c)) await must(`${c.name} şüpheliden çıkar`, ctx.api.post(`${ACC}/${c.id}/doubtful/${record.id}/release`, { date: TODAY }));
    },
    degersiz: async (c, amount) => must(`${c.name} değersiz`, ctx.api.post(`${ACC}/${c.id}/doubtful/${(await oh.supheliListe(c))[0].id}/write-off`, { amount, date: TODAY })),
    /** Carinin kartını düzenler (tür …): kartın kendi alanlarıyla. */
    async tur(c, type) {
      const card = await oh.kart(c);
      await must(`${c.name} türü`, ctx.api.put(`${ACC}/${c.id}`, { name: card.name, phone: card.phone, type, registeredOn: card.registeredOn }));
    },
    kart: c => must(`${c.name} kartı`, ctx.api.get(`${ACC}/${c.id}`)),
    onizle: async (list, extra = {}) => must("önizleme", ctx.api.post(URLS.preview, { kind: "reminder", ids: list.map(c => c.id), ...extra })),
    kisi: async (c, extra = {}) => (await oh.onizle([c], extra)).people.find(p => p.id === c.id),
    ac: async (list, extra = {}) => must("hatırlatma gönderimi", ctx.api.post(URLS.batches, { kind: "reminder", ids: list.map(c => c.id), ...extra })),
    isler: async batchId => ctx.jobs(batchId),
    is: async (batchId, c) => (await ctx.jobs(batchId)).find(job => job.accountId === c.id),
    /** Kişiye Meta'ya ulaşmış hatırlatmaların değişkenleri (ad ve ofis hariç): [vade, tutar, bakiye]. */
    giden: c => ctx.messages().filter(m => m.template === REMINDER && m.to === c.to).map(m => m.params.slice(2)),
    satir: jobId => ctx.store.get("SELECT state, skip_reason AS neden, params_json AS params, prepared_at AS hazir, inherit_of AS kaynak FROM wa_jobs WHERE id = ?", jobId),
    /** Tek kişilik hatırlatmayı "Sonucu Belirsiz" bırakır (istek Meta'da işlenir, yanıt gelmez); dönüş iş kimliği. */
    async belirsiz(c, extra = {}) {
      const opened = await oh.ac([c], extra);
      ctx.fake.state.dropAfter = /\/messages$/;
      await ctx.drain();
      ctx.fake.state.dropAfter = null;
      const job = await oh.is(opened.batch.id, c);
      assert.equal(job.state, "uncertain", `ön koşul: ${c.name} Sonucu Belirsiz (${JSON.stringify(job)})`);
      return job.id;
    },
    yineDe: (jobId, body = { confirm: true }) => ctx.api.post(`/api/workspace/whatsapp/jobs/${jobId}/send-anyway`, body),
    yenidenDene: batchId => ctx.api.post(`${URLS.batches}/${batchId}/retry-failed`, {}),
    hareket: c => ctx.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE account_id = ?", c.id).n,
  };
  return oh;
}
