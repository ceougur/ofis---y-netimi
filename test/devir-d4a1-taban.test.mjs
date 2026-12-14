// 2.5.2 D4a TUR 1 — DEVİR TABANI (docs/devir/D3-D4-TASARIM.md §4.4 madde 1; d4a1-tasarim.md §2; lib/devir/kurallar.mjs, lib/period.mjs).
// Yeni yıl dosyasında devir.years'ın en büyük kesim tarihi (K) ve öncesine HİÇBİR yazım yok — dönem kilidinden BAĞIMSIZ (kilit kaldırılsa da); Silinenler'den ≤K geri alma reddi;
// Şirket Verisini Sıfırla tabanı korur (B-6); ret iletileri DEVİR NEDEN DURDU düzeninde (iç kod / İngilizce / ISO tarih yok). Devir ayarını D4b yazar — burada test yazar (uygulayıcının yerine geçmez).
// İkinci şirket (002) devirsiz: tabanı yok, ≤K yazımı serbest. Sayılar veri tabanından ve yanıt gövdesinden (ders 3, 12).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { ADMIN_PASSWORD, loginAdmin, startTestServer } from "./helpers.mjs";

const K = "2026-12-31";
const NOW = "2027-01-05T10:00:00+03:00";
const YEARS = JSON.stringify([{ year: "2026", cutoff: K, runId: "devir-2026", at: "2027-01-05T07:00:00.000Z" }]);
const USER = { id: "taban-test", display_name: "Taban Testi" };

