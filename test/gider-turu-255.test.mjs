// 2.5.5 S-MMI-4 = A — "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)" → 780; türü yazılmamış / tanınmayan gider kalemi → 770.90 Sınıflandırılmamış; "Diğer Giderler" seçilmiş türdür, 770'te kalır.
//
// NASIL BOZULUR: ekranda dokunulmamış tür (listede "Diğer Giderler" seçili görünür, istemci boş yollar) · API'den tanınmayan tür · eski kalem (türü boş, hesabı 770) dokunmadan kaydedilir / tekrarlanır ·
//   türü boş kalemin Düzenle'si ve iadesi · Gider Ödemesi'nin türleri · Gider Raporu'nda iki ayrı satırın aynı adla görünmesi.
// KÂHİN (ders 5): iş emri hücre 23. DERS 59: üç kalemin matrahı farklı (2.500 / 1.000 / 300) — hangi hesaba hangi kalemin gittiği tek sayıdan okunur.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, describe, it } from "node:test";
import { dosyaAc, hucre } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const acilan = [];
const ac = async (...args) => { const D = await dosyaAc(...args); acilan.push(D); return D; };
after(async () => { for (const D of acilan) { await D.close().catch(() => {}); removeTestDir(D.yer.root); } });
const FINANS = "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)";
const kalem = (name, unitPrice, ek = {}) => ({ name, qty: 1, unitPrice, discountRate: 0, vatRate: 20, ...ek });
const rapor = async (D, sorgu = "from=2026-01-01&to=2026-12-31") => (await D.rapor("gider-raporu", sorgu)).rows.map(row => [row[1], row[2], hucre(row[5]) / 100]);
/** Alt hesaplı madde satırları (hesap sırasında — defter satırları hesap koduyla dizer): "770.90 B 300". */
const madde = (D, id) => D.app.ledger.build().find(entry => entry.id === id).lines.map(line => `${line.sub || line.account} ${line.debit ? `B ${line.debit / 100}` : `A ${line.credit / 100}`}`);
/** İstemcinin kendi kaynağından satır gövdesi (hof-invoices.js lineBody): ekran dokunulmamış türü ne yolluyor? */
const satirGovdesi = () => {
  const kaynak = readFileSync(new URL("../client/assets/hof-invoices.js", import.meta.url), "utf8");
  const satir = /const lineBody = (line => \(\{.*?\}\));\r?\n/.exec(kaynak);
  assert.ok(satir, "lineBody bulunamadı");
  return new Function(`return ${satir[1]}`)(); // yalnız deponun kendi kaynağı
};

