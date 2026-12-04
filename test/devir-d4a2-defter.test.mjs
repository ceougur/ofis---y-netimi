// 2.5.2 D4a TUR 2 — DEFTER ROTASI (d4a2-tasarim.md §5) ve KDV açılışının dönem boyutu (G-3; §3), takas şartının 'bekleyen' sınıfı (§6).
// (1) Ortak senaryo (test/fixtures/devir-d4b1-ortak.mjs; kuru koşu): ≤K kaynaklı madde yeni yılda bastırılır (devir evrakı 101 / 103 / 121 / 321 açılışı K+1), açık kalem 519 ile
//     (600.90 / 602.90 / 649.90 / 770.90 değil), devir kartı (KG-5) kart → net pay → 'yeni-k-oncesi-madde' ve 'devirli-devirsiz-bekleyen' YEŞİL (D4a tur 1 sonunda ikisi de kırmızıydı:
//     7 madde; 101.01 +5.000, 120 +800, 519 +11.500, 600.90 −1.200, 602.90 −9.100, 649.90 −7.500, 770.90 +500). 'mutabakat-yeni-yil'in kalan kırmızıları SINIR DIŞI yüklemelerde
//     (Cari Listesi kart bakiyesi — routes/accounts.mjs list; 519 beklenen tutarı — lib/ledger-opening.mjs) → D4a TUR 3'E; burada sayılarıyla tutulur (değişirse test kırılır).
// (2) Gerçek devir (takas; ölçüm şartı test kancasıyla atlanır — routes/devir.mjs __devirUygulamaTest.olcumSartAtla; şart 'bekleyen' sınıfıyla DURUR, karar d4a2-tasarim.md §6):
//     yeni yılda devir kartı silinemez / tutarı değişmez (409 devir-row), Dönem Kilidi K altına inemez (409 devir-base-lock).
// (3) KDV'li şirket: KDV açılışı dönem boyutuyla (vat_openings) yazılır; Ocak mahsup ön izlemesi ve KDV Özeti'nin devreden satırları devirli = devirsiz.
// Sayılar veri tabanından / yanıttan (ders 3). Saat sahte (NOW = 05.01.2027; ders 13).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { applyDry, scenario } from "./fixtures/devir-d4b1-ortak.mjs";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { __devirUygulamaTest } from "../server/routes/devir.mjs";

const row = (job, kod) => (job.sonuc?.degismezler || []).find(item => item.kod === kod);

describe("D4a tur 2 — defter rotası: ortak senaryo kuru koşu", () => {
  let ctx;
  let job;
  before(async () => {
    ctx = await scenario({});
    ({ job } = await applyDry(ctx.api, { option: "borc-alacak" }));
  });
  after(() => ctx?.side.server.close());

  it("yeni-k-oncesi-madde YEŞİL: yeni yıl dosyasında ≤K tarihli defter maddesi yok (devir evrakı K+1 açılışı)", () => {
    const item = row(job, "yeni-k-oncesi-madde");
    assert.ok(item, "değişmez ölçüldü");
    assert.equal(item.ok, true, String(JSON.stringify(item.ayrinti)).slice(0, 800));
  });

  it("devirli-devirsiz-bekleyen YEŞİL: hesap bazında devirli = devirsiz (101 / 120 / 519 / 600.90 / 602.90 / 649.90 / 770.90 dahil)", () => {
    const item = row(job, "devirli-devirsiz-bekleyen");
    assert.ok(item, "değişmez ölçüldü");
    assert.equal(item.ok, true, String(JSON.stringify(item.ayrinti)).slice(0, 1500));
  });

  // BEKLENTİ BİLEREK DEĞİŞTİ (D4a TUR 3 — d4a3-tasarim.md §2 / §3): TUR 2'de bu test kalan üç kırmızıyı sayılarıyla tutuyordu (gl:120 1.522 / 2.322, party:accounts Evrak Müşterisi
  // −3.478 / −2.678, opening:519 −50.000 / −38.500); Cari Listesi devir kartını (routes/accounts.mjs list) ve 519 beklenen tutarı devir satırlarını (lib/ledger-opening.mjs) tanıdı → YEŞİL.
  it("mutabakat-yeni-yil YEŞİL (D4a TUR 3: Cari Listesi devir kartı + 519 beklenen tutarı devir satırları — önceki BİLİNEN kırmızılar kapandı)", () => {
    const item = row(job, "mutabakat-yeni-yil");
    assert.ok(item, "değişmez ölçüldü");
    assert.equal(item.ok, true, String(JSON.stringify(item.ayrinti)).slice(0, 1200));
  });
});

