// 2.5.8 iş 6 (S-258-27 = A, kullanıcı: "Başka borcu olsa da dursun ve yolu yazsın: Değersiz satırını silin, iadeyi girin, kalan 600 için yeniden yazın. Fatura iptali ve tutarın düşürülmesi de aynı").
// Kurulum her hücrede: 1.200'lük fatura (KDV 200) + vadesi sonra gelen 5.000 borç. Sayılar elle: bakiye 6.200 − değersiz − iade − tahsilat.
//
// NASIL BOZULUR: tutarın tamamı / bir kısmı değersiz · kutusuz satır · ödenmiş kısmı olan fatura · değersizden sonra bağsız tahsilat · iadeyi Düzenle ile büyütme / küçültme · iptal, silme · Düzenle ile tutar
//   düşürme, cari değiştirme · taksitli satış · silinmiş iadenin geri yüklenmesi · iki değersiz satırı · iki kişi aynı anda iade · devir, ikinci devir · öbür faturaya iade ve yalnız şüpheli alacak (durmamalı).
// DERS 59 (hangi yanlış kod geçerdi?): yalnız carinin bakiyesine bakan (2.5.7) → bütün ret hücreleri · yalnız faturanın tutarına bakan → "Ödenmiş" ve "Sonra Ödenen" · yalnız açık kalana bakan → "Kapanmış" ·
//   her iadeyi durduran → "Yarısı", "Yarısı Tam", "Öbür Fatura", "Şüpheli" · KDV dökümünü okuyup borç dökümünü okumayan → "Kutusuz" · iptal edilmiş / taşınmış faturayı eski tutarıyla sayan → "İptal", "Cari".
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, it } from "node:test";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const RET = [409, "doubtful-writeoff-invoice"];
const KABUL = [200, undefined];
const TAKSITLI = { rest: "installments", installments: { count: 3, firstDue: "2026-05-01", everyMonths: 1 } };
const acik = { cash: [], cheques: [], endorse: [], rest: "open" };

