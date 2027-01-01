// 2.5.8 (15/4) — Silinenler: arama, Tür / Kişi / tarih süzgeci, sayfalama ve kesilmeyen liste. Veri programın kendi API'siyle silinir.
// ESKİ KODDA (1af48b506) KIRMIZI: listede en çok 1.000 satır (en eski tahsilat görünmez); süzgeç ve sayfa yok (yanıt hep düz dizi); cari, çek, stok, şüpheli alacak, teklif süzgeci yok.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Süzgeci yalnız ilk sayfaya uygulayan: aranan satır en sondadır. Toplamı süzgeçten önce sayan: her süzgeçte toplam = bütün sayfaların satırı.
// Aynı anda silinenleri sırasız bırakan: 1.004 not aynı saniyede. Günü sunucu saatinden okuyan: 00.30'da silinen kayıt iki saat diliminde. Satırda yazmayanı arayan: faturanın kalemi bulunmaz.
// "1.250,50"yi metin sayan: 11.250,50 ve 250,50 ayrı satırdır. Kişiyi süzülmüş listeden toplayan: tür seçiliyken kişi listesi aynı kalır.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { NOW, YEAR, basicScenario, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { apiOf } from "./banka-210-ortak.mjs";
import { createUser, loginAdmin, startTestServer } from "./helpers.mjs";

const { TRASH_GROUPS, newestFirst, trashFilter } = await import("../server/lib/trash-list.mjs").catch(() => ({}));
const W = "/api/workspace";
const TRASH = "/api/admin/trash";
const must = async (ad, promise) => {
  const response = await promise;
  assert.equal(response.status, 200, `${ad}: ${JSON.stringify(response.data)?.slice(0, 400)}`);
  return response.data.data;
};
const sorgu = fields => new URLSearchParams(fields).toString();
/** Süzgecin bütün sayfaları: { rows, total, people }. Her sayfanın toplamı aynıdır, satır yinelenmez. */
async function hepsi(client, fields = {}, ek = "") {
  const rows = [];
  let first = null;
  for (let page = 1; ; page += 1) {
    const data = await must(`sayfa ${page}`, client.get(`${TRASH}?${sorgu({ page, ...fields })}${ek}`));
    assert.ok(Array.isArray(data.rows), "yanıt sayfadır (rows, total, page)");
    first ||= data;
    assert.deepEqual([data.page, data.total, data.pages], [page, first.total, first.pages]);
    rows.push(...data.rows);
    if (page >= data.pages) break;
  }
  assert.equal(rows.length, first.total, `toplam = satırlar (${JSON.stringify(fields)})`);
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length, "satır yinelenmez");
  return { rows, total: first.total, people: first.people };
}
const adlar = async (client, fields) => (await hepsi(client, fields)).rows.map(row => row.title);

