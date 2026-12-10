// 2.5.2 KTA-2 (d) — KULLANICI KARARI S-DKD2-1 = A (B1): Devri Yenile takastan ÖNCE yeni yılın devir satırlarını devrin DENETLENMİŞ yeni yılıyla (aynı çalışma kimliğiyle yazılmış, değişmezlerden
// geçmiş çıktı) karşılaştırır — hesap kodu + alt hesap + cari başına GENEL (cari, kasa, stok, taksit kartı, şüpheli, çek / senet, banka / POS, KDV, ödeme açılışı, açılış fişi); fark varsa Yenile
// dört alanlı açık Türkçe iletiyle durur, veri değişmez (lib/devir/renew.mjs renewDevirDiff; ileti iletiler.mjs 'yenile-denetim'). + KTA-X raporu §5 X.4 #6: Devri Yenile POS izli dosyada
// (K'de bankaya geçmemiş POS) — iz satırları iki kez taşınmaz, 108 / POS carileri aynı, Mutabakat yeşil.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız genel toplamı (cari başına değil) karşılaştıran kod: birinci testte iki carinin farkı ±1,00 TL (toplam aynı) — yakalanmazdı → kırmızı;
// yalnız cari satırlarına bakan kod: kasa ve açılış fişi farkı yakalanmazdı → kırmızı; karşılaştırmayı yazımdan ÖNCE yapan kod: uçtan uca kabul (dar kontrolün mutasyonu — kanıtta,
// docs/kanit/2026-12-10/kta2-d/) 'done' verirdi. POS testinde iz satırlarını Yenile'de ikinci kez yazan kod: iz sayısı 6 ve 108 borcu iki katı → kırmızı.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { renewDevirDiff } from "../server/lib/devir/renew.mjs";
import { devirUygulamaIletisi, iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { NOW, ROOT, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { yenileBaslat, yenileVerisi } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001, oturumOf } from "./fixtures/d4c3-ortak.mjs";

const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const BANK = "/api/workspace/bank";
const JAN = "from=2027-01-01&to=2027-01-31";
const minor = value => Math.round(Number(value || 0) * 100);
const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of [...new Set(roots)]) removeTestDir(dir);
});

/** İki kopyalı bağlantı: main = Yenile'nin yeni yılı (bozulabilir), n = devrin denetlenmiş yeni yılı (aynı dosyanın kopyası). */
function pair(live) {
  const dir = mkdtempSync(path.join(tmpdir(), "kta2-yenile-"));
  roots.push(dir);
  const files = { main: path.join(dir, "main.sqlite"), n: path.join(dir, "n.sqlite") };
  const src = new DatabaseSync(live, { readOnly: true });
  try {
    for (const file of Object.values(files)) src.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
  } finally {
    src.close();
  }
  const db = new DatabaseSync(files.main);
  db.exec(`ATTACH DATABASE '${files.n.replaceAll("'", "''")}' AS n`);
  const plain = row => (row ? { ...row } : row);
  const store = { get: (sql, ...args) => plain(db.prepare(sql).get(...args)), all: (sql, ...args) => db.prepare(sql).all(...args).map(plain), run: (sql, ...args) => db.prepare(sql).run(...args) };
  return { db, store };
}

