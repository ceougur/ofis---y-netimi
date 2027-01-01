// 2.5.5 tablo-m 3.5–3.9: Rapor Merkezi'nin Gelir Tablosu ve Bilanço'su (M1–M7, M12, M14–M19, M21, M22, M26, M27). BEKLENENLER ELLE: iş emri §5 "Örnek Ticaret" (fixtures/mali-tablo-255.mjs).
//   Gelir 2026: 60 × 200 = 12.000 + hizmet 1.000 = 13.000 − iade 5 × 200 = 1.000 → 12.000; maliyet 55 × 100 = 5.500; gider kira 2.000 + maaş 3.000; karşılık 1.200; faiz 500 → −200.
//   Bilanço 31.12.2026: Kasa 20.000 − 3.000 − 5.000 = 12.000 · Banka 4.500 · Alıcılar 4.800 + 14.400 − 1.200 = 18.000 · Stok 45 × 100 = 4.500 · Devreden KDV 1.400 · Demirbaş 6.000 = 46.400.
// DERS 59: cari sütun yinelenirse Önceki 13.000 · iki yıl birikirse 17.000 · demirbaş gider yazılırsa −6.200 · iade stoğa dönmezse −700 · stok defterden alınırsa Aktif 51.900 · önceki yıl kârı
//   unutulursa Pasif 42.400 · 632'nin düğmesi 632'ye giderse boş defter.
// Eski kodda (t255-taban) kırmızı: raporlar yok (404).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { apiOf, boot, must } from "./banka-210-ortak.mjs";
import { eskiSurumKilidi } from "./fixtures/eski-kilit-yolu.mjs";
import { OFFSETS, RC, SETTINGS, ornekTicaret, rowOf, tableOf } from "./fixtures/mali-tablo-255.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";
import { createUser } from "./helpers.mjs";

// Eski kodda bu dosya yok: test yüklenir, uç sınamaları beklenen nedenle (404) kırmızı olur.
const { previousRange } = await import("../server/routes/reports-mali.mjs").catch(() => ({}));

const NOW = { time: "2026-12-31T10:00:00+03:00", fixed: true };
const GT = `${RC}/gelir-tablosu`;
const BL = `${RC}/bilanco`;
const minor = text => (text === "" ? null : Math.round(Number(String(text).replace(/ TL$/, "").replace(/\./g, "").replace(",", ".")) * 100));
/** Adı verilen satırların bir sütunu, lira olarak: { "Net Satışlar": 12000 }. */
const pick = (data, column, names) => {
  const table = tableOf(data);
  return Object.fromEntries(names.map(name => [name, table[name] ? minor(table[name][column]) / 100 : "satır yok"]));
};
const notesWith = (data, text) => data.notes.filter(note => note.includes(text));
const statusOf = data => data.summary.find(row => row[0] === "Durum")[1];
const income = (api, query) => must(`gelir tablosu ${query}`, api.get(`${GT}?${query}`));
const balance = (api, query) => must(`bilanço ${query}`, api.get(`${BL}?${query}`));

const M1 = {
  "Brüt Satışlar": 13000, "Satış İndirimleri (−)": 1000, "Net Satışlar": 12000, "Satışların Maliyeti (−)": 5500, "Brüt Satış Kârı (Zararı)": 6500, "Faaliyet Giderleri (−)": 5000,
  "Faaliyet Kârı (Zararı)": 1500, "Diğer Faaliyetlerden Olağan Gider ve Zararlar (−)": 1200, "Finansman Giderleri (−)": 500, "Olağan Kâr (Zarar)": -200, "Dönem Net Kârı (Zararı)": -200,
};

