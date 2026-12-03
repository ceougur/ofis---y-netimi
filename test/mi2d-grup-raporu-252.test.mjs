// 2.5.2 Mİ-2 (d) — Rapor Merkezi'nde gruba göre rapor: "Grup Bazında Tahsilat ve Gecikme" + Cari Bazında Tahsilat, Geciken Taksitler, Taksit Tahsilatları'na
// Grup / Alt Grup süzgeci. KULLANICI 27.11 (AYNEN): "mesela buna biz cari grupları açtık ya gruba göre bugün ne kadar kasaya giriş olmuş onu istiyor, yani A grubundaki
// öğrenciler bugün ne kadar ödeme yapmış gibi. cari gruplarına göre geciken taksitler, o gruptan toplam alınan ödemeler, o grubun carilerinden geciken geciken taksitler
// gibi çeşitli filtrelemeler yapılabilsin bu ekrandan. …" + "kasaya giriş derken tüm tahsilat yollarını kastettim. nakit, pos, havale, çek, senet. önerin yani".
// Tasarım ve NASIL BOZULUR listesi: docs/devir/2.5.2-DEVAM/mi2d-tasarim.md.
// (a) ELLE: beklenen sayılar AŞAĞIDA elle yazıldı (ders 5) — programın çıktısından / yardımcısından türetilmedi.
// (b) BAĞIMSIZ SQL: grup tahsilatı veri tabanından ayrı sorguyla (ders 3, 12).
// (c) ÇAPRAZ: grup raporu ↔ Cari Bazında Tahsilat ↔ Geciken Taksitler ↔ Taksit Tahsilatları ↔ Cari ekranının Grup Özeti; her dönem, her grup seçeneği.
// (d) toplam = satırlar her süzgeç × dönem seçeneğiyle (ders 11); süzgeç parçaları (gruplar + Grupsuz + carisiz kart) = Tüm Gruplar.
// (e) nasıl bozulur: grubu sonradan değişen cari, silinen / geri alınan cari, carisiz kart, iki şirket, yetkisiz kullanıcı, silinmiş grup kimliği, Mİ-1 numara.
// Sahte saat (config.now, ders 13); iki saat diliminde koşulur (TZ=UTC, TZ=Europe/Istanbul).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const TODAY = "2026-10-20"; // salı; hafta 19–25 Ekim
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
const RANGES = {
  today: [TODAY, TODAY],
  yesterday: ["2026-10-19", "2026-10-19"],
  thisWeek: ["2026-10-19", "2026-10-25"],
  thisMonth: ["2026-10-01", "2026-10-31"],
  lastMonth: ["2026-09-01", "2026-09-30"],
  last30: ["2026-09-20", TODAY],
  thisYear: ["2026-01-01", "2026-12-31"],
  all: ["1976-01-01", TODAY],
  empty: ["2025-03-01", "2025-03-31"],
};

