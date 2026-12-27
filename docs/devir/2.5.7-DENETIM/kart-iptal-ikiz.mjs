// kart-iptal-ikiz.mjs <kod kopyası> [örnek başı] — taksit kartı olan müşteride BAŞKA faturanın iptali; İKİZ satırı o fatura hiç yazılmamış müşteridir.
// "GECİKMİŞ BORÇ" ekrandaki sayıdır (totals.overdueDebt); "gecikmiş" eski alandır (totals.overdue), ekran onu OKUMAZ.
const agac = process.argv[2];
await import(`${agac}/test/fixtures/surec-saati-sabah.mjs`);
const { loginAdmin, startTestServer } = await import(`${agac}/test/helpers.mjs`);
const { addDays, motorNow } = await import(`${agac}/test/mutabakat/motor.mjs`);
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s), W = "/api/workspace";
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(ad + " " + r.status + " " + JSON.stringify(r.data).slice(0, 400)); return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "9000000", unitPrice: "1", pay: "none", date: gun(100) }));
const durum = async c => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); return `bakiye ${d.totals.balance} · gecikmiş ${d.totals.overdue} · GECİKMİŞ BORÇ ${d.totals.overdueDebt} · kart ` + (d.plans.map(p => `T${p.totals.total}/tah${p.totals.paid}/K${p.totals.remaining}/${p.status}`).join(" | ") || "yok"); };
const fatura = (c, t, k, ek = {}) => ok("fatura", api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(k), lines: [{ itemId: item, name: "", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...ek }, force: true }));
let no = 0;
async function yur(ad, adim, ikiz, ayrinti) {
  const c = (await ok("cari", api.post(W + "/accounts", { name: `M ${++no}`, type: "customer", registeredOn: gun(100) }))).id; let f = "";
  for (const [a, t, k, n, ilk] of adim) {
    if (a === "İPTALLİK" && ikiz) continue;
    if (a === "İPTALLİK") { const r = await fatura(c, t, k); f = r.id || r.invoice?.id; }
    else if (a === "fatura") await fatura(c, t, k);
    else if (a === "stoktanTaksitli") await ok(a, api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(t / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(k), force: true, installments: { count: n, firstDue: gun(ilk) } }));
    else if (a === "taksitliFatura") await fatura(c, t, k, { rest: "installments", installments: { count: n, firstDue: gun(ilk), everyMonths: 1 } });
    else if (a === "mevcutBorcKarti") await ok(a, api.post(W + "/plans", { name: "Mevcut", registeredOn: gun(k), total: String(t), accountId: c, mode: "auto", count: String(n), firstDue: gun(ilk), coversBalance: true }));
    else await ok(a, api.post(`${W}/accounts/${c}/entries`, { kind: a, amount: t.toFixed(2), method: "cash", date: gun(k) }));
    if (ayrinti) console.log("     ", a, t, `(${k} gün önce) →`, await durum(c));
  }
  if (!ikiz) {
    const once = await durum(c);
    const pencere = await api.get(`${W}/invoices/${f}`); const y = pencere.data.data ?? pencere.data;
    const not = y.cancelNote || y.cancelText || y.cardCancelNote || Object.entries(y).filter(([k, v]) => /cancel/i.test(k) && typeof v === "string" && v).map(([k, v]) => `${k}: ${v}`).join(" · ");
    await ok("iptal", api.post(`${W}/invoices/${f}/cancel`, { reason: "x", force: true, cashForce: true }));
    console.log("   önce ", once); console.log("   İPTAL", await durum(c)); if (not) console.log("   pencere notu:", String(not).slice(0, 420));
  } else console.log("   İKİZ ", await durum(c));
}
const D = {
  "S fatura 100 (ödendi 100), sonra iki ay önceki satış 600 / 3 taksit": [["İPTALLİK", 100, 20], ["in", 100, 18], ["stoktanTaksitli", 600, 64, 3, 45]],
  "1 stoktan taksitli satış GERİYE TARİHLİ (plandaki K1)": [["İPTALLİK", 20, 20], ["in", 249, 18], ["stoktanTaksitli", 620, 64, 1, 45]],
  "2 aynı iş TAKSİTLİ FATURA ile, geriye tarihli": [["İPTALLİK", 20, 20], ["in", 249, 18], ["taksitliFatura", 620, 64, 1, 45]],
  "3 aynı iş stoktan, TARİH SIRASIYLA girilmiş": [["stoktanTaksitli", 620, 64, 1, 45], ["İPTALLİK", 20, 20], ["in", 249, 18]],
  "4 geriye tarihli ama ödeme YOK": [["İPTALLİK", 20, 20], ["stoktanTaksitli", 620, 64, 1, 45]],
  "5 geriye tarihli, ödeme faturanın TAM tutarı": [["İPTALLİK", 20, 20], ["in", 20, 18], ["stoktanTaksitli", 620, 64, 1, 45]],
  "6 geriye tarihli, 3 taksit, ikisi vadesi gelmemiş": [["İPTALLİK", 20, 20], ["in", 249, 18], ["stoktanTaksitli", 620, 64, 3, 45]],
  "7 geriye tarihli DEĞİL (bugün) stoktan taksitli": [["İPTALLİK", 20, 20], ["in", 249, 18], ["stoktanTaksitli", 620, 0, 1, 0]],
  "8 S210 örneği: elle Borç 400 + fatura 500 → Mevcut Borç kartı 900 → karttan değil cariden 300": [["debt", 400, 30], ["İPTALLİK", 500, 20], ["mevcutBorcKarti", 900, 15, 1, 10], ["in", 300, 5]],
  "9 büyük fatura: 600 ödenmiş, geriye tarihli 1.000": [["İPTALLİK", 600, 20], ["in", 600, 18], ["stoktanTaksitli", 1000, 64, 1, 45]],
  "10 tarih sırasıyla, 3 taksit (ikisi vadesi geçmiş)": [["stoktanTaksitli", 620, 64, 3, 45], ["İPTALLİK", 20, 20], ["in", 249, 18]],
  "11 tarih sırasıyla, 3 taksit, fatura 300": [["stoktanTaksitli", 620, 64, 3, 45], ["İPTALLİK", 300, 20], ["in", 249, 18]],
  "12 tarih sırasıyla, taksitli FATURA 3 taksit": [["taksitliFatura", 620, 64, 3, 45], ["İPTALLİK", 300, 20], ["in", 249, 18]],
  "13 tarih sırasıyla, 3 taksit, ödeme faturadan ÖNCE": [["stoktanTaksitli", 620, 64, 3, 45], ["in", 249, 30], ["İPTALLİK", 20, 20]],
  "14 tarih sırasıyla, 3 taksit, ödeme YOK": [["stoktanTaksitli", 620, 64, 3, 45], ["İPTALLİK", 300, 20]],
  "15 tarih sırasıyla, 6 taksit, iki ödeme": [["stoktanTaksitli", 1200, 64, 6, 45], ["in", 200, 40], ["İPTALLİK", 300, 20], ["in", 150, 10]],
};
const sec = process.argv[3];
for (const [ad, d] of Object.entries(D)) { if (sec && !ad.startsWith(sec)) continue; console.log("==", ad); try { await yur(ad, d, false, true); await yur(ad, d, true, false); } catch (e) { console.log("   DURDU:", e.message.slice(0, 300)); } }
await s.close(); process.exit(0);