describe("2.5.5 Gelir Tablosu ve Bilanço — Örnek Ticaret", () => {
  let ctx;
  let api;
  let ids;
  before(async () => {
    ctx = await boot({ now: NOW });
    api = ctx.api;
    ids = await ornekTicaret(api);
  });
  after(() => ctx?.server.close());

  it("M1, M2: Bu Yıl — Cari Dönem kalemleri ve ara toplamları; Önceki Dönem 4.000, yalnız cari sütunda olan hesap 0,00 ile durur", async () => {
    const data = await income(api, "preset=thisYear");
    assert.deepEqual(data.headers, ["Hesap", "Kalem", "Önceki Dönem", "Cari Dönem"]);
    assert.equal(data.subtitle, "Cari Dönem 01.01.2026 – 31.12.2026 · Önceki Dönem 01.01.2025 – 31.12.2025");
    assert.deepEqual(pick(data, 1, Object.keys(M1)), M1);
    assert.deepEqual(pick(data, 0, Object.keys(M1)), Object.fromEntries(Object.keys(M1).map(name => [name, /Brüt|Net|Kâr/.test(name) ? 4000 : 0])));
    for (const code of ["632", "660", "654"]) assert.equal(rowOf(data, code)?.[2], "0,00 TL", `${code} Önceki`);
    assert.deepEqual(data.footers, [["", "Dönem Net Kârı (Zararı)", "4.000,00 TL", "-200,00 TL"]], "son satır tek; gövdede yinelenmez");
    assert.ok(!data.rows.some(row => row[1] === "Dönem Net Kârı (Zararı)"));
    assert.deepEqual(data.summary, [["Net Satışlar", "12.000,00 TL"], ["Dönem Net Kârı (Zararı)", "-200,00 TL"], ["Durum", "Kesin Değil — 1 Neden"]]);
    assert.equal(data.rowMarks.length, data.rows.length);
    assert.deepEqual(data.rows.filter((row, i) => data.rowMarks[i] === "alt").map(row => row[0]), ["770", "770.90", "780"]);
    assert.equal(data.dipnotlar.at(-1), "Program dönem kârı vergi karşılığı ayırmaz; Dönem Net Kârı vergi öncesidir.");
    assert.ok(data.dipnotlar.some(text => text.startsWith("Sınıflandırılmamış giderler (3.000,00 TL: Kasa ve Banka 'Diğer Gider' çıkışları")), "dipnot 3");
  });

  it("M3, M4: çeyrekler — maliyet dönemlere bölünür; Önceki Dönem aynı üç ay", async () => {
    const quarters = [["01-01", "03-31"], ["04-01", "06-30"], ["07-01", "09-30"], ["10-01", "12-31"]];
    const out = [];
    for (const [from, to] of quarters) out.push(await income(api, `from=2026-${from}&to=2026-${to}`));
    assert.deepEqual(out.map(data => pick(data, 1, ["Dönem Net Kârı (Zararı)"])["Dönem Net Kârı (Zararı)"]), [5500, -5500, 1000, -1200]);
    assert.deepEqual(pick(out[0], 1, ["Net Satışlar", "Satışların Maliyeti (−)"]), { "Net Satışlar": 11000, "Satışların Maliyeti (−)": 5500 });
    assert.deepEqual(out.map(data => minor(data.footers[0][2]) / 100), [0, 0, 0, 4000], "Önceki: 10.11.2025'in hizmeti yalnız dördüncü çeyrekte");
  });

  it("M5, M6: Bilanço 31.12.2026 ve 30.06.2026 — Aktif = Pasif; Önceki Dönem önceki yılın 31 Aralık'ı", async () => {
    const data = await balance(api, "preset=today");
    assert.equal(data.subtitle, "31.12.2026 Tarihli · Önceki Dönem 31.12.2025");
    const codes = { 100: 12000, 102: 4500, 120: 18000, 153: 4500, 190: 1400, 255: 6000, 320: 21600, 360: 1000, 519: 20000 };
    assert.deepEqual(Object.fromEntries(Object.keys(codes).map(code => [code, minor(rowOf(data, code)?.[3] || "") / 100])), codes);
    assert.deepEqual(pick(data, 1, ["Geçmiş Yıllar Kârları", "Dönem Net Kârı (Zararı)", "Aktif Toplamı", "Pasif Toplamı"]), { "Geçmiş Yıllar Kârları": 4000, "Dönem Net Kârı (Zararı)": -200, "Aktif Toplamı": 46400, "Pasif Toplamı": 46400 });
    assert.deepEqual(data.footers, [["", "Aktif Toplamı", "4.800,00 TL", "46.400,00 TL"], ["", "Pasif Toplamı", "4.800,00 TL", "46.400,00 TL"]]);
    assert.ok(!data.uyari, "eşit tabloda uyarı yok");
    assert.deepEqual(rowOf(data, "102.01"), ["102.01", "Ziraat Bankası · Merkez Hesabı", "0,00 TL", "4.500,00 TL"]);
    const half = await balance(api, "to=2026-06-30");
    assert.deepEqual(half.footers.map(row => row.slice(2)), [["4.800,00 TL", "46.600,00 TL"], ["4.800,00 TL", "46.600,00 TL"]]);
  });

  it("M7: ekran = PDF = Excel (M1 ve M5): aynı satırlar, aynı sayılar; Excel'de tutar SAYI, son satır −200", async () => {
    for (const [url, last] of [[`${GT}`, -200], [`${BL}`, 46400]]) {
      const query = url === GT ? "preset=thisYear" : "to=2026-12-31";
      const data = await must(url, api.get(`${url}?${query}`));
      const pdf = pdfText((await api.raw("GET", `${url}/pdf?${query}`)).buffer).replace(/\s+/g, " ");
      const rows = xlsxRows((await api.raw("GET", `${url}/xlsx?${query}`)).buffer);
      const head = rows.findIndex(row => row[0] === "Hesap" && row[1] === "Kalem");
      const lines = [...data.rows, ...data.footers];
      const table = rows.slice(head + 1, head + 1 + lines.length);
      for (const [index, line] of lines.entries()) {
        const cells = table[index] || [];
        assert.deepEqual([String(cells[0] ?? ""), cells[1]], line.slice(0, 2), `${url} Excel satır ${index}`);
        for (const column of [2, 3]) {
          if (line[column] === "") assert.ok(!cells[column], `${url} Excel boş hücre ${index}`);
          else assert.deepEqual([typeof cells[column], Math.round(cells[column] * 100)], ["number", minor(line[column])], `${url} Excel ${line[1]}`);
          assert.ok(pdf.includes(line[column]), `${url} PDF: ${line[column]}`);
        }
      }
      assert.equal(table.at(-1)[3], last);
    }
  });

  it("M22: satırın kaynağı defterdeki hesaptır — 632 → 770; ana hesap kodlu alt satırda, tahmini ve kalem satırında düğme yok", async () => {
    const data = await income(api, "preset=thisYear");
    const linkOf = code => data.rowLinks[data.rows.findIndex(row => row[0] === code)];
    assert.deepEqual(linkOf("632"), { tur: "buyuk-defter", hesap: "770", from: "2026-01-01", to: "2026-12-31" });
    assert.deepEqual(linkOf("770.90"), { tur: "buyuk-defter", hesap: "770.90", from: "2026-01-01", to: "2026-12-31" });
    assert.deepEqual([linkOf("770"), linkOf("621")], [null, null], "alt 770 ve tahmini 621");
    assert.ok(data.rows.every((row, i) => ["hesap", "alt"].includes(data.rowMarks[i]) || !data.rowLinks[i]));
    const sheet = await balance(api, "to=2026-06-30");
    assert.deepEqual(sheet.rowLinks[sheet.rows.findIndex(row => row[0] === "120")], { tur: "buyuk-defter", hesap: "120", from: "2026-01-01", to: "2026-06-30" });
  });

  it("M12, M14, M27: iki yıla taşan aralık 400; kayıtsız yıl satırsız; ay sonu ve 29 Şubat", async () => {
    const cross = await api.get(`${GT}?from=2025-12-01&to=2026-01-31`);
    assert.deepEqual([cross.status, cross.code], [400, "gelir-tablosu-tek-yil"]);
    const empty = await income(api, "from=2024-01-01&to=2024-12-31");
    assert.deepEqual([empty.rows, empty.footers], [[], []]);
    const none = await balance(api, "to=2024-06-30");
    assert.deepEqual([none.rows, none.footers], [[], []]);
    assert.deepEqual(previousRange({ from: "2029-02-01", to: "2029-02-28" }), { from: "2028-02-01", to: "2028-02-29" });
    assert.deepEqual(previousRange({ from: "2028-02-29", to: "2028-03-31" }), { from: "2027-02-28", to: "2027-03-31" });
    assert.deepEqual(previousRange({ from: "2026-01-01", to: "2026-05-15" }), { from: "2025-01-01", to: "2025-05-15" });
    const leap = await income(api, "from=2028-02-29&to=2028-03-31");
    assert.ok(leap, "29 Şubat başlangıcı 400 vermez");
  });

  it("M15: Muhasebe görür; izinsiz Personel ve Avukat'ta listede yok ve 403; Finans Raporları izni verilen Personel görür, banka adını görmez", async () => {
    const asUser = async (username, role) => apiOf(await createUser(ctx.server, api.client, { username, role }));
    const both = async client => [(await client.get(`${GT}?preset=thisYear`)).status, (await client.get(`${BL}?preset=today`)).status];
    const listed = async client => {
      const res = await client.get(RC);
      return res.status === 200 ? res.data.reports.filter(report => report.group === "Mali Tablolar").map(report => report.id) : [];
    };
    const muhasebe = await asUser("muhasebeci", "muhasebe");
    assert.deepEqual([await both(muhasebe), await listed(muhasebe)], [[200, 200], ["gelir-tablosu", "bilanco"]]);
    for (const role of ["personel", "avukat"]) {
      const client = await asUser(`izinsiz-${role}`, role);
      assert.deepEqual([await both(client), await listed(client)], [[403, 403], []], role);
    }
    const izinli = await asUser("izinli", "personel");
    const users = await must("kullanıcılar", api.get("/api/admin/users"));
    await must("izin", api.client.patch(`/api/admin/users/${users.find(user => user.username === "izinli").id}`, { grants: { add: ["overview.view"], remove: [] } }).then(res => ({ status: res.status, data: res.data })));
    assert.deepEqual(await both(izinli), [200, 200]);
    const sheet = await must("izinli bilanço", izinli.get(`${BL}?preset=today`));
    assert.ok(!JSON.stringify(sheet).includes("Ziraat"), "Banka Raporları yetkisi olmayana banka adı yazılmaz");
    assert.deepEqual(rowOf(sheet, "102.01"), ["102.01", "102.01", "0,00 TL", "4.500,00 TL"]);
  });

  it("M17 (a): Temmuz mahsubu geri alınır → yalnız BİLGİ satırı (Durum artmaz), Aktif 46.600; Gelir Tablosu aynı", async () => {
    const before = await balance(api, "to=2026-12-31");
    const july = ids.offsets["2026-07"].offset.id;
    await must("Temmuz geri al", api.post(`/api/workspace/tax/vat-offset/${july}/reverse`, {}));
    const data = await balance(api, "to=2026-12-31");
    assert.deepEqual(notesWith(data, "Mahsupsuz"), ["Bilgi — Biten Ay Mahsupsuz: KDV mahsubu yapılmamış ay: Temmuz 2026."]);
    assert.equal(data.notes.at(-1), "Bilgi — Biten Ay Mahsupsuz: KDV mahsubu yapılmamış ay: Temmuz 2026.");
    assert.equal(statusOf(data), statusOf(before), "bilgi Durum'u değiştirmez");
    assert.deepEqual(data.footers.map(row => row[3]), ["46.600,00 TL", "46.600,00 TL"]);
    const profit = await income(api, "preset=thisYear");
    assert.deepEqual(pick(profit, 1, Object.keys(M1)), M1);
    assert.equal(notesWith(profit, "KDV").length, 0);
    // Tablo günü mahsupsuz ayın içindeyken o ay henüz bitmemiştir (kesim günü tablo günü).
    assert.equal(notesWith(await balance(api, "to=2026-07-15"), "Temmuz").length, 0);
    await must("Temmuz yeniden", api.post("/api/workspace/tax/vat-offset", { month: "2026-07" }));
  });

  it("M18: mahsuptan sonra 10.03'e hizmet satışı → 'KDV Mahsubu Güncel Değil' nedeni eski ve yeni KDV'yle; Gelir Tablosu'nda yok", async () => {
    const before = await balance(api, "to=2026-12-31");
    // Aynı seride geriye tarih yazılamaz (numara ↔ tarih sırası): geç gelen belge ayrı seriyle.
    await must("yeni seri", api.put(SETTINGS, { series: { paper: "GEC" } }));
    await must("geç giriş", api.post("/api/workspace/invoices", { scenario: "service_sale", accountId: ids.deniz, issueDate: "2026-03-10", lines: [{ name: "Montaj", qty: 1, unitPrice: 1000, vatRate: 20 }], payment: { rest: "open" } }));
    const data = await balance(api, "to=2026-12-31");
    assert.deepEqual(notesWith(data, "KDV Mahsubu Güncel Değil"), ["Kesin Değil — KDV Mahsubu Güncel Değil: Mahsuptan sonra bu aylara KDV'yi değiştiren kayıt girildi. Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresinde mahsubu geri alıp yeniden yapın; sonraki ayların mahsubu varsa önce onları, en son aydan başlayarak geri alın. Mart 2026: Hesaplanan KDV 2.400,00 TL iken 2.600,00 TL"]);
    const count = text => Number(/— (\d+) Neden/.exec(text)?.[1] || 0);
    assert.equal(count(statusOf(data)), count(statusOf(before)) + 1);
    assert.equal(data.footers[0][3], data.footers[1][3], "Aktif = Pasif");
    assert.equal(notesWith(await income(api, "preset=thisYear"), "KDV").length, 0);
  });

  it("M19: 300'lük kayıt tahsilatı ve onay bekleyen bir açılış kaydı → Bilanço'da iki neden; Gelir Tablosu'nda yok", async () => {
    await must("kayıt tahsilatı", api.post("/api/workspace/cases/DOSYA-1/payments", { amount: "300", date: "2026-09-06", method: "cash", caseTitle: "Dosya Bir" }));
    await must("açılış satırı", api.post(`/api/workspace/accounts/${ids.anit}/entries`, { kind: "credit", amount: "150", date: "2026-02-01", note: "Açılış" }));
    ctx.db.prepare("UPDATE account_entries SET opening_review = 'candidate' WHERE id = (SELECT id FROM account_entries WHERE account_id = ? ORDER BY rowid DESC LIMIT 1)").run(ids.anit);
    const data = await balance(api, "to=2026-12-31");
    assert.deepEqual(notesWith(data, "Sınıflandırılmamış Tahsilat"), ["Kesin Değil — Sınıflandırılmamış Tahsilat: Cariye bağlanmadan alınan tahsilatlar gelir yazılmadı, pasifte bekliyor. 336.90: 300,00 TL"]);
    assert.equal(notesWith(data, "Onay Bekleyen Açılış Kaydı").length, 1);
    assert.match(notesWith(data, "Onay Bekleyen Açılış Kaydı")[0], /onay bekleyen 1 kayıt var; .*\(519\) durur\. Yönetim › Sistem › Açılış Olabilir Kayıtlar'dan karar verin\.$/);
    assert.equal(data.footers[0][3], data.footers[1][3], "Aktif = Pasif");
    assert.equal(notesWith(await balance(api, "to=2026-01-31"), "Onay Bekleyen").length, 0, "tablo gününden sonraki aday sayılmaz");
    const profit = await income(api, "preset=thisYear");
    assert.equal(notesWith(profit, "Tahsilat").length + notesWith(profit, "Onay Bekleyen").length, 0);
  });

  it("KDV olgularının sınırı: içinde bulunulan ay 'biten' sayılmaz (bugün ayın son günü olsa da); mahsuptan sonra yalnız AZALAN İndirilecek KDV neden değildir", async () => {
    await must("Aralık satışı", api.post("/api/workspace/invoices", { scenario: "service_sale", accountId: ids.deniz, issueDate: "2026-12-15", lines: [{ name: "Bakım", qty: 1, unitPrice: 100, vatRate: 20 }], payment: { rest: "open" } }));
    assert.equal(notesWith(await balance(api, "to=2026-12-31"), "Aralık").length, 0, "Aralık 2026 daha bitmedi");
    const before = await balance(api, "to=2026-12-31");
    // KDV mahsubu yapılmış ayın faturası silinmez (S-255-3 = A); iptal de kendi gününe yazılır (S-MMI-1 = A). Azalış Düzenle ile üretilir.
    const silme = await api.del(`/api/workspace/invoices/${ids.kira}`);
    assert.deepEqual([silme.status, silme.code], [409, "invoice-locked"], "mahsuplu ayın faturası silinmez");
    await must("kira KDV'siz yapılır", api.post(`/api/workspace/invoices/${ids.kira}/edit`, { scenario: "expense_purchase", accountId: ids.anit, issueDate: "2026-04-10", number: "KR-1", lines: [{ name: "Dükkân Kirası", qty: 1, unitPrice: 2000, vatRate: 0, expenseCode: "rent" }], payment: { rest: "open" } }));
    const { kdvMahsupSonrasiAylar } = await import("../server/lib/devir/preflight.mjs");
    const { kdvMahsupsuzAylar } = await import("../server/lib/devir/plan-reader.mjs");
    const table = {};
    kdvMahsupsuzAylar({ store: ctx.store, live: ctx.app.context.ledger.build(), K: "2026-12-30", tablo: table });
    const april = kdvMahsupSonrasiAylar({ months: table.months, active: table.active, K: "2026-12-30", lock: table.lock, opening: table.opening }).find(row => row.ay === "2026-04");
    assert.deepEqual([april?.eskiIndirilecekMinor, april?.indirilecekMinor], [40000, 0], "ön koşul: Nisan'ın indirilecek KDV'si fiştekinden az");
    const data = await balance(api, "to=2026-12-31");
    assert.equal(notesWith(data, "Nisan").length, 0);
    assert.deepEqual(notesWith(data, "KDV Mahsubu Güncel Değil"), notesWith(before, "KDV Mahsubu Güncel Değil"), "Mart'ın nedeni yerinde");
  });
});

describe("2.5.5 mali tablolar — Defter Türü, mahsupsuz önceki yıl, fark, ters bakiye", () => {
  it("M16: Defter Türü seçilmedi → üç çıktının alt başlığında 'Seçilmedi — Bilgi Amaçlı'; soru yalnız ayarı değiştirebilene", async () => {
    const ctx = await boot({ now: NOW });
    try {
      const { api } = ctx;
      await must("gelir", api.post("/api/workspace/cash", { kind: "in", amount: "1.000", description: "Danışmanlık", date: "2026-02-01" }));
      const data = await income(api, "preset=thisYear");
      assert.deepEqual(data.defterTuru, { kod: "unset", ad: "Seçilmedi", sor: true });
      assert.ok(data.subtitle.startsWith("Defter Türü: Seçilmedi — Bilgi Amaçlı · Cari Dönem 01.01.2026"), data.subtitle);
      const pdf = pdfText((await api.raw("GET", `${GT}/pdf?preset=thisYear`)).buffer).replace(/\s+/g, " ");
      assert.ok(pdf.includes("Defter Türü: Seçilmedi — Bilgi Amaçlı"));
      assert.ok(JSON.stringify(xlsxRows((await api.raw("GET", `${GT}/xlsx?preset=thisYear`)).buffer)).includes("Defter Türü: Seçilmedi — Bilgi Amaçlı"));
      const muhasebe = apiOf(await createUser(ctx.server, api.client, { username: "izinli", role: "personel" }));
      const users = await must("kullanıcılar", api.get("/api/admin/users"));
      const patched = await api.client.patch(`/api/admin/users/${users.find(user => user.username === "izinli").id}`, { grants: { add: ["overview.view"], remove: [] } });
      assert.equal(patched.status, 200);
      const other = await income(muhasebe, "preset=thisYear");
      assert.deepEqual(other.defterTuru, { kod: "unset", ad: "Seçilmedi", sor: false });
      await must("işletme", api.put(SETTINGS, { bookType: "balance" }));
      const chosen = await income(api, "preset=thisYear");
      assert.deepEqual([chosen.defterTuru.sor, chosen.subtitle.startsWith("Cari Dönem")], [false, true]);
    } finally {
      await ctx.server.close();
    }
  });

  it("M17 (b): 2025-11 mahsubu hiç yapılmadı → 'Kasım 2025' nedeni, Aktif 46.400; Gelir Tablosu aynı", async () => {
    const ctx = await boot({ now: NOW });
    try {
      await ornekTicaret(ctx.api, { offsets: OFFSETS.filter(month => month !== "2025-11") });
      const data = await balance(ctx.api, "to=2026-12-31");
      const [note] = notesWith(data, "KDV");
      assert.match(note, /^Kesin Değil — .*: Önceki yılın bazı aylarında KDV mahsubu yapılmadı\. Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresinden yapın\. Kasım 2025$/);
      assert.equal(notesWith(data, "Biten Ay").length, 0);
      assert.deepEqual(data.footers.map(row => row[3]), ["46.400,00 TL", "46.400,00 TL"]);
      const profit = await income(ctx.api, "preset=thisYear");
      assert.deepEqual([pick(profit, 1, Object.keys(M1)), notesWith(profit, "KDV").length], [M1, 0]);
    } finally {
      await ctx.server.close();
    }
  });

  it("M26: defter ↔ tablo farkı (5.500) — denkleştirme yok: üçüncü alt satır ve kırmızı cümle ekranda, PDF'te, Excel'de", async () => {
    // Test kancası iş parçacığına geçmez: sütunlar aynı işin YERİNDE yolundan (inline) okunur.
    const rule = { on: false };
    rule.fn = entries => (rule.on ? entries.map(entry => (entry.lines.some(line => line.account === "255") ? { ...entry, lines: entry.lines.map(line => (line.account === "255" ? { ...line, debit: line.debit + 550000 } : line)) } : entry)) : entries);
    const ctx = await boot({ now: NOW, __testLedgerRule: rule });
    try {
      await ornekTicaret(ctx.api);
      const service = ctx.app.context.financialStatements;
      service.columnsOf = async (kind, columns) => service.inline({ kind: `${kind}-columns`, columns }).map(data => ({ arsiv: "", data, neden: "" }));
      rule.on = true;
      const data = await balance(ctx.api, "to=2026-12-31");
      const sentence = "Aktif ile Pasif eşit değil: Aktif Toplamı 51.900,00 TL, Pasif Toplamı 46.400,00 TL, fark 5.500,00 TL. Tabloyu kullanmadan önce Yönetim › Sistem › Mutabakat Testi'ni çalıştırın.";
      assert.equal(data.uyari, sentence);
      assert.deepEqual(data.footers.at(-1), ["", "Aktif ile Pasif Arasındaki Fark", "0,00 TL", "5.500,00 TL"]);
      const pdf = pdfText((await ctx.api.raw("GET", `${BL}/pdf?to=2026-12-31`)).buffer).replace(/\s+/g, " ");
      assert.ok(pdf.includes("Aktif ile Pasif eşit değil: Aktif Toplamı 51.900,00 TL"), "PDF cümlesi");
      assert.ok(pdf.includes("Aktif ile Pasif Arasındaki Fark"));
      const rows = xlsxRows((await ctx.api.raw("GET", `${BL}/xlsx?to=2026-12-31`)).buffer);
      assert.ok(rows.some(row => row.includes(sentence)), "Excel cümlesi");
      assert.equal(rows.find(row => row[1] === "Aktif ile Pasif Arasındaki Fark")?.[3], 5500);
    } finally {
      await ctx.server.close();
    }
  });

  it("Ters bakiye: alacaklı müşteri 340'ta, altında kaynağı '1 Cari Alacak Bakiyeli'; düğme kaynağın satırında ve 120'yi açar", async () => {
    const ctx = await boot({ now: NOW });
    try {
      const { api } = ctx;
      const id = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Avans Veren", type: "customer" }))).id;
      await must("avans", api.post(`/api/workspace/accounts/${id}/entries`, { kind: "in", amount: "700", date: "2026-05-05", method: "cash", note: "Avans" }));
      const data = await balance(api, "to=2026-12-31");
      const at = data.rows.findIndex(row => row[0] === "340");
      assert.equal(data.rows[at][3], "700,00 TL");
      assert.deepEqual([data.rows[at + 1], data.rowMarks[at + 1]], [["120", "Alıcılar (Müşteri Carileri) — 1 Cari Alacak Bakiyeli", "0,00 TL", "700,00 TL"], "alt"]);
      assert.deepEqual([data.rowLinks[at], data.rowLinks[at + 1]?.hesap], [null, "120"]);
    } finally {
      await ctx.server.close();
    }
  });
});
