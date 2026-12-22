// 2.5.3 P1f — hız (ders 47 / 53; S-P1-FREN = A, KULLANICI 21.12.2026 08:58 UTC, AYNEN: "önerini uygula ANCAK düzeltmeleri ana oturumda sen yap, ajana verme"): P1 ailesinin Cari
// Listesi'ne eklediği "kartın kendi kalanı" (B 259 — kilit varken yazılmış iadenin kartta tuttuğu pay) tutulan payı olan HER kart için iki ağır SQL okuyordu: kartın faturası (fatura
// tablosunda kart sütununun dizini yok; iade tarafı da yanlış dizinle — her kartta bütün etkin iadeler dolaşılıyordu) ve kuralına giren iadeler (istatistiksiz planlayıcı durum / tür
// dizinine kayıyordu). Temiz 100 bin verisinde (636 tutulan paylı kart) Cari Listesi ve WhatsApp alıcı listesi 3,5 sn → 17–20 sn, olay döngüsü bütün süre kilitli (2.5.2 ve P1 öncesi
// taban 3,4–3,8 sn). Düzeltme: kartların faturaları TEK sorguda (liste yolu), iade okumaları asıl fatura dizininden. Bu test davranışı ve okuma biçimini sabitler:
//   (1) Cari Listesi okunurken kart başına fatura okuması YOK (tek toplu okuma); kartın faturası İADE TARAFINDAN okunur (etkin iadeler durum / tür dizininden, asıl fatura birincil
//       anahtarla — tek kart okumasında da); iadeyi asıl faturasından okuyan sorgu asıl fatura dizinini kullanır (EXPLAIN QUERY PLAN — planlayıcı istatistiksiz; plan veri boyutundan
//       bağımsız, küçük veride de aynı);
//   (2) toplu okuma = tek kart okuması: her kart için tutulan pay nesnesi ve kartın kendi kalanı iki yolda AYNI (devirsiz ve devirli — arşivdeki faturanın kartı);
//   (3) uçtan uca: Cari Listesi'nin "kartın kendi kalanı" senaryodan elle — A 600, B 600, D 900, F 300.
// KÂHİN (ders 5 — programın çıktısı değil): beklenen sayılar senaryodan elle: her fatura 900 = 3 × 300 (vadeler 01.02 / 01.03 / 01.04.2027), her iade 1 satır = 300 TL.
//   A: kilit (31.12.2026) altında 10.01 iade 300 → kart 900, tutulan pay 300 → kendi kalanı 600.  B: iade kilitten ÖNCE (05.01) → kart 300 küçülür → 600; tutulan pay yok.
//   C: kilit altında iade, sonra İPTAL → tutulan pay yok (kart 900; listede kendi kalanı 900 — denetlenmez, yalnız toplu okumada fatura yok).  D: iadesiz 900.
//   E: kartsız (açık hesap) fatura, kilit altında iade → kart yok.  F: kilit altında İKİ iade (300 + 300) → tutulan pay 600 → kendi kalanı 300.
// DERS 59 — hangi yanlış kod bu dosyayı geçerdi? (her biri en az bir denetimde kırmızı):
//   kart başına fatura okuyan kod (P1 – P1f, düzeltme öncesi): (1) "kart başına fatura okuması" 2 ≠ 0;
//   kartın faturasını fatura tarafından okuyan kod (bütün etkin faturalar dolaşılır): (1) toplu ya da tek kart okumasının planı 'iade tarafından' değil;
//   kuralına giren iadeleri durum / tür dizininden okuyan kod: (1) planda asıl fatura dizini yok;
//   toplu okumada kilit işaretini okumayan kod: B'nin kartı faturayla döner ≠ null; iptal edilmiş iadeyi sayan kod: C'nin kartı ≠ null; kartsız faturayı alan kod: '' anahtarı;
//   toplu okumada faturası bulunmayan kartı arşiv yoluna göndermeyip null tutulan pay veren kod: devirli A'nın kendi kalanı 900 ≠ tek kart okuması 600;
//   iki iadeden yalnız birini sayan kod: F 600 ≠ 300.
//   Ayırt edemediği: aynı karta bağlı iki etkin fatura (program kurmaz — kart faturanın kendi kartıdır); seçim iki yolda da tür ve yazım sırasıyla, açıkça yazıldı.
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
const admin = { id: "", role: "admin" };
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