/** 1.200 + 5.000. */
const kur = async (D, ad, { taksitli = false, baska = 5000 } = {}) => {
  const C = await D.cari(ad);
  const f = await D.fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10, ...(taksitli ? { payment: TAKSITLI } : {}) });
  await D.kayit(C, "debt", baska, "2026-04-01", { dueDate: "2027-12-01" });
  return { C, f, line: (await D.oku(`invoices/${f}`)).lines[0].id };
};
const iadeGovde = (o, tutar, gun, asil = o.f) => ({ kind: "sale_return", accountId: o.C, originalId: asil, issueDate: gun, lines: [{ originLineId: o.line, name: "Hizmet", qty: tutar / 120, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: acik, force: true, cashForce: true });
const bakiye = async (D, o) => (await D.oku(`accounts/${o.C}`)).totals.balance;

describe("2.5.8 iş 6 — değersiz yazılmış tutarın altına inen iade, iptal, tutar düşürme", { concurrency: false }, () => {
  let D;
  beforeEach(async () => { D = degersiz(await dosyaAc("2026-04-01")); D.tik(); });
  afterEach(async () => { await D.close(); removeTestDir(D.yer.root); });
  const iade = (o, tutar) => D.dene("invoices", iadeGovde(o, tutar, "2026-10-05"));
  const duzenle = (o, degisen) => { const b = D.bodies.get(o.f); return D.dene(`invoices/${o.f}/edit`, { ...b, ...degisen }); };
  const fiyat = (o, unitPrice) => duzenle(o, { lines: [{ ...D.bodies.get(o.f).lines[0], unitPrice }] });
  const yaz = (o, tutar, kutu = true) => D.degersiz(o.C, o.did, tutar, "2026-09-01", kutu ? { vatShare: true } : {});
  // Silinenler'den geri yükleme (S-258-31 = A): iade yeniden girilmiş gibidir, aynı koruma.
  const silinmisIade = async o => { o.i = (await D.ok("iade", D.api.post(D.w("invoices"), iadeGovde(o, 600, "2026-06-01")))).id; assert.equal((await D.sil(o.i)).status, 200); };
  const geriYukle = async ref => {
    const { id } = (await D.ok("Silinenler", D.api.get("/api/admin/trash"))).find(item => item.kind === "invoice" && item.ref === ref);
    const { status, data } = await D.api.post("/api/admin/trash/restore", { id });
    return { status, code: data.code, error: data.error };
  };

  // ad: [değersiz yazılan, işlem, beklenen, işlemden sonra bakiye, { kutu, once (değersizden önce), sonra (değersizden sonra, işlemden önce) }]
  const hucreler = {
    Tamamı: [1200, o => iade(o, 600), RET, 5000],
    "Tamamı Tam": [1200, o => iade(o, 1200), RET, 5000],
    Kutusuz: [1200, o => iade(o, 600), RET, 5000, { kutu: false }],
    "Çoğu": [960, o => iade(o, 600), RET, 5240],
    Yarısı: [600, o => iade(o, 300), KABUL, 5300],
    "Yarısı Tam": [600, o => iade(o, 600), KABUL, 5000],
    "Yarısı Fazla": [600, o => iade(o, 1200), RET, 5600],
    "İki Satır": [600, o => iade(o, 600), RET, 5300, { sonra: o => yaz(o, 300, false) }],
    Ödenmiş: [600, o => iade(o, 600), RET, 5000, { once: o => D.kayit(o.C, "in", 600, "2026-06-01", { invoiceId: o.f }) }],
    "Sonra Ödenen": [600, o => iade(o, 600), RET, 5000, { sonra: o => D.kayit(o.C, "in", 600, "2026-09-02") }],
    Kapanmış: [1200, o => iade(o, 600), RET, 3800, { sonra: o => D.kayit(o.C, "in", 1200, "2026-09-02") }],
    İptal: [1200, o => D.iptalDene(o.f), RET, 5000],
    Silme: [1200, o => D.sil(o.f), RET, 5000],
    Düzenle: [1200, o => fiyat(o, 50), RET, 5000],
    "Düzenle Az": [600, o => fiyat(o, 90), KABUL, 5480],
    "Düzenle Artış": [1200, o => fiyat(o, 110), KABUL, 5120],
    Cari: [1200, async o => duzenle(o, { accountId: await D.cari("Başka Cari") }), RET, 5000],
    Taksitli: [1200, o => iade(o, 600), RET, 5000, { taksitli: true }],
    "Öbür Fatura": [1200, o => D.dene("invoices", { ...iadeGovde(o, 600, "2026-10-05", o.f2), lines: [{ ...iadeGovde(o, 600, "2026-10-05").lines[0], originLineId: o.line2 }] }), KABUL, 5600, { once: async o => { o.f2 = await D.fatura(o.C, "2026-06-01", { net: 1000, kdv: 20, qty: 10, vade: "2027-06-01" }); o.line2 = (await D.oku(`invoices/${o.f2}`)).lines[0].id; } }],
    Şüpheli: [0, o => iade(o, 600), KABUL, 5600],
    "Silinmiş İade": [1200, o => geriYukle(o.i), RET, 5000, { once: silinmisIade }],
    "Silinmiş İade Yarısı": [600, o => geriYukle(o.i), KABUL, 5000, { once: silinmisIade }],
  };
  it("carinin başka borcu varken de durur; değersiz yazılmamış kısmın iadesi serbesttir", { timeout: 120_000 }, async () => {
    const o = {};
    for (const [ad, [, , , , { taksitli } = {}]] of Object.entries(hucreler)) o[ad] = await kur(D, ad, { taksitli });
    D.gun("2026-06-01");
    for (const [ad, [, , , , { once } = {}]] of Object.entries(hucreler)) await once?.(o[ad]);
    D.gun("2026-09-01");
    for (const [ad, [yazilan, , , , { kutu = true, once } = {}]] of Object.entries(hucreler)) {
      o[ad].did = await D.supheliAl(o[ad].C, ad === "Ödenmiş" && once ? 600 : 1200, "2026-09-01");
      if (yazilan) await yaz(o[ad], yazilan, kutu);
    }
    D.gun("2026-09-02");
    for (const [ad, [, , , , { sonra } = {}]] of Object.entries(hucreler)) await sonra?.(o[ad]);
    D.gun("2026-10-05");
    for (const [ad, [, islem, beklenen, son]] of Object.entries(hucreler)) {
      const say = () => D.satirlar("SELECT (SELECT COUNT(*) FROM invoices) AS f, (SELECT COUNT(*) FROM account_entries) AS n");
      const once = say();
      const r = await islem(o[ad]);
      assert.deepEqual([r.status, r.code, await bakiye(D, o[ad])], [...beklenen, son], `${ad}: ${r.error}`);
      if (beklenen === RET && ad !== "Cari") assert.deepEqual(say(), once, `${ad}: hiçbir şey yazılmadı`);
    }
    await D.mutabakat("işlemlerden sonra");
  });

  it("ileti nedeni ve üç adımı yazar; o yol sonucu 'önce iade' ile aynı yapar", async () => {
    const [o, ikiz] = [await kur(D, "Yol"), await kur(D, "İkiz")];
    D.gun("2026-09-01");
    for (const x of [o, ikiz]) x.did = await D.supheliAl(x.C, 1200, "2026-09-01");
    assert.equal((await D.dene("invoices", iadeGovde(ikiz, 600, "2026-09-01"))).status, 200);
    const row = { amount: "600", date: "2026-10-05", vatShare: true };
    await yaz(o, 1200);
    D.gun("2026-10-05");
    await D.yaz("ikiz değersiz", `accounts/${ikiz.C}/doubtful/${ikiz.did}/write-off`, row);
    const r = await iade(o, 600);
    assert.equal(r.error, "İade faturası kaydedilemez: bu faturanın 1.200,00 TL tutarı 01.09.2026 tarihinde değersiz alacak yazılmış; işlemden sonra faturadan 600,00 TL kalırdı. " +
      "Faturanın kalanı, değersiz yazılmış tutarın altına inemez; inseydi fark carinin başka borcundan düşerdi. Ne yapmalı: önce Değersiz Alacak satırını silin (cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi), " +
      "sonra iadeyi kaydedin, kalan 600,00 TL için Değersiz Alacak'ı yeniden yazın. Hiçbir şey kaydedilmedi.");
    await D.sil2(o.C, o.did, D.satir(o.did));
    assert.equal((await iade(o, 600)).status, 200);
    const form = await D.form(o.C, o.did, "2026-10-05", "600");
    assert.deepEqual([form.vatShareMinor, form.limitMinor >= 60_000], [10_000, true]);
    await D.yaz("yeniden", `accounts/${o.C}/doubtful/${o.did}/write-off`, row);
    const hal = async x => [await bakiye(D, x), D.paylar(x.did), await D.acik(x.f), (await D.oku(`accounts/${x.C}`)).totals.overdueDebt];
    assert.deepEqual([await hal(o), await hal(ikiz)], [[5000, [10_000], [0], 0], [5000, [10_000], [0], 0]]);
    await D.mutabakat("yol");
  });

  it("iadeyi Düzenle: büyütme durur, küçültme kabul; iki kişi aynı anda iade ederse yalnız biri girer", async () => {
    const [o, iki] = [await kur(D, "Düzenlenen İade"), await kur(D, "İki Kişi")];
    D.gun("2026-09-01");
    for (const x of [o, iki]) { x.did = await D.supheliAl(x.C, 1200, "2026-09-01"); await yaz(x, 600); }
    D.gun("2026-10-05");
    const ilk = await iade(o, 480);
    const duzelt = tutar => D.dene(`invoices/${ilk.data.id}/edit`, iadeGovde(o, tutar, "2026-10-05"));
    const sonuc = [];
    for (const tutar of [720, 600, 240]) { const r = await duzelt(tutar); sonuc.push(r.status, r.code, await bakiye(D, o)); }
    assert.deepEqual(sonuc, [...RET, 5120, ...KABUL, 5000, ...KABUL, 5360]);
    const yanit = await Promise.all([iade(iki, 600), iade(iki, 600)]);
    assert.deepEqual([yanit.map(r => r.status).sort(), await bakiye(D, iki)], [[200, 409], 5000]);
    await D.mutabakat("düzenle");
  });
});

describe("2.5.8 iş 6 — devredilmiş dosya", { concurrency: false }, () => {
  it("geçen yılın satırında da durur, yolu Devri Yenile'dir; son devirden eski yılın satırı silinemeyeceği için iade eskisi gibi alınır", { timeout: 120_000 }, async () => {
    const D = await dosyaAc("2026-04-01");
    try {
      D.tik();
      const company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
      const dosyalar = { devirli: company, ikiz: "sirket-001" };
      const [p, k] = [{}, {}];
      const her = async f => { for (const ad of Object.keys(dosyalar)) await f(ad, p[ad]); };
      const devret = async cutoff => {
        const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: (await previewOf(D.api, { company, cutoff })).id });
        assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
        const job = await waitJob(D.api, started.data.id);
        assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || job).slice(0, 600));
      };
      for (const [ad, id] of Object.entries(dosyalar)) {
        p[ad] = degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, id) }));
        p[ad].satirlar = (sql, ...args) => { const db = new DatabaseSync(liveOf({ server: { app: D.srv.app }, api: D.api }, id), { readOnly: true }); try { return db.prepare(sql).all(...args); } finally { db.close(); } };
        k[ad] = { Kutulu: await kur(p[ad], "Kutulu"), Kutusuz: await kur(p[ad], "Kutusuz"), Yarısı: await kur(p[ad], "Yarısı") };
      }
      D.gun("2026-09-01");
      await her(async (ad, q) => { for (const [kim, x] of Object.entries(k[ad])) await q.degersiz(x.C, await q.supheliAl(x.C, 1200, "2026-09-01"), kim === "Yarısı" ? 600 : 1200, "2026-09-01", kim === "Kutusuz" ? {} : { vatShare: true }); });
      D.gun("2027-01-02");
      await her(async (ad, q) => { for (const ay of ["2026-04", "2026-09"]) await q.mahsup(ay); });
      D.gun("2027-01-05");
      await devret("2026-12-31");
      const dene = async (gun, tutar) => {
        D.gun(gun);
        const sonuc = {};
        await her(async (ad, q) => {
          sonuc[ad] = [];
          for (const x of Object.values(k[ad])) { const r = await q.dene("invoices", iadeGovde(x, tutar, gun, ad === "devirli" ? `arsiv:2026:${x.f}` : x.f)); sonuc[ad].push([r.status, r.code, await bakiye(q, x)]); sonuc.ileti ||= ad === "devirli" ? r.error : ""; }
          await q.mutabakat(`${ad} ${gun}`);
        });
        return sonuc;
      };
      const ilk = await dene("2027-02-12", 600);
      for (const ad of ["devirli", "ikiz"]) assert.deepEqual(ilk[ad], [[...RET, 5000], [...RET, 5000], [...KABUL, 5000]], ad);
      assert.match(ilk.ileti, /Ne yapmalı: yönetici Yönetim › Yıl Sonu Devri'nde Devri Yenile ile 2026 yılını açıp Değersiz Alacak satırını .*ve yenilemeyi bitirsin, sonra iadeyi kaydedin, kalan 600,00 TL için Değersiz Alacak'ı yeniden yazın\. Hiçbir şey kaydedilmedi\.$/);
      D.gun("2028-01-05");
      await her(async (ad, q) => { await q.mahsup("2027-02"); });
      await devret("2027-12-31");
      const ikinci = await dene("2028-02-12", 120);
      assert.deepEqual([ikinci.devirli[0], ikinci.ikiz[0]], [[...KABUL, 4880], [...RET, 5000]], "2026'nın satırı artık silinemez: çıkmaz yerine eskisi gibi kabul");
    } finally {
      await D.close();
      removeTestDir(D.yer.root);
    }
  });
});