describe("2.5.8 15/4 — süzgecin parçaları (saf)", () => {
  const satir = (title, detail = "", extra = {}) => ({ kind: "cash", title, detail, deletedAt: "2026-12-26T11:32:00.000Z", actorId: "u1", ...extra });
  const bulur = (q, item, extra = {}) => trashFilter({ q, tz: "Europe/Istanbul", ...extra })(item);

  it("tutar: kuruşlu tam, kuruşsuz lirası; benzer tutarlar karışmaz", () => {
    const item = satir("Ayşe Yılmaz", "₺1.250,50 · 10.09.2026 · Tahsilat");
    for (const q of ["1.250,50", "1250,5", "1250.5", "1.250,50 ₺", "₺ 1.250,50", "1.250,50 TL", "1250", "1.250"]) assert.ok(bulur(q, item), q);
    for (const q of ["250,50", "1.250,05", "1250,55", "50", "125", "11.250,50"]) assert.ok(!bulur(q, item), q);
    assert.ok(!bulur("1.250,50", satir("Ayşe Yılmaz", "₺11.250,50 · 10.09.2026")));
    assert.ok(bulur("2,5", satir("Un", "Giriş 2,5 Kg")));
    assert.ok(bulur("0", satir("Boş", "₺0,00")));
  });
  it("numara, ad, tarih; birden çok sözcük; Türkçe harf", () => {
    const item = satir("Satış Faturası SAT2026000000300", "IŞIL Çiçekçilik · ₺1.300,00 · 10.09.2026");
    for (const q of ["sat2026000000300", "300", "ışıl", "isil cicek", "İŞİL", "10.09.2026", "2026-09-10", "10.9.2026", "09.2026", "26.12.2026", "ışıl 1300 10.09.2026"]) assert.ok(bulur(q, item), q);
    for (const q of ["ışıl 1301", "11.09.2026", "27.12.2026", "ali"]) assert.ok(!bulur(q, item), q);
    assert.ok(!bulur("300", satir("Kira", "₺1.300,00")), "300, 1.300,00 demek değildir");
  });
  it("eksik ve bozuk alanlı eski satır düşürmez; tarihsiz satır tarih süzgecine girmez", () => {
    const eski = { kind: "free-row", title: null, detail: undefined, deletedAt: "", actorId: null };
    assert.ok(trashFilter()(eski));
    for (const query of [{ q: "x" }, { from: "2020-01-01" }, { to: "2030-01-01" }, { user: "u1" }]) assert.ok(!trashFilter(query)(eski), JSON.stringify(query));
    assert.ok(trashFilter({ tz: "Yok/Boyle", from: "2026-12-26" })(satir("a")), "tanınmayan saat dilimi listeyi düşürmez");
    assert.ok(!trashFilter({ type: "constructor" })(satir("a")));
  });
  it("sıra: 2.5.7'nin sırasıyla aynı, her seferinde aynı", () => {
    let seed = 258;
    const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let round = 0; round < 300; round += 1) {
      const items = Array.from({ length: 1 + rnd(round % 20 ? 90 : 2500) }, (_, id) => ({ id, deletedAt: String(100 + rnd(1 + rnd(40))) }));
      const eski = [...items].sort((a, b) => (a.deletedAt < b.deletedAt ? 1 : -1));
      assert.deepEqual(newestFirst(items).map(item => item.id), eski.map(item => item.id));
    }
  });
});

