// 2.5.7 P5 — A14: KDV payıyla değersiz yazılmış faturaya yıl sonu devrinden sonra iade (ms-255 ORTA 3; ret 2.5.7 P1 G8 ile gelir). Devredilmiş dosya devredilmemiş ikizle aynı sonucu verir,
// faturanın KDV'si iki kez inmez. Sayılar elle: fatura 1.000 + 200; 480 iade (KDV 80), kalan 720 değersiz (pay 120) → KDV'nin 200'ü bitti, 600'lük iade 100 daha indirirdi.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { KDV_SATIRI, degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const RED = [409, "doubtful-writeoff-balance"];

describe("2.5.7 A14 — değersiz yazılmış faturaya ertesi yıl iade", { concurrency: false }, () => {
  let D;
  const sonuc = {};
  after(async () => { await D?.close(); if (D) removeTestDir(D.yer.root); });
  before(async () => {
    D = await dosyaAc("2026-04-01");
    D.tik();
    const company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
    const dosyalar = { devirli: company, ikiz: "sirket-001" };
    const p = {};
    const k = {};
    const her = async f => { for (const ad of Object.keys(dosyalar)) await f(ad, p[ad]); };
    const iade = (ad, kim, tutar, gun, arsiv = "") => p[ad].dene("invoices", { kind: "sale_return", accountId: k[ad][kim].C, originalId: arsiv && ad === "devirli" ? `arsiv:${arsiv}:${k[ad][kim].f}` : k[ad][kim].f, issueDate: gun, lines: [{ originLineId: k[ad][kim].line, name: "Hizmet", qty: tutar / 120, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
    for (const [ad, id] of Object.entries(dosyalar)) {
      p[ad] = degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, id) }));
      p[ad].satirlar = (sql, ...args) => { const db = new DatabaseSync(liveOf({ server: { app: D.srv.app }, api: D.api }, id), { readOnly: true }); try { return db.prepare(sql).all(...args); } finally { db.close(); } };
      k[ad] = {};
      sonuc[ad] = {};
    }
    // Ayırt edici veri: Tamamı → KDV'nin 200'ü bitmiş · Yarısı → iadeden sonra bakiye 0, KDV 100 + 100 = 200 (kabul) · İki Devir → iki yıl sonra.
    const kimler = { Tamamı: [720, 720], Yarısı: [1200, 600], "İki Devir": [1200, 1200] };
    await her(async ad => {
      for (const kim of Object.keys(kimler)) {
        const C = await p[ad].cari(kim);
        const f = await p[ad].fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10 });
        k[ad][kim] = { C, f, line: (await p[ad].oku(`invoices/${f}`)).lines[0].id };
      }
      assert.equal((await iade(ad, "Tamamı", 480, "2026-04-01")).status, 200);
    });
    D.gun("2026-09-01");
    await her(async (ad, q) => {
      for (const [kim, [supheli, yazilan]] of Object.entries(kimler)) await q.degersiz(k[ad][kim].C, await q.supheliAl(k[ad][kim].C, supheli, "2026-09-01"), yazilan, "2026-09-01", { vatShare: true });
      sonuc[ad].pay2026 = q.satirlar("SELECT vat_minor AS pay FROM account_entries WHERE source = 'doubtful' ORDER BY rowid").map(row => row.pay);
    });
    D.gun("2027-01-02");
    await her(async (ad, q) => { for (const ay of ["2026-04", "2026-09"]) await q.mahsup(ay); });
    const devret = async cutoff => {
      const preview = await previewOf(D.api, { company, cutoff });
      const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
      assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
      const job = await waitJob(D.api, started.data.id);
      assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || job).slice(0, 600));
    };
    D.gun("2027-01-05");
    await devret("2026-12-31");
    D.gun("2027-02-12");
    await her(async (ad, q) => {
      for (const kim of ["Tamamı", "Yarısı"]) {
        const r = await iade(ad, kim, 600, "2027-02-12", "2026");
        sonuc[ad][kim] = [r.status, r.code, (await q.oku(`accounts/${k[ad][kim].C}`)).totals.balance];
      }
      sonuc[ad].subat = (await q.kdv("2027-02-01", "2027-02-28")).satirlar;
      await q.mutabakat(ad);
    });
    D.gun("2028-01-05");
    await her(async (ad, q) => { await q.mahsup("2027-02"); });
    await devret("2027-12-31");
    D.gun("2028-02-12");
    await her(async (ad, q) => {
      const r = await iade(ad, "İki Devir", 600, "2028-02-12", "2026");
      sonuc[ad].ikinci = [r.status, r.code, (await q.oku(`accounts/${k[ad]["İki Devir"].C}`)).totals.balance];
      sonuc[ad].subat28 = (await q.kdv("2028-02-01", "2028-02-28")).satirlar;
      await q.mutabakat(`${ad} 2028`);
    });
  }, { timeout: 60_000 });

  it("KDV'si bitmiş faturaya iade ikisinde de reddedilir, bakiye 0 kalır", () => {
    for (const [ad, r] of Object.entries(sonuc)) assert.deepEqual([r.pay2026, r.Tamamı], [[12000, 10000, 20000], [...RED, 0]], ad);
  });
  it("yarısı değersiz yazılmış faturanın öbür yarısı iade edilir; Şubat 2027'de yalnız o iadenin KDV'si 100", () => {
    for (const [ad, r] of Object.entries(sonuc)) {
      assert.deepEqual(r.Yarısı.filter(value => value !== undefined), [200, 0], ad);
      assert.deepEqual(r.subat, ["Şubat 2027 · Satıştan İade · 100"], `${ad}: KDV iki kez inen kod 200`);
      assert.ok(!r.subat.some(row => row.includes(KDV_SATIRI)), ad);
    }
  });
  it("iki devirden sonra da reddedilir; Şubat 2028'de KDV indirimi yok", () => {
    for (const [ad, r] of Object.entries(sonuc)) assert.deepEqual([r.ikinci, r.subat28], [[...RED, 0], []], ad);
  });
});
