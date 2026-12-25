// Elle adım: node adim.mjs <sürümler> <senaryo dosyası.json>; adım: [gün, tür, ...]. Her adımdan sonra kısa çıktı.
import { mkdtempSync, rmSync, readFileSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const REPO = process.env.AGAC; const { bootVersion } = await import(`${REPO}/test/guvenilirlik/surumler.mjs`); const { at } = await import(`${REPO}/test/fixtures/devir-d4b2-ortak.mjs`);
const S0 = JSON.parse(readFileSync(process.argv[3], "utf8")); const SON = process.env.SON === "1"; const K = v => Math.round((Number(v) || 0) * 100) / 100;
const bos = { cash: [], cheques: [], endorse: [] }; const line = (q, f) => ({ name: "Hizmet", qty: q, unitPrice: f, discountRate: 0, vatRate: 0 });
for (const [ad0, adim0] of Object.entries(S0)) for (const s of process.argv[2].split(",")) { const S = { [ad0]: adim0 };
  let gun = "2026-09-01", t0 = Date.now(); const now = () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0));
  const d = mkdtempSync(path.join(tmpdir(), "ad-")); const b = await bootVersion(s, { dataDir: path.join(d, "data"), backupDir: path.join(d, "y"), now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  try {
    const api = await b.login(); const co = (await api.post("/api/companies", { name: "A" })).data.company.id; const w = u => at(`/api/workspace/${u}`, co), adm = u => at(`/api/admin/${u}`, co);
    const is = async (m, u, body) => { const x = await api[m](w(u), body); return { st: x.status, d: x.data, e: x.error || x.data?.error || "" }; };
    const urun = (await is("post", "stock", { name: "Defter", unit: "Adet", unitPrice: "100", openingQty: "1000", openingCash: false, openingDate: "2026-08-01" })).d.id;
    for (const [ad, adimlar] of Object.entries(S)) {
      console.log(`\n=== ${s} · ${ad}`); const C = (await is("post", "accounts", { name: ad, type: "customer" })).d.id; const f = [], al = [], k = [], e = [], c = [];
      for (const [g, tur, ...x] of adimlar) {
        if (g !== gun) { gun = g; t0 = Date.now(); } let o;
        const ent = (kind, t, ek) => is("post", `accounts/${C}/entries`, { kind, amount: String(t), date: ek?.date || gun, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek });
        if (tur === "fatura" || tur === "taksitli") { o = await is("post", "invoices", { kind: "sale", accountId: C, issueDate: gun, lines: [line(x[0] / 10, 10)], payment: tur === "taksitli" ? { ...bos, rest: "installments", installments: { count: x[1], firstDue: x[2], everyMonths: 1 } } : { ...bos, rest: "open", ...(x[1] ? { dueDate: x[1] } : {}) }, force: true, cashForce: true }); if (o.st !== 200) console.log("FATURA HATA", JSON.stringify(o).slice(0, 600)); const y = await is("get", `invoices/${o.d.id}`); f.push({ id: o.d.id, line: y.d.lines[0].id }); if (tur === "taksitli") k.push(y.d.planId); }
        else if (tur === "alis") { o = await is("post", "invoices", { kind: "purchase", number: `P${al.length}`, accountId: C, issueDate: gun, lines: [line(1, x[0])], payment: { ...bos, rest: "open" }, force: true, cashForce: true }); al.push(o.d.id); }
        else if (tur === "kart" || tur === "mevcut") { o = await is("post", "plans", { name: tur, registeredOn: gun, total: String(x[0]), accountId: C, mode: "auto", count: String(x[1]), firstDue: x[2], coversBalance: tur === "mevcut" }); if (o.st === 200) k.push(o.d.id ?? o.d.plan.id); }
        else if (tur === "bagsiz") { o = await ent("in", x[0], x[1] ? { date: x[1] } : {}); e.push(o.d.entry?.id ?? o.d.id); }
        else if (tur === "bagli") o = await ent("in", x[1], { invoiceId: f[x[0]].id });
        else if (tur === "alacak") { o = await ent("credit", x[0], x[1] ? { date: x[1] } : {}); e.push(o.d.entry?.id ?? o.d.id); }
        else if (tur === "borc") o = await ent("debt", x[0]); else if (tur === "odeme") o = await ent("out", x[0]);
        else if (tur === "karttan") o = await is("post", `plans/${k[x[0]]}/entries`, { kind: x[2] || "in", amount: String(x[1]), method: "cash", date: gun, similarOk: true, cashForce: true });
        else if (tur === "iade") o = await is("post", "invoices", { kind: "sale_return", accountId: C, originalId: f[x[0]].id, issueDate: gun, lines: [{ originLineId: f[x[0]].line, ...line(x[1] / 10, 10) }], payment: { ...bos, rest: "open" }, force: true, cashForce: true });
        else if (tur === "stokIade") o = await is("post", `stock/${urun}/moves`, { kind: "in", reason: "return", qty: String(x[0] / 100), unitPrice: "100", pay: "account", accountId: C, date: gun });
        else if (tur === "mahsup") o = await is("post", `invoices/${f[x[0]].id}/offsets`, { counterType: "invoice", counterId: al[x[1]], amount: String(x[2]), date: gun });
        else if (tur === "mahsupNot") o = await is("post", `invoices/${f[x[0]].id}/offsets`, { counterType: "entry", counterId: e[x[1]], amount: String(x[2]), date: gun });
        else if (tur === "kapat" || tur === "ac") o = await is("put", `plans/${k[x[0]]}`, { status: tur === "ac" ? "active" : "closed" });
        else if (tur === "dagit") o = await is("post", `plans/${k[x[0]]}/distribute`, { count: x[1], firstDue: x[2], everyMonths: 1 });
        else if (tur === "taksitSil") { const y = await is("get", `plans/${k[x[0]]}`); o = await is("del", `plans/${k[x[0]]}/items/${y.d.items.at(-1).id}`); }
        else if (tur === "iptal") o = await is("post", `invoices/${f[x[0]].id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true });
        else if (tur === "supheli") o = await is("post", `accounts/${C}/doubtful`, { amount: String(x[0]), date: gun, reason: "other" });
        else if (tur === "kartSil") o = await is("del", `plans/${k[x[0]]}`);
        else if (tur === "kartGeri") { const y = await api.get(adm("trash")); const L = Array.isArray(y.data) ? y.data : y.data.items || y.data.rows; const z = await api.post(adm("trash/restore"), { id: L.find(q => q.id === `plan:${k[x[0]]}`)?.id }); o = { st: z.status, e: z.error || z.data?.error || "", d: {} }; }
        else if (tur === "kayitSil") o = await is("del", `accounts/${C}/entries/${e[x[0]]}`);
        else if (tur === "kartToplam") o = await is("put", `plans/${k[x[0]]}`, { total: String(x[1]) });
        else if (tur === "bekle") o = { st: 200, d: {}, e: "" };
        else throw new Error(tur);
        const y = await is("get", `accounts/${C}`); const t = y.d.totals; const ks = [];
        for (const id of k) { const q = await is("get", `plans/${id}`); if (q.st !== 200) { ks.push("silik"); continue; } const T = q.d.totals; ks.push(`[${q.d.status === "active" ? "" : q.d.status + " "}T${K(T.total)} tah${K(T.paid)} iade${K(T.returned)} not${K(T.nettedNote)} alış${K(T.nettedBuy)} KALAN${K(T.remaining)}${T.extra ? ` fazla${T.extra}` : ""} | ${q.d.items.map(i => `${K(i.amount)}→${K(i.remaining)}`).join(" ")} | kendi ${K(T.ownRemaining)}]`); }
        if (!SON || g === adimlar.at(-1)[0] || o.st !== 200) console.log(`${gun} ${tur} ${x.join(" ")} → ${o.st} ${o.st === 200 ? "" : o.e.slice(0, 330)}\n    bakiye ${K(t.balance)} gecikmiş ${K(t.overdueDebt)} şüpheli ${K(t.doubtfulQueue)} ${ks.join(" ")}`);
      }
    }
    { const L = await is("get", "accounts"); const ar=(L.d.items||L.d.rows||L.d.accounts||L.d); const c0=(Array.isArray(ar)?ar:[])[0]; if(c0){ const iv = await is("get", `invoices?tab=all&account=${c0.id}&limit=8`); console.log("FATURALAR", JSON.stringify((iv.d.items||iv.d.rows||iv.d.invoices||[]).map(v=>({no:v.number,tur:v.kind,toplam:v.payable??v.total,kalan:v.remaining??v.open??v.left,durum:v.payStatus??v.state??v.status})))); const ks=await is("get",`plans?account=${c0.id}`); const P=(ks.d.items||ks.d.rows||ks.d.plans||[]); console.log("KARTLAR", JSON.stringify(P.map(v=>({ad:v.name,toplam:v.totals?.total??v.total,kalan:v.totals?.remaining??v.remaining,durum:v.status})))); } }
    const mu = await is("get", "ledger/integrity"); if (!mu.d.ok) console.log(`mutabakat ${mu.d.ok} ${mu.d.ok ? "" : JSON.stringify(mu.d.checks.filter(q => q.ok === false)).slice(0, 500)}`);
  } finally { await b.close(); rmSync(d, { recursive: true, force: true }); }
}