describe("2.5.8 15/4 — her tür kendi süzgecinde", () => {
  let server;
  let admin;
  let selin;
  const beklenen = {}; // süzgeç → silinen satırların adı
  before(async () => {
    server = await startTestServer({ now: { time: "2026-12-26T14:32:00+03:00", fixed: true } });
    admin = await loginAdmin(server);
    const matrix = [["Dosya No", "Borçlu", "Tutar"], ["2026/1", "Ali Veli", "1.000 TL"], ["2026/2", "Ayşe Kaya", "2.000 TL"]];
    const staged = await must("tablo", admin.post(`${W}/dataset/stage`, { kind: "excel", fileName: "veri.xlsx", sheets: [{ name: "Aktif", matrix }, { name: "Eski", matrix: [["Dosya No"], ["2025/1"]] }] }));
    await must("tablo yükle", admin.post(`${W}/dataset/commit`, { stageId: staged.stageId, mode: "replace" }));
    const kayit = `${W}/cases/${encodeURIComponent("2026/2")}`;
    const cari = async name => (await must(name, admin.post(`${W}/accounts`, { name, type: "customer" }))).id;
    const c = await cari("Işıl Çiçekçilik");
    const sil = async (grup, ad, istek) => {
      await must(`sil: ${ad}`, istek);
      (beklenen[grup] ||= []).push(ad);
    };
    const son = (table, where, ...args) => server.app.store.get(`SELECT id FROM ${table} WHERE ${where} ORDER BY rowid DESC LIMIT 1`, ...args).id;
    // Cariler: silinen iki aynı adlı cari ve cari hareketi (hareket "Tahsilat ve Kasa"da da).
    for (const ad of ["Boş Kart Ltd", "Boş Kart Ltd"]) await sil("account", ad, admin.del(`${W}/accounts/${(await must("cari", admin.post(`${W}/accounts`, { name: ad, type: "customer", force: true, similarOk: true }))).id}`));
    await must("tahsilat", admin.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: "1.250,50", date: "2026-12-21" }));
    await sil("account", "Işıl Çiçekçilik", admin.del(`${W}/accounts/${c}/entries/${son("account_entries", "amount = 1250.5")}?cashForce=1`));
    await must("kasa", admin.post(`${W}/cash`, { kind: "in", amount: "88", date: "2026-12-23", description: "Hurda satışı" }));
    await sil("money", "Hurda satışı", admin.del(`${W}/cash/${son("cash_entries", "amount = 88")}?cashForce=1`));
    await must("kayıt tahsilatı", admin.post(`${kayit}/payments`, { caseTitle: "Ayşe Kaya", amount: "61", date: "2026-12-22" }));
    await sil("money", "Ayşe Kaya", admin.del(`${W}/payments/${son("payments", "amount = 61")}?cashForce=1`));
    const kart = async name => (await must(name, admin.post(`${W}/plans`, { name, total: "900", registeredOn: "2026-12-01" }))).id;
    const k = await kart("Duran Kart");
    await must("taksit tahsilatı", admin.post(`${W}/plans/${k}/entries`, { kind: "in", amount: "122", date: "2026-12-22" }));
    await sil("money", "Duran Kart", admin.del(`${W}/plans/${k}/entries/${son("plan_entries", "amount = 122")}?cashForce=1`));
    await sil("money", "Silinen Kart", admin.del(`${W}/plans/${await kart("Silinen Kart")}`));
    // Fatura, teklif, sipariş, çek, stok.
    const f = await must("fatura", admin.post(`${W}/invoices`, { kind: "sale", accountId: c, issueDate: "2026-12-20", lines: [{ name: "Gizli Kalem", qty: 1, unitPrice: 1180, vatRate: 0 }], payment: { rest: "open" }, force: true }));
    await sil("invoice", `Satış Faturası ${f.number}`, admin.del(`${W}/invoices/${f.id}`));
    const satir = [{ name: "Kapı", qty: 10, unit: "Adet", unitPrice: 1500, vatRate: 20 }];
    const o = await must("teklif", admin.post(`${W}/offers`, { kind: "offer", party: { name: "Yıldız İnşaat" }, lines: satir }));
    await sil("offer", `${o.number} · Yıldız İnşaat`, admin.del(`${W}/offers/${o.id}`));
    const s = await must("sipariş", admin.post(`${W}/offers`, { kind: "order", accountId: c, lines: satir }));
    await sil("offer", `${s.number} · Işıl Çiçekçilik`, admin.del(`${W}/offers/${s.id}`));
    const ck = await must("çek", admin.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "1.500", issueDate: "2026-12-10", dueDate: "2027-02-10", drawer: "Keşideci", serialNo: "K1-7788", bank: "Örnek Banka", accountId: c }));
    await sil("cheque", "Alınan çek No K1-7788 · Işıl Çiçekçilik", admin.del(`${W}/cheques/${ck.id}`));
    const urun = async name => (await must(name, admin.post(`${W}/stock`, { name, unit: "Adet" }))).id;
    await sil("stock", "Vida", admin.del(`${W}/stock/${await urun("Vida")}`));
    for (const ad of ["Kablo 3x2,5 NYM", "Un 2,5kg", "Kira 1/12/2026 dönemi"]) await sil("stock", ad, admin.del(`${W}/stock/${await urun(ad)}`));
    const somun = await urun("Somun");
    await must("giriş", admin.post(`${W}/stock/${somun}/moves`, { kind: "in", qty: "4", unitPrice: "10", date: "2026-12-20", pay: "none" }));
    await sil("stock", "Somun", admin.del(`${W}/stock/${somun}/moves/${son("stock_moves", "item_id = ?", somun)}`));
    // Şüpheli alacak: değersiz satırı, karşılığı, kaydın kendisi.
    const g = await cari("Geciken Müşteri");
    await must("borç", admin.post(`${W}/accounts/${g}/entries`, { kind: "debt", amount: "700", date: "2026-12-01" }));
    const D = `${W}/accounts/${g}/doubtful`;
    const d = (await must("şüpheli", admin.post(D, { amount: "700", date: "2026-12-05", reason: "lawsuit" }))).record.id;
    await must("karşılık", admin.post(`${D}/${d}/provision`, { amount: "100", date: "2026-12-06" }));
    await sil("doubtful", "Geciken Müşteri", admin.del(`${D}/${d}/provisions/${son("doubtful_provisions", "1")}`));
    await must("değersiz", admin.post(`${D}/${d}/write-off`, { amount: "50", date: "2026-12-07" }));
    await sil("doubtful", "Geciken Müşteri", admin.del(`${D}/${d}/write-offs/${son("account_entries", "account_id = ? AND amount = 50", g)}`));
    await sil("doubtful", "Geciken Müşteri", admin.del(`${D}/${d}`));
    // 2.5.8 (15/2, 15/3): tek taksit, taksit grubu, mahsup, birlikte silinen faturalar, banka hesabı, POS tanımı, personel kartı.
    const tk = (await must("taksitli", admin.post(`${W}/plans`, { name: "Taksitli Kart", total: "300", registeredOn: "2026-12-01", mode: "auto", count: "3", firstDue: "2026-12-15", everyMonths: 1 }))).id;
    await sil("money", "Taksitli Kart", admin.del(`${W}/plans/${tk}/items/${son("plan_items", "plan_id = ?", tk)}`));
    const grup = (await must("grup", admin.post(`${W}/plans/groups`, { name: "Boş Grup" }))).id;
    await sil("money", "Boş Grup", admin.del(`${W}/plans/groups/${grup}`));
    const belge2 = (kind, unitPrice, ek = {}) => must("fatura", admin.post(`${W}/invoices`, { kind, accountId: c, issueDate: "2026-12-20", lines: [{ name: "Hizmet", qty: 1, unitPrice, vatRate: 0 }], payment: { rest: "open" }, force: true, ...ek }));
    const [s1, a1] = [await belge2("sale", 500), await belge2("purchase", 200, { number: "AL-1" })];
    const m = await must("mahsup", admin.post(`${W}/invoices/${s1.id}/offsets`, { counterType: "invoice", counterId: a1.id, amount: "200", date: "2026-12-21" }));
    const mahsup = server.app.store.get("SELECT id FROM invoice_offsets WHERE id = ?", m.offsetId);
    await must("mahsup kaldır", admin.del(`${W}/invoices/${s1.id}/offsets/${mahsup.id}`));
    beklenen.invoice.push((await must("düz", admin.get(TRASH))).find(row => row.kind === "invoice-offset").title);
    await sil("invoice", "2 belge birlikte silindi", admin.post(`${W}/invoices/bulk-delete`, { ids: [s1.id, a1.id], force: true }));
    await must("hesap", admin.post(`${W}/bank/accounts`, { bankName: "Örnek", name: "Kapanan", kind: "demand", currency: "TRY", usePos: true }));
    const pos = (await must("POS", admin.post(`${W}/bank/pos`, { name: "Eski POS", bankAccountId: son("bank_accounts", "1"), kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly" }))).pos;
    await sil("bank", "Eski POS", admin.del(`${W}/bank/pos/${pos.id}`));
    await sil("bank", "Örnek · Kapanan", admin.del(`${W}/bank/accounts/${son("bank_accounts", "1")}`));
    const p = await must("personel", admin.post(`${W}/staff`, { fullName: "Zehra Çalışkan" }));
    await sil("staff", "Zehra Çalışkan", admin.del(`${W}/staff/${p.id}`));
    // Tablo, belge, serbest sayfa, işlem geçmişi.
    await sil("row", "2026/1 · Ali Veli", admin.post(`${W}/deleted`, { caseKey: "2026/1" }));
    await sil("row", "Eski", admin.post(`${W}/tabs/hide`, { tab: "Eski" }));
    await sil("row", "Tutar", admin.post(`${W}/columns/hide`, { tab: "Aktif", column: "Tutar" }));
    const b = await admin.raw("POST", `${kayit}/documents?name=sozlesme.pdf`, { body: Buffer.from("%PDF-1.4\n%uydurma\n%%EOF"), headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } });
    await sil("document", "sozlesme.pdf", admin.del(`${W}/documents/${b.data.data.id}`));
    for (const ad of ["Ekran görüntüsü 2026-12-15 102233.pdf", "Dekont 5.1.2026 Ayşe.pdf"]) {
      const belge = await admin.raw("POST", `${kayit}/documents?name=${encodeURIComponent(ad)}`, { body: Buffer.from("%PDF-1.4\n%uydurma\n%%EOF"), headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } });
      await sil("document", ad, admin.del(`${W}/documents/${belge.data.data.id}`));
    }
    const sayfa = await must("serbest", admin.post(`${W}/free`, { name: "Masraflar", columns: 2, rows: 3, names: ["Kalem", "Tutar"] }));
    await must("hücre", admin.put(`${W}/free/${sayfa.id}/cells`, { cells: [0, 1].flatMap(row => [0, 1].map(col => ({ row: sayfa.rows[row].id, col: sayfa.columns[col].id, raw: `${row}${col}` }))) }));
    await sil("free", "Masraflar · 2. satır", admin.del(`${W}/free/${sayfa.id}/rows/${sayfa.rows[1].id}`));
    await sil("free", "Masraflar · “Tutar” kolonu", admin.del(`${W}/free/${sayfa.id}/columns/${sayfa.columns[1].id}`));
    await sil("free", "Masraflar", admin.del(`${W}/free/${sayfa.id}`));
    const not = await must("not", admin.post(`${kayit}/notes`, { note: "Vadesi uzatıldı" }));
    await sil("history", null, admin.del(`${W}/notes/${not.id || not.note.id}`));
    const tel = await must("telefon", admin.post(`${kayit}/phones`, { phone: "05321234567", label: "Ev" }));
    await sil("history", null, admin.del(`${W}/phones/${tel.id || tel.phone.id}`));
    const haciz = await must("haciz", admin.post(`${kayit}/liens`, { title: "Araç Haczi", placedAt: "2026-12-01", expiresAt: "2027-12-01" }));
    await sil("history", null, admin.del(`${W}/liens/${haciz.id || haciz.lien.id}`));
    const user = await must("kullanıcı", admin.post("/api/admin/users", { username: "silici", name: "Selin Kaya", role: "avukat", password: "Avukat-2026!", mustChangePassword: false }));
    await must("yetki", admin.patch(`/api/admin/users/${user.id}`, { grants: { add: ["records.delete"], remove: ["cash.view", "accounts.view", "invoices.view"] } }));
    selin = server.client();
    assert.equal((await selin.login("silici", "Avukat-2026!")).status, 200);
  });
  after(() => server.close());

  it("her tür kendi süzgecinde ve 'Tümü'nde; toplam = satırlar; cari hareketi iki süzgeçte", async () => {
    const duz = await must("düz liste", admin.get(TRASH));
    const tum = await hepsi(admin);
    // Birlikte silinenler sayfada tek satırdır, belgeleri içindedir (15/2).
    assert.deepEqual(tum.rows.flatMap(row => row.members || [row]), duz, "sayfalar = düz liste, aynı sırada");
    assert.equal(tum.total, Object.values(beklenen).flat().length);
    assert.deepEqual([tum.people.length, (await hepsi(admin, { user: tum.people[0].id })).total], [1, tum.total], "Kişi süzgeci her türde çalışır");
    beklenen.money.push("Işıl Çiçekçilik");
    for (const [type, titles] of Object.entries(beklenen)) {
      const { rows } = await hepsi(admin, { type });
      if (titles[0] === null) assert.equal(rows.length, titles.length, type);
      else assert.deepEqual(rows.map(row => row.title).sort(), [...titles].sort(), type);
      assert.ok(rows.every(row => TRASH_GROUPS[type].includes(row.kind)), type);
    }
    assert.deepEqual([...new Set([...duz, ...tum.rows].map(row => row.kind))].sort(), [...new Set(Object.values(TRASH_GROUPS).flat())].sort(), "süzgeçteki her tür denendi, listedeki her türün süzgeci var");
  });

  it("ekrandaki Tür seçenekleri sunucunun süzgeçleridir; programın her türü bir süzgeçte", () => {
    const html = readFileSync(new URL("../client/admin.html", import.meta.url), "utf8");
    const select = /<select id="adm-trash-kind">(.*?)<\/select>/s.exec(html)[1];
    assert.deepEqual([...select.matchAll(/<option value="([^"]+)"/g)].map(found => found[1]).sort(), Object.keys(TRASH_GROUPS).sort());
    const source = readFileSync(new URL("../server/routes/trash.mjs", import.meta.url), "utf8");
    const kinds = [.../const KIND_LABELS = \{(.*?)\n\};/s.exec(source)[1].matchAll(/^ {2}"?([a-z-]+)"?: "/gm)].map(found => found[1]);
    assert.ok(kinds.length > 20, String(kinds.length));
    assert.deepEqual(kinds.filter(kind => !Object.values(TRASH_GROUPS).flat().includes(kind)), []);
  });

  it("sorgusuz yanıt 2.5.7'nin alanlarıyla düz dizidir; sayfanın satırı aynı alanları taşır", async () => {
    const duz = await must("düz", admin.get(TRASH));
    for (const row of duz) assert.deepEqual(Object.keys(row).filter(key => key !== "ref"), ["id", "kind", "title", "detail", "deletedAt", "actorName", "restorable", "note", "kindLabel"], row.kind);
    const kasa = duz.find(row => row.title === "Hurda satışı");
    assert.equal(kasa.detail, `${new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(88)} · 23.12.2026 · Tahsilat`);
  });

  it("arama: numara, ad, tutar, tarih, tür ile birlikte; aynı adlı iki cari ikisi de çıkar", async () => {
    assert.deepEqual(await adlar(admin, { q: "boş kart" }), ["Boş Kart Ltd", "Boş Kart Ltd"]);
    assert.deepEqual(await adlar(admin, { q: "1250,5" }), ["Işıl Çiçekçilik"]);
    assert.deepEqual(await adlar(admin, { q: "k1-7788" }), ["Alınan çek No K1-7788 · Işıl Çiçekçilik"]);
    assert.deepEqual(await adlar(admin, { q: "23.12.2026" }), ["Hurda satışı"]);
    assert.equal((await hepsi(admin, { q: "ışıl", type: "offer" })).total, 1);
    assert.equal((await hepsi(admin, { q: "ışıl", type: "stock" })).total, 0);
  });

  it("satırda yazan ad aynen aranınca bulunur: ada bitişik ölçü, başka biçimde yazılmış gün", async () => {
    for (const ad of ["Kablo 3x2,5 NYM", "Un 2,5kg", "Kira 1/12/2026 dönemi", "Ekran görüntüsü 2026-12-15 102233.pdf", "Dekont 5.1.2026 Ayşe.pdf"]) assert.deepEqual(await adlar(admin, { q: ad }), [ad]);
    assert.deepEqual(await adlar(admin, { q: "3x2,5" }), ["Kablo 3x2,5 NYM"]);
    assert.deepEqual(await adlar(admin, { q: "2026-12-15" }), ["Ekran görüntüsü 2026-12-15 102233.pdf"]);
    // Tutarın kuralı değişmedi: "250,50" 1.250,50'yi getirmez.
    assert.deepEqual(await adlar(admin, { q: "250,50" }), []);
  });

  // Müşteri elindeki makbuzla gelir: silinen tahsilat numarasıyla bulunur (cari kartından alınan 1, taksit kartından alınan 2 numaralı makbuz).
  it("silinen tahsilatın makbuz numarası satırda yazar, numarayla bulunur; makbuzu olmayan satırda yazmaz", async () => {
    const tl = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);
    const makbuzlu = (await hepsi(admin, { q: "makbuz" })).rows.map(row => [row.title, row.detail]).sort();
    assert.deepEqual(makbuzlu, [["Duran Kart", `${tl(122)} · 22.12.2026 · Tahsilat · Taksit Tahsilatı · Makbuz 2`], ["Işıl Çiçekçilik", `${tl(1250.5)} · 21.12.2026 · Tahsilat · Tahsilat · Makbuz 1`]]);
    assert.deepEqual(await adlar(admin, { q: "makbuz 2 122" }), ["Duran Kart"]);
  });

  it("yetki: listeyi göremeyen sayfayı, toplamı ve kişileri de göremez; görebilen süzgeçten ve aramadan fazlasını öğrenmez", async () => {
    const personel = await createUser(server, admin, { username: "personel1", name: "Personel Bir", role: "personel" });
    for (const query of ["", "?page=1", "?q=a", "?type=invoice", "?user=x", "?from=2026-01-01", "?to=2026-12-31"]) {
      const red = await personel.get(`${TRASH}${query}`);
      assert.equal(red.status, 403, query);
      assert.ok(!/total|people|Yönetici|Boş Kart/.test(JSON.stringify(red.data)), JSON.stringify(red.data));
    }
    const duz = await must("düz", selin.get(TRASH));
    assert.deepEqual(sayfali.rows.flatMap(row => row.members || [row]), duz);
    assert.ok(!JSON.stringify([duz, sayfali]).includes("Zehra"), "personel yetkisi olmayan silinmiş personel kartını görmez (15/3)");
    assert.deepEqual(sayfali.rows, duz);
    assert.deepEqual(sayfali.people.map(person => person.name).sort(), [...new Set(duz.map(row => row.actorName))].sort(), "kişi listesi satırlarda yazan silenlerdir");
    assert.ok(!JSON.stringify(duz).includes("Gizli Kalem") && JSON.stringify(server.app.store.all("SELECT payload_json FROM trash")).includes("Gizli Kalem"));
    assert.equal((await hepsi(selin, { q: "gizli kalem" })).total, 0, "satırda yazmayan bilgi (faturanın kalemi) aranınca bulunmaz");
  });

  it("kişi: silinmiş kullanıcının sildiği de süzülür; kişi listesi başka süzgeçle daralmaz", async () => {
    const zeynep = await must("kullanıcı", admin.post("/api/admin/users", { username: "zeynep", name: "Zeynep Ak", role: "admin", password: "Zeynep-2026!", mustChangePassword: false }));
    const client = server.client();
    assert.equal((await client.login("zeynep", "Zeynep-2026!")).status, 200);
    const u = await must("ürün", client.post(`${W}/stock`, { name: "Zeynep'in Ürünü", unit: "Adet" }));
    await must("sil", client.del(`${W}/stock/${u.id}`));
    await must("kullanıcıyı sil", admin.del(`/api/admin/users/${zeynep.id}?reassignTo=keep`));
    const { people } = await hepsi(admin, { type: "invoice" });
    const kisi = people.find(person => person.id === zeynep.id);
    assert.match(kisi?.name || "", /^Zeynep Ak/);
    const { rows } = await hepsi(admin, { user: zeynep.id });
    assert.deepEqual(rows.map(row => [row.title, row.actorName]), [["Zeynep'in Ürünü", kisi.name]]);
    assert.equal((await hepsi(admin, { user: zeynep.id, type: "invoice" })).total, 0);
  });

  it("bozuk içerikli eski satır listeyi düşürmez", async () => {
    server.app.store.run("INSERT INTO trash (id, kind, ref, title, detail, payload_json, deleted_by, deleted_at) VALUES ('trash-eski', 'cash', 'x', 'Eski Bozuk', '', '{bozuk', 'yok-boyle', '2020-01-01T00:00:00.000Z')");
    const { rows, people } = await hepsi(admin, { q: "eski bozuk" });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actorName, "");
    assert.ok(people.every(person => person.name));
    server.app.store.run("DELETE FROM trash WHERE id = 'trash-eski'");
  });
});

