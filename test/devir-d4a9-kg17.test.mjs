// 2.5.2 D4a TUR 9 — İş 1 (KG-17 A + S-D4A2345-1 = A; BULGU-2 — BM-D4A2345-EKRAN; tasarım docs/devir/2.5.2-DEVAM/d4a9-tasarim.md §1): yıl sonu devrinden sonra YENİ YIL
// DEFTERİNDE (yevmiye, Hesap Planı Mizanı) devir satırları cari başına NET TEK açılış maddesidir — önceki yılın cirosu (Borç Toplamı / Alacak Toplamı, açık kalemler) borç / alacak
// sütunlarına taşınmaz; borçlu cari kontrol hesabının borcunda, alacaklı cari alacağında, bakiyesi sıfır cari hiç. Şüpheliye ayrılan kısım 128'de (bugünkü gibi) — devrin açılışı
// B 128 / A 519 (kontrol hesabından geçmez). Cari ekstresi iki satır ve açık kalemler AYNEN (DEVIR-PLANI G14 (3)); bakiyeler, Mutabakat ve Gelir Tablosu değişmez.
// Tabanda (D4a TUR 8 ucu): her devir satırı ayrı madde — 120 borç / alacak brüt (Borç Toplamı + açık kalemler / Alacak Toplamı + şüpheli aktarımı) — BEKLENEN NEDENLE kırmızı.
// Veri programın API'sinden (ders 17), devir programın KENDİ devriyle (test/fixtures/devir-d4a-yeni-yil.mjs); saat sahte (ders 13); sayılar yanıt gövdesinden (ders 3).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const ACC = "/api/workspace/accounts";
export const NAMES = Object.freeze({ a: "Çok Satırlı Müşteri", b: "Alacaklı Müşteri", t: "Devir Tedarikçisi", o: "Ortak Carisi", s: "Şüpheli Müşteri", z: "Kapanmış Müşteri" });

/** Küçük devir senaryosu (K = 31.12.2026; saat Ocak 2027). Dönüş: cari kimlikleri (ad → kimlik). */
export async function kg17Senaryo(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-12-20T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const ids = {};
  const type = { a: "customer", b: "customer", t: "supplier", o: "other", s: "customer", z: "customer" };
  for (const [key, name] of Object.entries(NAMES)) ids[key] = (await must(name, api.post(ACC, { name, type: type[key], registeredOn: "2026-03-01" }))).id;
  const entry = (label, id, body) => must(label, api.post(`${ACC}/${id}/entries`, { note: label, ...body }));
  const tahsil = (label, id, amount, date) => entry(label, id, { kind: "in", amount, date, method: "cash", cashForce: true });
  const ode = (label, id, amount, date) => entry(label, id, { kind: "out", amount, date, method: "cash", cashForce: true });
  await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  // A: çok satırlı borçlu müşteri (borç 6.000, tahsilat 3.500 → 2.500 borçlu; açık kalemleri var).
  await entry("A borç 1", ids.a, { kind: "debt", amount: "1000", date: "2026-03-05" });
  await entry("A borç 2", ids.a, { kind: "debt", amount: "2000", date: "2026-06-01" });
  await entry("A borç 3", ids.a, { kind: "debt", amount: "3000", date: "2026-09-01" });
  await tahsil("A tahsilat 1", ids.a, "800", "2026-07-01");
  await tahsil("A tahsilat 2", ids.a, "1700", "2026-10-01");
  await tahsil("A tahsilat 3", ids.a, "1000", "2026-12-15");
  // B: alacaklı müşteri (borç 300, tahsilat 500 → 200 alacaklı / avans).
  await entry("B borç", ids.b, { kind: "debt", amount: "300", date: "2026-04-01" });
  await tahsil("B tahsilat", ids.b, "500", "2026-05-01");
  // T: tedarikçi (Alacak Yaz 1.500, ödeme 600 → 900 alacaklı).
  await entry("T alacak", ids.t, { kind: "credit", amount: "1500", date: "2026-05-01" });
  await ode("T ödeme", ids.t, "600", "2026-08-01");
  // O: Diğer (336) — borç 400, tahsilat 100 → 300 borçlu.
  await entry("O borç", ids.o, { kind: "debt", amount: "400", date: "2026-06-10" });
  await tahsil("O tahsilat", ids.o, "100", "2026-07-10");
  // S: şüpheli müşteri — borç 1.000, 600'ü şüpheliye ayrıldı (128), kalan 400 kontrol hesabında.
  await entry("S borç", ids.s, { kind: "debt", amount: "1000", date: "2026-04-01" });
  await must("S Şüpheliye Al", api.post(`${ACC}/${ids.s}/doubtful`, { reason: "lawsuit", note: "Dava", date: "2026-09-15", amount: "600" }));
  // Z: hareketli ama K'de bakiyesi sıfır (M12 — devirde satır yok).
  await entry("Z borç", ids.z, { kind: "debt", amount: "500", date: "2026-05-01" });
  await tahsil("Z tahsilat", ids.z, "500", "2026-06-01");
  clock.set(NOW.time);
  return ids;
}

/** Hesap Planı Mizanı (from–to): hesap → { borç, alacak, bakiye } (TL; yanıt gövdesinden). */
export async function hesapMizani(api, from, to) {
  const ledger = await must("Hesap Planı Mizanı", api.get(`/api/workspace/ledger?from=${from}&to=${to}`));
  return { rows: Object.fromEntries(ledger.trial.accounts.map(row => [row.code, { debit: row.debit, credit: row.credit, balance: row.balance, opening: row.opening }])), entryCount: ledger.entryCount };
}
/** Cari Mizanı (from–to): cari adı → { Devir, Borç, Alacak, Bakiye }. */
export async function cariMizani(api, from, to) {
  const data = await must("Cari Mizanı", api.get(`/api/workspace/overview/mizan?from=${from}&to=${to}&idle=1`));
  return { rows: Object.fromEntries(data.rows.map(row => [row.name, { opening: row.opening, debit: row.debit, credit: row.credit, closing: row.closing }])), totals: data.totals };
}