describe("Mİ-2 (d) — Rapor Merkezi'nde gruba göre rapor", () => {
  let h;
  const ids = {};
  before(async () => {
    const server = await startTestServer({ now: steppingClock(), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    const client = await loginAdmin(server);
    const api = { get: async url => unwrap(await client.get(url)), post: async (url, body) => unwrap(await client.post(url, body)), put: async (url, body) => unwrap(await client.put(url, body)), del: async url => unwrap(await client.del(url)) };
    const must = async (label, promise) => {
      const res = await promise;
      assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
      return res.data;
    };
    h = { server, client, api, must, store: server.app.store };
    await api.post("/api/workspace/bank/setup/dismiss", {});
    const group = async (name, parentId = "") => (await must(`grup ${name}`, api.post("/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
    ids.A = await group("A Grubu");
    ids.A1 = await group("1. Sınıf", ids.A);
    ids.A2 = await group("2. Sınıf", ids.A);
    ids.B = await group("B Grubu");
    ids.C = await group("C Grubu (Boş)");
    let n = 0;
    const cari = (name, extra = {}) => must(`cari ${name}`, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-05", phone: `0532 252 40 ${String((n += 1)).padStart(2, "0")}`, ...extra }));
    const tahsil = (acc, amount, method, date = TODAY) => must(`tahsilat ${acc.name} ${method}`, api.post(`/api/workspace/accounts/${acc.id}/entries`, { kind: "in", amount: String(amount), method, date, cashForce: true, similarOk: true }));
    const kart = (acc, total, count, firstDue, registeredOn = "2026-09-01") => must(`kart ${acc.name}`, api.post("/api/workspace/plans", { name: acc.name, registeredOn, total: String(total), accountId: acc.id, mode: "auto", count: String(count), firstDue, everyMonths: "1" }));
    const kartTahsil = (plan, amount, method, date = TODAY) => must("kart tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: String(amount), method, date, cashForce: true, similarOk: true }));
    const evrak = (acc, instrument, amount, serialNo) => must(`${instrument} ${acc.name}`, api.post("/api/workspace/cheques", { direction: "in", instrument, serialNo, bank: "Akbank", drawer: acc.name, accountId: acc.id, amount: String(amount), issueDate: TODAY, dueDate: "2026-12-20" }));

    // ELLE senaryo (bugün 20.10.2026 salı; dün 19.10 pazartesi):
    ids.asli = await cari("Aslı Kaya", { groupId: ids.A, subgroupId: ids.A1 });
    await tahsil(ids.asli, 100, "cash"); // Nakit 100
    await tahsil(ids.asli, 200, "card"); // POS 200
    ids.ali = await cari("Ali Kaya", { groupId: ids.A, subgroupId: ids.A1 });
    ids.aliPlan = await kart(ids.ali, 900, 3, "2026-09-05"); // 300 × 3: 05.09, 05.10, 05.11
    await kartTahsil(ids.aliPlan, 300, "bank"); // Havale / EFT 300 → 1. taksit kapanır; 2. taksit (05.10) 300 GECİKİR
    ids.ayla = await cari("Ayla Kaya", { groupId: ids.A, subgroupId: ids.A2 });
    await evrak(ids.ayla, "cheque", 400, "Ç-1"); // Çek 400
    await evrak(ids.ayla, "note", 500, "S-1"); // Senet 500
    ids.ece = await cari("Ece Kaya", { groupId: ids.A, subgroupId: ids.A2 });
    ids.ecePlan = await kart(ids.ece, 300, 3, "2026-08-05", "2026-08-01"); // 100 × 3: 05.08, 05.09, 05.10
    const eceItems = h.store.all("SELECT id FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.ecePlan.id);
    await must("Ece 1. taksiti sil", api.del(`/api/workspace/plans/${ids.ecePlan.id}/items/${eceItems[0].id}`)); // kalan 05.09 ve 05.10 → ikisi GECİKİR (Mİ-1: "1." ve "2.")
    ids.arda = await cari("Arda Kaya", { groupId: ids.A }); // alt grubu yok
    await tahsil(ids.arda, 50, "cash", "2026-10-19"); // DÜN nakit 50
    ids.deniz = await cari("Deniz Kaya", { groupId: ids.B }); // önce B'de
    await tahsil(ids.deniz, 40, "cash", "2026-10-15"); // 15.10 nakit 40 (Bu Ay; bugün değil)
    await must("Deniz A › 1. Sınıf'a", api.put(`/api/workspace/accounts/${ids.deniz.id}`, { name: "Deniz Kaya", type: "customer", registeredOn: "2026-01-05", phone: ids.deniz.phone, groupId: ids.A, subgroupId: ids.A1 })); // eski tahsilatı BUGÜNKÜ grubunda (A › 1. Sınıf)
    ids.bora = await cari("Bora Er", { groupId: ids.B });
    ids.boraPlan = await kart(ids.bora, 600, 3, "2026-09-05"); // 200 × 3
    await kartTahsil(ids.boraPlan, 70, "cash"); // Nakit 70 → 1. taksit 130 + 2. taksit 200 GECİKİR (2 / 330)
    ids.tedarik = await cari("Kırtasiye Tedarik", { type: "supplier", groupId: ids.B });
    await must("tedarikçiye ödeme", api.post(`/api/workspace/accounts/${ids.tedarik.id}/entries`, { kind: "out", amount: "1000", method: "cash", date: TODAY, cashForce: true, similarOk: true })); // tahsilat değil
    ids.silinecek = await cari("Silinecek Er", { groupId: ids.B });
    await must("hareketsiz cariyi sil", api.del(`/api/workspace/accounts/${ids.silinecek.id}`));
    ids.pasif = await cari("Pasif Kaya", { groupId: ids.A, subgroupId: ids.A1 });
    await tahsil(ids.pasif, 10, "cash"); // pasif carinin tahsilatı da sayılır (rapor: aktif ve pasif)
    await must("pasif yap", api.put(`/api/workspace/accounts/${ids.pasif.id}`, { name: "Pasif Kaya", type: "customer", registeredOn: "2026-01-05", phone: ids.pasif.phone, groupId: ids.A, subgroupId: ids.A1, status: "passive" }));
    ids.nur = await cari("Nur Su"); // grupsuz
    await tahsil(ids.nur, 60, "bank"); // Havale / EFT 60
    ids.future = await api.post(`/api/workspace/accounts/${ids.nur.id}/entries`, { kind: "in", amount: "25", method: "bank", date: "2026-10-25", cashForce: true, similarOk: true }); // ileri tarihli: program reddeder
    ids.ali2 = await cari("Ali Kaya"); // aynı adlı ikinci cari (grupsuz, hareketsiz)
    const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen"], ["Excel Velisi", "0533 252 30 01", "1.200", "4", "05.11.2026", "300"]];
    const preview = await must("içe aktarım önizleme", api.post("/api/workspace/plans/import/preview", { matrix }));
    await must("içe aktarım", api.post("/api/workspace/plans/import", { matrix, headerAt: preview.headerAt, roles: preview.roles, fileName: "taksit.xlsx" }));
    ids.excel = h.store.get("SELECT id FROM accounts WHERE name = 'Excel Velisi' AND deleted_at IS NULL");
    // Carisiz kart (eski veri; 2.4.4'ten beri kart cariden açılır — programın bugünkü yolu üretmez): kart cariyle açılır, bağı veri tabanında koparılır.
    ids.yetim = await cari("Yetim Sahibi"); // grupsuz, hareketsiz kalır
    ids.yetimPlan = await kart(ids.yetim, 500, 2, "2026-09-05"); // 250 × 2: 05.09, 05.10 → ikisi GECİKİR (2 / 500)
    h.store.run("UPDATE plans SET account_id = '' WHERE id = ?", ids.yetimPlan.id);
    // Silinmiş carinin kartı (eski veri; bugün hareketli cari silinemez): B Grubu'nda kart + taksit tahsilatı, cari veri tabanında silinmiş işaretlenir.
    ids.silik = await cari("Eski Silik", { groupId: ids.B });
    ids.silikPlan = await kart(ids.silik, 400, 2, "2026-09-05"); // 200 × 2 → 50 tahsilattan sonra 150 + 200 GECİKİR (2 / 350)
    await kartTahsil(ids.silikPlan, 50, "cash");
    h.store.run("UPDATE accounts SET deleted_at = ? WHERE id = ?", NOW, ids.silik.id);
    // Grubu silinen cari: carinin bağı kalır, görünen grubu yok → Grupsuz (Cari ekranının kuralı).
    ids.D = await group("D Grubu (Silinecek)");
    ids.kemal = await cari("Kemal Er", { groupId: ids.D });
    await tahsil(ids.kemal, 20, "cash");
    await must("D Grubu'nu sil", api.del(`/api/workspace/plans/groups/${ids.D}`));
  });
  after(async () => h?.server.close());

  const report = async (id, query = "") => h.must(`${id} ${query}`, h.api.get(`/api/workspace/report-center/${id}?${query}`));
  const rangeQ = key => `from=${RANGES[key][0]}&to=${RANGES[key][1]}`;
  const col = (data, name) => data.headers.indexOf(name);
  const rowNamed = (data, name) => data.rows.find(row => row[0] === name);
  const footerOf = data => data.footers?.[0] || data.footer;
  const groupRows = data => data.rows.filter(row => !String(row[0]).startsWith("   › "));

  it("ön koşul: ileri tarihli tahsilat reddedildi (veri tabanında yok); Ece'nin 1. taksiti silindi; carisiz kart bağsız; silinen cari silinmiş", () => {
    assert.notEqual(ids.future.status, 200, "ileri tarihli tahsilat kabul edilmedi");
    assert.equal(h.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE date > ?", TODAY).n, 0);
    assert.deepEqual(h.store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date", ids.ecePlan.id).map(row => [row.d, row.amount]), [["2026-09-05", 100], ["2026-10-05", 100]]);
    assert.equal(h.store.get("SELECT total FROM plans WHERE id = ?", ids.ecePlan.id).total, 300, "taksit silmek kart toplamını değiştirmez");
    assert.equal(h.store.get("SELECT account_id AS a FROM plans WHERE id = ?", ids.yetimPlan.id).a, "");
    assert.deepEqual([h.store.get("SELECT group_id AS g FROM accounts WHERE id = ?", ids.kemal.id).g, h.store.get("SELECT COUNT(*) AS n FROM plan_groups WHERE id = ?", ids.D).n], [ids.D, 0], "Kemal'in bağı silinmiş gruba");
    assert.ok(h.store.get("SELECT deleted_at AS d FROM accounts WHERE id = ?", ids.silinecek.id).d);
    assert.equal(h.store.get("SELECT SUM(e.amount) AS s FROM plan_entries e JOIN plans p ON p.id = e.plan_id WHERE p.account_id = ? AND e.opening = 1", ids.excel.id).s, 300);
  });

  it("katalog: yeni rapor Cari bölümünde; üç rapora Grup / Alt Grup süzgeci; grup ağacı ve Bugün / Dün / Bu Hafta düğmeleri", async () => {
    const catalog = await h.must("katalog", h.api.get("/api/workspace/report-center"));
    const byId = new Map(catalog.reports.map(item => [item.id, item]));
    const fresh = byId.get("grup-tahsilat-gecikme");
    assert.ok(fresh, "Grup Bazında Tahsilat ve Gecikme listede");
    assert.deepEqual([fresh.group, fresh.title, fresh.params, fresh.presets, fresh.preset], ["Cari", "Grup Bazında Tahsilat ve Gecikme", ["range", "type"], "collection", "thisYear"]);
    assert.deepEqual(byId.get("cari-tahsilat").params, ["range", "type", "group", "subgroup"]);
    assert.deepEqual(byId.get("geciken-taksitler").params, ["group", "subgroup"]);
    assert.deepEqual(byId.get("taksit-tahsilatlari").params, ["range", "group", "subgroup"]);
    assert.deepEqual(catalog.groups.map(item => [item.name, item.subgroups.map(sub => sub.name)]), [["A Grubu", ["1. Sınıf", "2. Sınıf"]], ["B Grubu", []], ["C Grubu (Boş)", []]]);
  });

  it("mobil katalog değişmedi: Grup / Alt Grup süzgeci mobil sözleşmede yok — Geciken Taksitler süzgeçsiz kalır (telefonda kendiliğinden açılır)", async () => {
    const mobile = await h.must("mobil katalog", h.api.get("/api/mobil/reports"));
    const byId = new Map(mobile.reports.map(item => [item.id, item.params]));
    assert.deepEqual([byId.get("geciken-taksitler"), byId.get("cari-tahsilat"), byId.get("taksit-tahsilatlari")], [[], ["range", "type"], ["range"]]);
    assert.equal(byId.has("grup-tahsilat-gecikme"), false, "yeni rapor mobil listede yok (MOBILE_REPORT_IDS)");
  });

  // ELLE beklenen (Bugün): [ad, Cari, Geciken Taksit, Geciken Taksit Tutarı, Tahsilat, Nakit, POS, Havale / EFT, Çek, Senet, Önceden Ödenen (Açılış)]
  const TODAY_EXPECTED = [
    ["A Grubu", 7, 3, 500, 1510, 110, 200, 300, 400, 500, 0],
    ["   › 1. Sınıf", 4, 1, 300, 610, 110, 200, 300, 0, 0, 0], // Aslı, Ali, Deniz (sonradan geldi), Pasif
    ["   › 2. Sınıf", 2, 2, 200, 900, 0, 0, 0, 400, 500, 0], // Ayla, Ece
    ["   › Alt Grupsuz", 1, 0, 0, 0, 0, 0, 0, 0, 0, 0], // Arda (dünkü 50 bugüne girmez)
    ["B Grubu", 2, 2, 330, 70, 70, 0, 0, 0, 0, 0], // Bora, Kırtasiye Tedarik (silinen cari yok)
    ["C Grubu (Boş)", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    // 2.5.2 S-GRT-1 = A (kullanıcı 03.12.2026; BEKLENTİ BİLEREK DEĞİŞTİ — ders 28): Tahsilat Excel açılışını İÇERİR → Grupsuz 80 + 300 = 380 (önce 80, açılış ayrı);
    // açılış kırılım sütunu olarak kalır (Nakit 20 + Havale / EFT 60 + Önceden Ödenen 300 = 380). TOPLAM 1.660 → 1.960.
    ["Grupsuz", 5, 0, 0, 380, 20, 0, 60, 0, 0, 300], // Nur, Ali Kaya (ikinci), Excel Velisi, Yetim Sahibi, Kemal (grubu silindi; nakit 20)
    ["Carisiz Taksit Kartları", 0, 4, 850, 0, 0, 0, 0, 0, 0, 0], // Yetim'in kartı 2 / 500 + silinmiş Eski Silik'in kartı 2 / 350
  ];
  const COLS = ["Cari", "Geciken Taksit", "Geciken Taksit Tutarı", "Tahsilat", "Nakit", "POS", "Havale / EFT", "Çek", "Senet", "Önceden Ödenen (Açılış)"];
  const pickRow = (data, row) => [row[0], ...COLS.map(name => num(row[col(data, name)]))];

  it("(a) ELLE Bugün: her grup / alt grup / Grupsuz / carisiz kart satırı ve TOPLAM; Diğer sütunu yok", async () => {
    const data = await report("grup-tahsilat-gecikme", rangeQ("today"));
    assert.deepEqual(data.headers, ["Grup", "Cari", "Net Bakiye", "Taksitlerden Kalan", "Gecikmiş Borç", "Geciken Taksit", "Geciken Taksit Tutarı", "Tahsilat", "Nakit", "POS", "Havale / EFT", "Çek", "Senet", "Önceden Ödenen (Açılış)"]);
    assert.deepEqual(data.rows.map(row => pickRow(data, row)), TODAY_EXPECTED);
    assert.deepEqual(pickRow(data, footerOf(data)), ["TOPLAM", 14, 9, 1680, 1960, 200, 200, 360, 400, 500, 300]);
    // Kırılımların toplamı = Tahsilat (her satır ve TOPLAM; açılış bir kırılım).
    for (const row of [...data.rows, footerOf(data)]) assert.equal(r2(["Nakit", "POS", "Havale / EFT", "Çek", "Senet", "Önceden Ödenen (Açılış)"].reduce((acc, name) => acc + num(row[col(data, name)]), 0)), num(row[col(data, "Tahsilat")]), `${row[0]}: kırılımlar = Tahsilat`);
    assert.equal(data.footers.length, 1, "tek TOPLAM satırı");
    // Gecikmiş Borç (cari kartının; Grup Özeti'yle aynı) ≠ Geciken Taksit Tutarı (Geciken Taksitler) — Ece'nin kartında ayrışır; carisiz kart cari borcu değil.
    assert.deepEqual(data.rows.map(row => [row[0], num(row[col(data, "Gecikmiş Borç")]), num(row[col(data, "Taksitlerden Kalan")])]), [
      ["A Grubu", 600, 900], // Ali 600 kalan (300 gecikmiş) + Ece 300 kalan (300 gecikmiş — aşağıda)
      ["   › 1. Sınıf", 300, 600],
      ["   › 2. Sınıf", 300, 300], // Ece: kart toplamı 300, 1. taksit silinince taksitler 200 — cari kartı 300 gecikmiş der, Geciken Taksitler 200 (iki sütunun farkı)
      ["   › Alt Grupsuz", 0, 0],
      ["B Grubu", 330, 530], // Bora 600 − 70
      ["C Grubu (Boş)", 0, 0],
      ["Grupsuz", 0, 900], // Excel Velisi 1.200 − 300 (vadesi gelmedi)
      ["Carisiz Taksit Kartları", 0, 0],
    ]);
    assert.deepEqual([num(footerOf(data)[col(data, "Gecikmiş Borç")]), num(footerOf(data)[col(data, "Taksitlerden Kalan")])], [930, 2330]);
    assert.ok(data.subtitle.includes("20.10.2026"), data.subtitle);
  });

  it("(a) ELLE dönemler: Dün (yalnız Arda 50), Bu Hafta (+ Arda), Bu Ay (+ Deniz 40 → A › 1. Sınıf), boş dönem 0; Geciken sütunları dönemden bağımsız", async () => {
    const t = (data, name, header) => num(rowNamed(data, name)[col(data, header)]);
    const dun = await report("grup-tahsilat-gecikme", rangeQ("yesterday"));
    assert.deepEqual([t(dun, "A Grubu", "Tahsilat"), t(dun, "   › Alt Grupsuz", "Nakit"), num(footerOf(dun)[col(dun, "Tahsilat")])], [50, 50, 50]);
    const hafta = await report("grup-tahsilat-gecikme", rangeQ("thisWeek"));
    // S-GRT-1 = A: Excel açılışı (yükleme günü bugün, Grupsuz) hafta ve ayın içinde → TOPLAM'a + 300 (önce 1.710 / 1.750); Dün'e girmez (dönem dışı).
    assert.deepEqual([t(hafta, "A Grubu", "Tahsilat"), t(hafta, "A Grubu", "Nakit"), num(footerOf(hafta)[col(hafta, "Tahsilat")])], [1560, 160, 2010]);
    const ay = await report("grup-tahsilat-gecikme", rangeQ("thisMonth"));
    assert.deepEqual([t(ay, "A Grubu", "Tahsilat"), t(ay, "   › 1. Sınıf", "Tahsilat"), t(ay, "B Grubu", "Tahsilat"), num(footerOf(ay)[col(ay, "Tahsilat")])], [1600, 650, 70, 2050],"Deniz'in B'deyken aldığı 40 bugünkü grubunda (A › 1. Sınıf)");
    const bos = await report("grup-tahsilat-gecikme", rangeQ("empty"));
    assert.equal(num(footerOf(bos)[col(bos, "Tahsilat")]), 0);
    assert.equal(bos.headers.includes("Önceden Ödenen (Açılış)"), false, "dönemde açılış yoksa sütun yok");
    for (const data of [dun, hafta, ay, bos]) assert.deepEqual([num(footerOf(data)[col(data, "Geciken Taksit")]), num(footerOf(data)[col(data, "Geciken Taksit Tutarı")])], [9, 1680], "geciken bugün itibarıyla");
  });

  it("(a) sunucunun dönem adları (adreste yalnız preset): Bugün, Dün, Bu Hafta (pazartesi–pazar) — ekranın düğmeleriyle aynı aralık", async () => {
    for (const [preset, text, total] of [["today", "20.10.2026 – 20.10.2026", 1960], ["yesterday", "19.10.2026 – 19.10.2026", 50], ["thisWeek", "19.10.2026 – 25.10.2026", 2010]]) {
      const data = await report("grup-tahsilat-gecikme", `preset=${preset}`);
      assert.ok(data.subtitle.startsWith(text), `${preset}: ${data.subtitle}`);
      assert.equal(num(footerOf(data)[col(data, "Tahsilat")]), total, `${preset}: Tahsilat`);
    }
  });

  it("(a) Cari Türü süzgeci: Tedarikçiler → yalnız B'deki tedarikçi; carisiz kart satırı yok", async () => {
    const data = await report("grup-tahsilat-gecikme", `${rangeQ("today")}&type=supplier`);
    assert.deepEqual(data.rows.map(row => [row[0], num(row[col(data, "Cari")]), num(row[col(data, "Tahsilat")]), num(row[col(data, "Geciken Taksit")])]).filter(row => row[1] || row[2] || row[3]), [["B Grubu", 1, 0, 0]]);
    assert.equal(rowNamed(data, "Carisiz Taksit Kartları"), undefined);
  });

  it("(d) toplam = satırlar: her dönem × her Cari Türü; alt grup satırlarının toplamı = grup satırı (her sayı sütunu)", async () => {
    for (const range of Object.keys(RANGES)) {
      for (const type of ["", "customer", "supplier", "other"]) {
        const data = await report("grup-tahsilat-gecikme", `${rangeQ(range)}${type ? `&type=${type}` : ""}`);
        const foot = footerOf(data);
        const label = `${range}/${type || "tümü"}`;
        if (!data.rows.length) continue;
        data.headers.forEach((header, index) => {
          if (index === 0) return;
          const sum = r2(groupRows(data).reduce((acc, row) => acc + num(row[index]), 0));
          assert.equal(num(foot[index]), sum, `${label}: TOPLAM ${header} = grup satırları`);
        });
        let current = null;
        const subs = new Map();
        for (const row of data.rows) {
          if (String(row[0]).startsWith("   › ")) subs.get(current).push(row);
          else subs.set((current = row), []);
        }
        for (const [groupRow, list] of subs) {
          if (!list.length) continue;
          data.headers.forEach((header, index) => {
            if (index === 0) return;
            assert.equal(r2(list.reduce((acc, row) => acc + num(row[index]), 0)), num(groupRow[index]), `${label}: ${groupRow[0]} alt grupları ${header}`);
          });
        }
      }
    }
  });

  it("(c) ÇAPRAZ Grup Özeti (Cari ekranı, Durum: Tümü, aynı dönem): Cari, Bakiye, Taksitlerden Kalan, Gecikmiş Borç, Tahsilat ve kırılımı, Geciken Taksit — her satır, her dönem", async () => {
    for (const range of ["today", "yesterday", "thisWeek", "thisMonth", "thisYear", "empty"]) {
      const [from, to] = RANGES[range];
      const data = await report("grup-tahsilat-gecikme", rangeQ(range));
      const summary = await h.must("grup özeti", h.api.get(`/api/workspace/accounts/group-summary?status=all&period=range&from=${from}&to=${to}`));
      const expected = summary.groups.flatMap(row => [row, ...row.subgroups.map(sub => ({ ...sub, name: `   › ${sub.name}` }))]);
      const mine = data.rows.filter(row => row[0] !== "Carisiz Taksit Kartları");
      assert.equal(mine.length, expected.length, `${range}: satır sayısı`);
      expected.forEach((item, i) => {
        const row = mine[i];
        assert.equal(row[0], item.name, `${range}: sıra`);
        const got = [num(row[col(data, "Cari")]), num(row[col(data, "Net Bakiye")]), num(row[col(data, "Taksitlerden Kalan")]), num(row[col(data, "Gecikmiş Borç")]), num(row[col(data, "Geciken Taksit")]), num(row[col(data, "Tahsilat")]), num(row[col(data, "Nakit")]), num(row[col(data, "POS")]), num(row[col(data, "Havale / EFT")]), num(row[col(data, "Çek")]), num(row[col(data, "Senet")])];
        const want = [item.count, item.balance, item.planRemaining, item.overdue, item.lateInstallments, item.collected.total, item.collected.cash, item.collected.card, item.collected.bank, item.collected.cheque, item.collected.note];
        assert.deepEqual(got, want, `${range}: ${item.name}`);
      });
      const foot = footerOf(data);
      assert.deepEqual([num(foot[col(data, "Cari")]), num(foot[col(data, "Tahsilat")]), num(foot[col(data, "Gecikmiş Borç")])], [summary.totals.count, summary.totals.collected.total, summary.totals.overdue], `${range}: TOPLAM`);
    }
  });

  const groupOptions = () => [["", "Tüm Gruplar"], [`group=${ids.A}`, "A Grubu"], [`group=${ids.A}&subgroup=${ids.A1}`, "   › 1. Sınıf"], [`group=${ids.A}&subgroup=${ids.A2}`, "   › 2. Sınıf"], [`group=${ids.A}&subgroup=__none`, "   › Alt Grupsuz"], [`group=${ids.B}`, "B Grubu"], [`group=${ids.C}`, "C Grubu (Boş)"], ["group=__none", "Grupsuz"]];

  // S-GRT-1 = A (BEKLENTİ BİLEREK DEĞİŞTİ): önce "Toplam = grubun Tahsilat + Önceden Ödenen" — şimdi grubun Tahsilat'ı açılışı içerir → Toplam = Tahsilat (üç rapor aynı sayı).
  it("(c) ÇAPRAZ Cari Bazında Tahsilat (her grup seçeneği × her dönem): Toplam = grubun Tahsilat'ı (açılış dahil); satırlar = toplam; alt başlıkta grup", async () => {
    for (const range of Object.keys(RANGES)) {
      const groupReport = await report("grup-tahsilat-gecikme", rangeQ(range));
      for (const [query, name] of groupOptions()) {
        const data = await report("cari-tahsilat", `${rangeQ(range)}&${query}`);
        const label = `${range}/${name}`;
        const total = data.rows.length ? num(footerOf(data)[col(data, "Toplam")]) : 0;
        assert.equal(total, r2(data.rows.reduce((acc, row) => acc + num(row[col(data, "Toplam")]), 0)), `${label}: TOPLAM = satırlar`);
        const source = name === "Tüm Gruplar" ? footerOf(groupReport) : rowNamed(groupReport, name);
        assert.equal(total, num(source[col(groupReport, "Tahsilat")]), `${label}: Cari Bazında Tahsilat Toplam = grup Tahsilat (açılış dahil)`);
        const openingAt = col(data, "Önceden Ödenen (Açılış)");
        const groupOpeningAt = col(groupReport, "Önceden Ödenen (Açılış)");
        if (groupOpeningAt >= 0) assert.equal(data.rows.length ? num(footerOf(data)[openingAt]) : 0, num(source[groupOpeningAt]), `${label}: açılış sütunları aynı`);
        if (query) assert.ok(data.subtitle.includes(`Grup: ${name.replace(/^ {3}› /, "")}`) || data.subtitle.includes(`› ${name.replace(/^ {3}› /, "")}`), `${label}: alt başlık ${data.subtitle}`);
        else assert.ok(!data.subtitle.includes("Grup:"), `${label}: süzgeçsiz alt başlıkta grup yok`);
      }
    }
  });

  // S-GRT-1 = A (BEKLENTİ BİLEREK DEĞİŞTİ): bağımsız SQL'in Tahsilat'ı açılışı da toplar (önce açılış hariçti); açılış sütunu ayrıca karşılaştırılır.
  it("(b) BAĞIMSIZ SQL: grup başına dönem tahsilatı (cari girişleri + alınan evrak + taksit tahsilatı + Excel açılışı) = rapor satırı; açılış sütunu ayrıca", async () => {
    const sql = (from, to) =>
      h.store.all(
        `SELECT COALESCE(g.name, '') AS grp, ROUND(SUM(x.amount), 2) AS tahsilat, ROUND(SUM(CASE WHEN x.opening = 1 THEN x.amount ELSE 0 END), 2) AS acilis
           FROM (SELECT account_id AS acc, amount, 0 AS opening FROM account_entries WHERE kind = 'in' AND date BETWEEN ? AND ?
                 UNION ALL SELECT account_id, amount, 0 FROM account_entries WHERE source = 'cheque' AND kind = 'credit' AND date BETWEEN ? AND ?
                 UNION ALL SELECT p.account_id, e.amount, e.opening FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL WHERE e.kind = 'in' AND e.date BETWEEN ? AND ?) x
           JOIN accounts a ON a.id = x.acc AND a.deleted_at IS NULL LEFT JOIN plan_groups g ON g.id = a.group_id GROUP BY grp`,
        from, to, from, to, from, to,
      );
    for (const range of ["today", "thisWeek", "thisMonth", "thisYear"]) {
      const data = await report("grup-tahsilat-gecikme", rangeQ(range));
      const db = new Map(sql(...RANGES[range]).map(row => [row.grp || "Grupsuz", row]));
      for (const name of ["A Grubu", "B Grubu", "Grupsuz"]) {
        const row = rowNamed(data, name);
        const openingAt = col(data, "Önceden Ödenen (Açılış)");
        assert.deepEqual([num(row[col(data, "Tahsilat")]), openingAt >= 0 ? num(row[openingAt]) : 0], [db.get(name)?.tahsilat || 0, db.get(name)?.acilis || 0], `${range}: ${name} veri tabanıyla aynı`);
      }
    }
  });

  it("(c) ÇAPRAZ Geciken Taksitler (her grup seçeneği): satır sayısı ve Kalan toplamı = grup raporunun Geciken Taksit / Tutarı; parçalar + carisiz kart = Tüm Gruplar", async () => {
    const groupReport = await report("grup-tahsilat-gecikme", rangeQ("today"));
    const parts = { count: 0, amount: 0 };
    for (const [query, name] of groupOptions()) {
      const data = await report("geciken-taksitler", query);
      const label = `Geciken Taksitler / ${name}`;
      const kalan = data.rows.length ? num(footerOf(data)[col(data, "Kalan")]) : 0;
      assert.equal(kalan, r2(data.rows.reduce((acc, row) => acc + num(row[col(data, "Kalan")]), 0)), `${label}: TOPLAM = satırlar`);
      const source = name === "Tüm Gruplar" ? footerOf(groupReport) : rowNamed(groupReport, name);
      assert.deepEqual([data.total, kalan], [num(source[col(groupReport, "Geciken Taksit")]), num(source[col(groupReport, "Geciken Taksit Tutarı")])], label);
      if (!query.includes("subgroup") && query) {
        parts.count += data.total;
        parts.amount = r2(parts.amount + kalan);
      }
    }
    const orphan = rowNamed(groupReport, "Carisiz Taksit Kartları");
    const all = await report("geciken-taksitler", "");
    assert.deepEqual([parts.count + num(orphan[col(groupReport, "Geciken Taksit")]), r2(parts.amount + num(orphan[col(groupReport, "Geciken Taksit Tutarı")]))], [all.total, num(footerOf(all)[col(all, "Kalan")])], "gruplar + Grupsuz + carisiz kart = Tüm Gruplar");
    assert.deepEqual([all.total, num(footerOf(all)[col(all, "Kalan")])], [9, 1680], "ELLE: 9 taksit / 1.680");
  });

  it("Mİ-1 tek numara: grup süzgecinde de Geciken Taksitler'in numarası kart penceresiyle aynı (Ece: 1. taksiti silinmiş kart → '1. taksit', '2. taksit')", async () => {
    const data = await report("geciken-taksitler", `group=${ids.A}&subgroup=${ids.A2}`);
    assert.deepEqual(data.rows.map(row => [row[col(data, "Cari")], row[col(data, "Taksit")], num(row[col(data, "Kalan")])]), [["Ece Kaya", "1. taksit", 100], ["Ece Kaya", "2. taksit", 100]]);
    const card = await h.must("kart penceresi", h.api.get(`/api/workspace/plans/${ids.ecePlan.id}`));
    assert.deepEqual(card.items.map(item => item.no), [1, 2], "kart penceresinin numaraları");
    const ali = await report("geciken-taksitler", `group=${ids.A}&subgroup=${ids.A1}`);
    assert.deepEqual(ali.rows.map(row => [row[col(ali, "Cari")], row[col(ali, "Taksit")]]), [["Ali Kaya", "2. taksit"]]);
  });

  it("(c) ÇAPRAZ Taksit Tahsilatları (her grup seçeneği × dönem): satırlar = süzgeçteki carilerin kart tahsilatları (veri tabanından); Tümü = parçaların toplamı", async () => {
    for (const range of ["today", "thisMonth", "thisYear", "empty"]) {
      const [from, to] = RANGES[range];
      let parts = 0;
      for (const [query, name] of groupOptions()) {
        const data = await report("taksit-tahsilatlari", `${rangeQ(range)}&${query}`);
        const total = data.rows.length ? num(footerOf(data)[col(data, "Tutar")]) : 0;
        assert.equal(total, r2(data.rows.reduce((acc, row) => acc + num(row[col(data, "Tutar")]), 0)), `${range}/${name}: TOPLAM = satırlar`);
        const groupWhere = name === "Tüm Gruplar" ? "1" : name === "Grupsuz" ? "COALESCE(g.name, '') = ''" : name.startsWith("   › ") ? (name.includes("Alt Grupsuz") ? "a.group_id = :g AND COALESCE(s.name, '') = ''" : "a.subgroup_id = :s") : "a.group_id = :g";
        const params = { from, to, ...(groupWhere.includes(":g") ? { g: query.match(/(?:^|&)group=([^&]+)/)?.[1] || "" } : {}), ...(groupWhere.includes(":s") ? { s: query.match(/subgroup=([^&]+)/)?.[1] || "" } : {}) };
        const db = h.store.get(
          `SELECT COUNT(*) AS n, ROUND(COALESCE(SUM(CASE WHEN e.kind = 'in' OR e.opening = 1 THEN e.amount ELSE -e.amount END), 0), 2) AS t FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL
             ${name === "Tüm Gruplar" ? "LEFT" : ""} JOIN accounts a ON a.id = p.account_id ${name === "Tüm Gruplar" ? "" : "AND a.deleted_at IS NULL"} LEFT JOIN plan_groups g ON g.id = a.group_id LEFT JOIN plan_groups s ON s.id = a.subgroup_id
            WHERE e.date BETWEEN :from AND :to AND ${groupWhere}`,
          params,
        );
        assert.deepEqual([data.total, total], [db.n, db.t], `${range}/${name}: veri tabanıyla aynı`);
        if (query && !query.includes("subgroup")) parts = r2(parts + total);
      }
      const all = await report("taksit-tahsilatlari", rangeQ(range));
      const orphan = h.store.get("SELECT ROUND(COALESCE(SUM(CASE WHEN e.kind = 'in' OR e.opening = 1 THEN e.amount ELSE -e.amount END), 0), 2) AS t FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL LEFT JOIN accounts a ON a.id = p.account_id WHERE (a.id IS NULL OR a.deleted_at IS NOT NULL) AND e.date BETWEEN ? AND ?", from, to).t;
      assert.equal(r2(parts + orphan), all.rows.length ? num(footerOf(all)[col(all, "Tutar")]) : 0, `${range}: gruplar + Grupsuz + carisiz / silinmiş carinin kartı (${orphan}) = Tüm Gruplar`);
    }
    const bugun = await report("taksit-tahsilatlari", `${rangeQ("today")}&group=${ids.A}`);
    assert.deepEqual(bugun.rows.map(row => [row[col(bugun, "Cari")], num(row[col(bugun, "Tutar")])]), [["Ali Kaya", 300]], "ELLE: A Grubu bugün yalnız Ali'nin 300'ü");
  });

  it("(e) süzgeç doğrulaması: bilinmeyen grup 404, başka grubun alt grubu 400, alt grup tek başına grubunu bulur; Grupsuz + alt grup yok sayılır", async () => {
    const bad = await h.api.get("/api/workspace/report-center/cari-tahsilat?group=yok-boyle-grup");
    assert.deepEqual([bad.status, bad.data.code], [404, "group-missing"], JSON.stringify(bad.data));
    assert.match(bad.data.error || bad.data.message || "", /Seçilen grup bulunamadı/);
    const mismatch = await h.api.get(`/api/workspace/report-center/geciken-taksitler?group=${ids.B}&subgroup=${ids.A1}`);
    assert.deepEqual([mismatch.status, mismatch.data.code], [400, "subgroup-mismatch"]);
    const only = await report("geciken-taksitler", `subgroup=${ids.A1}`);
    assert.ok(only.subtitle.includes("Grup: A Grubu › 1. Sınıf"), only.subtitle);
    assert.equal(only.total, 1);
    const none = await report("cari-tahsilat", `${rangeQ("today")}&group=__none&subgroup=${ids.A1}`);
    assert.ok(none.subtitle.includes("Grup: Grupsuz"), none.subtitle);
  });

  it("(d) PDF ve Excel ekranla aynı: yeni rapor ve süzgeçli üç rapor — satır sayısı, TOPLAM, alt başlıkta grup", async () => {
    const { pdfText, xlsxRows } = await import("./fixtures/rapor-dosya-oku.mjs");
    const cases = [["grup-tahsilat-gecikme", rangeQ("today"), "Tahsilat", ""], ["cari-tahsilat", `${rangeQ("today")}&group=${ids.A}`, "Toplam", "Grup: A Grubu"], ["geciken-taksitler", `group=${ids.A}&subgroup=${ids.A2}`, "Kalan", "Grup: A Grubu › 2. Sınıf"], ["taksit-tahsilatlari", `${rangeQ("thisYear")}&group=__none`, "Tutar", "Grup: Grupsuz"]];
    for (const [id, query, money, scope] of cases) {
      const screen = await report(id, query);
      const pdf = await h.client.raw("GET", `/api/workspace/report-center/${id}/pdf?${query}`);
      assert.equal(pdf.status, 200, `${id} PDF`);
      const text = pdfText(pdf.buffer);
      assert.ok(text.includes("TOPLAM"), `${id}: PDF'te TOPLAM`);
      if (scope) assert.ok(text.includes(scope), `${id}: PDF alt başlığında "${scope}"`);
      const xlsx = await h.client.raw("GET", `/api/workspace/report-center/${id}/xlsx?${query}`);
      assert.equal(xlsx.status, 200, `${id} Excel`);
      const rows = xlsxRows(xlsx.buffer);
      if (scope) assert.ok(rows.some(row => row.some(cell => String(cell).includes(scope))), `${id}: Excel alt başlığında "${scope}"`);
      const head = rows.findIndex(row => row[0] === screen.headers[0] && row[1] === screen.headers[1]);
      assert.ok(head >= 0, `${id}: Excel başlık satırı`);
      const body = rows.slice(head + 1).filter(row => row.some(cell => cell !== ""));
      const total = body.find(row => row.includes("TOPLAM"));
      assert.ok(total, `${id}: Excel TOPLAM`);
      assert.equal(body.indexOf(total), screen.total, `${id}: Excel satır sayısı = ekran (${screen.total})`);
      assert.equal(num(total[col(screen, money)]), num(footerOf(screen)[col(screen, money)]), `${id}: Excel TOPLAM ${money} = ekran`);
      for (const name of screen.rows.map(row => String(row[0]).trim()).slice(0, 5)) assert.ok(text.includes(name.replace(/^› /, "")) || !name, `${id}: PDF'te "${name}"`);
    }
  });

  it("(e) silinen cari sayılmaz; Silinenler'den geri alınınca bugünkü grubunda (B) geri gelir", async () => {
    const before = await report("grup-tahsilat-gecikme", rangeQ("today"));
    assert.equal(num(rowNamed(before, "B Grubu")[col(before, "Cari")]), 2);
    await h.must("Silinenler'den geri al", h.api.post("/api/admin/trash/restore", { id: `account:${ids.silinecek.id}` }));
    const after = await report("grup-tahsilat-gecikme", rangeQ("today"));
    assert.equal(num(rowNamed(after, "B Grubu")[col(after, "Cari")]), 3);
    assert.equal(num(footerOf(after)[col(after, "Cari")]), 15);
  });

  it("(e) iki şirket: 002'nin grubu ve tahsilatı 001'e karışmaz; 001'in grup kimliği 002'de 404", async () => {
    const second = await h.must("002", h.api.post("/api/companies", { name: "İkinci Şirket", select: false }));
    const q = `hofCompany=${encodeURIComponent(second.id || second.company?.id)}`;
    const raw = async (method, url, body) => unwrap(await h.client[method](url, body));
    const g = (await raw("post", `/api/workspace/plans/groups?${q}`, { name: "Z Grubu" })).data.id;
    const acc = (await raw("post", `/api/workspace/accounts?${q}`, { name: "Zeynep 002", type: "customer", registeredOn: "2026-01-05", groupId: g })).data;
    assert.equal((await raw("post", `/api/workspace/accounts/${acc.id}/entries?${q}`, { kind: "in", amount: "999", method: "cash", date: TODAY, cashForce: true, similarOk: true })).status, 200);
    const mine = await report("grup-tahsilat-gecikme", rangeQ("today"));
    assert.equal(rowNamed(mine, "Z Grubu"), undefined);
    assert.equal(num(footerOf(mine)[col(mine, "Tahsilat")]), 1960, "001 değişmedi (açılış dahil — S-GRT-1 = A)");
    const theirs = unwrap(await h.client.get(`/api/workspace/report-center/grup-tahsilat-gecikme?${rangeQ("today")}&${q}`)).data;
    assert.deepEqual(theirs.rows.map(row => [row[0], num(row[col(theirs, "Tahsilat")])]), [["Z Grubu", 999]]);
    const cross = unwrap(await h.client.get(`/api/workspace/report-center/cari-tahsilat?group=${ids.A}&${q}`));
    assert.equal(cross.status, 404, "001'in grubu 002'de yok");
  });

  it("(e) yetkisiz: Finans Raporları yetkisi olmayan rol yeni raporu ve süzgeçli raporları göremez (403)", async () => {
    const role = await h.must("özel rol", h.api.post("/api/admin/roles", { name: "Yalnız Cari", permissions: ["accounts.view"] }));
    await h.must("kullanıcı", h.api.post("/api/admin/users", { username: "carici252", name: "Carici", role: role.id, password: "Carici-2026!", mustChangePassword: false }));
    const other = h.server.client();
    assert.equal((await other.login("carici252", "Carici-2026!")).status, 200);
    for (const url of [`/api/workspace/report-center/grup-tahsilat-gecikme?${rangeQ("today")}`, `/api/workspace/report-center/grup-tahsilat-gecikme/pdf?${rangeQ("today")}`, `/api/workspace/report-center/grup-tahsilat-gecikme/xlsx?${rangeQ("today")}`, `/api/workspace/report-center/geciken-taksitler?group=${ids.A}`, "/api/workspace/report-center"]) {
      const res = await other.raw("GET", url);
      assert.equal(res.status, 403, `${url}: ${res.status}`);
    }
  });
});