describe("KTA-2 (d) — Devri Yenile'nin denetimi: yeni yılın devir satırları = devrin denetlenmiş yeni yılı (S-DKD2-1 = A, B1)", () => {
  it("gerçek devrin yeni yılında fark yok; cari başına ±1,00 TL (toplam aynı), kasa +1,00 TL ve açılış fişinin bir hesap çifti → her fark adıyla; ileti dört alanlı ve temiz", async () => {
    const side = track(await boot({ now: NOW }));
    const company = (await must("002", side.api.post("/api/companies", { name: "Yenile Şirketi" }))).company.id;
    await yenileVerisi(side.api, company);
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    const { db, store } = pair(liveOf(side, company));
    const runId = store.get("SELECT DISTINCT devir_run AS r FROM account_entries WHERE devir_run <> ''").r;
    assert.match(runId, /^devir-2026-/);
    assert.deepEqual(renewDevirDiff(store, runId), [], "aynı yazım: fark yok");
    const rowOf = name => store.get("SELECT e.id, e.kind, ROUND(e.amount * 100) AS m FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE a.name = ? AND e.devir_run = ? ORDER BY e.amount DESC LIMIT 1", name, runId);
    const sumOf = (name, kind) => Number(store.get("SELECT SUM(CAST(ROUND(e.amount * 100) AS INTEGER)) AS s FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE a.name = ? AND e.kind = ? AND e.devir_run = ?", name, kind, runId).s);
    const c2 = rowOf("Düzeltilecek Cari");
    const c3 = rowOf("Faturalı Cari");
    const c2Sum = sumOf("Düzeltilecek Cari", c2.kind);
    const c3Sum = sumOf("Faturalı Cari", c3.kind);
    const total = () => Number(store.get("SELECT SUM(CAST(ROUND(amount * 100) AS INTEGER)) AS s FROM account_entries WHERE devir_run = ?", runId).s);
    const before = total();
    store.run("UPDATE account_entries SET amount = amount + 1 WHERE id = ?", c2.id);
    store.run("UPDATE account_entries SET amount = amount - 1 WHERE id = ?", c3.id);
    assert.equal(total(), before, "ön koşul: cari satırlarının GENEL toplamı değişmedi (yalnız toplamı denetleyen kod fark görmezdi)");
    const cash = store.get("SELECT id, kind, ROUND(amount * 100) AS m FROM cash_entries WHERE devir_run = ? ORDER BY rowid LIMIT 1", runId);
    store.run("UPDATE cash_entries SET amount = amount + 1 WHERE id = ?", cash.id);
    // Açılış fişi (n tarafı — beklenen): değişmezlik tetikleyicileri kopyada kaldırılıp iki satır eşit tutarla artırılır (fiş dengede kalır; yalnız hesap başına fark).
    for (const trigger of store.all("SELECT name FROM n.sqlite_master WHERE type = 'trigger' AND tbl_name IN ('ledger_voucher_lines', 'ledger_vouchers')")) db.exec(`DROP TRIGGER n."${trigger.name}"`);
    const lines = store.all("SELECT l.voucher_id AS v, l.seq, l.account, l.sub, l.debit_minor AS d, l.credit_minor AS c FROM n.ledger_voucher_lines l JOIN n.ledger_vouchers h ON h.id = l.voucher_id WHERE h.source = 'devir:' || ? ORDER BY l.seq", runId);
    const debit = lines.find(row => row.d > 0);
    const credit = lines.find(row => row.c > 0 && row.account !== debit.account);
    assert.ok(debit && credit, JSON.stringify(lines));
    store.run("UPDATE n.ledger_voucher_lines SET debit_minor = debit_minor + 100 WHERE voucher_id = ? AND seq = ?", debit.v, debit.seq);
    store.run("UPDATE n.ledger_voucher_lines SET credit_minor = credit_minor + 100 WHERE voucher_id = ? AND seq = ?", credit.v, credit.seq);
    const diff = renewDevirDiff(store, runId);
    const view = diff.map(row => [row.tur, row.ad, row.beklenen, row.bulunan]).sort((a, b) => (a.join() < b.join() ? -1 : 1));
    const expected = [
      ["cari", "“Düzeltilecek Cari” carisinin devir açılışı", c2Sum, c2Sum + 100],
      ["cari", "“Faturalı Cari” carisinin devir açılışı", c3Sum, c3Sum - 100],
      ["fis", `Açılış fişinde ${debit.sub && debit.sub !== debit.account ? debit.sub : debit.account} hesabı`, debit.d + 100, debit.d],
      ["fis", `Açılış fişinde ${credit.sub && credit.sub !== credit.account ? credit.sub : credit.account} hesabı`, -(credit.c + 100), -credit.c],
      ["kasa", "Kasanın devir açılışı", Number(cash.m), Number(cash.m) + 100],
    ].sort((a, b) => (a.join() < b.join() ? -1 : 1));
    assert.deepEqual(view, expected);
    const ileti = devirUygulamaIletisi("yenile-denetim", { farklar: diff, adet: diff.length });
    assert.equal(ileti.kod, "yenile-denetim");
    assert.equal(ileti.seviye, "durdurur");
    assert.deepEqual(iletiDenetimi(ileti), [], ileti.metin);
    assert.match(ileti.neOldu, /İlk 3 fark: .+ \(ve 2 fark daha\)\.$/);
    const c2Text = `“Düzeltilecek Cari” carisinin devir açılışı: beklenen ${(c2Sum / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL, bulunan ${((c2Sum + 100) / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL`;
    const one = devirUygulamaIletisi("yenile-denetim", { farklar: diff.filter(row => row.ad.startsWith("“Düzeltilecek")), adet: 1 });
    assert.equal(one.neOldu, `Devri Yenile'nin yeni yıla yazdığı devir açılışları, devrin denetlediği tutarlarla tutmadı. Fark: ${c2Text}.`);
    assert.match(ileti.metin, /Verileriniz değişmedi/);
    assert.match(ileti.neden, /program hatasıdır/);
    db.close();
  });
});