describe("D4a tur 2 — gerçek devir (takas): devir kartı ve Dönem Kilidi korunur", () => {
  let ctx;
  let next;
  before(async () => {
    ctx = await scenario({});
    await applyDry(ctx.api, { option: "borc-alacak" });
    __devirUygulamaTest.olcumSartAtla = true;
    try {
      const done = await takas(ctx.api);
      assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 600));
    } finally {
      __devirUygulamaTest.olcumSartAtla = false;
    }
    next = await restart(ctx.side);
  });
  after(() => next?.server.close());

  it("ön koşul (veri tabanı): devir kartı yeni yılda devir_run ile, taban 31.12.2026", () => {
    const store = next.server.app.store;
    assert.equal(next.server.app.period.devirBase(), "2026-12-31");
    const card = store.get("SELECT devir_run AS run, total FROM plans WHERE id = ?", ctx.ids.plan);
    assert.ok(card?.run, "kart devirle geldi");
  });

  it("devir kartı silinmez (409 devir-closed / devir-row); veri tabanı aynen", async () => {
    const store = next.server.app.store;
    const before = store.get("SELECT total, deleted_at AS gone FROM plans WHERE id = ?", ctx.ids.plan);
    const del = await next.api.del(`/api/workspace/plans/${ctx.ids.plan}`);
    assert.equal(del.status, 409, JSON.stringify(del.data).slice(0, 400));
    // Kayıt Tarihi ≤K olan devir kartında ilk engel devir tabanıdır (devir-closed; period.assertOpen); Kayıt Tarihi K+1 olsa da devir-row (routes/plans.mjs devirCardRun).
    assert.ok(["devir-closed", "devir-row"].includes(del.data.code), del.data.code);
    assert.deepEqual(store.get("SELECT total, deleted_at AS gone FROM plans WHERE id = ?", ctx.ids.plan), before);
  });

  it("Dönem Kilidi K altına alınamaz / kaldırılamaz (409 devir-base-lock)", async () => {
    const res = await next.api.put("/api/admin/period-lock", { lockedUntil: "" });
    assert.equal(res.status, 409, JSON.stringify(res.data).slice(0, 400));
    assert.equal(res.data.code, "devir-base-lock");
    assert.equal(next.server.app.store.setting("ledger.lockedUntil", ""), "2026-12-31");
  });
});

