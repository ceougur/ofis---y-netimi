// 2.5.5 tablo-m iskeleti: hesap adları tek yerden (server/lib/gl-names.mjs), Rapor Merkezi'nin hesap seçicisi ve mali tablo / defter raporlarının katalog kaydı.
//   Alt hesap adları: plan (336.90…), evrak (101.01…), hesabı atanmamış (102.00), Gelir Tablosu'nun satır adı (770.90, 649.90), banka ("banka · ad"), POS (ad); silinen hesabın adı da gelir.
//   Seçici: bütün ana hesaplar kod sırasıyla, alt hesaplar kendi ana hesabının altında. Banka / POS adı yalnız Banka Raporları yetkisiyle (2.4.3 C14).
// Eski kodda (t255-taban) kırmızı: modül yok, katalogda glAccount yok.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { glChoices, subNamesOf } from "../server/lib/gl-names.mjs";
import { createStore, openDatabase } from "../server/lib/db.mjs";
import { CHART } from "../server/lib/general-ledger.mjs";
import { createUser } from "./helpers.mjs";
import { apiOf } from "./banka-210-ortak.mjs";
import { BANK, bootBank, must, openAccount } from "./banka-210-hesap-ortak.mjs";

const RC = "/api/workspace/report-center";

describe("2.5.5 — hesap adları ve hesap seçicisi", () => {
  let ctx;
  let api;
  before(async () => {
    ctx = await bootBank();
    api = ctx.api;
    await must("sihirbazı kapat", api.post(`${BANK}/setup/dismiss`, {}));
    await openAccount(api, { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-10-01", amount: "10.000", confirmed: true } });
  });
  after(() => ctx?.server.close());

  it("subNamesOf: plan, evrak, atanmamış, Gelir Tablosu ve banka adları; silinmiş hesabın adı da gelir; bankasız eski dosyada düşmez", () => {
    const store = ctx.server.app.store;
    const names = subNamesOf(store);
    assert.equal(names["102.01"], "Ziraat Bankası · Ana TL Hesabı");
    assert.equal(names["336.90"], "Sınıflandırılmamış Tahsilatlar");
    assert.equal(names["101.02"], "Tahsile Verilen Çekler");
    assert.equal(names["102.00"], "Hesabı Atanmamış Eski Hareketler");
    assert.equal(names["770.90"], "Sınıflandırılmamış Kasa / Banka Giderleri", "770.90'da Gelir Tablosu'nun satır adı");
    assert.equal(names["649.90"], "Sınıflandırılmamış Kasa Gelirleri");
    assert.equal(subNamesOf(store, { banka: false })["102.01"], undefined);
    const db = openDatabase(":memory:");
    db.exec("CREATE TABLE bank_accounts (gl_sub TEXT, bank_name TEXT, name TEXT, deleted_at TEXT); INSERT INTO bank_accounts VALUES ('102.07', 'Eski Bank', 'Kapanan Hesap', '2026-01-01')");
    assert.equal(subNamesOf(createStore(db))["102.07"], "Eski Bank · Kapanan Hesap", "silinmiş hesabın adı da gelir; POS tablosu yoksa atlanır");
    db.close();
    const empty = { get: () => undefined, all: () => assert.fail("tablo yokken sorgu yok") };
    assert.equal(subNamesOf(empty)["102.01"], undefined, "banka tablosu olmayan dosya");
  });

  it("glChoices: bütün ana hesaplar kod sırasıyla, alt hesaplar altında; tutar yok; yetkisizde banka alt hesabı yalnız kodla", () => {
    const list = glChoices(ctx.server.app.store);
    assert.deepEqual(list.filter(([code]) => !code.includes(".")).map(([code]) => code), Object.keys(CHART).sort(), "ana hesaplar");
    const at = list.findIndex(([code]) => code === "102");
    assert.deepEqual(list.slice(at, at + 3), [["102", `102 ${CHART["102"]}`], ["102.00", "102.00 Hesabı Atanmamış Eski Hareketler"], ["102.01", "102.01 Ziraat Bankası · Ana TL Hesabı"]]);
    for (const row of list) assert.ok(row.length === 2 && row[1].startsWith(row[0]), JSON.stringify(row));
    assert.deepEqual(glChoices(ctx.server.app.store, { banka: false }).find(([code]) => code === "102.01"), ["102.01", "102.01"]);
  });

  it("katalog: Mali Tablolar Ana Defter'den hemen önce; Büyük Defter Yevmiye'nin ardında; agir ve presets kataloğa geçer; seçici yetkiye göre", async () => {
    const catalog = await must("katalog", api.get(RC));
    const groups = [...new Set(catalog.reports.map(item => item.group))];
    assert.equal(groups.indexOf("Mali Tablolar"), groups.indexOf("Ana Defter") - 1);
    const pick = id => catalog.reports.find(item => item.id === id);
    assert.deepEqual([pick("gelir-tablosu").presets, pick("gelir-tablosu").preset, pick("gelir-tablosu").agir, pick("gelir-tablosu").params], ["fiscal", "thisYear", true, ["range"]]);
    assert.deepEqual([pick("bilanco").presets, pick("bilanco").preset, pick("bilanco").agir, pick("bilanco").params], ["asOf", "today", true, ["range"]]);
    assert.deepEqual(pick("yevmiye").params, ["range", "glAccount"]);
    assert.equal(pick("yevmiye").agir, undefined, "öbür raporda agir alanı yok");
    const ledger = catalog.reports.filter(item => item.group === "Ana Defter").map(item => item.id);
    assert.equal(ledger.indexOf("buyuk-defter"), ledger.indexOf("yevmiye") + 1);
    assert.ok(catalog.choices.glAccount.some(([code, label]) => code === "102.01" && label.includes("Ziraat")), "yönetici adı görür");
    assert.ok(catalog.choices.bankAccount.length > 1, "banka seçenekleri yanında durur");
    const staff = apiOf(await createUser(ctx.server, api.client, { username: "gl255-personel", role: "personel" }));
    const own = await staff.get(RC);
    assert.ok(own.status === 403 || !own.data.choices?.glAccount, "hesap süzgeçli raporu göremeyene seçici de dönmez");
  });
});