/** KTA-X dünyası (test/devir-kta-x-pos.test.mjs kur() ile AYNI adımlar): banka POS'u + ödeme kuruluşu, cari ve taksit kartı POS tahsilatı K'de bekleyen, K günü iadesi. */
async function kurPos(side) {
  const { api } = side;
  const clock = side.server.clock;
  await api.post(`${BANK}/setup/dismiss`, {});
  clock.set("2026-11-01T10:00:00+03:00");
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const g = (await must("Garanti", api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Garanti Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const provider = (await must("sağlayıcı", api.post("/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id;
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }], ...extra });
  await must("banka POS", api.post(`${BANK}/pos`, posBody("Ziraat POS", z)));
  await must("ödeme kuruluşu", api.post(`${BANK}/pos`, posBody("Kuruluş POS", g, { providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider })));
  const posOf = name => side.server.app.store.get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = ?", name);
  const bank = posOf("Ziraat POS");
  const inst = posOf("Kuruluş POS");
  const m = (await must("cari M", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  const n = (await must("cari N", api.post("/api/workspace/accounts", { name: "Kart Müşterisi", type: "customer" }))).id;
  await must("borç M", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "20000", date: "2026-11-01", note: "Hizmet", similarOk: true }));
  const plan = await must("kart N", api.post("/api/workspace/plans", { name: "Kart N", accountId: n, total: "3.000", mode: "auto", count: 3, firstDue: "2026-12-15", registeredOn: "2026-11-01" }));
  const sell = (account, amount, date, pos) => must(`POS ${amount} ${date}`, api.post(`/api/workspace/accounts/${account}/entries`, { kind: "in", amount, date, note: "POS", method: "card", posId: pos.id, posInstallments: 1, similarOk: true }));
  clock.set("2026-12-01T10:00:00+03:00");
  await sell(m, "400", "2026-12-01", bank);
  clock.set("2026-12-30T10:00:00+03:00");
  await sell(m, "800", "2026-12-30", bank);
  await sell(m, "400", "2026-12-30", inst);
  await must("kart POS tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "300", date: "2026-12-30", method: "card", posId: bank.id, posInstallments: 1, note: "POS" }));
  clock.set("2026-12-31T10:00:00+03:00");
  const sale = side.server.app.store.get("SELECT s.id FROM pos_sales s JOIN fin_events e ON e.id = s.event_id WHERE s.date = '2026-12-30' AND s.kind = 'sale' AND s.pos_id = ? AND s.gross_minor = 80000", bank.id);
  await must("K günü iadesi", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "out", amount: "100", date: "2026-12-31", note: "POS İade", method: "card", posId: bank.id, posRefundOf: sale.id, similarOk: true }));
  clock.set("2026-12-31T23:00:00+03:00");
  await must("Aralık aktarımı", api.post(`${BANK}/settle`, {}));
  return { m, n, plan: plan.id };
}

