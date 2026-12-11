// 2.5.2 BKT-3 küçük tur — S-BKT2-1 = A (Cari Listesi'nin Tahsilat'ı Excel açılışını içerir) ve BKT-2 dar kontrolünün ORTA-2'si (Grup Özeti'nde 'Bu Dönemde Ödeme Yapanlar'
// TOPLAM'ı değiştiriyordu).
// KULLANICI KARARI (03.12.2026 11:15 UTC, iş listesi D, AYNEN): "S-BKT2-1 = A ... Cari Listesi de S-GRT-1 = A ile aynı kurala geçer — cari başına Tahsilat sütunu ve Tahsilat kartı
// Excel'den gelen açılışı (Önceden Ödenen) İÇERİR (örnekte 300 → 600), yalnız açılışı olan cari 'Bu Dönemde Ödeme Yapanlar' süzgecinde görünür, Grup Özeti satırı = süzülmüş
// Liste kartı (2.5.1'deki eşitlik geri gelir); dayanak 03.10.2026 kalıcı kararı." 03.10.2026: "Tahsilat raporlarında toplam Excel'den gelen açılışı (önceden ödenen) DAHİL eder;
// Kasa raporları değişmez". S-UZ-1 = A (27.11): devirle gelen açılış tahsilat raporlarına GİRMEZ.
// Beklenen sayılar ELLE (ders 5): BKT-2'nin örneği (A Grubu: Excel Veli 1.200 / 4, Ödenen 300 + karttan 200 nakit; Nakit Naci 100 bugün + 50 dün; Grupsuz Açılış Ayşe yalnız açılış
// 150) ve dar kontrolün ORTA-2 örneği (`scratchpad/dk-bkt2/grt-api.mjs`: Tümü 1.255 / 7 cari, Aktif 1.005, B Grubu 410). Veri programın API'siyle kurulur; sayılar yanıt
// gövdesinden ve veri tabanından (ders 3, 12). Sahte saat (ders 13); iki saat diliminde koşulur (TZ=UTC, Europe/Istanbul).
// Tabanda (t252-bkt3-taban) BEKLENEN NEDENLE kırmızı: Liste A Grubu 300 (açılış hariç), 'Ödeme Yapanlar'da Ayşe yok, Grup Özeti işaretli 600 / 2 ≠ işaretsiz 1.255 / 7.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";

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
const KEYS = ["cash", "card", "bank", "cheque", "note", "other", "opening"];
const XLSX_WAYS = ["Nakit", "POS", "Havale / EFT", "Çek", "Senet", "Diğer", "Önceden Ödenen (Açılış)"];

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
  const h = { server, client, api, must, store: server.app.store };
  h.group = async (name, parentId = "") => (await must(`grup ${name}`, api.post("/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
  h.excel = async (name, phone, total, count, paid) => {
    const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen"], [name, phone, total, count, "05.11.2026", paid]];
    const preview = await must(`önizleme ${name}`, api.post("/api/workspace/plans/import/preview", { matrix }));
    await must(`içe aktarım ${name}`, api.post("/api/workspace/plans/import", { matrix, headerAt: preview.headerAt, roles: preview.roles, fileName: "taksit.xlsx" }));
    return h.store.get("SELECT id, phone, name FROM accounts WHERE phone = ? AND deleted_at IS NULL", phone);
  };
  h.setGroup = (acc, groupId, subgroupId = "", extra = {}) => must(`grup ${acc.name}`, api.put(`/api/workspace/accounts/${acc.id}`, { name: acc.name, type: "customer", registeredOn: "2026-01-05", phone: acc.phone, groupId, subgroupId, ...extra }));
  h.planOf = acc => h.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", acc.id);
  h.listOf = query => must(`liste ${query}`, api.get(`/api/workspace/accounts?limit=5000&${query}`));
  h.summary = query => must(`grup özeti ${query}`, api.get(`/api/workspace/accounts/group-summary?${query}`));
  h.report = (id, query) => must(`${id} ${query}`, api.get(`/api/workspace/report-center/${id}?${query}`));
  return h;
}
const footerOf = data => data.footers?.[0] || data.footer;
const col = (data, name) => data.headers.indexOf(name);
const pickC = c => [c.total, ...KEYS.map(key => c[key])];
const ways = c => r2(KEYS.reduce((acc, key) => acc + (c[key] || 0), 0));

describe("S-BKT2-1 = A — Cari Listesi'nin Tahsilat'ı (satır, kart, TOPLAM, N cari, 'Bu Dönemde Ödeme Yapanlar', PDF, Excel) Excel açılışını İÇERİR", () => {
  let h;
  const ids = {};
  before(async () => {
    h = await boot();
    ids.A = await h.group("A Grubu");
    ids.A1 = await h.group("1. Sınıf", ids.A);
    ids.B = await h.group("B Grubu");
    ids.veli = await h.excel("Excel Veli", "0533 777 30 01", "1.200", "4", "300");
    await h.setGroup(ids.veli, ids.A, ids.A1);
    await h.must("kart tahsilat 200", h.api.post(`/api/workspace/plans/${h.planOf(ids.veli).id}/entries`, { kind: "in", amount: "200", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    ids.naci = await h.must("Nakit Naci", h.api.post("/api/workspace/accounts", { name: "Nakit Naci", type: "customer", registeredOn: "2026-01-05", phone: "0532 777 40 99", groupId: ids.A }));
    await h.must("Naci 100", h.api.post(`/api/workspace/accounts/${ids.naci.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    await h.must("Naci dün 50", h.api.post(`/api/workspace/accounts/${ids.naci.id}/entries`, { kind: "in", amount: "50", method: "cash", date: "2026-10-19", cashForce: true, similarOk: true }));
    ids.ayse = await h.excel("Açılış Ayşe", "0533 777 30 02", "600", "3", "150");
  });
  after(async () => h?.server.close());

  it("ön koşul (veri tabanı): açılışlar yükleme gününde (bugün) — Veli 300, Ayşe 150; karttan 200, Naci 100 + dün 50", () => {
    const openings = h.store.all("SELECT a.name, e.date, e.amount, e.devir_run AS run FROM plan_entries e JOIN plans p ON p.id = e.plan_id JOIN accounts a ON a.id = p.account_id WHERE e.opening = 1 ORDER BY a.name");
    assert.deepEqual(openings.map(row => [row.name, row.date, row.amount, row.run]), [["Açılış Ayşe", TODAY, 150, ""], ["Excel Veli", TODAY, 300, ""]]);
    assert.equal(h.store.get("SELECT SUM(amount) AS s FROM plan_entries WHERE kind = 'in' AND opening = 0").s, 200);
    assert.equal(h.store.get("SELECT SUM(amount) AS s FROM account_entries WHERE kind = 'in'").s, 150);
  });

  it("KARARIN ÖRNEĞİ (A Grubu, Bugün): Liste kartı 600 (önce 300) = Grup Özeti A 600 = grup raporu 600 = Cari Bazında Tahsilat 600; Taksit Tahsilatları 500 DEĞİŞMEZ", async () => {
    const q = `period=range&from=${TODAY}&to=${TODAY}`;
    const list = await h.listOf(`status=all&group=${ids.A}&${q}`);
    assert.deepEqual([list.totals.collected.total, list.totals.collected.cash, list.totals.collected.opening, list.totals.collectedCount], [600, 300, 300, 2], "Liste A Grubu kartı: Tahsilat 600 = Nakit 300 + Önceden Ödenen 300 · 2 cari (taban: 300)");
    const veli = list.accounts.find(item => item.id === ids.veli.id);
    assert.deepEqual([veli.collected.total, veli.collected.cash, veli.collected.opening], [500, 200, 300], "Veli satırı 500 (taban 200)");
    const s = await h.summary(`status=all&${q}`);
    const sa = s.groups.find(row => row.name === "A Grubu");
    assert.deepEqual([sa.collected.total, sa.count], [600, 2], "Grup Özeti A Grubu");
    const g = await h.report("grup-tahsilat-gecikme", `from=${TODAY}&to=${TODAY}`);
    assert.equal(num(g.rows.find(row => row[0] === "A Grubu")[col(g, "Tahsilat")]), 600, "grup raporu A Grubu");
    const c = await h.report("cari-tahsilat", `from=${TODAY}&to=${TODAY}&group=${ids.A}`);
    assert.equal(num(footerOf(c)[col(c, "Toplam")]), 600, "Cari Bazında Tahsilat (A)");
    const t = await h.report("taksit-tahsilatlari", `from=${TODAY}&to=${TODAY}&group=${ids.A}`);
    assert.equal(num(footerOf(t)[col(t, "Tutar")]), 500, "Taksit Tahsilatları (A) 500 — tanımı DEĞİŞMEZ");
  });

  it("Tümü, Bugün: kart 750 · 3 cari (taban 300 · 2); Ayşe (yalnız açılış) satırı 150; kırılımların toplamı = Tahsilat (satır ve kart)", async () => {
    const list = await h.listOf(`status=all&period=today`);
    assert.deepEqual(pickC(list.totals.collected), [750, 300, 0, 0, 0, 0, 0, 450]);
    assert.equal(list.totals.collectedCount, 3, "Tahsilat · 3 cari (yalnız açılışı olan Ayşe sayılır)");
    const ayse = list.accounts.find(item => item.id === ids.ayse.id);
    assert.deepEqual([ayse.collected.total, ayse.collected.opening], [150, 150]);
    for (const item of [...list.accounts.filter(row => row.collected), { name: "kart", collected: list.totals.collected }]) assert.equal(ways(item.collected), item.collected.total, `${item.name}: kırılımlar = Tahsilat`);
    // Öbür sütunlar DEĞİŞMEZ: bakiye / taksitten kalan / gecikmiş (açılış öncesi = sonrası; Tahsilat Dönemi Yok ile aynı).
    const plain = await h.listOf("status=all");
    for (const item of list.accounts) {
      const other = plain.accounts.find(row => row.id === item.id);
      assert.deepEqual([item.balance, item.planRemaining, item.overdue, item.debit, item.credit], [other.balance, other.planRemaining, other.overdue, other.debit, other.credit], `${item.name}: öbür sütunlar aynı`);
      assert.equal(other.collected, undefined, "dönemsiz listede Tahsilat yok");
    }
  });

  it("'Bu Dönemde Ödeme Yapanlar': yalnız açılışı olan Ayşe GÖRÜNÜR; kart / N cari süzgeçsizle AYNI (taban: Ayşe yok)", async () => {
    const all = await h.listOf("status=all&period=today");
    const paid = await h.listOf("status=all&period=today&paid=1");
    assert.deepEqual(paid.accounts.map(item => item.name).sort(), ["Açılış Ayşe", "Excel Veli", "Nakit Naci"]);
    assert.deepEqual([paid.totals.collected.total, paid.totals.collectedCount, paid.totals.count], [750, 3, 3]);
    assert.deepEqual([all.totals.collected.total, all.totals.collectedCount], [paid.totals.collected.total, paid.totals.collectedCount]);
    const grupsuz = await h.listOf("status=all&period=today&paid=1&group=__none");
    assert.deepEqual([grupsuz.accounts.map(item => item.name), grupsuz.totals.collected.total], [["Açılış Ayşe"], 150], "Grupsuz + Ödeme Yapanlar");
  });

  it("dönem: Dün 50 (açılış dönem dışı); Bu Hafta / Bu Ay / Tarih Aralığı 800; yükleme gününden önceki aralık 50; boş dönem 0 / 0 cari", async () => {
    for (const [label, q, expected, count] of [["Dün", "period=yesterday", 50, 1], ["Bu Hafta", "period=week", 800, 3], ["Bu Ay", "period=month", 800, 3], ["01.01–19.10", "period=range&from=2026-01-01&to=2026-10-19", 50, 1], ["Bu Yıl", "period=range&from=2026-01-01&to=2026-12-31", 800, 3], ["boş", "period=range&from=2025-03-01&to=2025-03-31", 0, 0]]) {
      const list = await h.listOf(`status=all&${q}`);
      const paid = await h.listOf(`status=all&${q}&paid=1`);
      assert.deepEqual([list.totals.collected.total, list.totals.collectedCount], [expected, count], `${label}: Liste kartı`);
      assert.deepEqual([paid.totals.collected.total, paid.accounts.length], [expected, count], `${label}: Ödeme Yapanlar`);
      const s = await h.summary(`status=all&${q}`);
      assert.deepEqual([s.totals.collected.total, s.totals.collectedCount], [expected, count], `${label}: Grup Özeti TOPLAM = Liste kartı`);
    }
  });

  it("Grup Özeti satırı = o gruba süzülmüş Liste kartı (Tahsilat ve N cari) — her grup / alt grup / Alt Grupsuz / Grupsuz × işaretli / işaretsiz × dönem", async () => {
    for (const period of ["period=today", "period=yesterday", "period=week", "period=range&from=2026-01-01&to=2026-12-31"]) {
      for (const paid of ["", "&paid=1"]) {
        const s = await h.summary(`status=all&${period}${paid}`);
        const rows = s.groups.flatMap(row => [[row, `group=${row.kind === "none" ? "__none" : row.id}`], ...row.subgroups.map(sub => [sub, `group=${row.id}&subgroup=${sub.kind === "none" ? "__none" : sub.id}`])]);
        for (const [row, filter] of rows) {
          const list = await h.listOf(`status=all&${period}${paid}&${filter}`);
          assert.deepEqual([row.collected.total, row.collected.opening, row.count], [list.totals.collected.total, list.totals.collected.opening, list.totals.count], `${period}${paid} ${row.name}: satır (Tahsilat, açılış, Cari) = Liste kartı`);
        }
        const list = await h.listOf(`status=all&${period}${paid}`);
        assert.deepEqual([s.totals.collected.total, s.totals.collectedCount], [list.totals.collected.total, list.totals.collectedCount], `${period}${paid}: TOPLAM = Liste kartı`);
      }
    }
  });

  it("çıktılar: Liste PDF (Yazdır aynı PDF) ve Excel = ekran — satır Tahsilat, TOPLAM, özet 'Tahsilat · 3 cari'; Excel'de kırılım sütunlarının toplamı = Tahsilat; Ödeme Yapanlar'da Ayşe", async () => {
    const screen = await h.listOf("status=all&period=today&paid=1");
    const pdf = pdfText((await h.client.raw("GET", "/api/workspace/accounts/liste.pdf?status=all&period=today&paid=1&title=Cari")).buffer);
    assert.ok(pdf.includes("Açılış Ayşe"), "PDF'te yalnız açılışı olan Ayşe var");
    assert.ok(/750,00 TL · 3 cari/.test(pdf), `PDF özeti 'Tahsilat 750,00 TL · 3 cari': ${pdf.slice(pdf.indexOf("Tahsilat"), pdf.indexOf("Tahsilat") + 80)}`);
    for (const value of ["500,00", "150,00", "100,00"]) assert.ok(pdf.includes(value), `PDF satır tutarı ${value}`);
    const rows = xlsxRows((await h.client.raw("GET", "/api/workspace/accounts/export.xlsx?status=all&period=today&paid=1&title=Cari")).buffer);
    const head = rows.findIndex(row => row.includes("Cari No"));
    const header = rows[head];
    const byName = name => rows.slice(head + 1).find(row => row[header.indexOf("Ad / Unvan")] === name);
    for (const item of screen.accounts) assert.equal(num(byName(item.name)[header.indexOf("Tahsilat")]), item.collected.total, `Excel ${item.name} = ekran`);
    const total = byName("TOPLAM");
    assert.equal(num(total[header.indexOf("Tahsilat")]), 750, "Excel TOPLAM 750 (taban 300)");
    for (const row of [...screen.accounts.map(item => byName(item.name)), total]) assert.equal(r2(XLSX_WAYS.reduce((acc, name) => acc + num(row[header.indexOf(name)]), 0)), num(row[header.indexOf("Tahsilat")]), `Excel ${row[header.indexOf("Ad / Unvan")]}: kırılımlar = Tahsilat`);
  });
});

// ORTA-2 (BKT-2 dar kontrolü; ana oturum yeniden üretti — D BM-DKBKT2-1 (2)): Grup Özeti'nde 'Bu Dönemde Ödeme Yapanlar' TOPLAM'ı DEĞİŞTİRMEZ; "Tahsilat · N cari" ikisinde aynı.
// Dar kontrolün örneği (grt-api.mjs) + nasıl bozulur listesinin cari durumları: pasif, aynı adlı iki cari, kartı silinen, açılışı silinen, açılışı düzeltilen, silinmiş cari.
describe("ORTA-2 — Grup Özeti 'Bu Dönemde Ödeme Yapanlar' işaretli TOPLAM = işaretsiz TOPLAM (dar kontrolün örneği: Tümü 1.255 / 7 cari)", () => {
  let h;
  const ids = {};
  before(async () => {
    h = await boot();
    ids.A = await h.group("A Grubu");
    ids.A1 = await h.group("1. Sınıf", ids.A);
    ids.B = await h.group("B Grubu");
    const veli = await h.excel("Excel Veli", "0533 777 31 10", "1.200", "4", "300");
    await h.setGroup(veli, ids.A, ids.A1);
    await h.must("kart 200", h.api.post(`/api/workspace/plans/${h.planOf(veli).id}/entries`, { kind: "in", amount: "200", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    const naci = await h.must("Naci", h.api.post("/api/workspace/accounts", { name: "Nakit Naci", type: "customer", registeredOn: "2026-01-05", phone: "0532 777 40 99", groupId: ids.A }));
    await h.must("Naci 100", h.api.post(`/api/workspace/accounts/${naci.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    await h.excel("Açılış Ayşe", "0533 777 31 11", "600", "3", "150");
    const pelin = await h.excel("Pasif Pelin", "0533 777 31 12", "1.000", "4", "250");
    await h.setGroup(pelin, ids.B, "", { status: "passive" });
    ids.ad1 = await h.excel("Aynı Ad", "0533 777 39 01", "400", "4", "100");
    ids.ad2 = await h.excel("Aynı Ad", "0533 777 39 02", "300", "3", "60");
    await h.setGroup(ids.ad1, ids.B);
    await h.setGroup(ids.ad2, ids.B);
    const sil = await h.excel("Kartı Silinen", "0533 777 31 13", "700", "7", "70");
    await h.must("kartı sil", h.api.del(`/api/workspace/plans/${h.planOf(sil).id}?cashForce=1`));
    const acsil = await h.excel("Açılışı Silinen", "0533 777 31 14", "400", "4", "40");
    const acsilPlan = h.planOf(acsil);
    const acsilEntry = h.store.get("SELECT id FROM plan_entries WHERE plan_id = ? AND opening = 1", acsilPlan.id);
    await h.must("açılışı sil", h.api.del(`/api/workspace/plans/${acsilPlan.id}/entries/${acsilEntry.id}?cashForce=1`));
    const duz = await h.excel("Açılışı Düzeltilen", "0533 777 31 15", "900", "3", "90");
    const duzPlan = h.planOf(duz);
    const duzEntry = h.store.get("SELECT id, date, method FROM plan_entries WHERE plan_id = ? AND opening = 1", duzPlan.id);
    await h.must("açılışı düzelt", h.api.put(`/api/workspace/plans/${duzPlan.id}/entries/${duzEntry.id}`, { amount: "95", date: duzEntry.date, method: duzEntry.method || "cash", cashForce: true, similarOk: true }));
    // Silinmiş cari: açılışı olan kartı silinir, sonra cari silinir → hiçbir tahsilat raporunda yok.
    const gone = await h.excel("Silinen Cari", "0533 777 31 16", "500", "5", "80");
    await h.must("silinecek carinin kartı", h.api.del(`/api/workspace/plans/${h.planOf(gone).id}?cashForce=1`));
    ids.goneDel = await h.api.del(`/api/workspace/accounts/${gone.id}?cashForce=1`);
    ids.gone = gone;
  });
  after(async () => h?.server.close());

  it("ön koşul (veri tabanı + yanıt kodları): canlı açılışlar 300 + 150 + 250 + 100 + 60 + 95 = 955; silinen kart / açılış / cari sayılmaz", () => {
    assert.equal(ids.goneDel.status, 200, `cari silme: ${ids.goneDel.status} ${JSON.stringify(ids.goneDel.data).slice(0, 200)}`);
    assert.ok(h.store.get("SELECT deleted_at AS d FROM accounts WHERE id = ?", ids.gone.id).d, "Silinen Cari silindi");
    const live = h.store.get("SELECT SUM(e.amount) AS s FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL JOIN accounts a ON a.id = p.account_id AND a.deleted_at IS NULL WHERE e.opening = 1").s;
    assert.equal(live, 955);
  });

  it("API (Bugün ve Bu Yıl): Grup Özeti işaretli TOPLAM = işaretsiz TOPLAM, N cari aynı — Tümü 1.255 / 7, Aktif 1.005 / 6 (taban: işaretli 600 / 2)", async () => {
    for (const q of [`period=range&from=${TODAY}&to=${TODAY}`, "period=range&from=2026-01-01&to=2026-12-31"]) {
      for (const [status, total, count] of [["all", 1255, 7], ["active", 1005, 6]]) {
        const plain = await h.summary(`status=${status}&${q}`);
        const paid = await h.summary(`status=${status}&${q}&paid=1`);
        assert.deepEqual([plain.totals.collected.total, plain.totals.collectedCount], [total, count], `${status} ${q}: işaretsiz`);
        assert.deepEqual([paid.totals.collected.total, paid.totals.collectedCount], [total, count], `${status} ${q}: işaretli = işaretsiz`);
        assert.deepEqual(paid.groups.map(row => [row.name, row.collected.total]), plain.groups.filter(row => row.collected.total > 0.005).map(row => [row.name, row.collected.total]), `${status} ${q}: satırlar aynı`);
      }
    }
  });

  it("Liste: Tümü kartı 1.255 · 7 cari (9 cari listede); Ödeme Yapanlar 7 satır — aynı adlı iki cari AYRI satır (100 / 60), pasif Pelin yalnız Tümü'nde; B Grubu Liste = Grup Özeti = grup raporu = Cari Bazında Tahsilat 410", async () => {
    const all = await h.listOf(`status=all&period=today`);
    assert.deepEqual([all.totals.collected.total, all.totals.collectedCount, all.totals.count], [1255, 7, 9]);
    const paid = await h.listOf(`status=all&period=today&paid=1`);
    assert.deepEqual(paid.accounts.map(item => [item.name, item.collected.total]).sort((a, b) => a[0].localeCompare(b[0], "tr") || a[1] - b[1]), [["Açılış Ayşe", 150], ["Açılışı Düzeltilen", 95], ["Aynı Ad", 60], ["Aynı Ad", 100], ["Excel Veli", 500], ["Nakit Naci", 100], ["Pasif Pelin", 250]]);
    const ad = paid.accounts.filter(item => item.name === "Aynı Ad").map(item => item.id).sort();
    assert.deepEqual(ad, [ids.ad1.id, ids.ad2.id].sort(), "aynı adlı iki cari kimlikleriyle ayrı");
    const active = await h.listOf(`status=active&period=today&paid=1`);
    assert.ok(!active.accounts.some(item => item.name === "Pasif Pelin"), "Aktif'te pasif yok");
    assert.equal(active.totals.collected.total, 1005);
    const lb = await h.listOf(`status=all&period=today&group=${ids.B}`);
    const sb = (await h.summary(`status=all&period=today`)).groups.find(row => row.name === "B Grubu");
    const g = await h.report("grup-tahsilat-gecikme", `from=${TODAY}&to=${TODAY}`);
    const c = await h.report("cari-tahsilat", `from=${TODAY}&to=${TODAY}&group=${ids.B}`);
    assert.deepEqual([lb.totals.collected.total, sb.collected.total, num(g.rows.find(row => row[0] === "B Grubu")[col(g, "Tahsilat")]), num(footerOf(c)[col(c, "Toplam")])], [410, 410, 410, 410]);
    const ct = await h.report("cari-tahsilat", `from=${TODAY}&to=${TODAY}`);
    assert.equal(num(footerOf(ct)[col(ct, "Toplam")]), all.totals.collected.total, "Cari Bazında Tahsilat TOPLAM = Liste kartı (1.255)");
  });

  it("Grup Özeti Excel / PDF: işaretli ve işaretsiz TOPLAM satırı aynı (1.255,00)", async () => {
    for (const paid of ["", "&paid=1"]) {
      const rows = xlsxRows((await h.client.raw("GET", `/api/workspace/accounts/group-summary.xlsx?status=all&period=today${paid}&title=Cari`)).buffer);
      const head = rows.findIndex(row => row[0] === "Grup");
      assert.equal(num(rows.find(row => row[0] === "TOPLAM")[rows[head].indexOf("Tahsilat")]), 1255, `Excel${paid}`);
      const pdf = pdfText((await h.client.raw("GET", `/api/workspace/accounts/group-summary.pdf?status=all&period=today${paid}&title=Cari`)).buffer);
      assert.ok(pdf.includes("1.255,00"), `PDF${paid}: 1.255,00`);
    }
  });
});

// KILAVUZ (BM-DKBKT2-1 (4) — BAŞ MİMAR KARARI: kılavuzun Cari Listesi / Grup Özeti Tahsilat cümlesi bu turda; ders 42: PDF kaynakla birlikte). Kaynak (HTML) ve programın
// içindeki PDF (client/kilavuz) aynı cümleyi taşır. Satırlar /\r?\n/ ile (ders 27); PDF metni bağımlılıksız okunur (test/pdf-metin.mjs — Windows'ta da koşar).
describe("Kılavuz: Cari Listesi'nin Grup Özeti ve Tahsilat Dönemi maddeleri — Tahsilat Excel'den gelen önceden ödeneni içerir (HTML = PDF)", () => {
  // PDF metninde kalın yazının (<b>…</b>) sonu ayrı parçadır: "Yapanlar 'da" — kesme işaretinden önceki boşluk yok sayılır.
  const flat = text => text.normalize("NFKC").replace(/[’‘]/g, "'").replace(/\s+/g, " ").replace(/ '/g, "'");
  const CUMLELER = [
    "seçtiğiniz dönemdeki tahsilatı (nakit, POS, havale / EFT, çek, senet ve Excel'den gelen önceden ödenen) görünür",
    "Tahsilat, Excel'den gelen önceden ödenen tutarı da içerir; yalnız önceden ödemesi olan cari de Bu Dönemde Ödeme Yapanlar'da görünür.",
  ];
  it("HTML (Grup Özeti ve Tahsilat Dönemi maddeleri) ve client/kilavuz PDF'i iki cümleyi de taşır", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const path = await import("node:path");
    const { pdfText: pdfMetin } = await import("./pdf-metin.mjs");
    const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const lines = readFileSync(path.join(ROOT, "docs", "kilavuz", "DestekOfis-Kullanim-Kilavuzu.html"), "utf8").split(/\r?\n/);
    const item = name => flat((lines.find(line => line.includes(`<li><b>${name}:</b>`)) || "").replace(/<[^>]+>/g, ""));
    assert.ok(item("Grup Özeti").includes(CUMLELER[0]), `Grup Özeti maddesi: ${item("Grup Özeti").slice(0, 300)}`);
    assert.ok(item("Tahsilat Dönemi").includes(CUMLELER[1]), `Tahsilat Dönemi maddesi: ${item("Tahsilat Dönemi").slice(0, 300)}`);
    const pdf = flat(pdfMetin(readFileSync(path.join(ROOT, "client", "kilavuz", "DestekOfis-Kullanim-Kilavuzu.pdf"))));
    assert.ok(pdf.length > 1000, "PDF metni okundu (ders 4)");
    for (const cumle of CUMLELER) assert.ok(pdf.includes(flat(cumle)), `PDF'te: "${cumle}"`);
  });
});
