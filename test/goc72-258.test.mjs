// 2.5.8 göç 72 — Değersiz Alacak satırının düştüğü borçlar (account_entries.debt_detail) ve şüpheli kaydın kendi borcu (doubtful_receivables.held_debts): yalnız iki sütun, hiçbir satır doldurulmaz. Dosyalar 2.5.7'nin GERÇEK koduyla üretilir: devredilmemiş şirket,
// devredilmiş şirket (arşivi 70'te kalır) ve 2.5.7'nin yedeği. Sayılar göçten sonra 2.5.7'nin okuduğuyla aynıdır.
// DERS 59: eski satıra tahminle döküm yazan göç → "boş" denetimi ve A / B kalanları (A 700 yerine 6.000) · arşivi göç ettiren → arşivin sürümü · sütunu okurken arşivi sormayan → devredilmiş şirketin payı ·
// kendi borcunu yalnız 2.5.8'de alınmış kayıtta bilen → Önce ve Sonra (1.200 yerine 100) · çıkarırken saklamayan → Sonra Ödenen (500 yerine 0) · pay susunca dökümü de bırakan → Yarım (700 yerine 100).
import assert from "node:assert/strict";
import { copyFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";
import { createStore } from "../server/lib/db.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { MIGRATIONS, runMigrations } from "../server/lib/migrations.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc, islemler, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD, removeTestDir } from "./helpers.mjs";

const SUTUN = ["debt_detail", "held_debts"].map(name => ({ name, type: "TEXT", notnull: 1, dflt: "''" }));
const sutun = db => [["account_entries", "debt_detail"], ["doubtful_receivables", "held_debts"]].flatMap(([tablo, ad]) => db.prepare("SELECT name, type, \"notnull\", dflt_value AS dflt FROM pragma_table_info(?) WHERE name = ?").all(tablo, ad).map(row => ({ ...row })));
const surumu = db => db.prepare("PRAGMA user_version").get().user_version;
const dosyada = (file, is) => { const db = new DatabaseSync(file, { readOnly: true }); try { return is(db); } finally { db.close(); } };
const sema = db => db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all().map(row => JSON.stringify(row));

describe("2.5.8 göç 72 — yeni dosya", () => {
  it("iki sütun; ikinci koşu sorunsuz; 70 → 71 → 72 ile doğrudan 72 aynı düzen", () => {
    const db = new DatabaseSync(":memory:");
    const store = createStore(db);
    runMigrations(store);
    assert.deepEqual(sutun(db), SUTUN);
    assert.equal(MIGRATIONS.filter(item => item.version === 72).length, 1);
    const once = sema(db);
    MIGRATIONS.find(item => item.version === 72).up(store);
    assert.deepEqual(sema(db), once);
    db.exec("PRAGMA user_version = 70");
    runMigrations(store);
    assert.deepEqual([surumu(db) >= 72, sema(db)], [true, once]);
  });
});

