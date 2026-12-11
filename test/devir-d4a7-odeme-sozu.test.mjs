// 2.5.2 D4a TUR 7 — İş 1 (a) Ödeme Sözü'nün plan satırı / beklenen tarihi (d4a7-tasarim.md §1a): K'de açık, Beklenen Ödeme Tarihi (Ödeme Sözü) yeni yılda olan elle Borç Yaz kaleminin
// devri sözü taşır — planın açık kalem satırı beklenen tarihi, yeni yıl kalemi expected_date'i yazar; Vade Takip, Cari Listesi ve cari kartı devirli = devirsiz.
// İş 0 (c) sonucu: tabanda plan (plan.mjs beklenenTarih) ve uygulama (apply.mjs expected_date) DOĞRU — bu test KORUMA testidir; dişi mutasyonla gösterilir (apply'ın expected_date'i boş
// yazması ve plan okuyucunun sözü okumaması kırmızı — kanıt docs/kanit/2026-12-03/d4a7-*).
// Senaryo (girdilerden elle): M 15.11.2026 Borç Yaz 900, Vade 20.12.2026, Beklenen Ödeme Tarihi 15.01.2027; 12.12.2026 nakit tahsilat 300 → K'de açık 600, vadesi geçmiş, söz 15.01.2027.
// Kıyas N: 15.11.2026 Borç Yaz 400, Vade 30.11.2026, sözsüz → K'de açık 400, söz boş.
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3); iki TZ'de koşulur.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW, readDb } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-11-15T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const m = await must("M", api.post("/api/workspace/accounts", { name: "Sözlü Müşteri", type: "customer" }));
  const n = await must("N", api.post("/api/workspace/accounts", { name: "Sözsüz Müşteri", type: "customer" }));
  await must("Borç Yaz M", api.post(`/api/workspace/accounts/${m.id}/entries`, { kind: "debt", amount: "900", date: "2026-11-15", dueDate: "2026-12-20", expectedDate: "2027-01-15", note: "Hizmet", similarOk: true }));
  await must("Borç Yaz N", api.post(`/api/workspace/accounts/${n.id}/entries`, { kind: "debt", amount: "400", date: "2026-11-15", dueDate: "2026-11-30", note: "Hizmet", similarOk: true }));
  clock.set("2026-12-12T10:00:00+03:00");
  await must("tahsilat M", api.post(`/api/workspace/accounts/${m.id}/entries`, { kind: "in", amount: "300", date: "2026-12-12", method: "cash", note: "Kısmi", cashForce: true, similarOk: true }));
  clock.set(NOW.time);
  return { m: m.id, n: n.id };
}

/** Ada göre (kimliksiz) sayılar: Cari Listesi, cari kartı, Vade Takip. */
async function snapshot(api) {
  const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all&limit=5000"));
  const cari = {};
  for (const a of list.accounts) {
    const t = (await must("cari kartı", api.get(`/api/workspace/accounts/${a.id}`))).totals || {};
    cari[a.name] = { bakiye: a.balance, soz: a.promiseUntil, gecikmis: a.overdue, gecikmisAdet: a.overdueCount, kartBakiye: t.balance, kartGecikmis: t.overdueDebt, kartGecikmisAdet: t.overdueDebtCount };
  }
  const dues = await must("Vade Takip", api.get("/api/workspace/dues"));
  const takvim = (dues.items || [])
    .filter(item => ["invoice", "account", "plan"].includes(item.source))
    .map(item => `${item.person}|${item.dueDate ?? item.date}|${item.expectedDate ?? ""}|${item.amount ?? item.remaining}|${item.state ?? ""}`)
    .sort();
  return { cari, takvim };
}

describe("D4a TUR 7 — İş 1 (a): Ödeme Sözü (Beklenen Ödeme Tarihi) devirde planın açık kalem satırıyla taşınır; devirli = devirsiz", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let done;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz);
    kaynak = await boot({ now: NOW });
    await build(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    done = await takas(kaynak.api);
    if (done.job.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    await devirsiz?.server.close().catch(() => {});
    if (devirli) await devirli.server.close().catch(() => {});
    else await kaynak?.server.close().catch(() => {});
  });

  it("plan: M'nin açık kalemi 600, vade 20.12.2026, beklenen tarih 15.01.2027; N'nin açık kalemi 400, beklenen tarih boş", () => {
    const open = dry.preview.result.plan.newYear.cariler.flatMap(cari => cari.satirlar.filter(row => row.tur === "acik-kalem").map(row => [cari.ad, row.tutarMinor, row.vade, row.beklenenTarih])).sort();
    assert.deepEqual(open, [["Sözlü Müşteri", 60000, "2026-12-20", "2027-01-15"], ["Sözsüz Müşteri", 40000, "2026-11-30", ""]]);
  });

  it("takaslı devir 'done'; yeni yıl kalemi expected_date = 2027-01-15 (sözsüz kalemde boş)", () => {
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 800));
    const rows = readDb(devirli.server.app.config.dbPath, db => db.all("SELECT a.name, e.amount, e.due_date AS vade, e.expected_date AS soz FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' AND e.id GLOB 'devir-*-kalem-*' ORDER BY a.name"));
    assert.deepEqual(rows.map(row => [row.name, row.amount, row.vade, row.soz]), [["Sözlü Müşteri", 600, "2026-12-20", "2027-01-15"], ["Sözsüz Müşteri", 400, "2026-11-30", ""]]);
  });

  it("Vade Takip, Cari Listesi ve cari kartı devirli = devirsiz (sözlü kalem söz tarihiyle)", async () => {
    const [a, b] = [await snapshot(devirsiz.api), await snapshot(devirli.api)];
    assert.deepEqual(b, a);
    assert.deepEqual([a.cari["Sözlü Müşteri"].soz, a.cari["Sözlü Müşteri"].bakiye, a.cari["Sözlü Müşteri"].gecikmis], ["2027-01-15", 600, 600], "Cari Listesi: söz tarihi 15.01.2027, açık 600 gecikmiş");
    assert.equal(a.cari["Sözsüz Müşteri"].soz || "", "");
  });
});
