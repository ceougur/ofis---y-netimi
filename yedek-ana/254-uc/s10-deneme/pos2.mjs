// E1-7 verisi: iki POS, bir satış faturası. node pos2.mjs <veri adı>
import { readFileSync } from "node:fs";
import { K } from "/root/destek-ortam/s10/arac/kit.mjs";
const k = await new K(readFileSync(`/root/destek-ortam/s10/deneme/sunucu-${process.argv[2]}.url`, "utf8").trim()).giris();
const W = "/api/workspace", B = `${W}/bank`;
const l = await k.g_(`${B}/accounts`); let H = (l.accounts || l).find(a => a.kind === "demand")?.id;
if (!H) { const h = await k.p(`${B}/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", openingBalance: "1000", openingDate: "2026-11-02" }); H = (h.account || h).id; }
await k.i("PUT", `${B}/accounts/${H}`, { usePos: true });
const pos = process.argv[3] ? ((await k.g_(`${B}/pos`)).pos || (await k.g_(`${B}/pos`)).rows || []).map(p => p.id) : [];
for (const [i, ad] of (process.argv[3] ? [] : ["Ziraat POS", "Garanti POS"]).entries()) {
  const p = await k.i("POST", `${B}/pos`, { name: ad, bankAccountId: H, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", merchantNo: "12345678" + i, terminalNo: "T00" + i, validFrom: "2026-10-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] }, true);
  console.log(ad, p.s, p.s >= 400 ? JSON.stringify(p.j).slice(0, 260) : ""); pos.push(p.j?.pos?.id || p.j?.id);
}
const c = await k.cari("Pos Müşterisi İki", {}); const f = await k.fatura(c, "2026-12-07", "2026-12-20", 500);
const r = await k.i("POST", `${W}/accounts/${c}/entries`, { kind: "in", amount: "60", method: "card", date: "2026-12-08", note: "", invoiceId: f.id, similarOk: true }, true);
console.log("formun gönderdiği gövde (POS yok) →", r.s, r.s >= 400 ? (r.j.error?.message || r.j.error || r.j.message) : "yazıldı", "| fatura", f.displayNo || f.number);
const t = await k.i("POST", `${W}/accounts/${c}/entries`, { kind: "in", amount: "60", method: "card", date: "2026-12-08", note: "", invoiceId: f.id, similarOk: true, posId: pos[0], posInstallments: 3 }, true);
console.log("cari kartındaki formun gövdesi (POS + 3 taksit) →", t.s, t.s >= 400 ? JSON.stringify(t.j).slice(0, 200) : "yazıldı");