describe("KTA-2 (d) — X.4 #6: Devri Yenile POS izli dosyada (K'de bankaya geçmemiş POS)", () => {
  it("devir → Yenile (Aralık'ta yeni cari borcu 50,00) → yeniden başlatma: iz satırları 3 (iki kez taşınmaz), Ocak 108 aynı (brüt 1.502,50 / bakiye 1.375), POS carileri ve 519 aynı, Mutabakat yeşil", async () => {
    const now = { time: "2027-01-02T10:00:00+03:00", fixed: true };
    const first = track(await boot({ now, env: ENV }));
    const ids = await kurPos(first);
    first.server.clock.set(now.time);
    const { job: devir } = await takas(first.api, { company: ROOT });
    assert.equal(devir.state, "done", JSON.stringify(devir.nedenler || []).slice(0, 600));
    const side = track(await restart(first, { now }));
    const traces = app => Number(app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role = 'pos'").n);
    const read = async (api, app) => {
      const jan = await must("Ocak mizanı", api.get(`/api/workspace/ledger?${JAN}`));
      const acc = code => jan.trial.accounts.find(item => item.code === code);
      const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all"));
      const kart = await must("kart", api.get(`/api/workspace/plans/${ids.plan}`));
      return {
        b108: [minor(acc("108")?.debit), minor(acc("108")?.balance)],
        b519: minor(acc("519")?.balance),
        cari: Object.fromEntries(list.accounts.map(row => [row.name, minor(row.balance)])),
        kart: [minor(kart.totals?.paid ?? kart.plan?.totals?.paid), minor(kart.totals?.remaining ?? kart.plan?.totals?.remaining)],
        iz: traces(app),
        mutabakat: (await must("Mutabakat", api.get("/api/workspace/ledger/integrity"))).ok,
      };
    };
    const once = await read(side.api, side.server.app);
    assert.deepEqual(once.b108, [150250, 137500], "Ocak 108 (KTA-X kabulü)");
    assert.equal(once.iz, 3);
    assert.equal(once.mutabakat, true);
    const job = await yenileBaslat(side.api, ROOT);
    const yeni = (await must("düzeltme carisi", side.api.post(oturumOf("/api/workspace/accounts", ROOT, job), { name: "Yenile Düzeltme Carisi", type: "customer" }))).id;
    await must("Aralık borcu", side.api.post(oturumOf(`/api/workspace/accounts/${yeni}/entries`, ROOT, job), { kind: "debt", amount: "50", date: "2026-12-20", note: "Aralık düzeltmesi", similarOk: true }));
    const bitti = await bitir001(side.api, job);
    assert.equal(bitti.state, "done", JSON.stringify(bitti.nedenler || bitti).slice(0, 900));
    const after = track(await restart(side, { now }));
    const sonra = await read(after.api, after.server.app);
    assert.deepEqual(sonra.b108, once.b108, "108 aynı");
    assert.equal(sonra.iz, 3, "iz satırları iki kez taşınmaz");
    assert.deepEqual(sonra.kart, once.kart, "taksit kartı (POS tahsilatlı) aynı");
    for (const name of ["POS Müşterisi", "Kart Müşterisi", "Ödeme Kuruluşu A.Ş."]) assert.equal(sonra.cari[name], once.cari[name], name);
    assert.equal(sonra.cari["Yenile Düzeltme Carisi"], 5000);
    // 519 (Eşleştirilecek Açılış Bakiyeleri) Ocak bakiyesi yenilemeden önce ve sonra AYNI (devrin açılış fişi 519'u kapatır; yeni carinin açılışı da fişte eşleşir).
    assert.equal(sonra.b519, once.b519, `519: önce ${once.b519}, sonra ${sonra.b519}`);
    assert.equal(sonra.mutabakat, true);
  });
});
