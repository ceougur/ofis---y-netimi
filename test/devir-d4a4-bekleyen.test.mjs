// 2.5.2 D4a TUR 4 — İş 2c (BM-D4A3-1 (1) = A; d4a4-tasarim.md §2c): takas şartının 'bekleyen' sınıfındaki fatura kapama bağı ve mahsup fişleri kırmızısı.
// Senaryo D4a TUR 3'ün B7 / B8'i (Ocak'ta eski yıl faturasına Kapatılacak Fatura, kapanmış faturaya bağ, iki tarafı ≤K Mahsup Et, yeni yıl faturasıyla ≤K faturanın mahsubu) — veri programın
// API'sinden (ders 17). TABANDA: kuru koşunun tek kırmızısı mutabakat-yeni-yil › invoice:offset (bağ 1 + mahsup 2) ve takas "Devir Denetimi Tutmadı" ile DURUR (ölçüm kancası OLMADAN).
// BU TURDA: denetim devir kalemi hedefini (aynı carinin devir satırı) tanır, BM-T4-1'in yeniden uygulanmayan mahsubunu saymaz → kuru koşu yeşil, takas KANCASIZ geçer, yeni yılın Mutabakat'ı
// yeşil; yeni yılda o carilere yazım kapıdan geçer. DİŞ: bozuk bağ (var olmayan devir kalemi, başka carinin kalemi) devirli dosyada yine KIRMIZI; devirsiz dosyada iki tarafı boş mahsup
// yine KIRMIZI (devirsiz dosyada denetim ÖNCEKİYLE AYNI). Saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const line = price => [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 }];
const offsetCheck = async api => (await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"))).checks.find(check => check.code === "invoice:offset");
const rawRun = (file, sql, ...args) => {
  const db = new DatabaseSync(file);
  try {
    return db.prepare(sql).run(...args);
  } finally {
    db.close();
  }
};

async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  clock.set("2026-12-20T10:00:00+03:00");
  const ids = {};
  for (const [key, name, type] of [["a1", "Bağ Bir", "customer"], ["a2", "Bağ İki", "customer"], ["b1", "Mahsup Bir", "other"], ["b2", "Mahsup İki", "other"]]) ids[key] = (await must(key, api.post("/api/workspace/accounts", { name, type }))).id;
  const sale = async (label, account, issueDate, price, dueDate) => (await must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId: account, issueDate, lines: line(price), payment: dueDate ? { ...pay, dueDate } : pay, force: true }))).id;
  const purchase = async (label, account, number, issueDate, price) => (await must(label, api.post("/api/workspace/invoices", { kind: "purchase", accountId: account, number, issueDate, lines: line(price), payment: pay, force: true }))).id;
  const entry = (label, account, body) => must(label, api.post(`/api/workspace/accounts/${account}/entries`, { similarOk: true, cashForce: true, ...body }));
  ids.f1 = await sale("F1", ids.a1, "2026-11-01", 1000, "2026-12-01");
  ids.f2 = await sale("F2", ids.a2, "2026-11-05", 500, "2026-11-10");
  ids.f2b = await sale("F2b", ids.a2, "2026-11-06", 300, "2026-12-15");
  await entry("A2 bağsız", ids.a2, { kind: "in", amount: "500", date: "2026-11-20", note: "Bağsız", method: "cash" });
  ids.fb1 = await sale("FB1", ids.b1, "2026-12-01", 700, "2026-12-20");
  ids.fb2 = await purchase("FB2", ids.b1, "AL-B2", "2026-12-02", 200);
  ids.fb5 = await sale("FB5", ids.b2, "2026-12-02", 400, "2026-12-20");
  ids.fb4 = await purchase("FB4", ids.b2, "AL-B4", "2026-12-03", 150);
  clock.set(NOW.time);
  await entry("A1 Ocak bağlı", ids.a1, { kind: "in", amount: "400", date: "2027-01-02", note: "Ocak", method: "cash", invoiceId: ids.f1 });
  await entry("A2 Ocak bağlı (kapanmış faturaya)", ids.a2, { kind: "in", amount: "500", date: "2027-01-03", note: "Ocak", method: "cash", invoiceId: ids.f2 });
  await must("B1 mahsup ≤K belgeler", api.post(`/api/workspace/invoices/${ids.fb1}/offsets`, { counterType: "invoice", counterId: ids.fb2, amount: "200", date: "2027-01-03" }));
  ids.fb3 = await sale("FB3", ids.b2, "2027-01-03", 300, "2027-01-30");
  await must("B2 mahsup karşı ≤K", api.post(`/api/workspace/invoices/${ids.fb3}/offsets`, { counterType: "invoice", counterId: ids.fb4, amount: "150", date: "2027-01-04" }));
  return ids;
}
const balances = async api => Object.fromEntries((await must("Cari Listesi", api.get("/api/workspace/accounts?status=all&limit=5000"))).accounts.map(a => [a.name, [a.balance, a.overdue]]));

