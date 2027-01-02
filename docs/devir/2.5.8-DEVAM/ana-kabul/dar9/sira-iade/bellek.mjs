// node bellek.mjs <tohum> <adet> <tek|iki|iki+|iade> <örnek>
const B = "/tmp/claude-0/s/464153500745/scratchpad/kabul258"; const [tohum, adet, tur, orn] = process.argv.slice(2);
const Q = { yeni: (await import(`${B}/rapor4/server/lib/obligation-queue.mjs`)).buildObligations, once: (await import(`${B}/dar7-agac/server/lib/obligation-queue.mjs`)).buildObligations, eski: (await import(`${B}/teklif-sunucu/eski/server/lib/obligation-queue.mjs`)).buildObligations };
let st = Number(tohum) * 7919 + 13; const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return ((st >> 8) / 8388608) % 1; };
const R = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[R(0, a.length - 1)];
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 864e5).toISOString().slice(0, 10);
const C = {}; const say = k => (C[k] = (C[k] || 0) + 1); const gor = {};
function girdi(ops, gunOf = x => x.d, today = gun(140)) {
  const lines = [], invoices = [], dueDates = new Map(); let i = 0;
  for (const x of ops) {
    i++; const date = gunOf(x, i); const at = `${date}T09:00:${String(i % 60).padStart(2, "0")}.${String(i).padStart(3, "0")}Z`; const L = (origin, kind, debit, credit, ek = {}) => lines.push({ id: x.id, origin, kind, date, at, debit, credit, label: kind, ...ek });
    const a = x.amt;
    if (x.k === "sale") { invoices.push({ id: x.id, kind: "sale", status: "issued", payable: a, dueDate: x.due, planId: "", issuedAt: at }); L("invoice", "debt", a, 0, { sourceId: x.id }); }
    if (x.k === "purchase") { invoices.push({ id: x.id, kind: "purchase", status: "issued", payable: a, dueDate: x.due, planId: "", issuedAt: at }); L("invoice", "credit", 0, a, { sourceId: x.id }); }
    if (x.k === "ret") { const s = ops.find(y => y.id === x.f).k === "sale"; invoices.push({ id: x.id, kind: s ? "sale_return" : "purchase_return", status: "issued", payable: a, dueDate: "", planId: "", originalId: x.f, issuedAt: at }); L("invoice", s ? "credit" : "debt", s ? 0 : a, s ? a : 0, { sourceId: x.id }); }
    if (x.k === "in") L("account", "in", 0, a); if (x.k === "out") L("account", "out", a, 0);
    if (x.k === "debt") { L("account", "debt", a, 0); dueDates.set(x.id, x.due); } if (x.k === "credit") { L("account", "credit", 0, a); dueDates.set(x.id, x.due); }
    if (x.k === "chin") L("cheque", "in", 0, a); if (x.k === "chout") L("cheque", "out", a, 0);
    if (x.k === "stin") L("stock", "in", 0, a, { stockReason: "return", sourceId: `m-${x.id}` }); if (x.k === "stout") L("stock", "debt", a, 0, { stockReason: "preturn", sourceId: `m-${x.id}` });
  }
  return { lines, invoices, dueDates, today };
}
const oz = (r, ops) => { const o = {}; for (const i of r.items) { const k = i.lineId || i.key || i.kind; o[k] = Math.round(((o[k] || 0) + (i.side === "receivable" ? 1 : -1) * i.remaining) * 100) / 100; } for (const k in o) if (!o[k]) delete o[k]; const f = {}; for (const x of ops) if (x.k === "sale" || x.k === "purchase") f[x.id] = r.invoices.get(x.id).open; return { o: Object.fromEntries(Object.entries(o).sort()), f, g: r.overdue(gun(140)).amount }; };
const yaz = ops => "      " + ops.map(x => `${x.d.slice(5)} ${x.k}#${x.id}${x.f ? `→${x.f}` : ""} ${x.amt}${x.due ? ` v${x.due.slice(2)}` : ""}`).join(" | ");
const bildir = (k, ops, ...v) => { say(k); gor[k] = (gor[k] || 0) + 1; if (gor[k] <= Number(orn)) { console.log(`[${k}]`, ...v.map(x => JSON.stringify(x))); console.log(yaz(ops)); } };
const es = (a, b) => JSON.stringify(a) === JSON.stringify(b);
for (let h = 0; h < Number(adet); h++) {
  const ops = []; let n = 0; const fat = []; let d0 = R(2, 10);
  for (let g = R(2, 5); g > 0; g--, d0 += R(1, 30)) for (let j = R(1, 4); j > 0; j--) {
    const d = gun(d0), id = `x${++n}`, amt = R(1, 9) * 100, due = gun(d0 + pick([0, 10, 30, 60, 120])); const s = tur === "tek" ? "r" : pick(["r", "p"]); const z = rnd(); const c = tur === "iki" || tur === "iade" ? 0 : rnd();
    if (z < .5) { const k = c > .8 && tur !== "tek" ? (s === "r" ? "debt" : "credit") : c > .8 ? "debt" : s === "r" ? "sale" : "purchase"; ops.push({ d, k, id, amt, due }); if (k === "sale" || k === "purchase") fat.push({ id, kalan: amt }); if (rnd() < .3) ops.push({ d, k: s === "r" ? "in" : "out", id: `y${n}`, amt }); }
    else if ((tur === "iade" || tur === "tek") && z > .8 && fat.length) { const f = pick(fat); if (f.kalan < 100) continue; const a = R(1, f.kalan / 100) * 100; f.kalan -= a; ops.push({ d, k: "ret", id, f: f.id, amt: a }); }
    else ops.push({ d, k: c > .85 ? (s === "r" ? "stin" : "stout") : c > .7 ? (s === "r" ? "chin" : "chout") : s === "r" ? "in" : "out", id, amt });
  }
  const sinif = x => (["sale", "purchase", "debt", "credit"].includes(x.k) ? 0 : 1);
  ops.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : sinif(a) - sinif(b)));
  const r = {}; for (const q in Q) r[q] = oz(Q[q](girdi(ops)), ops);
  say("toplam");
  const bal = ops.reduce((s, x) => s + (["sale", "debt", "out", "chout", "stout"].includes(x.k) || (x.k === "ret" && ops.find(y => y.id === x.f).k === "purchase") ? x.amt : -x.amt), 0);
  const fatT = new Set(ops.filter(x => x.k === "sale" || x.k === "purchase").map(x => x.id));
  for (const q in Q) { const top = Object.values(r[q].o).reduce((a, b) => a + b, 0); if (Math.abs(top - bal) > .01) q === "yeni" ? bildir("Σ≠bakiye", ops, top, bal, r[q]) : say(`Σ≠bakiye ${q}`); }
  const asan = q => [...fatT].filter(id => Math.abs(r[q].o[id] || r[q].o[`l-${id}`] || 0) > r[q].f[id] + .01);
  for (const q in Q) { const a = asan(q); if (a.length) q === "yeni" ? bildir(`takvim>liste yeni${asan("once").length ? "" : " GERİLEME"}`, ops, a, r.yeni, r.once) : say(`takvim>liste ${q}`); }
  const iki = ops.some(x => ["purchase", "credit", "out", "chout", "stout"].includes(x.k)) && ops.some(x => ["sale", "debt", "in", "chin", "stin"].includes(x.k));
  for (const q of ["once", "eski"]) { if (!iki && !es(r.yeni, r[q])) bildir(`tek yön ${q}`, ops, r.yeni, r[q]); if (!es(r.yeni.f, r[q].f)) bildir(`liste farkı ${q}`, ops, r.yeni, r[q]); if (r.yeni.g > r[q].g) say(`gec arttı ${q}`); if (r.yeni.g < r[q].g) say(`gec azaldı ${q}`); }
  // her olay kendi gününde (aynı sıra) = aynı gün
  if (tur !== "iade" && tur !== "tek") {
    const ix = new Map(ops.map((x, i) => [x.id, i])); // günleri sıkıştır: gün sırası korunur, olaylar ayrı günlerde
    const taban = ops.map((x, i) => i); const yeniGun = x => { const i = ix.get(x.id); return gun(-400 + taban[i]); };
    const ya = {}; for (const q in Q) { const vadeli = ops.map(x => ({ ...x, due: x.due })); ya[q] = oz(Q[q](girdi(vadeli, yeniGun)), ops); }
    // ödemenin kendi günü vadesidir (avans): yalnız iki yanda boşta para yoksa karşılaştırılır
    if (!es(ya.yeni, r.yeni)) bildir("ayrı gün≠aynı gün yeni", ops, { ayni: r.yeni, ayri: ya.yeni }); for (const q of ["once", "eski"]) if (!es(ya[q], r[q])) say(`ayrı gün≠aynı gün ${q}`);
  }
}
console.log(JSON.stringify(C));
