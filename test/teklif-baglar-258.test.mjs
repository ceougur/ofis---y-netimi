// 2.5.8 Teklif ve Sipariş'in öbür modüllerle bağları: İşlem Geçmişi, Silinenler, silme engelleri, canlı olay, sıfırlama, Destek Dosyası, devir, "Siparişte" (S-258-46).
// "NASIL BOZULUR?": 1) sıfırlanan şirkette müşterinin adı tekliflerde kalır; 2) açık siparişi olan cari / ürün silinir; 3) silinen sipariş, teklifi yeniden kabul edilmişken geri gelir (bir teklifin iki siparişi);
// 4) yetkisi olmayan ad ve tutarı canlı olaydan, geçmişten ya da destek dosyasından okur; 5) devirden sonra geçen yılın faturası siparişten düşmez, arşiv açılamayınca "hepsi kaldı" denir; 6) "Siparişte"
// kapatılmış, silinmiş ya da faturalanmış miktarı sayar, siparişi olmayan dosyada yanıtı değiştirir; 7) yüklemeyi Geri Al teklifi olan cariyi kalıcı siler; 8) Anlık Durum teklif kaydedilince yenilenir.
// ESKİ KODDA (5e0fc9d3e) KIRMIZI: teklif uçları yok (404).
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Siparişte'yi sipariş miktarından veren: 8'in 3'ü faturalı → 5 beklenir. Arşivi okumayan: devirden sonra 10 değil 6 beklenir; bozuk arşivde sayı değil "hesaplanamıyor" beklenir.
import assert from "node:assert/strict";
import { readdirSync, renameSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { AUDIT_LABELS } from "../server/lib/audit-catalog.mjs";
import { createStore } from "../server/lib/db.mjs";
import { WRITE_PERMISSIONS } from "../server/lib/license.mjs";
import { MIGRATIONS, runMigrations } from "../server/lib/migrations.mjs";
import { permissionsFor } from "../server/lib/permissions.mjs";
import { UNDO_COUNT_TABLES } from "../server/lib/devir/undo.mjs";
import { xlsxSheets } from "./banka-210-ortak.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { dataDirOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { YEAR, basicScenario, boot, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, createUser } from "./helpers.mjs";
import { T, W, bekle, hata, kur } from "./fixtures/teklif-258.mjs";

let k;
const satir = extra => [{ name: "Kapı", qty: 10, unit: "Adet", unitPrice: 1500, vatRate: 20, ...extra }];
const copte = async () => {
  const data = bekle(await k.admin.get("/api/admin/trash"));
  return Array.isArray(data) ? data : data.items;
};
const geriYukle = id => k.admin.post("/api/admin/trash/restore", { id });
before(async () => {
  k = await kur();
});
after(() => k?.server.close());

describe("yetki ve göç 71", () => {
  it("yerleşik roller fatura yetkisine göre alır; lisansı bitmiş ofiste yalnız yazma gizlenir", () => {
    for (const role of ["admin", "avukat", "muhasebe", "personel"]) {
      const own = new Set(permissionsFor(role));
      assert.deepEqual([own.has("offers.view"), own.has("offers.manage")], [own.has("invoices.view"), own.has("invoices.manage")], role);
    }
    assert.deepEqual([WRITE_PERMISSIONS.includes("offers.manage"), WRITE_PERMISSIONS.includes("offers.view")], [true, false]);
  });
  it("özel rol ve kişiye özel ayar göçte fatura yetkisine bakarak alır; başka satır değişmez; ikinci koşu aynı", () => {
    const store = createStore(new DatabaseSync(":memory:"));
    runMigrations(store);
    const kolon = table => store.all(`PRAGMA table_info(${table})`).filter(column => column.notnull && column.dflt_value === null && !column.pk).map(column => column.name);
    const ekle = (table, row) => {
      const full = { ...Object.fromEntries(kolon(table).map(name => [name, /_at$/.test(name) ? "2026-01-01T00:00:00.000Z" : `x-${row.id}`])), ...row };
      store.run(`INSERT INTO ${table} (${Object.keys(full).join(", ")}) VALUES (${Object.keys(full).map(() => "?").join(", ")})`, ...Object.values(full));
    };
    ekle("roles", { id: "satis", name: "Satış", permissions_json: JSON.stringify(["invoices.view", "invoices.manage", "stock.view"]) });
    ekle("roles", { id: "bakan", name: "Bakan", permissions_json: JSON.stringify(["invoices.view"]) });
    ekle("roles", { id: "kasiyer", name: "Kasiyer", permissions_json: JSON.stringify(["cash.view"]) });
    ekle("users", { id: "u1", username: "u1", role: "muhasebe", grants_json: JSON.stringify({ add: [], remove: ["invoices.manage"] }) });
    ekle("users", { id: "u2", username: "u2", role: "personel", role_key: "kasiyer", grants_json: JSON.stringify({ add: ["invoices.view"], remove: [] }) });
    const goc = MIGRATIONS.find(item => item.version === 71);
    const hal = () => ({
      roller: Object.fromEntries(store.all("SELECT id, permissions_json AS p FROM roles").map(row => [row.id, JSON.parse(row.p).filter(key => key.startsWith("offers."))])),
      kisiler: Object.fromEntries(store.all("SELECT id, grants_json AS g FROM users WHERE id IN ('u1', 'u2')").map(row => [row.id, JSON.parse(row.g)])),
    });
    goc.up(store);
    const bir = hal();
    assert.deepEqual(bir.roller, { satis: ["offers.view", "offers.manage"], bakan: ["offers.view"], kasiyer: [] });
    assert.deepEqual(bir.kisiler, { u1: { add: [], remove: ["invoices.manage", "offers.manage"] }, u2: { add: ["invoices.view", "offers.view"], remove: [] } });
    goc.up(store);
    assert.deepEqual(hal(), bir);
  });
});

describe("silme engelleri", () => {
  it("cari: açık teklif ya da siparişte silinmez; reddedilince / kapatılınca silinir", async () => {
    const cari = await k.cari("Engel Ltd");
    const t = await k.teklif({ accountId: cari.id });
    const s = await k.siparis(cari.id);
    const red = hata(await k.admin.del(`${W}/accounts/${cari.id}`), 409, "offer-linked", /açık teklifi ve siparişi var .*cari silinmez/);
    assert.deepEqual(red.offers, [t.number, s.number]);
    bekle(await k.admin.post(`${T}/${t.id}/reject`, {}));
    hata(await k.admin.del(`${W}/accounts/${cari.id}`), 409, "offer-linked", /açık siparişi var/);
    bekle(await k.admin.post(`${T}/${s.id}/close`, {}));
    bekle(await k.admin.del(`${W}/accounts/${cari.id}`));
    const doc = bekle(await k.admin.get(`${T}/${s.id}`));
    assert.deepEqual([doc.accountDeleted, doc.party.name], [true, "Engel Ltd"]);
    hata(await k.admin.post(`${T}/${s.id}/open`, {}), 409, "offer-state", /Önce Silinenler'den cariyi geri yükleyin/);
  });
  it("cari: süresi dolmuş teklif engel değildir; son günündeki ve süresiz teklif engeldir", async () => {
    // Bugün 10.01.2027.
    for (const [validUntil, engel] of [["2027-01-09", false], ["2027-01-10", true], ["", true]]) {
      const cari = await k.cari(`Süre ${validUntil || "yok"} Ltd`);
      const t = await k.teklif({ accountId: cari.id, issueDate: "2027-01-02", validUntil });
      const yanit = await k.admin.del(`${W}/accounts/${cari.id}`);
      if (engel) assert.deepEqual(hata(yanit, 409, "offer-linked", /açık teklifi var .*Reddedildi olarak işaretleyin/).offers, [t.number], validUntil);
      else bekle(yanit);
    }
    // Dolmuş teklifin yanında açık sipariş varsa yalnız sipariş söylenir.
    const cari = await k.cari("Süre ve Sipariş Ltd");
    await k.teklif({ accountId: cari.id, issueDate: "2027-01-02", validUntil: "2027-01-09" });
    const s = await k.siparis(cari.id);
    assert.deepEqual(hata(await k.admin.del(`${W}/accounts/${cari.id}`), 409, "offer-linked", /açık siparişi var/).offers, [s.number]);
  });
  it("silinmiş carinin teklifi: alıcıya dokunmayan kayıt bağı ve bilgileri değiştirmez; cari geri yüklenince teklif yine onundur", async () => {
    const cari = await k.cari("Silinen Ltd", { address: "Uzun Sok. 5", city: "İzmir", district: "Konak", postalCode: "35000", country: "Türkiye", taxOffice: "Konak", phone: "0532 123 45 67" });
    const t = await k.teklif({ accountId: cari.id, party: { contact: "Muhasebe" }, issueDate: "2027-01-02", validUntil: "2027-01-20" });
    const red = bekle(await k.admin.post(`${T}/${t.id}/reject`, { updatedAt: t.updatedAt }));
    bekle(await k.admin.del(`${W}/accounts/${cari.id}`));
    bekle(await k.admin.post(`${T}/${t.id}/reopen`, { updatedAt: red.updatedAt }));
    const satirlar = () => JSON.stringify([k.store.get("SELECT * FROM trade_docs WHERE id = ?", t.id), k.store.all("SELECT * FROM trade_doc_lines WHERE doc_id = ? ORDER BY seq", t.id)]);
    const once = satirlar();
    const doc = bekle(await k.admin.get(`${T}/${t.id}`));
    assert.deepEqual([doc.accountDeleted, doc.accountId, doc.party.postalCode], [true, cari.id, "35000"]);
    bekle(await k.admin.put(`${T}/${t.id}`, { updatedAt: doc.updatedAt, note: doc.note }));
    bekle(await k.admin.put(`${T}/${t.id}`, { updatedAt: doc.updatedAt, party: { contact: "Muhasebe" } }));
    assert.equal(satirlar(), once);
    const yeni = bekle(await k.admin.put(`${T}/${t.id}`, { updatedAt: doc.updatedAt, party: { contact: "Satın Alma" }, note: "aradı" }));
    assert.deepEqual([yeni.accountId, yeni.party, yeni.note], [cari.id, { ...doc.party, contact: "Satın Alma" }, "aradı"]);
    // Silinmiş cari bilerek seçilemez; elle yazılan alıcıda bağ kalkar.
    hata(await k.admin.put(`${T}/${t.id}`, { updatedAt: yeni.updatedAt, accountId: cari.id }), 400, "offer-invalid", /Seçilen cari bulunamadı/);
    const oge = (await copte()).find(item => item.kind === "account" && item.id.endsWith(cari.id));
    bekle(await geriYukle(oge.id));
    assert.deepEqual([bekle(await k.admin.get(`${T}/${t.id}`)).accountDeleted, bekle(await k.admin.get(`${T}?account=${cari.id}`)).items.map(row => row.id)], [false, [t.id]]);
  });
  it("ürün: açık siparişte kalanı varken silinmez; yalnız teklifte ya da tamamı faturalanınca silinir", async () => {
    const cari = await k.cari("Ürün Engel Ltd");
    const urun = await k.urun("Engelli Ürün");
    await k.teklif({ lines: satir({ itemId: urun.id }) });
    const s = await k.siparis(cari.id, { lines: satir({ itemId: urun.id, qty: 2 }) });
    hata(await k.admin.del(`${W}/stock/${urun.id}`), 409, "offer-linked", new RegExp(`açık siparişte \\(${s.number}\\); ürün silinmez`));
    await k.fatura(cari.id, s.lines[0].id, 2);
    bekle(await k.admin.del(`${W}/stock/${urun.id}`));
  });
  it("S-258-72: hiç faturası olmayan siparişte düğmenin adı Siparişi İptal Et, bir kısmı faturalanmışsa Kalanı Kapat; ret cümleleri de düğmenin adını söyler", async () => {
    const cari = await k.cari("Düğme Adı Ltd");
    const urun = await k.urun("Düğme Ürünü");
    const s = await k.siparis(cari.id, { lines: [...satir({ itemId: urun.id, qty: 2 }), ...satir({ name: "Montaj" })] });
    const oku = async () => bekle(await k.admin.get(`${T}/${s.id}`));
    const urunRet = async () => hata(await k.admin.del(`${W}/stock/${urun.id}`), 409, "offer-linked").message;
    assert.equal((await oku()).closeLabel, "Siparişi İptal Et");
    for (const ileti of [await urunRet(), hata(await k.admin.del(`${W}/accounts/${cari.id}`), 409, "offer-linked").message]) assert.match(ileti, /Siparişi İptal Et'e basın/);
    // Taslak faturalanan sayılmaz; başka satırın faturası siparişin bütününün adını değiştirir.
    const taslak = await k.fatura(cari.id, s.lines[1].id, 3, { issue: false });
    assert.equal((await oku()).closeLabel, "Siparişi İptal Et");
    bekle(await k.admin.del(`${W}/invoices/${taslak.id}`));
    const kesin = await k.fatura(cari.id, s.lines[1].id, 3);
    assert.equal((await oku()).closeLabel, "Kalanı Kapat");
    assert.match(await urunRet(), /Kalanı Kapat'a basın/);
    assert.match(hata(await k.admin.del(`${T}/${s.id}`), 409, "order-invoiced").message, /Kalanı Kapat'a basın/);
    // Kapatılınca durum adı düğmenin söylediğiyle aynı.
    assert.equal(bekle(await k.admin.post(`${T}/${s.id}/close`, {})).stateLabel, "Kapatıldı");
    bekle(await k.admin.post(`${T}/${s.id}/open`, {}));
    bekle(await k.admin.post(`${W}/invoices/${kesin.id}/cancel`, { reason: "deneme" }));
    assert.equal((await oku()).closeLabel, "Siparişi İptal Et");
    assert.equal(bekle(await k.admin.post(`${T}/${s.id}/close`, {})).stateLabel, "İptal Edildi");
    // İki sipariş, biri kısmen faturalı: iki ad birlikte yazılır.
    await k.siparis(cari.id, { lines: satir({ itemId: urun.id, qty: 1 }) });
    const yarim = await k.siparis(cari.id, { lines: satir({ itemId: urun.id, qty: 5 }) });
    await k.fatura(cari.id, yarim.lines[0].id, 4);
    assert.match(await urunRet(), /Siparişi İptal Et'e \(bir kısmı faturalanan siparişte Kalanı Kapat'a\) basın/);
  });
  it("Excel'den taksit yüklemesini Geri Al: teklifi (silinmiş de olsa) olan cari kalır, boş cari kalıcı silinir", async () => {
    const matrix = [["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade"], ...["Yük Teklifli", "Yük Silik Teklifli", "Yük Boş"].map(ad => [ad, "900", "3", "01.03.2027"])];
    const { importId } = bekle(await k.admin.post(`${W}/plans/import`, { matrix, headerAt: 0, roles: { 0: "name", 1: "total", 2: "count", 3: "firstDue" }, fileName: "taksit.xlsx", linkRecords: false }));
    const idOf = name => k.store.get("SELECT id FROM accounts WHERE name = ?", name)?.id;
    await k.teklif({ accountId: idOf("Yük Teklifli") });
    const silik = await k.teklif({ accountId: idOf("Yük Silik Teklifli") });
    bekle(await k.admin.del(`${T}/${silik.id}`));
    const undone = bekle(await k.admin.post(`${W}/plans/imports/${importId}/undo`, {}));
    assert.deepEqual([undone.accountsKept, undone.accounts, Boolean(idOf("Yük Teklifli")), Boolean(idOf("Yük Silik Teklifli")), Boolean(idOf("Yük Boş"))], [2, 1, true, true, false]);
  });
});

describe("Silinenler", () => {
  it("teklif ve sipariş kendi numarasıyla döner; para değişmez", async () => {
    const cari = await k.cari("Çöp Ltd");
    const t = await k.teklif({ accountId: cari.id });
    const { order } = bekle(await k.admin.post(`${T}/${t.id}/accept`, {}));
    bekle(await k.admin.del(`${T}/${order.id}`));
    const oge = (await copte()).find(item => item.id === `order:${order.id}`);
    assert.deepEqual([oge.kindLabel, oge.title, oge.detail], ["Sipariş", `${order.number} · Çöp Ltd`, "₺18.000,00 · 10.01.2027"]);
    // Teklif düzeltilip açık durumda beklerken sipariş geri gelir: teklif yeniden Kabul Edildi.
    assert.match(bekle(await geriYukle(oge.id)).message, new RegExp(`${order.number} geri geldi`));
    assert.deepEqual([bekle(await k.admin.get(`${T}/${t.id}`)).state, bekle(await k.admin.get(`${T}/${order.id}`)).number], ["accepted", order.number]);
    assert.equal((await geriYukle(oge.id)).status, 404);
  });
  it("teklifi yeniden kabul edilmiş silik sipariş geri gelmez; carisi silinmiş sipariş geri gelmez", async () => {
    const cari = await k.cari("İki Sipariş Ltd");
    const t = await k.teklif({ accountId: cari.id });
    const bir = bekle(await k.admin.post(`${T}/${t.id}/accept`, {})).order;
    bekle(await k.admin.del(`${T}/${bir.id}`));
    const iki = bekle(await k.admin.post(`${T}/${t.id}/accept`, {})).order;
    const red = bekle(await geriYukle(`order:${bir.id}`), 409);
    assert.match(String(red.error?.message ?? red.error), new RegExp(`${t.number} teklifi yeniden kabul edilmiş, ${iki.number} siparişi açık`));
    bekle(await k.admin.del(`${T}/${iki.id}`));
    bekle(await k.admin.del(`${T}/${t.id}`));
    bekle(await k.admin.del(`${W}/accounts/${cari.id}`));
    assert.match(String(bekle(await geriYukle(`order:${iki.id}`), 409).error), /Önce cariyi geri yükleyin/);
  });
});

describe("İşlem Geçmişi, canlı olay, Destek Dosyası", () => {
  it("her tür adlı; silme Silmeler'de, Nerede Geçiyor numarayla bulur; dövizli belgenin tutarı TL yazılmaz", async () => {
    const t = await k.teklif({ party: { name: "Geçmiş AŞ" }, currency: "USD", rate: 40 });
    bekle(await k.admin.del(`${T}/${t.id}`));
    const turler = k.store.all("SELECT DISTINCT type FROM audit_events WHERE type LIKE 'offer.%' OR type LIKE 'order.%'").map(row => row.type);
    assert.ok(turler.length >= 8, turler.join());
    for (const type of turler) assert.ok(Object.hasOwn(AUDIT_LABELS, type), type);
    const { rows } = bekle(await k.admin.get("/api/admin/audit?page=1&type=silmeler&q=ge%C3%A7mi%C5%9F"));
    assert.equal(rows[0].label, "Teklifi sildi");
    assert.match(JSON.stringify(rows[0]), /18\.000,00 USD/);
    assert.ok(!/18\.000,00 (TL|₺)|₺/.test(JSON.stringify(rows[0])), JSON.stringify(rows[0]));
    const teklifler = bekle(await k.admin.get("/api/admin/audit?page=1&type=teklif"));
    assert.ok(teklifler.total >= turler.length);
    const { answers } = bekle(await k.admin.get(`/api/admin/audit/where?q=${t.number}`));
    assert.match(answers[0].text, new RegExp(`${t.number}.*silindi`));
  });
  it("canlı olay yalnız teklifleri görebilene; Anlık Durum olayı gitmez", async () => {
    const goren = await createUser(k.server, k.admin, { username: "olaygoren", role: "muhasebe" });
    const disari = await createUser(k.server, k.admin, { username: "olaydisari", role: "personel" });
    k.store.run("UPDATE users SET grants_json = '[]' WHERE username = 'olaydisari'");
    const controller = new AbortController();
    const dinle = async client => {
      const kutu = { text: "" };
      const response = await fetch(`${k.server.base}/api/events`, { headers: { cookie: client.cookie, accept: "text/event-stream" }, signal: controller.signal });
      kutu.son = (async () => {
        try {
          for await (const chunk of response.body) kutu.text += new TextDecoder().decode(chunk);
        } catch {
          // akış kapatıldı
        }
      })();
      return kutu;
    };
    const a = await dinle(goren);
    const b = await dinle(disari);
    const t = await k.teklif({ party: { name: "Gizli Müşteri" } });
    // Yetkisize de giden bir olay işaret olur: o gelince teklif olayı gelmiş olmalıydı.
    bekle(await k.admin.post(`${W}/accounts`, { name: "İşaret Carisi", type: "customer" }));
    for (let i = 0; i < 200 && !(b.text.includes('"accounts"') && a.text.includes('"accounts"')); i += 1) await new Promise(resolve => setTimeout(resolve, 25));
    controller.abort();
    await Promise.all([a.son, b.son]);
    assert.ok(a.text.includes(t.id) && a.text.includes('"offers"'));
    assert.ok(b.text.includes('"accounts"') && !b.text.includes(t.id) && !b.text.includes('"offers"'));
    assert.ok(!/overview\.changed[^\n]*\n[^\n]*offers/.test(a.text));
  });
  it("Destek Dosyası sayıyı yazar, müşteri adını yazmaz", async () => {
    await k.teklif({ party: { name: "Çokgizli Unvan" } });
    const { buffer } = await k.admin.raw("GET", "/api/admin/audit/support.xlsx");
    const sheets = xlsxSheets(buffer);
    const sayi = k.store.get("SELECT COUNT(*) AS n FROM trade_docs").n;
    assert.deepEqual(sheets["Program Bilgisi"].find(row => row[0] === "Teklif ve Sipariş")?.map(String), ["Teklif ve Sipariş", String(sayi)]);
    assert.ok(!JSON.stringify(sheets).includes("Çokgizli"));
  });
});

describe("Siparişte (S-258-46)", () => {
  it("yalnız açık siparişin faturalanmamış kalanı; siparişi olmayan üründe alan yok; stok değeri ve eldeki değişmez", async () => {
    const own = await kur();
    try {
      const cari = await own.cari("Stok Ltd");
      const urun = await own.urun("Vida", { code: "V-1" });
      await own.urun("Somun");
      const ham = async () => (await own.admin.raw("GET", `${W}/stock`)).buffer.toString("utf8") + (await own.admin.raw("GET", `${W}/invoices/items?q=v`)).buffer.toString("utf8");
      const bosken = await ham();
      assert.ok(!bosken.includes("ordered"));
      const s = await own.siparis(cari.id, { lines: satir({ itemId: urun.id, qty: 8 }) });
      await own.teklif({ lines: satir({ itemId: urun.id, qty: 100 }) });
      const siparisle = await ham();
      const bak = async () => {
        const stok = bekle(await own.admin.get(`${W}/stock`)).items.map(item => [item.name, item.ordered]);
        // Ürün kartı listeyle aynı alanı taşır (kartta da "Siparişte" yazar).
        for (const item of bekle(await own.admin.get(`${W}/stock`)).items) assert.equal(bekle(await own.admin.get(`${W}/stock/${item.id}`)).ordered, item.ordered, item.name);
        const onerilen = bekle(await own.admin.get(`${T}/items?q=vida`)).items.map(item => [item.name, item.ordered]);
        return [Object.fromEntries(stok), Object.fromEntries(onerilen)];
      };
      assert.deepEqual(await bak(), [{ Vida: 8, Somun: undefined }, { Vida: 8 }]);
      // Eklenen tek şey bu alandır.
      assert.equal(siparisle.replaceAll(',"ordered":8', ""), bosken);
      await own.fatura(cari.id, s.lines[0].id, 3);
      assert.deepEqual(await bak(), [{ Vida: 5, Somun: undefined }, { Vida: 5 }]);
      bekle(await own.admin.post(`${T}/${s.id}/close`, {}));
      assert.deepEqual(await bak(), [{ Vida: undefined, Somun: undefined }, { Vida: undefined }]);
    } finally {
      await own.server.close();
    }
  });
});

describe("Şirket Verisini Sıfırla", () => {
  for (const mode of ["movements", "all"])
    it(`${mode}: iki tablo boş, müşteri adı kalmaz; geçerlilik ayarı kalır, numara 1'den`, async () => {
      const own = await kur();
      try {
        const cari = await own.cari("Sıfırlanan Ltd");
        await own.teklif();
        await own.siparis(cari.id);
        bekle(await own.admin.put(`${T}/settings`, { validDays: 30 }));
        bekle(await own.admin.post("/api/companies/sirket-001/reset", { mode, confirm: "001", password: ADMIN_PASSWORD }));
        assert.deepEqual(["trade_docs", "trade_doc_lines"].map(name => own.store.get(`SELECT COUNT(*) AS n FROM ${name}`).n), [0, 0]);
        const t = await own.teklif();
        assert.deepEqual([t.number, t.validUntil], ["TKF2027000001", "2027-02-09"]);
      } finally {
        await own.server.close();
      }
    });
});

describe("yıl sonu devri", () => {
  it("iki dosyada da aynen; yeni yılda kalan arşivdeki faturayı sayar; arşiv açılamazsa hesaplanamıyor yazar ve yazım durur", async () => {
    let side = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      assert.ok(Object.hasOwn(UNDO_COUNT_TABLES, "trade_docs"));
      const ids = await basicScenario(side.api);
      const post = async (url, body) => bekle(await side.api.post(url, body));
      const cari = await post(`${W}/accounts`, { name: "Devreden Sipariş Ltd", type: "customer" });
      const t = await post(T, { kind: "offer", issueDate: "2026-12-01", validUntil: "2027-03-01", accountId: cari.id, lines: satir() });
      const { order } = await post(`${T}/${t.id}/accept`, { orderDate: "2026-12-05" });
      const f = await post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: cari.id, issueDate: "2026-12-10", status: "issued", lines: satir({ qty: 4, vatRate: 0 }) }); // KDV %0: yapılmamış Aralık mahsubu devri durdurur
      const store = () => side.server.app.store;
      store().run("UPDATE invoice_lines SET order_line_id = ? WHERE invoice_id = ?", order.lines[0].id, f.id);
      const satirlar = () => JSON.stringify([store().all("SELECT * FROM trade_docs ORDER BY rowid"), store().all("SELECT * FROM trade_doc_lines ORDER BY rowid")]);
      const once = satirlar();
      const { job } = await takas(side.api);
      assert.ok(["done", "restarting", "restart"].includes(job.state) || job.takas, JSON.stringify(job).slice(0, 600));
      side = await restart(side);
      assert.equal(satirlar(), once);
      assert.equal(store().get("SELECT COUNT(*) AS n FROM invoice_lines WHERE order_line_id <> ''").n, 0, "fatura yeni dosyada olmamalı (yoksa arşiv yolu sınanmaz)");
      const oku = async (ek = "") => bekle(await side.api.get(`${T}/${order.id}${ek}`));
      const yeni = await oku();
      assert.deepEqual([yeni.number, yeni.state, yeni.lines[0].invoiced, yeni.lines[0].remaining, yeni.invoices.map(row => row.number)], [order.number, "partial", 4, 6, [f.number]]);
      const arsivde = await oku(`?hofArchive=${YEAR}`);
      assert.deepEqual([arsivde.number, arsivde.lines[0].remaining], [order.number, 6]);
      assert.ok((await side.api.post(`${T}/${order.id}/close?hofArchive=${YEAR}`, {})).status >= 400);
      // Faturası arşivde olan sipariş silinmez.
      hata(await side.api.del(`${T}/${order.id}`), 409, "order-invoiced", new RegExp(f.number));
      assert.ok(ids.c);
      // Devri Yenile oturumunda teklif / sipariş yazılmaz, nedeni yazar (kural 14).
      const oturumIsi = await yenileBaslat(side.api, "sirket-001");
      const yazma = await side.api.post(`${T}/${order.id}/close?hofArchive=${YEAR}&yenile=${oturumIsi.id}`, {});
      hata(yazma, 403, "devir-renew-read-only", /yeni yılın faturaları bu dosyada görünmediği için siparişin kalanı yanlış çıkardı/);
      bekle(await side.api.post(`/api/admin/devir/yenile/${oturumIsi.id}/vazgec`, {}));
      // Arşiv dosyası yok: sayı uydurulmaz.
      const dosya = archiveFileOf(dataDirOf(side, "sirket-001"), YEAR);
      const { dataDir, backupDir } = side.server;
      await side.server.app.close();
      renameSync(dosya, `${dosya}.yok`);
      assert.ok(!readdirSync(path.dirname(dosya)).includes(path.basename(dosya)));
      const { startTestServer, loginAdmin } = await import("./helpers.mjs");
      const server = await startTestServer({ dataDir, backupDir, now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
      side = { server, api: await loginAdmin(server) };
      const kayip = await oku();
      assert.deepEqual([kayip.stateLabel, kayip.lines[0].remaining, kayip.can.edit, kayip.can.delete, kayip.can.invoice], ["Kalan Hesaplanamıyor", null, false, false, false]);
      assert.match(kayip.remainingError, new RegExp(`${YEAR} arşivi açılamadı`));
      const liste = bekle(await side.api.get(`${T}?kind=order`));
      assert.deepEqual([liste.items[0].state, liste.remainingError], ["unknown", kayip.remainingError]);
      hata(await side.api.post(`${T}/${order.id}/close`, {}), 409, "order-remaining-unknown", /Hiçbir kayıt değişmedi/);
      hata(await side.api.del(`${T}/${order.id}`), 409, "order-remaining-unknown");
      assert.equal(satirlar(), once);
    } finally {
      await side.server.close();
    }
  });
});