describe("D4a tur 2 — KDV açılışı (G-3): Ocak mahsubu ve KDV Özeti devirli = devirsiz", () => {
  let side;
  let next;
  const seen = {};
  const read = async api => {
    const pre = await api.get("/api/workspace/tax/vat-offset?month=2027-01");
    assert.equal(pre.status, 200, JSON.stringify(pre.data).slice(0, 300));
    const p = pre.data.preview;
    const rep = await api.get("/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-12-31");
    assert.equal(rep.status, 200);
    const carry = (rep.data.rows || []).filter(r => /Devreden KDV/.test(String(r[1]))).map(r => `${r[1]}=${r[5]}`);
    return { out: p.outMinor, in: p.inMinor, carry: p.carryInMinor, payable: p.payableMinor, carryOut: p.carryOutMinor, carryRows: carry };
  };
  before(async () => {
    side = await boot({ now: NOW });
    const api = side.api;
    const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
    const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
    const inv = (kind, accountId, number, issueDate, price, extra = {}) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true, ...extra }));
    // G-4 (arşiv başvurusu): Kasım'da peşin kapanmış satış (K'de kapalı) ve Ocak'taki iadesi — iadenin ≤K asıl faturası arşivde, bağ archive_refs'e yazılır.
    seen.paid = await inv("sale", c, "S-10", "2026-11-09", 100, { payment: { cash: [{ amount: 120, method: "cash" }], cheques: [], endorse: [], rest: "open" } });
    await inv("sale", c, "S-11", "2026-11-10", 1000);
    await inv("purchase", s, "A-11", "2026-11-15", 500);
    await must("Kasım mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
    await inv("sale", c, "S-12", "2026-12-05", 2000);
    await inv("purchase", s, "A-12b", "2026-12-22", 4000);
    await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    await inv("sale", c, "S-01", "2027-01-03", 700);
    seen.ret = await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c, originalId: seen.paid.id, issueDate: "2027-01-04", lines: [{ originLineId: seen.paid.lines[0].id, qty: 1 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    seen.before = await read(api);
    const { job } = await applyDry(api, { option: "borc-alacak" });
    seen.dry = job;
    __devirUygulamaTest.olcumSartAtla = true;
    try {
      const done = await takas(api);
      assert.equal(done.job.state, "done");
    } finally {
      __devirUygulamaTest.olcumSartAtla = false;
    }
    next = await restart(side);
    seen.after = await read(next.api);
  });
  after(async () => {
    await next?.server.close();
  });

  it("kuru koşu: devirli-devirsiz-bekleyen YEŞİL (190 / 191 / 391 / 360 dahil)", () => {
    const item = row(seen.dry, "devirli-devirsiz-bekleyen");
    assert.equal(item.ok, true, String(JSON.stringify(item.ayrinti)).slice(0, 1200));
  });

  // BEKLENTİ BİLEREK DEĞİŞTİ (D4a TUR 3 — d4a3-tasarim.md §3): TUR 2'de kalan tek kırmızı opening:519 (defter 0 / beklenen −1.520 — beklenen KDV açılışını saymıyordu) kapandı.
  it("kuru koşu: yeni yılın Mutabakat'ında 190 / 360 ve opening:519 YEŞİL (KDV açılışı beklenen tutarlarda; 519 beklenen tutarı vergi açılışını sayar — D4a TUR 3)", () => {
    const item = row(seen.dry, "mutabakat-yeni-yil");
    const red = (item.ayrinti?.kirmizi || []).map(entry => [entry.kod, entry.defter, entry.beklenen]);
    assert.deepEqual(red, []);
  });

  it("yeni yıl dosyası (veri tabanı): KDV açılışı vat_openings'te, devir_run dolu; devreden 190 = 400,00 TL", () => {
    const rows = next.server.app.store.all("SELECT account, period, minor, date, devir_run AS run FROM vat_openings ORDER BY account, period");
    assert.deepEqual(rows.map(r => [r.account, r.period, r.minor]), [["190", "", 40000], ["360", "", -12000]], "Aralık mahsubu yapılmış dosyada KDV açılışı: devreden 190 ve ödenecek 360 (dönemsiz)");
    assert.ok(rows.length >= 1, "KDV açılışı yazıldı");
    assert.ok(rows.every(r => r.run && r.date === "2027-01-01"), JSON.stringify(rows));
    const carry190 = rows.filter(r => r.account.startsWith("190")).reduce((sum, r) => sum + r.minor, 0);
    assert.equal(carry190, 40000, JSON.stringify(rows));
  });

  it("G-4 (veri tabanı): Ocak iadesinin ≤K asıl faturası (K'de kapalı) archive_refs'te — yıl, belge no, tarih, eski hedef", () => {
    const refs = next.server.app.store.all("SELECT src_table AS tablo, src_id AS satir, field AS alan, year, doc_no AS no, doc_date AS tarih, archive_id AS hedef FROM archive_refs");
    assert.deepEqual(refs.map(r => ({ ...r })), [{ tablo: "invoices", satir: seen.ret.id, alan: "original_id", year: "2026", no: seen.paid.number, tarih: "2026-11-09", hedef: seen.paid.id }]);
    assert.ok(seen.paid.number, "asıl faturanın numarası");
  });

  it("Ocak mahsup ön izlemesi ve KDV Özeti'nin devreden satırları devirli = devirsiz", () => {
    assert.deepEqual(seen.after, seen.before);
    assert.equal(seen.before.carry, 40000);
  });
});
