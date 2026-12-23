import { readFileSync } from "node:fs";
import { K } from "/root/destek-ortam/s10/arac/kit.mjs";
const k = await new K(readFileSync(`/root/destek-ortam/s10/deneme/sunucu-${process.argv[2]}.url`, "utf8").trim()).giris();
const W = "/api/workspace", B = `${W}/bank`;
const tl = v => (Number(v) / 100).toFixed(2);
const dene = async (ad, is) => { try { await is(); } catch (e) { console.log(ad, "HATA", e.message.slice(0, 420)); } };
const ozet = async ad => { const s = await k.g_(`${B}/summary`); const f = s.flows; console.log(ad.padEnd(34), "Bugün Giriş", tl(f.today.inMinor), "Çıkış", tl(f.today.outMinor), "| Bu Ay Giriş", tl(f.month.inMinor), "Çıkış", tl(f.month.outMinor)); };
// 1 (ekran2 B1 a): Faiz Geliri 200 → Düzelt 210
await dene("faiz", async () => {
  const h = await k.p(`${B}/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", openingBalance: "1000", openingDate: "2026-11-02" }); const H = (h.account || h).id;
  const v = await k.p(`${B}/vouchers`, { type: "interest_in", accountId: H, amount: "200", stoppageRate: "0", date: "2026-11-24" }); const id = v.id || v.event?.id;
  await ozet("faiz 200");
  await k.p(`${B}/events/${id}/correct`, { type: "interest_in", accountId: H, amount: "210", stoppageRate: "0", date: "2026-11-24", reason: "tutar yanlış" });
  await ozet("Düzelt → 210");
  const a = await k.g_(`${B}/accounts/${H}`); console.log("hesap bakiyesi", tl(a.balanceMinor ?? a.balance));
  const m = await k.g_(`${B}/movements?accountId=${H}&from=2026-11-01&to=2026-11-30`); console.log("Banka Hareketleri toplamı", JSON.stringify(m.totals || m.summary || Object.keys(m)).slice(0, 420));
});
// 2 (para1 B1): yanlış fiyatlı alış silinir
await dene("alış", async () => {
  const T = await k.cari("Vadi İçecek", { type: "supplier" }), M = await k.cari("Işık Yurt", {});
  const s = await k.p(`${W}/stock`, { kind: "product", code: "DET3", name: "Deterjan", unit: "Adet", unitPrice: "99,10", salePrice: "150", openingQty: "21", openingDate: "2026-11-02" }); const I = (s.item || s).id;
  const oku = async ad => { const g = await k.g_(`${W}/stock/${I}`); const i = g.item || g; console.log(ad.padEnd(34), "adet", i.qty ?? i.balance, "Alış Fiyatı", i.unitPrice, "değer", i.value ?? i.stockValue); };
  await oku("açılış 21 × 99,10");
  for (const yol of ["sil", "iptal"]) {
    const f = await k.fatura(T, "2026-11-21", "2026-12-21", 0, { ek: { kind: "purchase", scenario: "goods_purchase", number: `V-6${yol.length}` }, lines: [{ itemId: I, name: "Deterjan", qty: "6", unitPrice: "971" }] }).catch(e => { throw e; });
    await oku(`6 × 971 alış (${yol})`);
    if (yol === "sil") await k.i("DELETE", `${W}/invoices/${f.id}`); else await k.p(`${W}/invoices/${f.id}/cancel`, { reason: "yanlış fiyat" });
    await oku(`alış ${yol} sonrası`);
    await k.i("PUT", `${W}/stock/${I}`, { ...(await k.g_(`${W}/stock/${I}`)).item, unitPrice: "99,10" }).catch(e => console.log("  elle düzeltme", e.message.slice(0, 200)));
    await oku("ürün kartından elle 99,10");
  }
});
// 3 (ekran1 E1-1): kart 24.11'de açılır, ödeme 20.11 tarihli
await dene("kart", async () => {
  const h = await k.p(`${B}/accounts`, { bankName: "Garanti", name: "İşletme Kartı", kind: "card", currency: "TRY", cardLast4: "4321", cardLimit: "60000", statementDay: "5", dueDay: "15", openingBalance: "0", openingDate: "2026-11-24" }); const H = (h.account || h).id;
  const T = await k.cari("Demir Yapı", { type: "supplier" });
  for (const [ad, b] of [["seçimsiz", {}], ["kart seçili", { bankAccountId: H }]]) { const r = await k.i("POST", `${W}/accounts/${T}/entries`, { kind: "out", amount: "12,34", method: "card", date: "2026-11-20", note: "", similarOk: true, cashForce: true, ...b }, true); console.log(`20.11 kart ödemesi (${ad})`, r.s, r.s === 200 ? "" : JSON.stringify(r.j).slice(0, 420)); }
  const a = await k.g_(`${B}/accounts/${H}`); console.log("kart borcu", tl(a.balanceMinor ?? a.balance));
  const l = await k.g_(`${B}/legacy`); console.log("Hesabı Atanmamış", JSON.stringify(l.rows?.map(r => [r.date, r.amount ?? r.amountMinor, r.reason]) ?? Object.keys(l)).slice(0, 300));
});