describe("D4a tur 1 — devir tabanı: ≤K yazım yok (kilitten bağımsız), Silinenler'den ≤K geri alma yok, sıfırlama tabanı korur", () => {
  let server;
  let api;
  const ids = {};
  const store = () => server.app.store;
  const body = res => res.data;
  const expectClosed = (res, label) => {
    assert.equal(res.status, 409, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    assert.equal(res.data.code, "devir-closed", `${label}: kod`);
    const ileti = res.data.ileti;
    assert.ok(ileti, `${label}: ileti gövdede`);
    assert.deepEqual(iletiDenetimi(ileti), [], `${label}: ileti temiz`);
    assert.match(ileti.neOldu, /31\.12\.2026 tarihinde yıl sonu devriyle arşive ayrıldı/, `${label}: ne oldu`);
    assert.match(ileti.neYapmali.join(" "), /Yeni bir kayıt giriyorsanız tarihini 01\.01\.2027 ya da sonraki bir gün seçin/, `${label}: ne yapmalı`);
    assert.equal(ileti.nereye.ekran, "Yönetim › Yıl Sonu Devri", `${label}: nereye`);
    assert.equal(res.data.error, ileti.metin, `${label}: kullanıcıya giden ileti dört alanın cümlesi`);
  };
  before(async () => {
    server = await startTestServer({ now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    api = await loginAdmin(server);
    ids.a = body(await api.post("/api/workspace/accounts", { name: "Taban Müşterisi", type: "customer" })).data.id;
    ids.k = body(await api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "100", date: K, note: "K günü" })).data;
    ids.sil = body(await api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "50", date: "2026-12-20", note: "Silinecek" })).data;
    const cash = await api.post("/api/workspace/cash", { kind: "in", amount: "30", date: "2026-12-30", description: "Aralık" });
    assert.equal(cash.status, 200, JSON.stringify(cash.data));
    ids.cash = cash.data.data.id;
    const del = await api.del(`/api/workspace/accounts/${ids.a}/entries/${ids.sil.entryId || ids.sil.id}`);
    assert.equal(del.status, 200, JSON.stringify(del.data));
    // Devir (D4b'nin işi — burada test yazar): devir.years + kilit K.
    store().setSetting("devir.years", YEARS);
    store().setSetting("ledger.lockedUntil", K);
  });
  after(() => server?.close());

  it("ön koşul (veri tabanı): ≤K iki satır yazıldı (biri silindi), taban 31.12.2026", () => {
    assert.equal(store().get("SELECT COUNT(*) AS n FROM account_entries WHERE account_id = ? AND date <= ?", ids.a, K).n, 1);
    assert.equal(server.app.period.devirBase(), K);
  });

  it("kilit KALDIRILSA da K ve öncesine cari / kasa / stok / fatura yazımı 409 devir-closed; K+1 serbest", async () => {
    store().setSetting("ledger.lockedUntil", "");
    const before = store().get("SELECT COUNT(*) AS n FROM account_entries").n;
    expectClosed(await api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "in", amount: "10", date: K, note: "K", method: "cash", cashForce: true }), "cari tahsilat K");
    expectClosed(await api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "10", date: "2026-06-01", note: "Haziran" }), "Borç Yaz Haziran");
    expectClosed(await api.post("/api/workspace/cash", { kind: "out", amount: "5", date: K, description: "K" }), "kasa K");
    const item = body(await api.post("/api/workspace/stock", { name: "Taban Ürünü", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" })).data;
    expectClosed(await api.post(`/api/workspace/stock/${item.id}/moves`, { kind: "in", qty: "1", unitPrice: "10", pay: "none", date: K, note: "K" }), "stok K");
    expectClosed(await api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.a, issueDate: K, lines: [{ name: "Hizmet", qty: 1, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }), "fatura K");
    assert.equal(store().get("SELECT COUNT(*) AS n FROM account_entries").n, before, "veri tabanı: satır eklenmedi");
    const next = await api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "10", date: "2027-01-01", note: "K+1" });
    assert.equal(next.status, 200, JSON.stringify(next.data));
  });

  it("≤K var olan satır düzeltilemez, silinemez, K+1'e taşınamaz (kilitsizken de)", async () => {
    store().setSetting("ledger.lockedUntil", "");
    const id = ids.k.entryId || ids.k.id;
    expectClosed(await api.put(`/api/workspace/accounts/${ids.a}/entries/${id}`, { kind: "debt", amount: "200", date: K, note: "K günü" }), "düzelt");
    expectClosed(await api.put(`/api/workspace/accounts/${ids.a}/entries/${id}`, { kind: "debt", amount: "100", date: "2027-01-02", note: "taşı" }), "taşı");
    expectClosed(await api.del(`/api/workspace/accounts/${ids.a}/entries/${id}`), "sil");
    expectClosed(await api.del(`/api/workspace/cash/${ids.cash}`), "kasa sil");
    const row = store().get("SELECT amount, date FROM account_entries WHERE id = ?", id);
    assert.deepEqual([Number(row.amount), row.date], [100, K], "veri tabanı: satır aynen");
  });

  it("kilit tabandan İLERİDEYSE: ≤K → devir-closed (taban önce), K < tarih ≤ kilit → period-locked", async () => {
    store().setSetting("ledger.lockedUntil", "2027-01-03");
    expectClosed(await api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "1", date: "2026-12-15", note: "x" }), "≤K kilitliyken");
    const locked = await api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "1", date: "2027-01-02", note: "x" });
    assert.equal(locked.status, 409);
    assert.equal(locked.data.code, "period-locked");
    store().setSetting("ledger.lockedUntil", K);
  });

  it("Silinenler'den ≤K kayıt geri alma 409 devir-closed (kilitsizken de); satır geri gelmez", async () => {
    store().setSetting("ledger.lockedUntil", "");
    const trash = body(await api.get("/api/admin/trash")).data;
    const list = Array.isArray(trash) ? trash : trash.items || [];
    assert.equal(list.length, 1, "ön koşul: Silinenler'de yalnız silinen cari hareketi");
    const [entry] = list;
    expectClosed(await api.post("/api/admin/trash/restore", { id: entry.id }), "geri al");
    assert.equal(store().get("SELECT COUNT(*) AS n FROM account_entries WHERE id = ?", ids.sil.entryId || ids.sil.id).n, 0);
    store().setSetting("ledger.lockedUntil", K);
  });

  it("fiş defteri: K tarihli fiş 409 devir-closed (kilitsizken de); K+1 fiş yazılır", () => {
    store().setSetting("ledger.lockedUntil", "");
    const V = server.app.ledger.vouchers;
    const lines = [{ account: "602", debit: 10 }, { account: "690", credit: 10 }];
    let error = null;
    try {
      V.post(USER, { type: "opening-match", date: K, requestKey: "taban-fis-k-00000001", lines: [{ account: "590", debit: 10 }, { account: "519", credit: 10 }] });
    } catch (caught) {
      error = caught;
    }
    assert.equal(error?.extra?.code, "devir-closed", String(error?.message));
    assert.deepEqual(iletiDenetimi(error.extra.ileti), []);
    assert.ok(lines.length);
    const ok = V.post(USER, { type: "opening-match", date: "2027-01-02", requestKey: "taban-fis-k1-00000001", lines: [{ account: "590", debit: 10 }, { account: "519", credit: 10 }] });
    assert.ok(ok.id);
    store().setSetting("ledger.lockedUntil", K);
  });

  it("ikinci şirket (002) devirsiz: tabanı yok, 2026 yazımı serbest", async () => {
    const created = await api.post("/api/companies", { name: "Devirsiz Şirket", select: true });
    assert.equal(created.status, 200, JSON.stringify(created.data));
    const company = created.data.data.company;
    assert.equal((await api.post("/api/companies/select", { id: company.id })).status, 200);
    const account = await api.post("/api/workspace/accounts", { name: "İkinci Şirket Carisi", type: "customer" });
    assert.equal(account.status, 200, JSON.stringify(account.data));
    const entry = await api.post(`/api/workspace/accounts/${account.data.data.id}/entries`, { kind: "debt", amount: "10", date: "2026-12-20", note: "2026" });
    assert.equal(entry.status, 200, `002'de 2026 yazımı serbest: ${JSON.stringify(entry.data).slice(0, 300)}`);
    assert.equal((await api.post("/api/companies/select", { id: "sirket-001" })).status, 200);
  });

  it("Şirket Verisini Sıfırla (Tüm Hareketleri Sil) tabanı KORUR: sıfırlamadan sonra da K yazımı 409", async () => {
    assert.equal((await api.post("/api/companies/select", { id: "sirket-001" })).status, 200);
    const reset = await api.post("/api/companies/sirket-001/reset", { confirm: "001", password: ADMIN_PASSWORD, mode: "movements" });
    assert.equal(reset.status, 200, JSON.stringify(reset.data).slice(0, 400));
    assert.equal(server.app.store.get("SELECT value FROM settings WHERE key = 'devir.years'")?.value, YEARS, "devir.years korundu");
    // 2.5.2 D4a TUR 12 (DK B2 eki — BM-D4A10-1 (3)(c)) BEKLENTİ DEĞİŞTİ: devirli dosyada sıfırlama kilidi '' yapmaz, devir tabanına (K) koyar (önceden '' bekleniyordu).
    assert.equal(server.app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value ?? "", K, "kilit sıfırlamada devir tabanında");
    const account = body(await api.post("/api/workspace/accounts", { name: "Sıfırlama Sonrası", type: "customer" })).data;
    expectClosed(await api.post(`/api/workspace/accounts/${account.id}/entries`, { kind: "debt", amount: "10", date: K, note: "K" }), "sıfırlamadan sonra K");
    const ok = await api.post(`/api/workspace/accounts/${account.id}/entries`, { kind: "debt", amount: "10", date: "2027-01-01", note: "K+1" });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
  });
});
