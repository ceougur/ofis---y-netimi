import { ac, son, bak, kr, bulgu, not, A, I } from "./ort.mjs";
let tohum = Number(process.env.TOHUM || 1); const N = Number(process.env.N || 250);
const r = () => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum / 2147483648; };
const sec = l => l[Math.floor(r() * l.length)], para = () => sec([0.01, 0.03, 100, 250.55, 999.99, 1000, 3000, 1234.56, 12000, Math.round(r() * 500000) / 100]);
const gun = () => { const g = new Date(Date.UTC(2026, 5, 1) + Math.floor(r() * 155) * 864e5); return g.toISOString().slice(0, 10); };
const TUR = ["rent", "salary", "marketing", "other", "fuel"];
const g = await ac(); const M = []; // cariler
for (let i = 0; i < 5; i++) M.push({ ad: `R${i}`, id: await g.cari(`R${i}`, i < 3 ? "supplier" : "other"), fat: [], bag: false });
const cop = []; let kilit = ""; const say = {}; let red = 0;
const dok = () => JSON.stringify(g.satir(""));
const denetle = async (adim, islem) => {
  const rows = g.satir(""), P = new Map(rows.map(x => [x.id, x]));
  const kars = new Map();
  for (const x of rows) if (x.source === "expense") { if (kars.has(x.source_id)) bak(`${adim} ${islem} çift karşılık`, 2, 1); kars.set(x.source_id, x); const p = P.get(x.source_id); if (!p) bak(`${adim} ${islem} sahipsiz karşılık`, x, null); else if (p.account_id !== x.account_id || p.date !== x.date || (p.note || "") !== (x.note || "") || p.gl_reason !== x.gl_reason || !(p.created_at > x.created_at)) bak(`${adim} ${islem} karşılık ≠ ödeme`, [p, x], null); }
  let K = 0; const tur = {};
  for (const p of rows) if (p.kind === "out" && p.source === "") { const a = p.expense_open_minor, k = kr(kars.get(p.id)?.amount); if (a < 0 ? k !== 0 || p.gl_reason : k !== Math.max(0, kr(p.amount) - a)) bak(`${adim} ${islem} K≠P−A`, [kr(p.amount), a, k], "P−A"); K += k; if (k) tur[p.gl_reason] = (tur[p.gl_reason] || 0) + k; }
  // bakiye = satır toplamı (elle) = kart
  for (const m of M) { const el = rows.filter(x => x.account_id === m.id).reduce((t, x) => t + (["debt", "out"].includes(x.kind) ? 1 : -1) * kr(x.amount), 0); const kart = await g.kart(m.id);
    if (kr(kart.totals.balance) !== el) bak(`${adim} ${islem} bakiye`, kr(kart.totals.balance), el);
    const v = (await g.vade("")).filter(x => x.party === m.ad); const net = v.reduce((t, x) => t + (x.direction === "in" ? 1 : -1) * kr(x.amount), 0);
    if (net !== el) bak(`${adim} ${islem} Vade Takip net ≠ bakiye`, net, el);
    const eks = kart.ledger.reduce((t, l) => t + kr(l.debit) - kr(l.credit), 0); if (eks !== el) bak(`${adim} ${islem} ekstre`, eks, el);
  }
  if (adim % 10 === 0 || adim === N) {
    const d = g.defter(); let t = 0; for (const [k, v] of Object.entries(d)) if (/^(120|320|159|340|336|128)/.test(k)) t += v;
    const hep = rows.reduce((s, x) => s + (["debt", "out"].includes(x.kind) ? 1 : -1) * kr(x.amount), 0); if (t !== hep) bak(`${adim} defter cari ≠ bakiye`, [t, d], hep);
    const rap = await g.rapor("gider-turleri").catch(() => null); if (rap) { const i = rap.headers.indexOf("Tutar (KDV Hariç)"); const c = s => kr(String(s).replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "")); const top = rap.rows.reduce((s, x) => s + c(x[i]), 0); const fat = g.store.get("SELECT COALESCE(SUM(CAST(ROUND(try_payable*100) AS INTEGER)),0) AS m FROM invoices WHERE kind='purchase' AND status='issued'").m; if (top !== fat + K) bak(`${adim} Gider Raporu`, top, [fat, K]); say.rapor = (say.rapor || 0) + 1; }
    await g.mutabakat(`${adim} ${islem}`);
  }
};
const acikBorc = (m, date, haric = "") => { let b = 0; for (const x of g.satir(m.id)) if (x.date <= date && x.id !== haric && (!haric || x.source_id !== haric)) b += (["debt", "out"].includes(x.kind) ? 1 : -1) * kr(x.amount); return Math.max(0, -b); };
for (let i = 1; i <= N; i++) {
  const m = sec(M), z = r(), once = dok(); let ad = "", y;
  const odemeler = g.satir(m.id).filter(x => x.kind === "out" && x.source === ""); const p = odemeler.length ? sec(odemeler) : null;
  if (z < 0.17) { ad = "gider"; const t = para(), d = gun(), A0 = Math.min(kr(t), acikBorc(m, d)); y = await g.ham(m.id, { kind: "out", amount: t, date: d, expense: true, expenseCode: sec(TUR), note: sec(["", "Kira"]) }); if (y.status === 200 && !m.bag && kr(y.data.expenseWritten.open) !== A0) bak(`${i} A ölçümü`, [y.data.expenseWritten, d, t], A0); }
  else if (z < 0.25) { ad = "ödeme"; y = await g.ham(m.id, { kind: "out", amount: para(), date: gun() }); }
  else if (z < 0.37) { ad = "alacak"; y = await g.ham(m.id, { kind: "credit", amount: para(), date: gun() }); }
  else if (z < 0.43) { ad = "borç"; y = await g.ham(m.id, { kind: "debt", amount: para(), date: gun() }); }
  else if (z < 0.44) { ad = "satış"; try { await g.fatura("sale", m.id, sec([100, 1000, 250]), gun(), {}); m.bag = true; y = { status: 200 }; } catch (e) { y = { status: 409, data: e.message }; } }
  else if (z < 0.50 ) { ad = "alış"; try { const f = await g.fatura("purchase", m.id, para(), gun(), {}); m.fat.push(f.id); y = { status: 200 }; } catch (e) { y = { status: 409, data: e.message }; } }
  else if (z < 0.72 && p) { ad = "düzelt"; const b = {}; if (r() < 0.6) b.amount = String(para()); if (r() < 0.3) b.date = gun(); if (r() < 0.25) b.note = sec(["", "x"]); const isaretli = p.expense_open_minor >= 0;
    const q = r(); if (q < 0.25) b.expense = !isaretli; else if (q < 0.5) { b.expense = isaretli; if (isaretli) b.expenseCode = sec(TUR); }
    let h = null; if (r() < 0.2) { h = sec(M); if (h !== m) b.accountId = h.id; else h = null; }
    const A1 = h && !h.bag ? Math.min(kr(b.amount ?? p.amount), acikBorc(h, b.date || p.date)) : null;
    y = await g.duz(m.id, p.id, b); ad += JSON.stringify(b);
    if (y.status === 200) { const s = g.satir("").find(x => x.id === p.id); const kalir = b.expense ?? isaretli; if ((s.expense_open_minor >= 0) !== kalir) bak(`${i} işaret`, s.expense_open_minor, kalir); else if (kalir && isaretli && !h && s.expense_open_minor !== p.expense_open_minor) bak(`${i} A sabit değil`, s.expense_open_minor, p.expense_open_minor); else if (kalir && h && A1 !== null && s.expense_open_minor !== A1) bak(`${i} taşımada A`, [s.expense_open_minor, b, p], A1); } }
  else if (z < 0.80 && p) { ad = "sil+geri"; const e = dok(); y = await g.sil(m.id, p.id); if (y.status === 200) { if (g.satir("").some(x => x.id === p.id || x.source_id === p.id)) bak(`${i} silinmedi`, 1, 0); if (r() < 0.7) { const q = await g.geri(p.id); if (q.status !== 200) bak(`${i} geri`, q, 200); const sir = s => JSON.stringify(JSON.parse(s).sort((a, b) => a.id < b.id ? -1 : 1)); if (sir(e) !== sir(dok())) bak(`${i} geri yükleme aynı değil`, dok(), e); if (e !== dok()) say.siraFarki = (say.siraFarki || 0) + 1; } else cop.push(p.id); } }
  else if (z < 0.85 && cop.length) { ad = "geri"; const x = cop.splice(Math.floor(r() * cop.length), 1)[0]; y = await g.geri(x); if (y.status !== 200) cop.push(x); }
  else if (z < 0.91) { ad = "ofset"; const a = (await g.adaylar()).items.filter(() => r() < 0.6).slice(0, 5); if (!a.length) continue; y = await g.ofset(a.map(x => ({ entryId: x.entryId, amount: String(x.amount), expenseCode: sec(TUR) })));
    if (y.status === 200) { for (const w of y.data.written) { const e = a.find(x => x.entryId === w.entryId); const k = g.store.get("SELECT amount FROM account_entries WHERE source='expense' AND source_id=?", w.entryId); if (!k || kr(w.amount) !== kr(e.amount)) bak(`${i} ofset`, w, e); const son1 = (await g.adaylar(`?entryId=${w.entryId}`)).items[0]; if (son1.amount !== 0 || son1.code !== "closed") bak(`${i} ofsetten sonra aday kapanmadı`, son1, "closed"); } for (const s of y.data.skipped) { const e = a.find(x => x.entryId === s.entryId); if (e.code !== s.code) bak(`${i} atlama nedeni`, s, e); } if (y.data.written.length + y.data.skipped.length !== a.length) bak(`${i} ofset sayısı`, y.data, a.length); } }
  else if (z < 0.935) { ad = "kilit"; kilit = kilit ? "" : sec(["2026-06-30", "2026-07-31"]); await g.kilit(kilit); y = { status: 200 }; }
  else { ad = "mahsup"; const f = m.fat.length ? sec(m.fat) : null; if (!f) continue; const l = await g.api.get(`${I}/${f}/offsets`); const c = [...(l.data?.invoices || []).map(x => ({ ...x, tip: "invoice" })), ...(l.data?.entries || []).map(x => ({ ...x, tip: "entry" }))][0]; if (!say.mahsupBicim) { say.mahsupBicim = JSON.stringify(l.data).slice(0, 300); } if (!c) continue; y = await g.api.post(`${I}/${f}/offsets`, { counterType: c.tip, counterId: c.id, amount: String(Math.min(c.left ?? c.open ?? c.remaining, l.data.open ?? 1e9)), date: "2026-11-01" }); if (y.status === 200) m.bag = true; else say.mahsupRed = JSON.stringify([c, y.data]).slice(0, 400); }
  if (!y) continue;
  const k = ad.replace(/\{.*/, "") + (y.status === 200 ? "" : "!" + y.status + " " + (y.code || "")); say[k] = (say[k] || 0) + 1;
  if (y.status !== 200) { red++; if (dok() !== once) bak(`${i} ${ad} ${y.status} ama veri değişti`, dok(), once); }
  await denetle(i, ad); if (bulgu.length) { const m = M.find(q => true); for (const q of M) { const k = await g.kart(q.id); const v = (await g.vade("")).filter(x => x.party === q.ad); const net = v.reduce((t, x) => t + (x.direction === "in" ? 1 : -1) * kr(x.amount), 0); if (net === kr(k.totals.balance)) continue; not("CARİ", q.ad, "kilit", kilit, "bakiye", k.totals.balance, "vade", net); for (const x of g.satir(q.id)) not("  ", x.date, x.kind, x.amount, x.source, x.expense_open_minor, x.id.slice(-5), x.source_id.slice(-5), x.created_at.slice(11, 23)); not(JSON.stringify(v.map(x => [x.source, x.label, x.date, x.amount, x.direction]))); not(JSON.stringify(g.store.all("SELECT id, kind, issue_date, try_payable, status FROM invoices WHERE account_id=?", q.id))); not(JSON.stringify(g.store.all("SELECT * FROM invoice_offsets"))); } break; }
}
not(JSON.stringify(say, null, 0)); await son(g);
