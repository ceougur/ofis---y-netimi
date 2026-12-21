// 2.5.3 P1e — madde 1 (ders 47; test/banka-210-kapi-plan): kilit varken yazılmış iadenin kartta tuttuğu payı olan kartların kümesi (routes/invoices.mjs keptPlanIds) carilerin kimlik
// listesiyle (Cari Listesi'nin ids'li çağrısı — kapının süzgeç yolu) DAR okunur. Bu test davranışı sabitler: AYNI veride listeli okuma = listesiz okumanın o carilerin kartlarıyla kesişimi
// (devirsiz ve devirli dosya; her cari tek başına, ikili ve hepsi). Beklenen küme koddan türetilmedi: senaryonun kendisi söyler — yalnız kilit altında yazılmış, kaydı duran iadenin
// faturasının kartı (A; devirlide arşivdeki faturanın yeni yıla taşınan kartı).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   - kilit işaretini okumayan listeli sorgu → B'nin kartı (iade kilitten ÖNCE yazıldı, işaret false) kümeye girer → kırmızı;
//   - iadenin durumunu okumayan listeli sorgu → C'nin kartı (iade iptal edildi) girer → kırmızı;
//   - kartsız faturayı (peşin / açık hesap — plan_id boş) kabul eden sorgu → E boş kimlikle girer → kırmızı;
//   - listeyi yok sayan (bütün iadeleri okuyan) sorgu → tek carinin okumasında A'nın kartı A dışı listede görünür → kırmızı;
//   - arşiv kolunu boş döndüren listeli sorgu → devirli A'nın kartı listeli okumada yok → kırmızı;
//   - Cari Listesi'nin kimlikli çağrısına boş liste veren kod → A'nın kendi kalanı 900 (tutulan pay düşülmez) ≠ listesiz 600 → kırmızı.
//   Ayırt edemediği: iade ile asıl faturanın carisinin farklı olduğu veri (program kurmaz — iade asıl faturanın carisinde yazılır).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { K as KESIM } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-02-15T10:00:00+03:00", fixed: true };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
async function cari(api, name) {
  return (await okOf(`cari ${name}`, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-10-01" }))).id;
}
async function taksitli(api, accountId) {
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  const line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  return { F: f.id, P: f.planId || f.plan?.id, line };
}
async function acikHesap(api, accountId) {
  const f = await okOf("açık hesap fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
  const line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  return { F: f.id, P: "", line };
}
const iade = async (api, originalId, line, date) =>
  (await okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", originalId, issueDate: date, lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
const kilit = (api, day) => okOf(`kilit ${day || "yok"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));

/** Listeli okuma = listesiz okumanın o carilerin kartlarıyla kesişimi (her alt küme); dönüş: listesiz küme. */
function esdeger(app, accounts) {
  const invoices = app.context.invoices;
  const full = invoices.keptPlanIds();
  const plansOf = ids => new Set(app.store.all("SELECT id FROM plans WHERE account_id IN (SELECT value FROM json_each(?))", JSON.stringify(ids)).map(row => row.id));
  const names = Object.keys(accounts);
  const subsets = [...names.map(name => [name]), ...names.flatMap((a, i) => names.slice(i + 1).map(b => [a, b])), names];
  for (const subset of subsets) {
    const ids = subset.map(name => accounts[name]);
    const own = plansOf(ids);
    const want = [...full].filter(id => own.has(id)).sort();
    const got = [...invoices.keptPlanIds(JSON.stringify(ids))].sort();
    assert.deepEqual(got, want, `listeli okuma (${subset.join("+")}) = listesiz ∩ carilerin kartları`);
  }
  return full;
}

describe("2.5.3 P1e — tutulan paylı kartlar: carilerin listesiyle dar okuma = listesiz okumanın kesişimi", () => {
  it("devirsiz: A (kilit altında iade) · B (iade kilitten önce) · C (iade iptal) · D (iadesiz) · E (kartsız fatura, kilit altında iade)", { timeout: 300_000 }, async () => {
    const { server, api, app } = await boot({ now: NOW });
    try {
      const acc = { A: await cari(api, "P1e A"), B: await cari(api, "P1e B"), C: await cari(api, "P1e C"), D: await cari(api, "P1e D"), E: await cari(api, "P1e E") };
      const inv = { A: await taksitli(api, acc.A), B: await taksitli(api, acc.B), C: await taksitli(api, acc.C), D: await taksitli(api, acc.D), E: await acikHesap(api, acc.E) };
      await iade(api, inv.B.F, inv.B.line, "2027-01-05");
      await bekle();
      await kilit(api, "2026-12-31");
      await bekle();
      await iade(api, inv.A.F, inv.A.line, "2027-01-10");
      const cId = await iade(api, inv.C.F, inv.C.line, "2027-01-10");
      await okOf("C iadesi iptal", api.post(`/api/workspace/invoices/${cId}/cancel`, { reason: "P1e eşdeğerlik" }));
      await iade(api, inv.E.F, inv.E.line, "2027-01-10");
      const full = esdeger(app, acc);
      assert.deepEqual([...full].sort(), [inv.A.P], "listesiz küme yalnız A'nın kartı");
      // Uçtan uca: Cari Listesi'nin cari kimlikli çağrısı (kapının ve cari aramasının yolu) kartın KENDİ kalanını listesiz çağrıyla AYNI okur — A: kart 900, kilit altında iade 300 →
      // 600 (B 259; test/p1c-b259-devirli-253 B1 ile aynı ölçü); B: kilit dışı iade 300 → kart 600, tutulan pay yok → 600; D: iadesiz 900.
      const admin = { id: "", role: "admin" };
      const all = new Map(app.context.accounts.list(admin, { status: "all" }).accounts.map(row => [row.id, row.planOwnRemaining]));
      for (const name of ["A", "B", "D"]) {
        const viaIds = app.context.accounts.list(admin, { status: "all", ids: [acc[name]] }).accounts[0]?.planOwnRemaining;
        assert.equal(viaIds, all.get(acc[name]), `${name}: kimlikli çağrı = listesiz çağrı (kartın kendi kalanı)`);
      }
      assert.deepEqual(["A", "B", "D"].map(name => all.get(acc[name])), [600, 600, 900], "kartın kendi kalanı (A 600 · B 600 · D 900)");
    } finally {
      await server.close().catch(() => {});
    }
  });

  it("devirli: arşivdeki faturanın kartı (A, kilit altında iade) · B (iadesiz)", { timeout: 300_000 }, async () => {
    const side = await boot({ now: NOW });
    let dv = null;
    try {
      const acc = { A: await cari(side.api, "P1e Devirli A"), B: await cari(side.api, "P1e Devirli B") };
      const inv = { A: await taksitli(side.api, acc.A), B: await taksitli(side.api, acc.B) };
      const mahsup = await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
      assert.ok(mahsup.status === 200 || (mahsup.status === 409 && mahsup.data?.code === "vat-offset-blocked"), `Aralık KDV mahsubu: ${mahsup.status} ${JSON.stringify(mahsup.data).slice(0, 300)}`);
      dv = await devirliKur(side, { K: KESIM, now: NOW });
      await bekle();
      await kilit(dv.api, KESIM);
      await bekle();
      const list = await okOf("iade arama", dv.api.get(`/api/workspace/invoices/returnable?side=sale&account=${acc.A}`));
      const hit = (list.invoices || []).find(row => row.id === `arsiv:${KESIM.slice(0, 4)}:${inv.A.F}`);
      assert.ok(hit, `arşivdeki fatura iade aramasında: ${JSON.stringify(list).slice(0, 300)}`);
      await iade(dv.api, hit.id, inv.A.line, "2027-01-10");
      const full = esdeger(dv.server.app, acc);
      assert.deepEqual([...full].sort(), [inv.A.P], "devirli listesiz küme yalnız A'nın kartı");
    } finally {
      await side.server.close().catch(() => {});
      if (dv) {
        await dv.server.close().catch(() => {});
        removeTestDir(dv.root);
      }
    }
  });
});
