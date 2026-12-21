// (7)/(c) E3: aynı adımlar devirsiz dosyada ve devirli dosyada → Kapatılacak Fatura seçeneklerinin Kalan'ı (belge no'ya göre) yan yana. DEPO=<eski kod> ile eski.
import { ac, devret, istemci, kapat, K, L, PAY, kurus, read, liveOf } from "./ort.mjs";
const kalemOf = (side, id) => read(liveOf(side, side.company), "SELECT id FROM account_entries WHERE id = ?", `devir-2026-kalem-inv:${id}`)[0]?.id || id;
async function kur(side, devirli) {
  const c = istemci(side); const ids = {}, f = {}; await side.api.post(c.u("/api/workspace/bank/setup/dismiss"), {});
  const cari = async (n, type = "customer") => (ids[n] = (await c.post(n, "/api/workspace/accounts", { name: n, type, registeredOn: "2026-06-01" })).id);
  const ad = ["01 bağsız kısmi", "02 bağsız tam", "03 bağsız fazla", "04 bağlı kısmi", "05 iade", "06 mahsup", "07 çek bağsız", "08 kapsayan kart", "09 iki kalem bağsız", "10 iki kalem: ikincisine bağlı + bağsız", "11 yeni yıl faturası + bağsız", "12 Alacak Yaz", "13 kendi taksitli", "14 kapsayan kısmi kart", "16 vade ters", "17 kart + bağsız", "18 K öncesi kısmi", "19 aşırı bağlı", "20 iade fazla", "22 çek bağlı"];
  for (const n of ad) await cari(n);
  await cari("15 alış", "supplier"); await cari("21 alış iki", "supplier");
  await c.post("kasa", "/api/workspace/cash/opening", { amount: "90000", date: "2026-01-01" });
  const satis = async (n, day, price, qty = 1, payment = PAY) => { const r = await c.post(n, "/api/workspace/invoices", { kind: "sale", accountId: ids[n], issueDate: day, lines: L(price, qty), payment, force: true, cashForce: true }); (f[n] ||= []).push(r.id); return r; };
  const alis = async (n, no, day, price) => { const r = await c.post(n, "/api/workspace/invoices", { kind: "purchase", accountId: ids[n], number: no, issueDate: day, lines: L(price), payment: PAY, force: true }); (f[n] ||= []).push(r.id); };
  for (const n of ad) if (n[0] !== "9") await satis(n, "2026-12-01", 200, 3, n.startsWith("13") ? { ...PAY, rest: "installments", installments: { count: 3, firstDue: "2027-01-10" } } : n.startsWith("16") ? { ...PAY, dueDate: "2027-03-01" } : PAY);
  for (const n of [ad[8], ad[9], ad[14]]) await satis(n, "2026-12-05", 400, 1, n.startsWith("16") ? { ...PAY, dueDate: "2027-01-15" } : PAY);
  await alis("15 alış", "A-15", "2026-12-06", 600); await alis("21 alış iki", "A-21a", "2026-12-06", 600); await alis("21 alış iki", "A-21b", "2026-12-07", 300);
  await c.post("mahsup karşı alış", "/api/workspace/invoices", { kind: "purchase", accountId: ids["06 mahsup"], number: "A-6", issueDate: "2026-12-06", lines: L(250), payment: PAY, force: true }).then(r => (f.m = r.id));
  const kart = (n, total) => c.post("kart", "/api/workspace/plans", { name: `K ${n}`, registeredOn: "2026-12-10", total, accountId: ids[n], mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true });
  await kart("08 kapsayan kart", "600,00"); await kart("14 kapsayan kısmi kart", "300,00"); await kart("17 kart + bağsız", "300,00");
  const g = (n, body) => c.post(n, `/api/workspace/accounts/${ids[n]}/entries`, { similarOk: true, cashForce: true, note: "x", method: "cash", date: "2027-01-03", kind: "in", ...body });
  await g("18 K öncesi kısmi", { amount: "150", date: "2026-12-20" });
  await c.kilit(K);
  // İade yalnız devirden önce girilebilir biçimde (asıl belge ≤K) — iki dosyada da burada.
  const iade = async (n, qty) => c.post("iade", "/api/workspace/invoices", { kind: "sale_return", accountId: ids[n], originalId: f[n][0], issueDate: "2027-01-02", lines: [{ originLineId: (await c.get("f", `/api/workspace/invoices/${f[n][0]}`)).lines[0].id, qty }], payment: {}, force: true, cashForce: true });
  await g("20 iade fazla", { amount: "500" }); await iade("05 iade", 1); await iade("20 iade fazla", 2);
  if (devirli) await devret(side);
  const b = (n, i = 0) => (devirli ? kalemOf(side, f[n][i]) : f[n][i]);
  await g("01 bağsız kısmi", { amount: "100" }); await g("02 bağsız tam", { amount: "600" }); await g("03 bağsız fazla", { amount: "700" });
  await g("04 bağlı kısmi", { amount: "250", invoiceId: b("04 bağlı kısmi") });
  await c.post("mahsup", `/api/workspace/invoices/${devirli ? kalemOf(side, f["06 mahsup"][0]) : f["06 mahsup"][0]}/offsets`, { counterType: devirli ? "entry" : "invoice", counterId: devirli ? kalemOf(side, f.m) : f.m, amount: "250", date: "2027-01-03" }).catch(e => console.log("mahsup:", e.message.slice(0, 200)));
  await c.post("çek", "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids["07 çek bağsız"], amount: "400", issueDate: "2027-01-03", dueDate: "2027-03-03", serialNo: "C", bank: "Z" });
  await c.post("çek", "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids["22 çek bağlı"], amount: "400", issueDate: "2027-01-03", dueDate: "2027-03-03", serialNo: "C2", bank: "Z", invoiceId: b("22 çek bağlı") });
  await g(ad[8], { amount: "700" }); await g(ad[9], { amount: "300", invoiceId: b(ad[9], 1) }); await g(ad[9], { amount: "200" }); await g(ad[14], { amount: "450" });
  await satis(ad[10], "2027-01-03", 500); await g(ad[10], { amount: "800" });
  await g(ad[11], { kind: "credit", amount: "130" }); await g("13 kendi taksitli", { amount: "100" }); await g("17 kart + bağsız", { amount: "120" }); await g("14 kapsayan kısmi kart", { amount: "50" });
  await g("19 aşırı bağlı", { amount: "600", invoiceId: b("19 aşırı bağlı") });
  await g("15 alış", { kind: "out", amount: "170" }); await g("21 alış iki", { kind: "out", amount: "650" });
  await g("18 K öncesi kısmi", { amount: "60" });
  const out = {};
  for (const [n, id] of Object.entries(ids)) for (const yon of ["sale", "purchase"]) {
    const s = await c.get("seçenek", `/api/workspace/invoices?pay=open&account=${id}&side=${yon}&limit=50`);
    const l = [...(s.devirKalemleri || []), ...(s.items || s.invoices || [])].map(x => `${x.number}=${kurus(x.open ?? x.remaining) / 100}`).sort();
    if (l.length) out[`${n} (${yon})`] = l.join(" ");
    else if (yon === "sale" || n.includes("alış")) out[`${n} (${yon})`] = "-";
  }
  const acik = await c.get("rapor", "/api/workspace/report-center/acik-faturalar"); out.acik = Object.fromEntries((acik.rows || []).map(r => [`${r[1]}`, `${r[3]} ${r[6]}`]));
  return { out, ids, f, c };
}
const a = await kur(await ac("Devirsiz"), false); const yan = await ac("Devirli"); const d = await kur(yan, true);
let n = 0;
for (const k of new Set([...Object.keys(a.out), ...Object.keys(d.out)])) if (k !== "acik") { const ok = a.out[k] === d.out[k]; if (!ok) n += 1; console.log(`${ok ? "  " : "≠ "}${k.padEnd(48)} devirsiz: ${String(a.out[k]).padEnd(56)} devirli: ${d.out[k]}`); }
console.log("farklı satır:", n);
const A = a.out.acik, B = d.out.acik; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (A[k] !== B[k]) console.log("Açık Faturalar farkı", k, A[k], "<>", B[k]);
await kapat();