describe("2.5.8 15/4 — 1.000 sınırı, sayfalar ve gün", () => {
  let server;
  let admin;
  const ADET = 1004;
  const kayit = `${W}/cases/${encodeURIComponent("2026/901")}`;
  before(async () => {
    server = await startTestServer({ now: { time: "2026-12-20T10:00:00+03:00", fixed: true } });
    admin = await loginAdmin(server);
    await must("kasa", admin.post(`${W}/cash`, { kind: "in", amount: "4.321,09", date: "2026-12-19", description: "En Eski Silinen" }));
    await must("sil", admin.del(`${W}/cash/${server.app.store.get("SELECT id FROM cash_entries").id}?cashForce=1`));
    // Ertesi gün gece yarısından sonra (İstanbul 27.12 00.30 = UTC 26.12 21.30), hepsi aynı anda.
    server.clock.set("2026-12-27T00:30:00+03:00");
    for (let n = 0; n < ADET; n += 1) {
      const not = await must("not", admin.post(`${kayit}/notes`, { note: `not ${n}` }));
      await must("sil", admin.del(`${W}/notes/${not.id || not.note.id}`));
    }
  });
  after(() => server.close());

  it("1.005 silmede en eski satır listede, son sayfada ve aramada; toplam ve sıra her sayfada aynı", async () => {
    const duz = await must("düz", admin.get(TRASH));
    assert.equal(duz.length, ADET + 1);
    assert.equal(duz.at(-1).title, "En Eski Silinen");
    const { rows, total } = await hepsi(admin);
    assert.equal(total, ADET + 1);
    assert.deepEqual(rows.map(row => row.id), duz.map(row => row.id), "aynı anda silinen 1.004 satır sayfalar arasında yer değiştirmez");
    assert.deepEqual((await must("ara", admin.get(`${TRASH}?${sorgu({ q: "4321,09", page: 1 })}`))).rows.map(row => row.title), ["En Eski Silinen"]);
    assert.equal((await hepsi(admin, { type: "money" })).total, 1);
  });

  it("sınır dışı sayfa son sayfaya gelir; arama açıkken geri yüklenen satır listeden düşer", async () => {
    const son = await must("son", admin.get(`${TRASH}?page=9999`));
    assert.deepEqual([son.page, son.pages, son.rows.length], [21, 21, 5]);
    for (const page of ["0", "-3", "abc", ""]) assert.equal((await must(page, admin.get(`${TRASH}?page=${page}`))).page, 1);
    const [satir] = (await must("ara", admin.get(`${TRASH}?${sorgu({ q: "en eski", page: 1 })}`))).rows;
    await must("geri yükle", admin.post(`${TRASH}/restore`, { id: satir.id }));
    const bos = await must("ara", admin.get(`${TRASH}?${sorgu({ q: "en eski", page: 1 })}`));
    assert.deepEqual([bos.rows, bos.total, bos.page, bos.pages], [[], 0, 1, 1]);
    assert.equal(bos.people.length, 1);
    await must("yeniden sil", admin.del(`${W}/cash/${server.app.store.get("SELECT id FROM cash_entries").id}?cashForce=1`));
  });

  it("gün: listenin gösterdiği saat diliminde; gece yarısından sonra silinen kayıt o günündür", async () => {
    const say = async fields => (await must("gün", admin.get(`${TRASH}?${sorgu({ page: 1, type: "history", ...fields })}`))).total;
    for (const [tz, gun, onceki] of [["Europe/Istanbul", "2026-12-27", "2026-12-26"], ["UTC", "2026-12-26", "2026-12-25"]]) {
      assert.equal(await say({ tz, from: gun, to: gun }), ADET, `${tz} ${gun}`);
      assert.equal(await say({ tz, to: onceki }), 0, `${tz} ${onceki}'e kadar`);
      assert.equal(await say({ tz, q: gun.split("-").reverse().join(".") }), ADET, `${tz} aranan gün`);
      // Listenin yazdığı gün (client/assets/hof-core.js formatDateTime) süzgecin günüyle aynıdır.
      const [satir] = (await must("satır", admin.get(`${TRASH}?${sorgu({ page: 1, type: "history", tz })}`))).rows;
      assert.equal(new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: tz }).format(new Date(satir.deletedAt)), gun.split("-").reverse().join("."));
    }
    const yerel = new Intl.DateTimeFormat("sv-SE").format(new Date("2026-12-26T21:30:00.000Z"));
    assert.equal(await say({ from: yerel, to: yerel }), ADET, "saat dilimi verilmezse sunucunun günü");
    assert.equal(await say({ from: "2026-12-28", to: "2026-12-01" }), 0, "ters aralık boş");
    assert.equal(await say({ from: "31.12.2026" }), ADET, "gün olmayan değer süzmez");
  });

  it("iki şirkette yalnız açık şirketin silinenleri", async () => {
    const ikinci = (await must("002", admin.post("/api/companies", { name: "İkinci Şirket" }))).company;
    const ek = `&hofCompany=${ikinci.id}`;
    assert.deepEqual([(await hepsi(admin, {}, ek)).total, (await hepsi(admin, {}, ek)).people], [0, []]);
    const u = await must("ürün", admin.post(`${W}/stock?hofCompany=${ikinci.id}`, { name: "İkinci Ürün", unit: "Adet" }));
    await must("sil", admin.del(`${W}/stock/${u.id}?hofCompany=${ikinci.id}`));
    assert.deepEqual((await hepsi(admin, {}, ek)).rows.map(row => row.title), ["İkinci Ürün"]);
    assert.equal((await hepsi(admin)).total, ADET + 1);
    assert.equal((await hepsi(admin, { q: "ikinci ürün" })).total, 0);
  });
});

