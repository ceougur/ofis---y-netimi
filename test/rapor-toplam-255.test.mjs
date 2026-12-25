// 2.5.5 tablo-m 3.10 (M28–M30): "her raporda alt TOPLAM satırı" — üç eski raporda yönü / türü karışık listede her grubun KENDİ TOPLAM satırı; yönler birbirine EKLENMEZ (2.4.3 UX24), Net yok.
//   Çek / Senet Portföyü: Alınan / Verilen · Çek / Senet Hareketleri: işlem adı (aynı adda iki yön birlikteyse yöne bölünür — devrin açtığı evrak) · Stok Hareketleri: hareket türü (miktar, o
//   türün satırlarında birim tekse). Tek grupta bugünkü tek "TOPLAM". Ekran = PDF = Excel. BEKLENENLER ELLE.
// DERS 59: 1.550,50 = 1.250,40 + 300,10 (hepsini toplayan 2.280,75 · farkını alan 820,25) · Devir 1.250,40 / 730,25 (yalnız işlem adına bakan 1.980,65) · Giriş 52,00 (iadeyi katan 72,00).
// Eski kodda (t255-taban) kırmızı: karışık listede TOPLAM satırı yok (footers []).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";

const RC = "/api/workspace/report-center";
const K = "2026-12-31";
const amount = text => Math.round(Number(String(text).replace(/ TL$/, "").replace(/\./g, "").replace(",", ".")) * 100);
/** TOPLAM satırlarının dolu hücreleri. */
const totals = data => data.footers.map(line => line.filter(Boolean));
/** PDF ve Excel aynı TOPLAM satırlarını yazar. */
async function sameInFiles(api, id, query, data) {
  const pdf = pdfText((await api.raw("GET", `${RC}/${id}/pdf?${query}`)).buffer).replace(/\s+/g, " ");
  const rows = xlsxRows((await api.raw("GET", `${RC}/${id}/xlsx?${query}`)).buffer);
  const tail = rows.slice(-data.footers.length).map(row => row.filter(value => value !== "" && value !== undefined && value !== null));
  for (const [index, line] of totals(data).entries()) {
    assert.ok(line.every(cell => pdf.includes(cell)), `${id} PDF: ${line.join(" | ")}`);
    assert.equal(tail[index][0], line[0], `${id} Excel etiketi`);
    assert.equal(Math.round(Number(tail[index].at(-1)) * 100), amount(line.at(-1)), `${id} Excel tutarı`);
  }
}