describe("2.5.8 göç 72 — 2.5.7'nin gerçek dosyası", { skip: tagsAvailable(["v2.5.7"]) ? false : "v2.5.7 etiketi yok" }, () => {
  const acilan = [];
  const yer = klasor();
  after(async () => { for (const D of acilan) await D.close().catch(() => {}); removeTestDir(yer.root); });
  const ac = async (gun, ek = {}) => { const D = await dosyaAc(gun, { yer, ...ek }); acilan.push(D); D.tik(); return D; };
  it("satırlar boş kalır, hiçbir sayı oynamaz; devredilmiş şirketin arşivi okunur; eski yedek geri yüklenince de aynı", { timeout: 240_000 }, async () => {
    const E = await ac("2026-11-10", { surum: "v2.5.7" });
    const devirli = (await E.ok("şirket", E.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
    const sirketler = { tek: "sirket-001", devirli };
    const k = { tek: {}, devirli: {} };
    const ac2 = D => Object.fromEntries(Object.entries(sirketler).map(([ad, id]) => [ad, degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, id) }))]));
    const dosya = (D, ad) => liveOf({ server: { app: D.srv.app }, api: D.api }, sirketler[ad]);
    let p = ac2(E);
    for (const ad of Object.keys(sirketler)) {
      const q = p[ad];
      E.gun("2026-11-10");
      const C = await q.cari("Ayşe");
      const a = await q.fatura(C, "2026-11-10", { net: 5000, kdv: 20, vade: "2026-11-15" });
      const b = await q.fatura(C, "2026-11-10", { net: 5000, kdv: 10, vade: "2026-11-20" });
      E.gun("2026-12-01");
      const d = [await q.supheliAl(C, 6000, "2026-12-01"), await q.supheliAl(C, 5500, "2026-12-01")];
      E.gun("2026-12-10");
      await q.degersiz(C, d[1], 3000, "2026-12-10", { vatShare: true });
      await q.degersiz(C, d[1], 2300, "2026-12-10");
      await q.yaz("çıkar", `accounts/${C}/doubtful/${d[0]}/release`, { date: "2026-12-10" });
      k[ad] = { C, a, b, d: d[1] };
    }
    // 1.200'ü değersiz yazılmış fatura + 5.000 başka borç: kutusuz eski satırın faturası bilinmez.
    const eski = {};
    for (const [ad, ek] of [["Kutusuz", {}], ["Kutulu", { vatShare: true }]]) {
      const C = await p.tek.cari(ad);
      const f = await p.tek.fatura(C, "2026-12-10", { net: 1000, kdv: 20, qty: 10 });
      await p.tek.kayit(C, "debt", 5000, "2026-12-10", { dueDate: "2027-12-01" });
      await p.tek.degersiz(C, await p.tek.supheliAl(C, 1200, "2026-12-10"), 1200, "2026-12-10", ek);
      eski[ad] = { C, f, line: (await p.tek.oku(`invoices/${f}`)).lines[0].id };
    }
    // S-258-112 = A: iki kayıt da 2.5.7'de alındı. Önce: 1.200 güncellemeden önce çıkarıldı; Sonra: güncellemeden sonra, yıl kilitliyken çıkarılacak. 1.100 iki hâlde de güncellemeden sonra yazılır.
    const cikarilan = {};
    // Kısmen ve Sonra Ödenen: 1.100'lük faturanın yalnız 500'ü şüpheliye alınmıştı; Yarım: 1.100'ün 500'ünü 2.5.7 değersiz yazmıştı (eski satır değişmez: 1.200'lükten düşmüştür).
    for (const [ad, ikinci] of [["Önce", 1100], ["Sonra", 1100], ["Kısmen", 500], ["Sonra Ödenen", 500], ["Yarım", 1100]]) {
      const C = await p.tek.cari(ad);
      const a = await p.tek.fatura(C, "2026-12-10", { net: 1200, vade: "2026-12-11" });
      const b = await p.tek.fatura(C, "2026-12-10", { net: 1000, kdv: 10, vade: "2027-03-15" });
      const d = [await p.tek.supheliAl(C, 1200, "2026-12-10"), await p.tek.supheliAl(C, ikinci, "2026-12-10")];
      cikarilan[ad] = { C, a, b, d, cikar: (q, gun) => q.yaz("çıkar", `accounts/${C}/doubtful/${d[0]}/release`, { date: gun }) };
    }
    for (const ad of ["Önce", "Kısmen"]) await cikarilan[ad].cikar(p.tek, "2026-12-10");
    await p.tek.degersiz(cikarilan["Yarım"].C, cikarilan["Yarım"].d[1], 500, "2026-12-10");
    E.gun("2027-01-02");
    for (const ay of ["2026-11", "2026-12"]) await p.devirli.mahsup(ay);
    E.gun("2027-01-05");
    const preview = await previewOf(E.api, { company: devirli, cutoff: "2026-12-31" });
    const started = await E.api.post("/api/admin/devir/uygula", { company: devirli, cutoff: "2026-12-31", option: "borc-alacak", previewId: preview.id });
    assert.equal(started.status, 200, JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 600));
    assert.equal((await waitJob(E.api, started.data.id)).state, "done");
    E.gun("2027-01-10");
    /** Cari kartı, açık faturalar, gecikmiş, Değersiz formu, mizan. */
    const oku = async (q, ad) => {
      const kart = await q.oku(`accounts/${k[ad].C}`);
      const form = await q.form(k[ad].C, k[ad].d, "2027-01-10", "200");
      const acik = ad === "tek" ? await q.acik(k[ad].a, k[ad].b) : kart.ledger.map(line => [line.id, line.remaining ?? null]);
      return { bakiye: kart.totals.balance, gecikmis: kart.totals.overdueDebt, acik, form: [form.vatShareMinor, form.vatShareWhy, form.limitMinor], mizan: await q.mizan() };
    };
    const once = { tek: await oku(p.tek, "tek"), devirli: await oku(p.devirli, "devirli") };
    assert.deepEqual(once.tek.acik, [700, 5500], "ön koşul: 2.5.7 Değersiz'i en eski borçtan düşer");
    const satirlar = ad => dosyada(dosya(E, ad), db => db.prepare("SELECT * FROM account_entries ORDER BY id").all().map(row => ({ ...row })));
    const eskiSatir = { tek: satirlar("tek"), devirli: satirlar("devirli") };
    await E.ok("yedek", E.api.post("/api/admin/backups", { company: "sirket-001" }));
    const yedek = JSON.stringify(await E.ok("yedekler", E.api.get("/api/admin/backups"))).match(/destekofis-001-[^"\\/]*?\.sqlite/)[0];
    await E.close();
    const arsiv = archiveFileOf(path.dirname(dosya(E, "devirli")), "2026");
    assert.equal(dosyada(dosya(E, "tek"), surumu), 70);
    // 70 → 71 → 72 adım adım = doğrudan 72.
    const kopya = path.join(yer.root, "adim.sqlite");
    copyFileSync(dosya(E, "tek"), kopya);
    const db = new DatabaseSync(kopya);
    const store = createStore(db);
    for (const surum of [71, 72]) store.tx(() => { MIGRATIONS.find(item => item.version === surum).up(store, { company: null, now: () => new Date() }); store.exec(`PRAGMA user_version = ${surum}`); });
    const adimli = sema(db);
    db.close();

    let D = await ac("2027-01-10");
    p = ac2(D);
    const denetle = async ad => {
      assert.deepEqual(await oku(p[ad], ad), once[ad], ad);
      dosyada(dosya(D, ad), db => {
        assert.ok(surumu(db) >= 72, ad);
        assert.deepEqual(sutun(db), SUTUN, ad);
        assert.equal(db.prepare("SELECT COUNT(*) AS n FROM doubtful_receivables WHERE held_debts <> ''").get().n, 0, ad);
        assert.deepEqual(db.prepare("SELECT * FROM account_entries ORDER BY id").all().map(({ debt_detail: bos, ...row }) => { assert.equal(bos, "", ad); return row; }), eskiSatir[ad], ad);
      });
    };
    await denetle("tek");
    await denetle("devirli");
    assert.deepEqual(dosyada(dosya(D, "tek"), sema), adimli, "adım adım göç aynı düzen");
    assert.deepEqual(dosyada(arsiv, db => [surumu(db), sutun(db)]), [70, []], "arşiv olduğu gibi kalır");
    for (const q of Object.values(p)) await q.mutabakat("göçten sonra");
    // Yeni satır dolu yazılır; 2.5.7'nin yedeği geri yüklenince dosya yeniden göç eder, sayılar 2.5.7'deki gibi.
    const C = await p.tek.cari("Yeni");
    const f = await p.tek.fatura(C, "2027-01-10", { net: 1000, kdv: 20 });
    const did = await p.tek.supheliAl(C, 1200, "2027-01-10");
    await p.tek.degersiz(C, did, 200, "2027-01-10");
    assert.deepEqual(dosyada(dosya(D, "tek"), db => db.prepare("SELECT debt_detail AS d FROM account_entries WHERE source_id = ?").all(did).map(row => JSON.parse(row.d))), [[{ key: `inv:${f}`, invoice: f, plan: "", minor: 20000 }]]);
    await D.ok("kilit", D.api.put(p.tek.w("").replace("/workspace/", "/admin/period-lock"), { lockedUntil: "2026-12-31", force: true }));
    for (const ad of ["Sonra", "Sonra Ödenen", "Yarım"]) await cikarilan[ad].cikar(p.tek, "2027-01-10");
    await p.tek.kayit(cikarilan["Sonra Ödenen"].C, "in", 700, "2027-01-10", { invoiceId: cikarilan["Sonra Ödenen"].a }); // 1.200'lükten 500 kalır: 500'lük kaydın tutarı ona da uyar
    const sakli = id => dosyada(dosya(D, "tek"), db => JSON.parse(db.prepare("SELECT held_debts AS d FROM doubtful_receivables WHERE id = ?").get(id).d || "[]")).map(debt => [debt.invoice, debt.minor]);
    for (const [ad, beklenen, tutar, acik, paylar] of [["Önce", [], 1100, [1200, 0], [10000]], ["Sonra", [[cikarilan.Sonra.b, 110000]], 1100, [1200, 0], [10000]], ["Kısmen", [], 500, [1200, 600], [4545]],
      ["Sonra Ödenen", [[cikarilan["Sonra Ödenen"].b, 50000]], 500, [500, 600], [4545]], ["Yarım", [[cikarilan["Yarım"].b, 110000]], 600, [700, 500], [0, 0]]]) {
      const { C, a, b: kdvli, d } = cikarilan[ad];
      assert.deepEqual(sakli(d[1]), beklenen, `${ad}: çıkarma 2.5.8'deyse kaydın borcu o an saklanır`);
      await p.tek.degersiz(C, d[1], tutar, "2027-01-10", ad === "Yarım" ? {} : { vatShare: true }); // Yarım: eski satırın borcu kaymış olabilir, pay susar (S-256-9 = A)
      assert.deepEqual([await p.tek.acik(a, kdvli), (await p.tek.oku(`accounts/${C}`)).totals.overdueDebt, p.tek.paylar(d[1])], [acik, acik[0], paylar], ad);
    }
    await p.tek.mutabakat("güncellemeden sonra yazılan");
    await D.ok("geri yükle", D.api.post("/api/admin/backups/restore", { name: yedek, company: "sirket-001", confirm: "001", password: ADMIN_PASSWORD }));
    await D.close(); // 001'in yedeği program yeniden açılırken yerine konur
    D = await ac("2027-01-10");
    p = ac2(D);
    await denetle("tek");
    // 6. iş (S-258-27): eski satırda yalnız KDV dökümünün gösterdiği fatura bilinir; kutusuz eski satırda iade 2.5.7'deki gibi alınır (bilinen sınır).
    const iade = ({ C, f, line }) => p.tek.dene("invoices", { kind: "sale_return", accountId: C, originalId: f, issueDate: "2027-01-10", lines: [{ originLineId: line, name: "Hizmet", qty: 5, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
    assert.deepEqual([await iade(eski.Kutusuz), await iade(eski.Kutulu)].map(r => [r.status, r.code]), [[200, undefined], [409, "doubtful-writeoff-invoice"]]);
  });
});
