// 2.5.2 BKT-2 + Mİ-2 küçük tur — S-GRT-1 = A ve dar kontrolün yaşayan M26 mutantı (D BM-DKMB-1).
// KULLANICI KARARI (03.12.2026 05:55 UTC, D BM-SORU-2, AYNEN): "S-GRT-1 = A — 'Grup Bazında Tahsilat ve Gecikme' raporunun 'Tahsilat' sütunu ve TOPLAM'ı Excel'den gelen
// açılışı (Önceden Ödenen) İÇERİR ('Önceden Ödenen (Açılış)' sütunu Nakit / POS / Havale / Çek / Senet gibi kırılım olarak kalır; kırılımların toplamı = Tahsilat);
// Cari ekranındaki Grup Özeti de AYNI kural (ekran = PDF = Excel); örnekte üç rapor 600 (Cari Bazında Tahsilat 600; Taksit Tahsilatları 500 yalnız taksit tarafı olduğu
// için ayrı kalır)."  03.10.2026 kalıcı kararı: "Tahsilat raporlarında toplam Excel'den gelen açılışı (önceden ödenen) DAHİL eder; Kasa raporları değişmez".
// Beklenen sayılar ELLE (ders 5): ana oturumun soru örneği (A Grubu: Excel'den 1.200 TL / 4 taksit, Ödenen 300; karttan 200 nakit; ikinci cari 100 nakit) + bu turun ekleri
// (alt grup, yalnız açılışı olan Grupsuz cari, dönem dışı açılış, boş dönem). Açılış yükleme gününde (bugün) sayılır — Cari Bazında Tahsilat'ın satır tarihi kuralı.
// Veri programın API'siyle kurulur; sayılar yanıt gövdesinden ve veri tabanından (ders 3, 12). Sahte saat (ders 13); iki saat diliminde koşulur (TZ=UTC, Europe/Istanbul).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const TODAY = "2026-10-20"; // salı
const NOW = `${TODAY}T12:00:00+03:00`;
const unwrap = response => ({ ...response, data: response.data && typeof response.data === "object" && "ok" in response.data ? (response.data.ok ? response.data.data : response.data) : response.data });
const steppingClock = (start = NOW, step = 7) => {
  let at = Date.parse(start);
  return () => (at += step);
};
const num = cell => {
  const raw = String(cell ?? "").replace(/−/g, "-");
  const negative = raw.trim().startsWith("-");
  const value = Number(raw.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  return negative ? -value : value;
};
const r2 = value => Math.round(value * 100) / 100;
const WAYS = ["Nakit", "POS", "Havale / EFT", "Çek", "Senet", "Önceden Ödenen (Açılış)"];

async function boot() {
  const server = await startTestServer({ now: steppingClock(), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const client = await loginAdmin(server);
  const api = { get: async url => unwrap(await client.get(url)), post: async (url, body) => unwrap(await client.post(url, body)), put: async (url, body) => unwrap(await client.put(url, body)), del: async url => unwrap(await client.del(url)) };
  const must = async (label, promise) => {
    const res = await promise;
    assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    return res.data;
  };
  await api.post("/api/workspace/bank/setup/dismiss", {});
  return { server, client, api, must, store: server.app.store };
}

describe("S-GRT-1 = A — grup raporu ve Grup Özeti'nin Tahsilat'ı Excel açılışını içerir", () => {
  let h;
  const ids = {};
  before(async () => {
    h = await boot();
    const { api, must } = h;
    const group = async (name, parentId = "") => (await must(`grup ${name}`, api.post("/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
    ids.A = await group("A Grubu");
    ids.A1 = await group("1. Sınıf", ids.A);
    ids.B = await group("B Grubu");
    const excel = async (name, phone, total, count, paid) => {
      const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen"], [name, phone, total, count, "05.11.2026", paid]];
      const preview = await must(`önizleme ${name}`, api.post("/api/workspace/plans/import/preview", { matrix }));
      await must(`içe aktarım ${name}`, api.post("/api/workspace/plans/import", { matrix, headerAt: preview.headerAt, roles: preview.roles, fileName: "taksit.xlsx" }));
      return h.store.get("SELECT id, phone FROM accounts WHERE name = ? AND deleted_at IS NULL", name);
    };
    // A Grubu › 1. Sınıf: Excel Veli — Excel'den 1.200 / 4 taksit, Ödenen 300 (açılış, yükleme günü bugün) + karttan 200 nakit (bugün).
    ids.veli = await excel("Excel Veli", "0533 777 30 01", "1.200", "4", "300");
    await must("Veli → A › 1. Sınıf", api.put(`/api/workspace/accounts/${ids.veli.id}`, { name: "Excel Veli", type: "customer", registeredOn: "2026-01-05", phone: ids.veli.phone, groupId: ids.A, subgroupId: ids.A1 }));
    ids.veliPlan = h.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", ids.veli.id);
    await must("kart tahsilat 200", api.post(`/api/workspace/plans/${ids.veliPlan.id}/entries`, { kind: "in", amount: "200", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    // A Grubu (alt grubu yok → Alt Grupsuz): Nakit Naci — bugün 100 nakit, dün 50 nakit.
    ids.naci = await must("Nakit Naci", api.post("/api/workspace/accounts", { name: "Nakit Naci", type: "customer", registeredOn: "2026-01-05", phone: "0532 777 40 99", groupId: ids.A }));
    await must("Naci 100", api.post(`/api/workspace/accounts/${ids.naci.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    await must("Naci dün 50", api.post(`/api/workspace/accounts/${ids.naci.id}/entries`, { kind: "in", amount: "50", method: "cash", date: "2026-10-19", cashForce: true, similarOk: true }));
    // Grupsuz: Açılış Ayşe — YALNIZ açılış (Excel'den 600 / 3, Ödenen 150), başka tahsilat yok.
    ids.ayse = await excel("Açılış Ayşe", "0533 777 30 02", "600", "3", "150");
  });
  after(async () => h?.server.close());

  const report = async (id, query = "") => h.must(`${id} ${query}`, h.api.get(`/api/workspace/report-center/${id}?${query}`));
  const col = (data, name) => data.headers.indexOf(name);
  const rowNamed = (data, name) => data.rows.find(row => row[0] === name);
  const footerOf = data => data.footers?.[0] || data.footer;
  const cell = (data, row, name) => (col(data, name) >= 0 && row ? num(row[col(data, name)]) : 0);
  const summary = query => h.must(`grup özeti ${query}`, h.api.get(`/api/workspace/accounts/group-summary?status=all&${query}`));
  const listOf = query => h.must(`liste ${query}`, h.api.get(`/api/workspace/accounts?limit=5000&status=all&${query}`));

  it("ön koşul (veri tabanı): açılışlar yükleme gününde (bugün) — Veli 300, Ayşe 150; karttan 200, Naci 100 + dün 50", () => {
    const openings = h.store.all("SELECT a.name, e.date, e.amount FROM plan_entries e JOIN plans p ON p.id = e.plan_id JOIN accounts a ON a.id = p.account_id WHERE e.opening = 1 ORDER BY a.name");
    assert.deepEqual(openings.map(row => [row.name, row.date, row.amount]), [["Açılış Ayşe", TODAY, 150], ["Excel Veli", TODAY, 300]]);
    assert.equal(h.store.get("SELECT SUM(amount) AS s FROM plan_entries WHERE kind = 'in' AND opening = 0").s, 200);
    assert.equal(h.store.get("SELECT SUM(amount) AS s FROM account_entries WHERE kind = 'in'").s, 150);
  });

  it("KARARIN ÖRNEĞİ (A Grubu, Bugün): grup raporu Tahsilat 600 = Cari Bazında Tahsilat 600 = Grup Özeti 600; Taksit Tahsilatları 500 (DEĞİŞMEZ)", async () => {
    const q = `from=${TODAY}&to=${TODAY}`;
    const g = await report("grup-tahsilat-gecikme", q);
    const a = rowNamed(g, "A Grubu");
    assert.deepEqual([cell(g, a, "Tahsilat"), cell(g, a, "Nakit"), cell(g, a, "Önceden Ödenen (Açılış)")], [600, 300, 300], "grup raporu A: Tahsilat 600 = Nakit 300 + Önceden Ödenen 300 (önce 300)");
    const c = await report("cari-tahsilat", `${q}&group=${ids.A}`);
    assert.equal(num(footerOf(c)[col(c, "Toplam")]), 600, "Cari Bazında Tahsilat (A) 600");
    const s = await summary(`period=range&from=${TODAY}&to=${TODAY}`);
    const sa = s.groups.find(row => row.name === "A Grubu");
    assert.deepEqual([sa.collected.total, sa.collected.cash, sa.collected.opening], [600, 300, 300], "Grup Özeti A 600");
    const t = await report("taksit-tahsilatlari", `${q}&group=${ids.A}`);
    assert.equal(num(footerOf(t)[col(t, "Tutar")]), 500, "Taksit Tahsilatları (A) 500 — yalnız taksit tarafı (karttaki 200 + açılış 300)");
  });

  it("ELLE Bugün: alt grup, Alt Grupsuz, yalnız açılışlı Grupsuz, TOPLAM; kırılımlar = Tahsilat; alt gruplar = grup", async () => {
    const g = await report("grup-tahsilat-gecikme", `from=${TODAY}&to=${TODAY}`);
    const pick = name => {
      const row = name === "TOPLAM" ? footerOf(g) : rowNamed(g, name);
      return [name, cell(g, row, "Cari"), cell(g, row, "Tahsilat"), cell(g, row, "Nakit"), cell(g, row, "Önceden Ödenen (Açılış)")];
    };
    assert.deepEqual(["A Grubu", "   › 1. Sınıf", "   › Alt Grupsuz", "B Grubu", "Grupsuz", "TOPLAM"].map(pick), [
      ["A Grubu", 2, 600, 300, 300],
      ["   › 1. Sınıf", 1, 500, 200, 300],
      ["   › Alt Grupsuz", 1, 100, 100, 0],
      ["B Grubu", 0, 0, 0, 0],
      ["Grupsuz", 1, 150, 0, 150],
      ["TOPLAM", 3, 750, 300, 450],
    ]);
    for (const row of [...g.rows, footerOf(g)]) assert.equal(r2(WAYS.reduce((acc, name) => acc + cell(g, row, name), 0)), cell(g, row, "Tahsilat"), `${row[0]}: kırılımlar = Tahsilat`);
    const summaryCard = Object.fromEntries(g.summary);
    assert.deepEqual([num(summaryCard.Tahsilat), num(summaryCard["Önceden Ödenen (Açılış)"])], [750, 450], "özet kartı Tahsilat açılış dahil, açılış ayrıca");
  });

  it("dönem dışı açılış: Dün ve 01.01–19.10 açılışı içermez (yükleme günü bugün); boş dönem 0, açılış sütunu yok", async () => {
    for (const [label, q, expected] of [["Dün", "preset=yesterday", 50], ["01.01–19.10", "from=2026-01-01&to=2026-10-19", 50], ["Bu Yıl", "preset=thisYear", 800], ["Bu Hafta", "preset=thisWeek", 800]]) {
      const g = await report("grup-tahsilat-gecikme", q);
      const c = await report("cari-tahsilat", q);
      assert.equal(num(footerOf(g)[col(g, "Tahsilat")]), expected, `${label}: grup raporu TOPLAM Tahsilat`);
      assert.equal(num(footerOf(c)[col(c, "Toplam")]), expected, `${label}: Cari Bazında Tahsilat Toplam = grup raporu`);
      if (expected === 50) assert.equal(col(g, "Önceden Ödenen (Açılış)"), -1, `${label}: dönemde açılış yok → sütun yok`);
    }
    const bos = await report("grup-tahsilat-gecikme", "from=2025-03-01&to=2025-03-31");
    assert.deepEqual([num(footerOf(bos)[col(bos, "Tahsilat")]), col(bos, "Önceden Ödenen (Açılış)")], [0, -1]);
  });

  it("Grup Özeti (ekran yanıtı + PDF + Excel): Tahsilat açılış dahil; 'Tahsilat · N cari' yalnız açılışı olan cariyi de sayar; Liste'nin Tahsilat'ı da açılış dahil (S-BKT2-1 = A)", async () => {
    const s = await summary(`period=range&from=${TODAY}&to=${TODAY}`);
    const byName = Object.fromEntries(s.groups.map(row => [row.name, row]));
    assert.deepEqual(byName["A Grubu"].subgroups.map(sub => [sub.name, sub.collected.total, sub.collected.opening]), [["1. Sınıf", 500, 300], ["Alt Grupsuz", 100, 0]]);
    assert.deepEqual([byName.Grupsuz.collected.total, byName.Grupsuz.collected.opening], [150, 150]);
    assert.deepEqual([s.totals.collected.total, s.totals.collected.opening, s.totals.collectedCount], [750, 450, 3]);
    const list = await listOf(`period=range&from=${TODAY}&to=${TODAY}`);
    // 2.5.2 S-BKT2-1 = A (kullanıcı 03.12.2026 11:15 UTC; BEKLENTİ BİLEREK DEĞİŞTİ — ders 28): Liste'nin Tahsilat'ı da açılışı içerir → Grup Özeti ile aynı
    // (önce [300, 450, 2] — açılış hariç; BKT-2'de "KULLANICIYA SORULMALI" idi).
    assert.deepEqual([list.totals.collected.total, list.totals.collected.opening, list.totals.collectedCount], [750, 450, 3], "Liste: Tahsilat açılış dahil = Grup Özeti (S-BKT2-1 = A)");
    const { pdfText, xlsxRows } = await import("./fixtures/rapor-dosya-oku.mjs");
    const rows = xlsxRows((await h.client.raw("GET", `/api/workspace/accounts/group-summary.xlsx?status=all&period=range&from=${TODAY}&to=${TODAY}&title=Cari`)).buffer);
    const head = rows.findIndex(row => row[0] === "Grup");
    const tahsilat = rows[head].indexOf("Tahsilat");
    assert.deepEqual(["A Grubu", "Grupsuz", "TOPLAM"].map(name => num(rows.find(row => row[0] === name)[tahsilat])), [600, 150, 750], "Grup Özeti Excel = ekran");
    const pdf = pdfText((await h.client.raw("GET", `/api/workspace/accounts/group-summary.pdf?status=all&period=range&from=${TODAY}&to=${TODAY}&title=Cari`)).buffer);
    assert.ok(/750,00 TL/.test(pdf), "Grup Özeti PDF'inde TOPLAM Tahsilat 750,00 TL");
    const g = await report("grup-tahsilat-gecikme", `from=${TODAY}&to=${TODAY}`);
    const gx = xlsxRows((await h.client.raw("GET", `/api/workspace/report-center/grup-tahsilat-gecikme/xlsx?from=${TODAY}&to=${TODAY}`)).buffer);
    const gh = gx.findIndex(row => row[0] === "Grup");
    assert.equal(num(gx.find(row => row[0] === "TOPLAM")[gx[gh].indexOf("Tahsilat")]), num(footerOf(g)[col(g, "Tahsilat")]), "grup raporu Excel TOPLAM = ekran (750)");
    const gp = pdfText((await h.client.raw("GET", `/api/workspace/report-center/grup-tahsilat-gecikme/pdf?from=${TODAY}&to=${TODAY}`)).buffer);
    assert.ok(/750,00 TL/.test(gp), "grup raporu PDF'inde 750,00 TL");
  });

  it("ÇAPRAZ (her grup seçeneği × dönem): Cari Bazında Tahsilat Toplam = grup raporu satırının Tahsilat'ı = Grup Özeti satırı", async () => {
    const options = [["", "TOPLAM"], [`group=${ids.A}`, "A Grubu"], [`group=${ids.A}&subgroup=${ids.A1}`, "   › 1. Sınıf"], [`group=${ids.A}&subgroup=__none`, "   › Alt Grupsuz"], [`group=${ids.B}`, "B Grubu"], ["group=__none", "Grupsuz"]];
    for (const [q, from, to] of [["today", TODAY, TODAY], ["yesterday", "2026-10-19", "2026-10-19"], ["thisYear", "2026-01-01", "2026-12-31"]]) {
      const g = await report("grup-tahsilat-gecikme", `from=${from}&to=${to}`);
      const s = await summary(`period=range&from=${from}&to=${to}`);
      const flat = new Map([["TOPLAM", s.totals], ...s.groups.flatMap(row => [[row.name, row], ...row.subgroups.map(sub => [`   › ${sub.name}`, sub])])]);
      for (const [query, name] of options) {
        const c = await report("cari-tahsilat", `from=${from}&to=${to}${query ? `&${query}` : ""}`);
        const total = c.rows.length ? num(footerOf(c)[col(c, "Toplam")]) : 0;
        const row = name === "TOPLAM" ? footerOf(g) : rowNamed(g, name);
        assert.equal(total, cell(g, row, "Tahsilat"), `${q}/${name}: Cari Bazında Tahsilat = grup raporu`);
        assert.equal(total, flat.get(name)?.collected.total ?? 0, `${q}/${name}: = Grup Özeti`);
      }
    }
  });
});

// M26 (dar kontrol D-1; `scratchpad/dk-mb/d3/grup-sil-api.mjs` — ulaşılabilir durum): carinin taksit kartı BAŞKA gruba taşınır, carinin grubu (kartı kalmadığı için) arayüzün
// API'siyle silinir → carinin bağı silinmiş gruba kalır, görünen grubu yok → Grupsuz. Geciken taksitleri grup raporunda Grupsuz satırında sayılır (Geciken Taksitler
// group=__none ve Grup Özeti ile aynı). Mutant (`account.groupId || NO_GROUP`) taksitleri silinmiş grubun kimliğine yazar → Grupsuz 0, TOPLAM 0.
describe("M26 — grubu silinen carinin geciken taksitleri grup raporunda Grupsuz'da", () => {
  let h;
  before(async () => {
    h = await boot();
    const { api, must } = h;
    const D = (await must("D", api.post("/api/workspace/plans/groups", { name: "D Silinecek" }))).id;
    const D1 = (await must("D1", api.post("/api/workspace/plans/groups", { name: "D1", parentId: D }))).id;
    const K = (await must("K", api.post("/api/workspace/plans/groups", { name: "K Kart Grubu" }))).id;
    const c = await must("cari", api.post("/api/workspace/accounts", { name: "Deniz D", type: "customer", registeredOn: "2026-01-05", phone: "0532 777 50 01", groupId: D, subgroupId: D1 }));
    const p = await must("kart", api.post("/api/workspace/plans", { accountId: c.id, name: "Deniz D", total: "900", mode: "auto", count: "3", firstDue: "2026-07-01", registeredOn: "2026-06-01", everyMonths: "1" }));
    await must("kartı K'ya taşı", api.put(`/api/workspace/plans/${p.id}`, { groupId: K, subgroupId: "" }));
    await must("D1'i sil", api.del(`/api/workspace/plans/groups/${D1}`));
    await must("D'yi sil", api.del(`/api/workspace/plans/groups/${D}`));
    h.cari = c;
    h.D = D;
  });
  after(async () => h?.server.close());

  it("veri tabanı: carinin bağı silinmiş gruba; 3 taksit gecikmiş (900)", () => {
    const row = h.store.get("SELECT group_id AS g FROM accounts WHERE id = ?", h.cari.id);
    assert.equal(row.g, h.D);
    assert.equal(h.store.get("SELECT COUNT(*) AS n FROM plan_groups WHERE id = ?", h.D).n, 0);
  });

  it("grup raporu Grupsuz: Geciken Taksit 3 / 900; TOPLAM 3 = Geciken Taksitler (Grupsuz) = Grup Özeti", async () => {
    const g = (await h.must("grup raporu", h.api.get("/api/workspace/report-center/grup-tahsilat-gecikme?preset=thisYear")));
    const col = name => g.headers.indexOf(name);
    const none = g.rows.find(row => row[0] === "Grupsuz");
    assert.deepEqual([num(none[col("Cari")]), num(none[col("Geciken Taksit")]), num(none[col("Geciken Taksit Tutarı")])], [1, 3, 900], "Grupsuz satırı (mutantta 0 / 0)");
    const foot = g.footers[0];
    assert.deepEqual([num(foot[col("Geciken Taksit")]), num(foot[col("Geciken Taksit Tutarı")])], [3, 900], "TOPLAM");
    const late = await h.must("Geciken Taksitler Grupsuz", h.api.get("/api/workspace/report-center/geciken-taksitler?group=__none"));
    assert.equal(late.rows.length, 3, "Geciken Taksitler (Grupsuz) 3 satır");
    const s = await h.must("Grup Özeti", h.api.get("/api/workspace/accounts/group-summary?period=range&from=2026-01-01&to=2026-12-31&status=all"));
    assert.equal(s.groups.find(row => row.name === "Grupsuz").lateInstallments, 3, "Grup Özeti Grupsuz geciken 3");
  });
});
