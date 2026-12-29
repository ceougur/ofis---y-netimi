// 2.5.7 P5 — Rozet, süzgeç sayısı ve kolon genişliği (plan §4).
//   IL :551  (a) arşivde günün stok bildirimi, (b) haciz rozeti · IL :558 (b) Stok'ta durum sayıları süzgeçte 0 olmaz · Tutar kolonu çizilen yazıdan ölçülür.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { boot, must } from "./banka-210-ortak.mjs";

const W = "/api/workspace";
const kaynak = dosya => readFileSync(new URL(`../client/assets/${dosya}`, import.meta.url), "utf8").replaceAll("\r\n", "\n"); // Windows kopyasında satır sonu CRLF (ders 27)
/** Kaynaktaki iki yazı arasını (ikincisi dahil) çalıştırır, istenen adları döndürür. */
const parca = (dosya, bas, son, adlar, ortam = {}) => {
  const metin = kaynak(dosya);
  const at = metin.indexOf(bas);
  const end = metin.indexOf(son, at);
  assert.ok(at >= 0 && end > at, `${dosya}: ${bas} bulunamadı`);
  return vm.runInNewContext(`(() => { ${metin.slice(at, end + son.length)}\nreturn { ${adlar} }; })()`, ortam);
};

describe("2.5.7 — rozet, süzgeç sayısı ve kolon genişliği", () => {
  let ctx;
  let api;
  before(async () => {
    ctx = await boot({ now: { time: "2026-10-08T12:00:00+03:00", fixed: true } });
    api = ctx.api;
  });
  after(() => ctx?.server.close());

  it(":558 (b): 'Tükenen' ya da 'Eksi Stoktakiler' seçiliyken Kritik sayısı 0 olmaz; arama ve kategori sayıları daraltır; liste toplamı gösterilen listenin", async () => {
    const urun = (name, openingQty, minQty) => must(name, api.post(`${W}/stock`, { kind: "goods", name, unit: "Adet", ...(openingQty ? { openingQty } : {}), minQty }));
    await urun("Çay", "5", "10");
    await urun("Şeker", "3", "10");
    await urun("Kahve", "", "1");
    await urun("Bardak", "50", "1");
    const oku = async sorgu => {
      const data = await must(sorgu, api.get(`${W}/stock?${sorgu}`));
      return [data.items.length, data.totals.count, data.states];
    };
    const hepsi = { low: 2, out: 1, negative: 0 };
    assert.deepEqual(await oku("state=all"), [4, 4, hepsi]);
    assert.deepEqual(await oku("state=out"), [1, 1, hepsi]);
    assert.deepEqual(await oku("state=negative"), [0, 0, hepsi]);
    assert.deepEqual(await oku(`state=out&q=${encodeURIComponent("çay")}`), [0, 0, { low: 1, out: 0, negative: 0 }]);
    assert.ok(!/data\.totals\.(low|out|negative)/.test(kaynak("hof-stock.js")), "ekran durum sayılarını states'ten okur");
  });

  it(":551: arşiv yılında ve düzeltme oturumunda günün bildirimi sunucuya yazılmaya kalkılmaz; rozet dolar", async () => {
    const dene = async ek => {
      const istek = [];
      const rozet = { textContent: "" };
      const HOF = {
        can: () => true, emit: () => {}, toast: () => istek.push("bildirim"), localToday: () => "2026-10-08",
        api: async (yol, secenek = {}) => { istek.push(`${secenek.method || "GET"} ${yol.split("/").slice(4).join("/")}`); return secenek.method ? { show: true } : [{ name: "Çay", qty: 1, unit: "Adet" }]; },
        ...ek,
      };
      const ortam = { HOF, document: { querySelector: () => rozet }, localStorage: { getItem: () => null, setItem: () => {} }, qtyText: String, moduleName: () => "Stok", open: () => {} };
      const { refreshAlerts } = parca("hof-stock.js", '  const ALERT_DAY = "hof.stock.alerted";', "onClick: () => open() } });\n  }", "refreshAlerts", ortam);
      await refreshAlerts();
      return [rozet.textContent, istek];
    };
    assert.deepEqual(await dene({ archiveYear: "2025" }), ["1", ["GET alerts"]]);
    assert.deepEqual(await dene({ archiveYear: "2025", renewSession: { year: "2025" } }), ["1", ["GET alerts"]]);
    assert.deepEqual(await dene({}), ["1", ["GET alerts", "POST alerts/notified", "bildirim"]]);
    // (b) Karttan haciz girme, düzeltme ve silme menüdeki rozeti yeniler.
    const ws = kaynak("hof-workspace.js");
    assert.match(ws, /Haciz kaydedildi\.[^\n]*\n\s*afterCaseChange\(\);\n\s*refreshBadges\(\);/);
    assert.equal(ws.match(/if \(item\.type === "lien"\) refreshBadges\(\);/g)?.length, 2, "düzeltme ve silme");
  });

  it("Tutar kolonu: genişlik çizilen yazıdan ölçülür, sayı kolonu en uzun değere açılır; yazı kolonu bugünkü gibi", () => {
    const { moneyCell } = (() => {
      const metin = kaynak("hof-doc-share.js");
      return vm.runInNewContext(`(() => { ${metin.slice(metin.indexOf("/* MI2-DEGER-BASLA */"), metin.indexOf("/* MI2-DEGER-BITIS */"))}\nreturn { moneyCell: deger => hfCell(deger, "money") }; })()`, { Intl });
    })();
    const { cellTexts } = parca("hof-grid.js", "  const NUMBER = ", "\n  };\n", "cellTexts", { HOF: { moneyCell } });
    const oku = (raws, drawn) => { const son = cellTexts(raws, drawn); return [[...son.texts], son.number]; };
    assert.deepEqual(oku(["500", "10000", ""], [{ raw: "500", text: "500,00" }]), [["500,00", "10.000,00", ""], true], "ham 10000, ekranda 10.000,00");
    assert.deepEqual(oku(["500,00", "10.000,00 TL"], [{ raw: "500,00", text: "500,00" }]), [["500,00", "10.000,00 TL"], true]);
    assert.deepEqual(oku(["10000", "7"], [{ raw: "10000", text: "10000" }]), [["10000", "7"], true], "tutar olmayan sayı olduğu gibi çizilir");
    assert.deepEqual(oku(["Üsküdar", "34"], [{ raw: "Üsküdar", text: "Üsküdar" }]), [["Üsküdar", "34"], false]);
  });
});