describe("2.5.5 3.10 — karışık listede yön / tür başına TOPLAM", () => {
  let ctx;
  let api;
  let item;
  const ids = {};
  before(async () => {
    ctx = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    api = ctx.api;
    ids.deniz = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Deniz Yapı", type: "customer" }))).id;
    ids.anit = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Anıt Malzeme", type: "supplier" }))).id;
    const evrak = (label, body) => must(label, api.post("/api/workspace/cheques", { issueDate: "2026-12-01", dueDate: "2027-02-01", bank: "Akbank", ...body }));
    ids.cek = (await evrak("alınan çek", { direction: "in", instrument: "cheque", serialNo: "A-1", accountId: ids.deniz, amount: "1250,40" })).id;
    ids.senet = (await evrak("alınan senet", { direction: "in", instrument: "note", serialNo: "S-1", accountId: ids.deniz, amount: "300,10" })).id;
  });
  after(() => ctx?.server.close());

  it("M29: iki evrak alındı, biri tahsil edildi → 'TOPLAM Alındı' 1.550,50 ve 'TOPLAM Tahsil Edildi' 300,10; tek işlemde tek TOPLAM", async () => {
    const only = await must("hareketler", api.get(`${RC}/cek-hareketleri?from=2026-01-01&to=2026-12-31`));
    assert.deepEqual(totals(only), [["TOPLAM", "1.550,50 TL"]], "tek işlem türü: bugünkü tek TOPLAM");
    await must("tahsil", api.post(`/api/workspace/cheques/${ids.senet}/actions`, { action: "collect", date: "2026-12-10", method: "cash" }));
    try {
      const data = await must("hareketler", api.get(`${RC}/cek-hareketleri?from=2026-01-01&to=2026-12-31`));
      assert.deepEqual(totals(data), [["TOPLAM Alındı", "1.550,50 TL"], ["TOPLAM Tahsil Edildi", "300,10 TL"]]);
      assert.equal(data.footers[0].indexOf("TOPLAM Alındı"), data.headers.indexOf("İşlem"), "etiket İşlem kolonunda");
      assert.equal(data.footer, null, "iki TOPLAM satırında tek satırlık alan boş");
      await sameInFiles(api, "cek-hareketleri", "from=2026-01-01&to=2026-12-31", data);
    } finally {
      // Sonraki sınamalar kendi nedenleriyle kırılsın diye geri alma her durumda.
      await must("tahsil geri al", api.post(`/api/workspace/cheques/${ids.senet}/undo`, {}));
    }
  });

  it("M28: Portföy — 'TOPLAM Alınan' 1.550,50 ve 'TOPLAM Verilen' 730,25; ikisinin toplamı ve farkı yok; Yön Alınan'da tek TOPLAM", async () => {
    ids.verilen = (await must("verilen çek", api.post("/api/workspace/cheques", { direction: "out", instrument: "cheque", serialNo: "V-1", bank: "Akbank", accountId: ids.anit, amount: "730,25", issueDate: "2026-12-02", dueDate: "2027-02-15" }))).id;
    const data = await must("portföy", api.get(`${RC}/cek-portfoy?preset=all`));
    assert.deepEqual(totals(data), [["TOPLAM Alınan", "1.550,50 TL"], ["TOPLAM Verilen", "730,25 TL"]]);
    assert.ok(!JSON.stringify(data.footers).match(/2\.280,75|820,25|Net/), "yönler eklenmez, Net satırı yok");
    await sameInFiles(api, "cek-portfoy", "preset=all", data);
    const incoming = await must("alınan", api.get(`${RC}/cek-portfoy?preset=all&direction=in`));
    assert.deepEqual(totals(incoming), [["TOPLAM", "1.550,50 TL"]]);
  });

  it("M29b: devredilmiş dosyanın yeni yılında devirle gelen alınan ve verilen evrak → 'TOPLAM Devir (Alınan)' ve 'TOPLAM Devir (Verilen)'", async () => {
    // Alınan taraf yalnız 1.250,40 kalsın: senet tahsil edilir (kapalı evrak devredilmez).
    await must("tahsil", api.post(`/api/workspace/cheques/${ids.senet}/actions`, { action: "collect", date: "2026-12-12", method: "cash" }));
    const side = await devirliKur(ctx, { K, now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    try {
      const data = await must("hareketler", side.api.get(`${RC}/cek-hareketleri?preset=thisYear`));
      assert.equal(data.rows.length, 2, "ön koşul: yalnız iki devir satırı");
      assert.deepEqual([...totals(data)].sort(), [["TOPLAM Devir (Alınan)", "1.250,40 TL"], ["TOPLAM Devir (Verilen)", "730,25 TL"]]);
      assert.ok(!JSON.stringify(data.footers).includes("1.980,65"));
      await sameInFiles(side.api, "cek-hareketleri", "preset=thisYear", data);
    } finally {
      await side.server.close();
    }
  });

  it("M30: Stok Hareketleri — tür başına TOPLAM ve miktar; Kg'lık giriş yalnız Giriş satırının miktarını boşaltır", async () => {
    item = (await must("ürün", api.post("/api/workspace/stock", { name: "Vida Kutusu", unit: "Adet", unitPrice: "12,35", openingQty: "10", openingDate: "2026-12-01" }))).id;
    const move = body => must(`stok ${body.kind}`, api.post(`/api/workspace/stock/${item}/moves`, { pay: "none", ...body }));
    await move({ kind: "in", qty: "4", unitPrice: "13,00", date: "2026-12-05" });
    await move({ kind: "out", qty: "3", unitPrice: "20,00", date: "2026-12-06" });
    await must("satış iadesi", api.post(`/api/workspace/stock/${item}/moves`, { kind: "in", reason: "return", qty: "1", unitPrice: "20", pay: "account", accountId: ids.deniz, date: "2026-12-07" }));
    const read = async () => must("stok hareketleri", api.get(`${RC}/stok-hareketleri?from=2026-01-01&to=2026-12-31`));
    const pick = data => data.footers.map(line => [line[data.headers.indexOf("Hareket")], line[data.headers.indexOf("Miktar")], line[data.headers.indexOf("Tutar")]]);
    const data = await read();
    assert.deepEqual(pick(data), [["TOPLAM Açılış Stoku", "10", "123,50 TL"], ["TOPLAM Giriş", "4", "52,00 TL"], ["TOPLAM Çıkış", "3", "60,00 TL"], ["TOPLAM Satış İadesi", "1", "20,00 TL"]]);
    await sameInFiles(api, "stok-hareketleri", "from=2026-01-01&to=2026-12-31", data);
    const kg = (await must("Kg'lık ürün", api.post("/api/workspace/stock", { name: "Çivi", unit: "Kg", minQty: "", unitPrice: "", openingQty: "", openingDate: "" }))).id;
    await must("Kg giriş", api.post(`/api/workspace/stock/${kg}/moves`, { kind: "in", qty: "5", unitPrice: "10,00", pay: "none", date: "2026-12-08" }));
    assert.deepEqual(pick(await read()), [["TOPLAM Açılış Stoku", "10", "123,50 TL"], ["TOPLAM Giriş", "", "102,00 TL"], ["TOPLAM Çıkış", "3", "60,00 TL"], ["TOPLAM Satış İadesi", "1", "20,00 TL"]]);
    const one = await must("tek tür", api.get(`${RC}/stok-hareketleri?from=2026-12-06&to=2026-12-06`));
    assert.deepEqual(totals(one), [["TOPLAM", "3", "60,00 TL"]], "tek tür: bugünkü tek TOPLAM");
  });
});
