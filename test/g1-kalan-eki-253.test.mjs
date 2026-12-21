// 2.5.3 G1 madde 3 — B 212 (3) (c), BM-P3A-4: devirli dosyada K'den önce kısmen ödenmiş faturanın devir kalemi, devirsiz dosyadaki gibi '(kalan)' ekini alır
// (Nakit Akış ve Vade Takip adı — yönetici gözü ve Cari görüntüleme yetkisi olmayan göz; takvim / zil kaleminin 'partial' bayrağı). Hiç ödenmemiş faturanın kalemi eksiz kalır.
// Asıl tutar P4b'nin arşiv okumasından (withOriginalPayables); tutar / gün / yön / bakiye DEĞİŞMEZ (eşdeğerlik: devirli = devirsiz, devirsiz çıktı tabanla aynı kod yolundan).
// Veri programın KENDİ API'sinden; devirli dosya programın kendi devriyle (devirliKur).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Taban (kalemin kendi tutarına göre): K'den önce 500'ü ödenmiş 1.200'lük faturanın kalemi 700 = kalemin tutarı → ek yok → A satırında KIRMIZI.
//   - Devir kaleminin hepsine '(kalan)' yazan kod: hiç ödenmemiş 900'lük faturanın (B) kalemi eksiz beklenir → KIRMIZI.
//   - Yalnız satışa bakan kod: kısmen ödenmiş ALIŞ faturası (C) 'Alış faturası … (kalan)' beklenir → KIRMIZI.
//   - Yalnız Nakit Akış'ı düzeltip takvim / Vade Takip'i bırakan kod (ya da tersi): üçü de ayrı karşılaştırılır.
//   - Yalnız yönetici gözünü düzeltip yetkisiz gözü bırakan kod: yetkisiz gözün satırları ayrıca karşılaştırılır.
//   - Tutarı / günü değiştiren kod: satırlar gün, tutar ve yönle birlikte birebir karşılaştırılır.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { apiOf, boot, must } from "./banka-210-ortak.mjs";
import { NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { createUser, removeTestDir } from "./helpers.mjs";

const K = "2026-12-31";
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const PARTY = /^G1K /;

/** Finans Raporları olup Cari görüntüleme (accounts.view) yetkisi OLMAYAN kullanıcı ('Faturasız' karşılığı gören göz). */
async function noAccountsView(side, username) {
  const client = await createUser(side.server, side.api.client, { username, role: "muhasebe" });
  const users = await must("kullanıcılar", side.api.get("/api/admin/users"));
  const id = users.find(user => user.username === username).id;
  const res = await side.api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove: ["accounts.view"] } });
  assert.equal(res.status, 200, `yetki kaldır: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return apiOf(client);
}
const flowRows = async api => {
  const flow = await must("nakit akış", api.get("/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"));
  return [...flow.rows, ...flow.overdue].filter(row => PARTY.test(row.party || "")).map(row => [row.party, row.date, row.amount, row.direction, row.label].join("|")).sort();
};
const dueRows = async api => {
  const data = await must("vade takip", api.get("/api/workspace/overview/vade-takip?preset=next30"));
  return data.rows.filter(row => PARTY.test(row.party || "")).map(row => [row.party, row.date, row.amount, row.direction, row.label].join("|")).sort();
};
const calendarRows = async api => {
  const data = await must("takvim", api.get("/api/workspace/dues"));
  return data.items.filter(item => PARTY.test(item.person || "")).map(item => [item.person, item.dueDate, item.amount, item.direction, item.partial ? "kalan" : "tam"].join("|")).sort();
};

describe("2.5.3 G1 madde 3 — devirli devir fatura kaleminde '(kalan)' eki devirsizdeki gibi (B 212 (3) (c))", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await boot({ now: NOW, env: ENV });
    const api = devirsiz.api;
    const clock = devirsiz.server.clock;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    clock.set("2026-12-30T10:00:00+03:00");
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "90000", date: "2026-01-01" }));
    const account = async (name, type) => (await must(name, api.post("/api/workspace/accounts", { name, type }))).id;
    const a = await account("G1K Müşteri A", "customer");
    const b = await account("G1K Müşteri B", "customer");
    const c = await account("G1K Tedarikçi C", "supplier");
    const invoice = (kind, accountId, issueDate, amount, dueDate, paid, number = "") =>
      must(`fatura ${kind} ${amount}`, api.post("/api/workspace/invoices", {
        kind, accountId, issueDate, ...(number ? { number } : {}),
        lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }],
        payment: { cash: paid ? [{ amount: paid, method: "cash" }] : [], cheques: [], endorse: [], rest: "open", dueDate },
        force: true,
      }));
    await invoice("sale", a, "2026-12-10", 1200, "2027-01-08", 500); // K'den önce 500 ödendi → kalem 700, '(kalan)'
    await invoice("sale", b, "2026-12-11", 900, "2027-01-09", 0); // hiç ödenmedi → ek yok
    await invoice("purchase", c, "2026-12-12", 800, "2027-01-10", 300, "TED2026000000091"); // alış, 300 ödendi → '(kalan)'
    clock.set(NOW.time);
    devirli = await devirliKur(devirsiz, { K, option: "borc-alacak", now: NOW });
  });
  after(async () => {
    await devirli?.server.close().catch(() => {});
    if (devirli?.root) removeTestDir(devirli.root);
    await devirsiz?.server.close().catch(() => {});
  });

  it("yönetici gözü Nakit Akış: devirli = devirsiz; A ve C '(kalan)', B eksiz", async () => {
    const want = await flowRows(devirsiz.api);
    assert.deepEqual(want.map(row => row.split("|").slice(0, 3).join("|")), ["G1K Müşteri A|2027-01-08|700", "G1K Müşteri B|2027-01-09|900", "G1K Tedarikçi C|2027-01-10|500"], `ön koşul (devirsiz): ${JSON.stringify(want)}`);
    assert.match(want[0], /\|in\|Satış faturası \S+ \(kalan\)$/);
    assert.match(want[1], /\|in\|Satış faturası \S+$/);
    assert.doesNotMatch(want[1], /\(kalan\)/);
    assert.match(want[2], /\|out\|Alış faturası TED2026000000091 \(kalan\)$/);
    const got = await flowRows(devirli.api);
    console.log(`G1-KALAN-YONETICI ${JSON.stringify({ devirsiz: want, devirli: got })}`);
    assert.deepEqual(got, want, "devirli yönetici gözü (gün / tutar / yön / etiket) = devirsiz");
  });

  it("Vade Takip (yönetici): devirli = devirsiz", async () => {
    const want = await dueRows(devirsiz.api);
    assert.equal(want.length, 3, JSON.stringify(want));
    assert.equal(want.filter(row => /\(kalan\)$/.test(row)).length, 2, JSON.stringify(want));
    const got = await dueRows(devirli.api);
    console.log(`G1-KALAN-VADE ${JSON.stringify({ devirsiz: want, devirli: got })}`);
    assert.deepEqual(got, want);
  });

  it("takvim / zil kalemi: '(kalan)' bayrağı (partial) devirli = devirsiz; gün / tutar / yön aynen", async () => {
    const want = await calendarRows(devirsiz.api);
    assert.deepEqual(want, ["G1K Müşteri A|2027-01-08|700|in|kalan", "G1K Müşteri B|2027-01-09|900|in|tam", "G1K Tedarikçi C|2027-01-10|500|out|kalan"], `ön koşul (devirsiz): ${JSON.stringify(want)}`);
    const got = await calendarRows(devirli.api);
    console.log(`G1-KALAN-TAKVIM ${JSON.stringify({ devirsiz: want, devirli: got })}`);
    assert.deepEqual(got, want);
  });

  it("Cari görüntüleme yetkisi olmayan göz (Nakit Akış): devirli = devirsiz; A ve C '(kalan)', B eksiz", async () => {
    const want = await flowRows(await noAccountsView(devirsiz, "g1k-dar-1"));
    assert.equal(want.length, 3, JSON.stringify(want));
    assert.deepEqual(want.map(row => /\(kalan\)$/.test(row)), [true, false, true], JSON.stringify(want));
    const got = await flowRows(await noAccountsView(devirli, "g1k-dar-2"));
    console.log(`G1-KALAN-YETKISIZ ${JSON.stringify({ devirsiz: want, devirli: got })}`);
    assert.deepEqual(got, want, "yetkisiz göz devirli = devirsiz");
  });
});