describe("2.5.8 15/4 — geçen yılın arşivi (salt okunur)", () => {
  it("arşivde devirden önce silinenler aranır ve sayfalanır; geri yükleme reddedilir, arşiv değişmez", async () => {
    let server = await startTestServer({ now: NOW });
    try {
      let admin = await loginAdmin(server);
      await basicScenario(apiOf(admin));
      await must("kasa", admin.post(`${W}/cash`, { kind: "in", amount: "12", date: "2026-12-30", description: "Devirden Önce Silinen" }));
      await must("sil", admin.del(`${W}/cash/${server.app.store.get("SELECT id FROM cash_entries WHERE amount = 12").id}`));
      const { job } = await takas(apiOf(admin));
      assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
      // 001'in devri yeniden açılışta tamamlanır.
      server = (await restart({ server })).server;
      admin = await loginAdmin(server);
      const arsiv = `&hofArchive=${YEAR}`;
      const once = await hepsi(admin, {}, arsiv);
      assert.deepEqual(once.rows.map(row => row.title), ["Devirden Önce Silinen"]);
      assert.deepEqual(once.rows, await must("düz", admin.get(`${TRASH}?hofArchive=${YEAR}`)));
      assert.equal((await hepsi(admin, { q: "12,00", type: "money" }, arsiv)).total, 1);
      assert.equal((await hepsi(admin, { q: "12,00", type: "invoice" }, arsiv)).total, 0);
      const red = await admin.post(`${TRASH}/restore?hofArchive=${YEAR}`, { id: once.rows[0].id });
      assert.equal(red.status, 403, JSON.stringify(red.data));
      assert.deepEqual((await hepsi(admin, {}, arsiv)).rows, once.rows);
    } finally {
      await server.close();
    }
  });
});