describe("D4a TUR 4 — 2c: Ocak'ta eski faturaya bağ / mahsup olan şirkette takaslı devir KANCASIZ geçer", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let ids;
  let dry;
  let takasJob;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz);
    kaynak = await boot({ now: NOW });
    ids = await build(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    const { started } = await startTakas(kaynak.api);
    assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
    takasJob = await waitJob(kaynak.api, started.data.id);
    if (takasJob.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    await devirsiz?.server.close().catch(() => {});
    if (devirli) await devirli.server.close().catch(() => {});
    else await kaynak?.server.close().catch(() => {});
  });

  it("kuru koşunun bütün değişmezleri yeşil (tabanda: mutabakat-yeni-yil › invoice:offset bağ 1 + mahsup 2)", () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: row.ayrinti }));
    assert.deepEqual(red, []);
  });

  it("takas ölçüm kancası OLMADAN geçer (tabanda: Devir Denetimi Tutmadı)", () => {
    assert.equal(takasJob.state, "done", JSON.stringify(takasJob.error || takasJob.nedenler || {}).slice(0, 1200));
  });

  it("yeni yılın Mutabakat'ı: Fatura kapama bağı ve mahsup fişleri YEŞİL; cari bakiyeleri devirli = devirsiz", async () => {
    assert.ok(devirli, "devir yapıldı");
    const check = await offsetCheck(devirli.api);
    assert.ok(check, "denetim koştu");
    assert.equal(check.ok, true, JSON.stringify(check));
    assert.deepEqual(await balances(devirli.api), await balances(devirsiz.api));
  });

  it("yeni yılda o carilere yazım kapıdan geçer (Borç Yaz 200; bağlı devir kalemi olan cari dahil)", async () => {
    assert.ok(devirli, "devir yapıldı");
    for (const key of ["a1", "a2", "b1", "b2"]) {
      const res = await devirli.api.post(`/api/workspace/accounts/${ids[key]}/entries`, { kind: "debt", amount: "10", date: "2027-01-05", note: "Yeni yıl", similarOk: true });
      assert.equal(res.status, 200, `${key}: ${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
    }
    const check = await offsetCheck(devirli.api);
    assert.equal(check.ok, true, JSON.stringify(check));
  });

  it("DİŞ (devirli): var olmayan devir kalemine ve başka carinin devir kalemine bağ KIRMIZI", async () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    let linked;
    devirli = await restart(devirli, {
      whileClosed: async () => {
        const db = new DatabaseSync(file);
        try {
          linked = db.prepare("SELECT id, invoice_id AS target, account_id AS account FROM account_entries WHERE invoice_id GLOB 'devir-*-kalem-inv:*' LIMIT 1").get();
          assert.ok(linked, "devir kalemine bağlı K sonrası satır var (ön koşul)");
          const other = db.prepare("SELECT id FROM account_entries WHERE devir_run <> '' AND id GLOB 'devir-*-kalem-inv:*' AND account_id <> ? LIMIT 1").get(linked.account);
          db.prepare("UPDATE account_entries SET invoice_id = ? WHERE id = ?").run(other ? other.id : "devir-2026-kalem-inv:yok", linked.id);
        } finally {
          db.close();
        }
      },
    });
    const wrongOwner = await offsetCheck(devirli.api);
    assert.equal(wrongOwner.ok, false, "başka carinin (ya da var olmayan) devir kalemi");
    assert.ok(wrongOwner.sample.includes(`bağ ${linked.id}`), JSON.stringify(wrongOwner.sample));
    devirli = await restart(devirli, { whileClosed: async () => rawRun(file, "UPDATE account_entries SET invoice_id = 'devir-2026-kalem-inv:yok' WHERE id = ?", linked.id) });
    const missing = await offsetCheck(devirli.api);
    assert.equal(missing.ok, false, "var olmayan devir kalemi");
    assert.ok(missing.sample.includes(`bağ ${linked.id}`), JSON.stringify(missing.sample));
    devirli = await restart(devirli, { whileClosed: async () => rawRun(file, "UPDATE account_entries SET invoice_id = ? WHERE id = ?", linked.target, linked.id) });
    assert.equal((await offsetCheck(devirli.api)).ok, true, "bağ geri yazılınca yeşil");
  });

  it("DİŞ (devirli): arşiv başvurusu OLMAYAN iki tarafı boş mahsup ve tutarı sıfır olan devir mahsubu KIRMIZI (devrin yazdığı biçim yalnız başvuruyla tanınır)", async () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    let devirMahsup;
    devirli = await restart(devirli, {
      whileClosed: async () => {
        const db = new DatabaseSync(file);
        try {
          devirMahsup = db
            .prepare(
              `SELECT o.id, o.account_id AS account, o.amount FROM invoice_offsets o
                WHERE (o.invoice_id GLOB 'devir-*-kalem-*' OR (o.invoice_id = '' AND EXISTS (SELECT 1 FROM archive_refs r WHERE r.src_table = 'invoice_offsets' AND r.src_id = o.id AND r.field = 'invoice_id')))
                  AND (o.counter_id GLOB 'devir-*-kalem-*' OR (o.counter_id = '' AND EXISTS (SELECT 1 FROM archive_refs r WHERE r.src_table = 'invoice_offsets' AND r.src_id = o.id AND r.field = 'counter_id'))) LIMIT 1`,
            )
            .get();
          assert.ok(devirMahsup, "iki tarafı da devrin yazdığı biçimde (BM-T4-1) mahsup var (ön koşul)");
          db.prepare("INSERT INTO invoice_offsets (id, account_id, invoice_id, counter_type, counter_id, amount, date, note, created_by, created_at) VALUES ('d4a4-bos-mahsup-devirli', ?, '', 'invoice', '', 5, '2027-01-04', '', 'test', '2027-01-04T10:00:00Z')").run(devirMahsup.account);
          db.prepare("UPDATE invoice_offsets SET amount = 0 WHERE id = ?").run(devirMahsup.id);
        } finally {
          db.close();
        }
      },
    });
    const check = await offsetCheck(devirli.api);
    assert.equal(check.ok, false, JSON.stringify(check));
    assert.ok(check.sample.includes("mahsup d4a4-bos-mahsup-devirli"), `başvurusuz boş mahsup: ${JSON.stringify(check.sample)}`);
    assert.ok(check.sample.includes(`mahsup ${devirMahsup.id}`), `tutarı sıfır devir mahsubu: ${JSON.stringify(check.sample)}`);
    devirli = await restart(devirli, {
      whileClosed: async () => {
        rawRun(file, "DELETE FROM invoice_offsets WHERE id = 'd4a4-bos-mahsup-devirli'");
        rawRun(file, "UPDATE invoice_offsets SET amount = ? WHERE id = ?", devirMahsup.amount, devirMahsup.id);
      },
    });
    assert.equal((await offsetCheck(devirli.api)).ok, true, "geri alınınca yeşil");
  });

  it("DİŞ (devirsiz): iki tarafı boş mahsup ve devir kalemi kalıbındaki bağ devirsiz dosyada KIRMIZI (denetim öncekiyle aynı)", async () => {
    const file = devirsiz.server.app.config.dbPath;
    const entry = (await must("Cari", devirsiz.api.get("/api/workspace/accounts?status=all&limit=50"))).accounts.find(a => a.name === "Bağ Bir");
    devirsiz = await restart(devirsiz, {
      whileClosed: async () => {
        rawRun(file, "INSERT INTO invoice_offsets (id, account_id, invoice_id, counter_type, counter_id, amount, date, note, created_by, created_at) VALUES ('d4a4-bos-mahsup', ?, '', 'invoice', '', 5, '2027-01-04', '', 'test', '2027-01-04T10:00:00Z')", entry.id);
      },
    });
    const check = await offsetCheck(devirsiz.api);
    assert.equal(check.ok, false);
    assert.ok(check.sample.includes("mahsup d4a4-bos-mahsup"), JSON.stringify(check.sample));
  });
  it("B1 (2.5.2 D4c TUR 2 — BEKLENTİ BİLEREK DEĞİŞTİ): yeni yılda devir kalemine bağlı tahsilat düzeltilince bağ KALIR (200, bağ = devir kalemi)", async () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    const db = new DatabaseSync(file, { readOnly: true });
    let linked;
    try {
      linked = db.prepare("SELECT id, account_id AS account, invoice_id AS target, amount, date, method FROM account_entries WHERE invoice_id GLOB 'devir-*-kalem-inv:*' AND account_id = ? LIMIT 1").get(ids.a1);
    } finally {
      db.close();
    }
    assert.ok(linked, "A1'in Ocak tahsilatı devir kalemine bağlı (ön koşul)");
    const res = await devirli.api.put(`/api/workspace/accounts/${ids.a1}/entries/${linked.id}`, { kind: "in", amount: String(linked.amount), date: linked.date, method: linked.method, note: "Ocak (düzeltildi)", invoiceId: linked.target, cashForce: true, similarOk: true });
    assert.equal(res.status, 200, `${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
    const after = new DatabaseSync(file, { readOnly: true });
    try {
      // 2.5.2 D4c TUR 2 (B1; BM-D4A4-1 (4) — KAYIT BAĞI B1: bağ sessizce kopmaz): düzeltme yolu devir kalemini geçerli bağ sayar → bağ yerinde (önceden '' — bu satır o zaman
      // BİLİNEN olarak '' bekliyordu; düzeltilince bilerek değişeceği yazılıydı). Ayrıntılı kabul: test/devir-d4c2-b1-bag.test.mjs.
      assert.equal(after.prepare("SELECT invoice_id AS target FROM account_entries WHERE id = ?").get(linked.id).target, linked.target, "B1: bağ devir kaleminde kalır");
    } finally {
      after.close();
    }
    assert.equal((await offsetCheck(devirli.api)).ok, true);
  });

});