/** Cari Listesi okunurken çalışan SQL cümleleri (metin + parametreler). */
function izle(app, fn) {
  const store = app.store;
  const seen = [];
  const orig = { get: store.get, all: store.all };
  for (const name of ["get", "all"]) {
    store[name] = function izlenen(sql, ...params) {
      seen.push({ sql: String(sql).replace(/\s+/g, " "), params });
      return orig[name].call(this, sql, ...params);
    };
  }
  try {
    return { result: fn(), seen };
  } finally {
    store.get = orig.get;
    store.all = orig.all;
  }
}
/** (1) Okuma biçimi: kart başına fatura okuması yok (tek toplu okuma, iade tarafından); iadeyi asıl faturasından okuyan sorgu asıl fatura dizininden; tek kart okuması da iade tarafından. */
const planOf = (app, row) => app.store.all(`EXPLAIN QUERY PLAN ${row.sql}`, ...row.params).map(step => step.detail).join(" | ");
const iadeTarafi = plan => /SEARCH r USING INDEX idx_invoices_status \(status=\? AND kind=\?\)/.test(plan) && /SEARCH i USING (?:INDEX sqlite_autoindex_invoices_1 \(id=\?\)|PRIMARY KEY)/.test(plan) && !/SEARCH i USING INDEX idx_invoices_status/.test(plan);
function okumaBicimi(app, label, someCard) {
  const { seen } = izle(app, () => app.context.accounts.list(admin, { status: "all" }));
  const perCard = seen.filter(row => /\binvoices i\b/.test(row.sql) && /\bi\.plan_id = \?/.test(row.sql));
  assert.equal(perCard.length, 0, `${label}: Cari Listesi'nde kart başına fatura okuması ${perCard.length} kez (ders 47 — tek toplu okuma olmalı): ${perCard[0]?.sql.slice(0, 200) || ""}`);
  const bulk = seen.filter(row => /CROSS JOIN invoices i ON i\.id = r\.original_id/.test(row.sql) && /\bi\.plan_id IN \(/.test(row.sql));
  assert.equal(bulk.length, 1, `${label}: tutulan paylı kartların faturaları TEK toplu okumayla okunmalı (${bulk.length} kez)`);
  const bulkPlan = planOf(app, bulk[0]);
  assert.ok(iadeTarafi(bulkPlan), `${label}: toplu okuma iade tarafından (etkin iadeler durum / tür dizininden, asıl fatura birincil anahtarla) olmalı — plan: ${bulkPlan}`);
  const returnReads = seen.filter(row => /FROM invoices WHERE/.test(row.sql) && /sale_return/.test(row.sql) && /\boriginal_id = \?/.test(row.sql));
  assert.ok(returnReads.length >= 2, `${label}: tutulan paylı kartların iade okumaları izlenmedi (${returnReads.length}) — test boşa geçmesin`);
  for (const row of new Map(returnReads.map(item => [item.sql, item])).values()) {
    const plan = planOf(app, row);
    assert.match(plan, /idx_invoices_original/, `${label}: iade asıl fatura dizininden okunmuyor — plan: ${plan} — sorgu: ${row.sql.slice(0, 200)}`);
  }
  const single = izle(app, () => app.context.invoices.ownCardHeld(someCard)).seen.filter(row => /\binvoices i\b/.test(row.sql) && /\bi\.plan_id = \?/.test(row.sql));
  assert.equal(single.length, 1, `${label}: tek kart okuması bir sorgu (${single.length})`);
  const singlePlan = planOf(app, single[0]);
  assert.ok(iadeTarafi(singlePlan), `${label}: tek kart okuması da iade tarafından olmalı (fatura tarafından okuma her çağrıda bütün etkin faturaları dolaşır) — plan: ${singlePlan}`);
}
/** (2) Toplu okuma = tek kart okuması (bütün kartlar + olmayan + boş kimlik). Dönüş: toplu okumanın kart → fatura eşlemesi. */
function esdeger(app, label) {
  const invoices = app.context.invoices;
  const plans = app.context.plans;
  const ids = [...app.store.all("SELECT id FROM plans").map(row => row.id), "plan-yok-boyle-bir-kart", ""];
  const map = invoices.heldInvoicesOf(ids);
  for (const id of ids) {
    const pre = { invoiceId: map.get(id) ?? null };
    assert.deepEqual(invoices.ownCardHeld(id, pre), invoices.ownCardHeld(id), `${label}: ${id || "(boş)"} — tutulan pay: toplu okuma = tek kart okuması`);
    assert.deepEqual(plans.heldOwnRemaining(id, pre), plans.heldOwnRemaining(id), `${label}: ${id || "(boş)"} — kartın kendi kalanı: toplu okuma = tek kart okuması`);
  }
  return map;
}

describe("2.5.3 P1f — tutulan paylı kartlar Cari Listesi'nde TEK okumayla (hız; ders 47): okuma biçimi + toplu = tek kart okuması", () => {
  it("devirsiz: A (kilit altında iade) · B (iade kilitten önce) · C (iade iptal) · D (iadesiz) · E (kartsız fatura) · F (kilit altında iki iade)", { timeout: 300_000 }, async () => {
    const { server, api, app } = await boot({ now: NOW });
    try {
      const acc = {};
      for (const name of ["A", "B", "C", "D", "E", "F"]) acc[name] = await cari(api, `P1f Hız ${name}`);
      const inv = { A: await taksitli(api, acc.A), B: await taksitli(api, acc.B), C: await taksitli(api, acc.C), D: await taksitli(api, acc.D), E: await acikHesap(api, acc.E), F: await taksitli(api, acc.F) };
      await iade(api, inv.B.F, inv.B.line, "2027-01-05");
      await bekle();
      await kilit(api, "2026-12-31");
      await bekle();
      await iade(api, inv.A.F, inv.A.line, "2027-01-10");
      const cId = await iade(api, inv.C.F, inv.C.line, "2027-01-10");
      await okOf("C iadesi iptal", api.post(`/api/workspace/invoices/${cId}/cancel`, { reason: "P1f hız eşdeğerlik" }));
      await iade(api, inv.E.F, inv.E.line, "2027-01-10");
      await iade(api, inv.F.F, inv.F.line, "2027-01-10");
      await iade(api, inv.F.F, inv.F.line, "2027-01-11");
      okumaBicimi(app, "devirsiz", inv.A.P);
      const map = esdeger(app, "devirsiz");
      assert.deepEqual(
        { A: map.get(inv.A.P), B: map.get(inv.B.P), C: map.get(inv.C.P), D: map.get(inv.D.P), F: map.get(inv.F.P), bos: map.get("") ?? null },
        { A: inv.A.F, B: null, C: null, D: null, F: inv.F.F, bos: null },
        "toplu okuma: yalnız kilit altında iadesi DURAN faturaların kartları (A, F) faturayla; B (kilitten önce), C (iptal), D (iadesiz), kartsız fatura YOK",
      );
      const res = await okOf("Cari Listesi", api.get("/api/workspace/accounts?status=all"));
      const rows = new Map((res.accounts || res.data?.accounts || []).map(row => [row.id, row.planOwnRemaining]));
      assert.deepEqual(["A", "B", "D", "F"].map(name => rows.get(acc[name])), [600, 600, 900, 300], "kartın kendi kalanı (A 600 · B 600 · D 900 · F 300)");
    } finally {
      await server.close().catch(() => {});
    }
  });

  it("devirli: arşivdeki faturanın kartı (A, kilit altında iade) · B (iadesiz) — toplu okumada faturası canlı dosyada olmayan kart arşiv yolundan", { timeout: 300_000 }, async () => {
    const side = await boot({ now: NOW });
    let dv = null;
    try {
      const acc = { A: await cari(side.api, "P1f Hız Devirli A"), B: await cari(side.api, "P1f Hız Devirli B") };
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
      const app = dv.server.app;
      const kept = [...app.context.invoices.keptPlanIds()];
      assert.deepEqual(kept, [inv.A.P], "devirli: tutulan paylı kart yalnız A'nınki (arşivdeki fatura)");
      const map = esdeger(app, "devirli");
      assert.equal(map.get(inv.A.P), null, "devirli A: faturası canlı dosyada yok → toplu okumada fatura null (tek kart okumasındaki gibi arşiv yolu)");
      const single = app.context.plans.heldOwnRemaining(inv.A.P);
      assert.equal(single, 600, "devirli A: tek kart okuması kendi kalanı 600 (kart 900 − kilit altında iade 300)");
      const viaList = app.context.accounts.list(admin, { status: "all" }).accounts.find(row => row.id === acc.A)?.planOwnRemaining;
      assert.equal(viaList, 600, "devirli A: Cari Listesi'nin kendi kalanı = tek kart okuması (600)");
    } finally {
      await side.server.close().catch(() => {});
      if (dv) {
        await dv.server.close().catch(() => {});
        removeTestDir(dv.root);
      }
    }
  });
});
