// 2.5.7 P5 — Yetki sızıntıları.
//   IL :538  Taksit Kartlarını Görme yetkisi olmayana Tahsilat Takvimi taksitin adını ve tutarını göndermez (sunucuda); yetkisi olanın yanıtı değişmez.
//   C5       Banka Raporları yetkisi olmayana raporların metninde (Açıklama, İlgili Cari, Hesap Adı) banka hesabı / POS adı gitmez, alt hesap kodu yazılır (2.4.3 C14).
//   G7       İki yönetici: yetki penceresi açıkken öbürünün kaldırdığı yetki, dokunmadan kaydedince geri verilmez.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { apiOf, pdfText } from "./banka-210-ortak.mjs";
import { BANK, bootBank, must, openAccount } from "./banka-210-hesap-ortak.mjs";
import { openPos, ziraatPos } from "./banka-220-pos-ortak.mjs";
import { createUser } from "./helpers.mjs";

const W = "/api/workspace";
const GUN = "2026-10-08";

describe("2.5.7 — yetkisi olmayana ad ve tutar gitmez", () => {
  let ctx;
  let api;
  const kisi = async (username, role, grants) => {
    const client = apiOf(await createUser(ctx.server, api.client, { username, role }));
    const id = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === username).id;
    if (grants) await must(`${username} yetkisi`, api.client.patch(`/api/admin/users/${id}`, { grants }).then(res => ({ status: res.status, data: res.data })));
    return { client, id };
  };
  before(async () => {
    ctx = await bootBank();
    api = ctx.api;
  });
  after(() => ctx.server.close());

  it(":538: taksit yetkisi kaldırılan kişinin takviminde taksit kalemi yok, öbür kalemler durur; yetkisi olanın yanıtı aynı", async () => {
    const cari = (await must("cari", api.post(`${W}/accounts`, { name: "Vadeli Müşteri", type: "customer" }))).id;
    await must("borç", api.post(`${W}/accounts/${cari}/entries`, { kind: "debt", amount: "150", date: "2026-10-01", dueDate: "2026-10-05", similarOk: true }));
    const kart = await must("kart", api.post(`${W}/plans`, { name: "Taksitli Kişi", phone: "0500 111 22 33", registeredOn: "2026-09-01", total: "400" }));
    await must("taksitler", api.post(`${W}/plans/${kart.id}/items`, { dueDate: "2026-10-01", amount: "400" }));
    const oku = async (client, since = "") => must("takvim", client.get(`${W}/dues${since ? `?since=${encodeURIComponent(since)}` : ""}`));
    const turler = data => data.items.map(item => `${item.source}:${item.amount}`).sort();
    const goren = (await kisi("taksit-goren", "muhasebe")).client;
    const { client: gormeyen, id } = await kisi("taksit-gormeyen", "muhasebe", { add: [], remove: ["plans.view"] });
    assert.deepEqual([turler(await oku(goren)), turler(await oku(gormeyen))], [["account:150", "plan:400"], ["account:150"]]);
    const dar = await oku(gormeyen);
    assert.ok(!/Taksitli Kişi|0500 111 22 33/.test(JSON.stringify(dar)));
    assert.equal((await oku(gormeyen, dar.version)).unchanged, true, "aynı sürümle ikinci istek yeniden gönderilmez");
    // Aynı kalemler Vade Takip'te: Tablo ve Personel Raporları yetkisi olup taksit yetkisi olmayan.
    const vade = async client => (await must("vade takip", client.get(`${W}/overview/vade-takip?preset=open`))).rows.map(row => row.source).sort();
    const avukat = async (ad, remove) => (await kisi(ad, "avukat", { add: [], remove })).client;
    assert.deepEqual([await vade(await avukat("vade-goren", [])), await vade(await avukat("vade-gormeyen", ["plans.view"]))], [["account", "plan"], ["account"]]);
    // Yetki geri verilince ekranın elindeki sürüm tutmaz: taksit gelir.
    await must("yetki geri", api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove: [] } }).then(res => ({ status: res.status, data: res.data })));
    assert.deepEqual(turler(await oku(gormeyen, dar.version)), ["account:150", "plan:400"]);
  });

  it("C5: Banka Raporları yetkisi olmayana hiçbir raporda banka hesabı / POS adı yazılmaz, yerinde alt hesap kodu; yetkisi olana bugünkü gibi", async () => {
    const zumrut = await openAccount(api, { bankName: "Zümrüt Bankası", name: "Gizli", kind: "demand", usePos: true, useCheque: true, opening: { date: "2026-10-01", amount: "1.000", confirmed: true } });
    const ikinci = await openAccount(api, { bankName: "Zümrüt Bankası", name: "Gizli İki", kind: "demand", opening: { date: "2026-10-01", amount: "500", confirmed: true } });
    const pos = await openPos(api, ziraatPos(zumrut.id, { name: "Gizli POS" }));
    const eskiPos = await openPos(api, ziraatPos(zumrut.id, { name: "Saklı POS", merchantNo: "257" }));
    const cari = (await must("cari", api.post(`${W}/accounts`, { name: "Çekli Müşteri", type: "customer" }))).id;
    const cek = await must("çek", api.post(`${W}/cheques`, { direction: "in", kind: "cheque", accountId: cari, amount: "700", dueDate: "2026-10-20", date: GUN, number: "111" }));
    await must("tahsile", api.post(`${W}/cheques/${cek.id}/actions`, { action: "bank-deposit", date: GUN, bankAccountId: zumrut.id }));
    // Gün sonu fişi POS'un adıyla yazılır (POS Gün Sonu · <ad>); 05.10 satışı 07.10'da bankaya geçmiş olur.
    for (const posId of [pos.id, eskiPos.id]) await must("kartla tahsilat", api.post(`${W}/accounts/${cari}/entries`, { kind: "in", amount: "300", method: "card", posId, posTerminalId: posId, date: "2026-10-05", similarOk: true }));
    // Metinler yazıldıkları günkü adı taşır: sonradan değişen ad eskisini açığa çıkarmaz.
    await must("ad değişti", api.put(`${BANK}/accounts/${ikinci.id}`, { bankName: "Yakut Bankası", name: "Saklı" }));
    await must("POS adı değişti", api.put(`${BANK}/pos/${eskiPos.id}`, { ...ziraatPos(zumrut.id, { merchantNo: "257" }), name: "Yakut POS" }));
    const yetkili = (await kisi("banka-goren", "avukat", { add: ["overview.view"], remove: [] })).client;
    const { client: yetkisiz } = await kisi("banka-gormeyen", "avukat", { add: ["overview.view"], remove: ["bank.reports"] });
    const AD = /Zümrüt|Yakut|Gizli|Saklı/;
    const RAPORLAR = ["yevmiye", "buyuk-defter", "banka-pos-hareketleri", "cek-hareketleri", "defter-mutabakati"];
    const oku = (client, id) => must(id, client.get(`${W}/report-center/${id}?from=2026-10-01&to=2026-10-31&glAccount=102`));
    const adli = [];
    const sizan = [];
    const metin = {};
    for (const id of RAPORLAR) {
      if (AD.test(JSON.stringify(await oku(yetkili, id)))) adli.push(id);
      const data = await oku(yetkisiz, id);
      metin[id] = JSON.stringify(data.rows);
      if (AD.test(JSON.stringify(data))) sizan.push(id);
    }
    assert.deepEqual({ adli, sizan }, { adli: RAPORLAR, sizan: [] });
    assert.ok(metin.yevmiye.includes("Açılış Bakiyesi · 102.01") && metin.yevmiye.includes("Açılış Bakiyesi · 102.02"), metin.yevmiye.slice(0, 600));
    for (const id of ["yevmiye", "buyuk-defter", "banka-pos-hareketleri"]) for (const kod of ["108.01", "108.02"]) assert.ok(metin[id].includes(`POS Gün Sonu · ${kod}`), `${id}: POS Gün Sonu · ${kod}`);
    assert.ok(metin["cek-hareketleri"].includes("Bankaya tahsile verildi (102.01)"));
    assert.ok(metin["defter-mutabakati"].includes("Alt Hesap Mutabakatı (102.01)"));
    const pdf = await yetkisiz.raw("GET", `${W}/report-center/yevmiye/pdf?from=2026-10-01&to=2026-10-31`);
    assert.equal(pdf.status, 200);
    assert.ok(!AD.test(pdfText(pdf.buffer)), "PDF aynı yanıttan");
  });

  it("G7: yetki penceresi açıkken öbür yöneticinin değişikliği dokunmadan kaydedince geri alınmaz: 409, güncel hâl durur", async () => {
    const { id } = await kisi("yetki-kisi", "muhasebe", { add: ["reports.view"], remove: [] });
    const bul = async () => (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.id === id);
    const yaz = body => api.client.patch(`/api/admin/users/${id}`, body);
    const acik = await bul(); // birinci yönetici pencereyi açtı
    const seen = { role: acik.roleKey, grants: acik.grants };
    assert.equal((await yaz({ grants: { add: [], remove: ["bank.move"] } })).status, 200); // ikinci yönetici kaldırdı
    const red = await yaz({ grants: acik.grants, seen });
    assert.equal(red.status, 409, JSON.stringify(red.data));
    assert.equal(red.data.code, "STALE_GRANTS");
    assert.match(red.data.error, /siz pencereyi açtıktan sonra değiştirildi; kaydedilmedi/);
    assert.deepEqual((await bul()).grants, { add: [], remove: ["bank.move"] });
    // Rolü değişmişse de.
    const once = await bul();
    assert.equal((await yaz({ role: "personel" })).status, 200);
    assert.equal((await yaz({ grants: once.grants, seen: { role: once.roleKey, grants: once.grants } })).status, 409);
    // Güncel hâli gören yazar; seen göndermeyen eski ekran bugünkü gibi yazar.
    const simdi = await bul();
    assert.equal((await yaz({ grants: { add: ["reports.view"], remove: [] }, seen: { role: simdi.roleKey, grants: simdi.grants } })).status, 200);
    assert.equal((await yaz({ grants: { add: [], remove: [] } })).status, 200);
    const ekran = readFileSync(new URL("../client/assets/admin.js", import.meta.url), "utf8");
    assert.ok(ekran.includes("body: { grants, seen: { role: user.roleKey, grants: user.grants } }"), "yetki penceresi gördüğünü gönderir");
  });
});
