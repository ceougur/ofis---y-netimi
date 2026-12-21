// dk-g1d — yorum (3): sınırın kartın kendi kalanından AYRILDIĞI kartlarda (kilitli iade: kapsayan Mevcut Borç kartı ve kendi taksitli fatura kartı) yazım yanıtının
// totals.collectLeft'i = hemen ardından okumanınki mi (tyk-tur2b1 view() bu veride hiç koşmuyor: testin kapsayan kartında kilit / iade yok). Yönetici + personel. Saat AKAN.
// Çalıştırma: HUKUK_LICENSE_URL=http://127.0.0.1:9 node docs/kanit/2026-12-21/dk-g1d/yanit-okuma-sinir.mjs
import "../../../../test/fixtures/surec-saati-sabah.mjs";
import { boot, must } from "../../../../test/banka-210-ortak.mjs";
import { createUser } from "../../../../test/helpers.mjs";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ctx = await boot({ now: "2027-01-20T10:00:00" });
const api = ctx.api;
const rawStaff = await createUser(ctx.server, ctx.server.client ? await (async () => { const c = ctx.server.client(); await c.login("admin", (await import("../../../../test/helpers.mjs")).ADMIN_PASSWORD); return c; })() : api, { username: "dkg1d-personel", role: "personel" });
// createUser ham istemci döndürür ({ ok, data } zarfı) — yönetici istemcisi (apiOf) gibi açılır.
const un = r => ({ ...r, data: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
const staff = { get: async u => un(await rawStaff.get(u)), post: async (u, b) => un(await rawStaff.post(u, b)) };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const line = [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }];
async function kur(ad, kendi) {
  const C = (await must("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
  const F = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: line, payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2026-12-15" } } : pay, force: true, cashForce: true }));
  const lineId = (await must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (!kendi) planId = ((r) => r.id ?? r.plan?.id)(await must("kart", api.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2026-12-15", coversBalance: true })));
  return { ad, C, F: F.id, lineId, planId };
}
const cs = [await kur("Yanıt Kapsayan", false), await kur("Yanıt Kendi", true)];
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
for (const c of cs) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
const T = t => ({ collectLeft: t?.collectLeft, own: t?.ownRemaining, kalan: t?.remaining });
let farkSayisi = 0;
const karsilastir = async (c, label, res, client = api) => {
  const okuma = (await client.get(`/api/workspace/plans/${c.planId}`)).data;
  const y = res.status === 200 ? T(res.data.totals) : `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 120)}`;
  const o = T(okuma.totals);
  const ayni = JSON.stringify(y) === JSON.stringify(o) && JSON.stringify(res.data?.totals) === JSON.stringify(okuma.totals);
  if (!ayni) farkSayisi += 1;
  console.log(`${c.ad} · ${label}: yanıt ${JSON.stringify(y)} / okuma ${JSON.stringify(o)} → ${ayni ? "AYNI (bütün totals)" : "FARKLI"}`);
};
for (const c of cs) {
  const p0 = (await api.get(`/api/workspace/plans/${c.planId}`)).data;
  await karsilastir(c, "kart düzenle", await api.put(`/api/workspace/plans/${c.planId}`, { name: p0.name, registeredOn: p0.registeredOn, total: String(p0.totals.total), note: "not", updatedAt: p0.updatedAt }));
  await karsilastir(c, "kart tahsilatı 100", await api.post(`/api/workspace/plans/${c.planId}/entries`, { kind: "in", amount: "100", date: "2027-01-20", method: "cash", cashForce: true, similarOk: true }));
  const e1 = (await api.get(`/api/workspace/plans/${c.planId}`)).data.entries.find(e => e.kind === "in");
  await karsilastir(c, "tahsilat düzelt 150", await api.put(`/api/workspace/plans/${c.planId}/entries/${e1.id}`, { kind: "in", amount: "150", date: e1.date, method: "cash", cashForce: true, similarOk: true }));
  await karsilastir(c, "personel: kart tahsilatı 20", await staff.post(`/api/workspace/plans/${c.planId}/entries`, { kind: "in", amount: "20", date: "2027-01-20", method: "cash", cashForce: true, similarOk: true }), staff);
  const p1 = (await api.get(`/api/workspace/plans/${c.planId}`)).data;
  await karsilastir(c, "taksit ekle", await api.post(`/api/workspace/plans/${c.planId}/items`, { dueDate: "2027-04-15", amount: "0,01" }));
  const last = (await api.get(`/api/workspace/plans/${c.planId}`)).data.items.at(-1);
  await karsilastir(c, "taksit sil", await api.del(`/api/workspace/plans/${c.planId}/items/${last.id}`));
  const eLast = (await api.get(`/api/workspace/plans/${c.planId}`)).data.entries.find(e => e.kind === "in" && Number(e.amount) === 20);
  await karsilastir(c, "hareket sil", await api.del(`/api/workspace/plans/${c.planId}/entries/${eLast.id}?cashForce=1`));
  await karsilastir(c, "Kartı Kapat", await api.put(`/api/workspace/plans/${c.planId}`, { status: "closed" }));
  await karsilastir(c, "Yeniden Aç", await api.put(`/api/workspace/plans/${c.planId}`, { status: "active" }));
  void p1;
}
console.log(`FARK SAYISI ${farkSayisi}`);
const db = ctx.store.all("SELECT plan_id AS p, kind, COUNT(*) AS n, SUM(amount) AS t FROM plan_entries GROUP BY plan_id, kind");
console.log("veri tabanı (kart hareketleri)", JSON.stringify(db));
for (const c of cs) { const r = await staff.get(`/api/workspace/plans/${c.planId}`); console.log(`personel okuması ${c.ad}: HTTP ${r.status}, totals ${r.data?.totals === undefined ? "YOK" : JSON.stringify(Object.keys(r.data.totals))}, items[0] ${JSON.stringify(r.data?.items?.[0] ? Object.keys(r.data.items[0]) : null)}`); }
await ctx.server.close();