describe("Gider türü: Finansman Gideri ve Sınıflandırılmamış (S-MMI-4)", () => {
  it("23: üç kalem — 780 2.500; 770 1.300 (alt hesap 770.90'da 300); 191 760; Gider Raporu üç ayrı adla", async () => {
    const D = await ac("2026-02-12");
    const S = await D.cari("Banka ve Tedarikçi", "supplier");
    const govde = satirGovdesi()({ itemId: "", name: "Kırtasiye", unit: "Adet", qty: "1", unitPrice: "1000", vatRate: "20", expenseCode: "" });
    assert.equal(govde.expenseCode, "other", "listede 'Diğer Giderler' seçili görünen kalem öyle yollanır (düzeltilmemiş istemci: 770.90 1.300)");
    const a = await D.fatura(S, "2026-02-12", { kind: "purchase", scenario: "expense_purchase", lines: [kalem("Kredi faizi", 2500, { expenseCode: "finance" }), { ...govde, discountRate: 0 }, kalem("API", 300, { expenseCode: "bilinmeyen" })] });
    const m = await D.mizan();
    assert.deepEqual([m["780"], m["770"], m["191"]], [2500, 1300, 760]);
    assert.deepEqual(madde(D, `invoice:${a}`), ["770 B 1000", "770.90 B 300", "780 B 2500", "191 B 760", "320 A 4560"]);
    assert.deepEqual(await rapor(D), [[FINANS, "780", 2500], ["Diğer Giderler", "770", 1000], ["Sınıflandırılmamış", "770.90", 300]], "ad listesi eski: iki 'Diğer Giderler'");
    const { lines } = await D.oku(`invoices/${a}`);
    assert.deepEqual(lines.map(line => [line.expenseCode, line.glAccount, line.expenseLabel]), [["finance", "780", FINANS], ["other", "770", "Diğer Giderler"], ["", "770.90", ""]]);
    const liste = (await D.oku("invoices/meta")).expenses;
    assert.deepEqual(liste.slice(-2).map(item => item.code), ["finance", "other"], "ekrandaki sıra: 'Diğer Giderler'den hemen önce");
    await D.mutabakat("23");
  });

  it("dokunmadan kaydet ve iade: her kalemin hesabı değişmez; türü değiştirilen açık fatura yeniden yazılır", async () => {
    const D = await ac("2026-02-12");
    const S = await D.cari("Satıcı", "supplier");
    const a = await D.fatura(S, "2026-02-12", { kind: "purchase", scenario: "expense_purchase", lines: [kalem("Leasing", 700, { expenseCode: "finance" }), kalem("Boş", 300)] });
    // 2.5.3 ve öncesinde yazılabilmiş eski kalem: türü boş, hesabı 770.
    const b = await D.fatura(S, "2026-02-12", { kind: "purchase", scenario: "expense_purchase", lines: [kalem("Eski", 90, { expenseCode: "other" })] });
    D.app.db.prepare("UPDATE invoice_lines SET expense_code = '' WHERE invoice_id = ?").run(b);
    const once = await D.mizan();
    // Ekranın yaptığı: kayıtlı satır forma açılır (lineFrom), değiştirilmeden yollanır (lineBody).
    const kaynak = readFileSync(new URL("../client/assets/hof-invoices.js", import.meta.url), "utf8");
    const govde = satirGovdesi();
    const formdan = line => {
      const kod = /expenseCode: (line\.expenseCode \|\| \(line\.glAccount.*?\)),\r?\n/.exec(kaynak);
      const isaret = /unclassified: (.*?),\r?\n/.exec(kaynak);
      assert.ok(kod && isaret, "satırın forma açılışı bulunamadı");
      const oku = ifade => new Function("line", `return ${ifade}`)(line);
      return { ...govde({ ...line, unitPrice: String(line.unitPrice), expenseCode: oku(kod[1]), unclassified: oku(isaret[1]) }) };
    };
    for (const id of [a, b]) {
      const doc = await D.oku(`invoices/${id}`);
      await D.duzenle(id, { number: doc.number, lines: doc.lines.map(formdan) });
    }
    assert.deepEqual(await D.mizan(), once, "dokunmadan kaydet hesabı değiştirmez");
    assert.deepEqual(madde(D, `invoice:${a}`).slice(0, 2), ["770.90 B 300", "780 B 700"]);
    assert.deepEqual(madde(D, `invoice:${b}`)[0], "770 B 90");
    // Alıştan iadenin hesabı aslın hesabı (ekran değil sunucu belirler).
    const doc = await D.oku(`invoices/${a}`);
    const iade = await D.fatura(S, "2026-02-12", { kind: "purchase_return", originalId: a, number: "AI-1", lines: doc.lines.map(line => ({ originLineId: line.id, name: line.name, qty: 1, unitPrice: line.unitPrice, discountRate: 0, vatRate: 20 })) });
    assert.deepEqual(madde(D, `invoice:${iade}`).filter(line => /^7/.test(line)), ["770.90 A 300", "780 A 700"]);
    assert.deepEqual((await rapor(D)).map(row => [row[0], row[2]]).sort(), [["Diğer Giderler", 90], [FINANS, 0], ["Sınıflandırılmamış", 0]].sort());
    await D.duzenle(b, { lines: [kalem("Eski", 90, { expenseCode: "finance" })] });
    assert.equal(madde(D, `invoice:${b}`)[0], "780 B 90", "türü değiştirilen açık fatura yeniden yazılır");
    await D.mutabakat("dokunmadan");
  });

  it("sunucunun kayıtlı kalemden yazdığı belge (taslağın kaydı, tekrarlanan fatura): eski 770'li kalem 770'te, 770.90'lı kalem 770.90'da kalır", async () => {
    const D = await ac("2026-02-12");
    const S = await D.cari("Satıcı", "supplier");
    const satirlar = [kalem("Eski", 90, { expenseCode: "other" }), kalem("Türsüz", 30)];
    const taslak = await D.fatura(S, "2026-02-12", { kind: "purchase", scenario: "expense_purchase", status: "draft", lines: satirlar });
    // 2.5.3 ve öncesinde yazılabilmiş eski kalem: türü boş, hesabı 770.
    D.app.db.prepare("UPDATE invoice_lines SET expense_code = '' WHERE invoice_id = ? AND name = 'Eski'").run(taslak);
    await D.yaz("taslağı kaydet", `invoices/${taslak}/issue`, { force: true });
    assert.deepEqual(D.satirlar("SELECT name, expense_code AS kod, gl_account AS hesap FROM invoice_lines WHERE invoice_id = ? ORDER BY seq", taslak).map(row => ({ ...row })), [{ name: "Eski", kod: "other", hesap: "770" }, { name: "Türsüz", kod: "", hesap: "770.90" }]);
    assert.deepEqual(madde(D, `invoice:${taslak}`).filter(line => /^7/.test(line)), ["770 B 90", "770.90 B 30"]);
    await D.mutabakat("taslak");
  });

  it("Gider Ödemesi: Finansman Gideri seçilir → 780, alt hesap yok; Gider Raporu'nda aynı adla", async () => {
    const D = await ac("2026-02-12");
    const S = await D.cari("Leasing Şirketi", "supplier");
    const { expenseTypes } = await D.oku(`accounts/${S}`);
    assert.deepEqual(expenseTypes.slice(-2), [{ code: "finance", label: FINANS }, { code: "other", label: "Diğer Giderler" }]);
    assert.ok(!expenseTypes.some(item => ["asset", "bank", "commission"].includes(item.code)));
    await D.kayit(S, "out", 500, "2026-02-12", { expense: true, expenseCode: "finance" });
    await D.kayit(S, "out", 40, "2026-02-12", { expense: true, expenseCode: "other" });
    const m = await D.mizan();
    assert.deepEqual([m["780"], m["770"]], [500, 40]);
    assert.deepEqual((await rapor(D)).map(row => [row[0], row[2]]), [[FINANS, 500], ["Diğer Giderler", 40]]);
    await D.mutabakat("Gider Ödemesi");
  });
});