describe("D4a TUR 9 — İş 1: KG-17 A — yeni yıl defterinde cari başına NET tek devir maddesi", () => {
  let devirsiz;
  let devirli;
  let ids;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    ids = await kg17Senaryo(devirsiz);
    devirli = await devirliKur(devirsiz, { K, now: NOW });
  });
  after(async () => {
    await devirli?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
  });

  it("ölçüm dökümü (İş 0 (a) tablosu; her zaman geçer)", async t => {
    const { rows } = await hesapMizani(devirli.api, "2027-01-01", "2027-12-31");
    const mizan = await cariMizani(devirli.api, "2027-01-01", "2027-12-31");
    const report = await must("Yevmiye Defteri", devirli.api.get("/api/workspace/report-center/yevmiye?from=2027-01-01&to=2027-01-01"));
    const statement = (await must("A kartı", devirli.api.get(`${ACC}/${ids.a}`))).ledger.filter(line => String(line.id || "").startsWith("devir-")).map(line => [line.date, line.label, line.note, line.debit, line.credit]);
    t.diagnostic(`DOKUM ${JSON.stringify({ hesap: Object.fromEntries(["120", "128", "320", "336", "519"].map(code => [code, rows[code]])), cariMizani: mizan.rows, cariMizaniToplam: mizan.totals, yevmiyeOzet: report.summary, yevmiye: report.rows, ekstreA: statement })}`);
  });

  it("yeni yıl Hesap Planı Mizanı: 120 / 320 / 336 cari başına net (borçlu borçta, alacaklı alacakta), 128 şüpheli payı, 519 karşısı", async () => {
    const { rows } = await hesapMizani(devirli.api, "2027-01-01", "2027-12-31");
    const pick = code => ({ debit: rows[code]?.debit ?? 0, credit: rows[code]?.credit ?? 0, balance: rows[code]?.balance ?? 0 });
    // 120: A 2.500 + O değil (336) + S 400 borçlu = 2.900 borç; B 200 alacaklı → alacak 200.
    assert.deepEqual(pick("120"), { debit: 2900, credit: 200, balance: 2700 });
    assert.deepEqual(pick("320"), { debit: 0, credit: 900, balance: -900 });
    assert.deepEqual(pick("336"), { debit: 300, credit: 0, balance: 300 });
    assert.deepEqual(pick("128"), { debit: 600, credit: 0, balance: 600 });
  });

  it("devir gününün Yevmiye Defteri: cari başına TEK madde (A, B, T, O, S — Z yok); şüpheli açılışı B 128 / A 519", async () => {
    const report = await must("Yevmiye Defteri", devirli.api.get("/api/workspace/report-center/yevmiye?from=2027-01-01&to=2027-01-01"));
    const rows = report.rows || report.data?.rows || [];
    const cari = rows.filter(row => row[1] === "Cari (devir açılışı)" || /^Cari \((borç|alacak) yaz\)$/.test(row[1]));
    // Her maddenin iki satırı var (B CH / A 519 ya da B 519 / A CH).
    const parties = devirli.store.all("SELECT COUNT(DISTINCT account_id) AS n FROM account_entries WHERE devir_run <> '' AND id NOT LIKE 'devir-%-supheli-%'")[0].n;
    assert.equal(parties, 5, "devir satırı olan cari: A, B, T, O, S");
    const devirRows = devirli.store.all("SELECT COUNT(*) AS n FROM account_entries WHERE devir_run <> '' AND id NOT LIKE 'devir-%-supheli-%'")[0].n;
    assert.ok(devirRows > parties, `devir satırı (${devirRows}) cariden fazla — ekstre iki satır + açık kalemler (satırlar DEĞİŞMEZ)`);
    assert.equal(cari.length, parties * 2, `cari devir maddesi satırları: ${JSON.stringify(cari)}`);
    assert.ok(cari.every(row => row[1] === "Cari (devir açılışı)"), JSON.stringify(cari));
    const doubtful = rows.filter(row => row[1] === "Şüpheli Alacak Devir Açılışı").map(row => [row[3], row[4], row[5]]);
    assert.deepEqual(doubtful, [["128", "600,00 TL", ""], ["519", "", "600,00 TL"]]);
  });

  it("cari ekstresi iki satır (Borç Toplamı / Alacak Toplamı) AYNEN; bakiye devirsizle aynı", async () => {
    const card = await must("A kartı", devirli.api.get(`${ACC}/${ids.a}`));
    const devirLines = card.ledger.filter(line => String(line.id || "").startsWith("devir-"));
    assert.ok(devirLines.some(line => /Borç Toplamı/.test(line.label || line.note || "")) || devirLines.length >= 2, JSON.stringify(devirLines.map(line => [line.label, line.note, line.debit, line.credit])));
    const base = await must("A kartı devirsiz", devirsiz.api.get(`${ACC}/${ids.a}`));
    assert.equal(card.totals.balance, base.totals.balance);
  });

  it("yeni yıl Mutabakat yeşil; Gelir Tablosu hesaplarında (6xx) devirden gelen tutar yok", async () => {
    const result = await must("Mutabakat", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual(result.checks.filter(check => !check.ok).map(check => check.code), []);
    const { rows } = await hesapMizani(devirli.api, "2027-01-01", "2027-12-31");
    const pnl = Object.entries(rows).filter(([code, row]) => /^[67]/.test(code) && (row.debit || row.credit));
    assert.deepEqual(pnl, []);
  });
});
