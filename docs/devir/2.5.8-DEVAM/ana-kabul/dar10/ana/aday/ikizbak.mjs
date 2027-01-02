// S-258-35 (Gider Ödemesi sırası) — tohumlu rastgele dizi. Kullanım: node dizi.mjs <ağaç> <tohum> <adet> <aile A|B> <çıktı.json> [ilk]. Aynı süreçte bugünkü kod ("") ve iki yol (GS_YOL 1 / 2); ölçüler bugünkü kodla
// A: önce bütün kayıtlar (hepsi işaretsiz), sonra kutular KARIŞIK sırada (arada kaldır / yeniden işaretle). Ölçü R1: aynı kayıtlar, kutular eskiden yeniye bir kez.
// B: işaretleme, kaldırma, düzeltme, silme, geri yükleme, iade, kilit arada. Ölçü R1: aynı işlemler kutusuz, sonda eskiden yeniye işaretlenir; R2: son hâldeki kayıtlar tarih sırasıyla, baştan işaretli.
import { writeFileSync } from "node:fs";
const [ROOT, seedText, countText, FAM, OUT, firstText = "0"] = process.argv.slice(2);
const { boot } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
let state = 0;
const rnd = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = list => list[int(0, list.length - 1)];
const TODAY = "2026-12-20";
const side = await boot({ now: { time: `${TODAY}T10:00:00+03:00` } });
const { api, store } = side;
// Yazım kapısının bütün şirketi yeniden sayması rastgele dizide süreyi dört katına çıkarır; KAPI=1 ile açık kalır (örneklem ayrıca kapı açıkken koşulur).
if (process.env.KAPI !== "1") {
  const undo = store.addCommitGuard({ check() {} });
  const indexOf = Array.prototype.indexOf;
  let guards = null;
  Array.prototype.indexOf = function yakala(...args) { guards ||= this; return indexOf.apply(this, args); };
  try { undo(); } finally { Array.prototype.indexOf = indexOf; }
  guards.length = 0;
}
const ACC = "/api/workspace/accounts";
const day = () => { const d = new Date(Date.UTC(2026, 8, 1 + int(0, 95))); return d.toISOString().slice(0, 10); };
const tutar = () => int(1, 24) * 500 + (rnd() < 0.1 ? 0.35 : 0);
const lines = (qty, unitPrice) => [{ name: "Mal", qty, unitPrice, vatRate: 0, discountRate: 0 }];
const pay0 = { cash: [], cheques: [], endorse: [], rest: "open" };

function plan(fam) {
  const ops = [];
  let n = 0;
  const pays = [], debts = [], sales = [], buys = [];
  const add = op => { ops.push(op); return op.key; };
  const key = () => `k${(n += 1)}`;
  const opening = rnd() < 0.25 ? { amount: tutar(), side: rnd() < 0.7 ? "credit" : "debt" } : null;
  const total = int(5, 11);
  const order = [];
  for (let i = 0; i < total; i += 1) order.push(day());
  if (rnd() < 0.7) order.sort();
  const kinds = ["in", "in", "alis", "alis", "credit", "credit", "out", "out", "out", "out", "satis", "debt", "cek"];
  const dense = rnd() < 0.7; // konu "bize para vermiş kişi": dizilerin çoğu alınan parayla başlar, ikinci kayıt borcumuzdur
  let no = 0;
  const base = () => {
    const date = order.shift();
    no += 1;
    const type = dense && no === 1 ? "in" : dense && no === 2 ? pick(["alis", "credit"]) : pick(kinds);
    const k = key();
    if (type === "out") { const marked = fam === "B" && rnd() < 0.5; const link = fam === "B" && !marked && buys.length && rnd() < 0.15 ? pick(buys) : ""; add({ op: "out", key: k, date, amount: tutar(), marked, link }); if (!link) pays.push(k); return; }
    add({ op: type, key: k, date, amount: tutar() });
    if (type === "alis") buys.push(k);
    if (type === "satis") sales.push(k);
    if (["credit", "debt", "in"].includes(type)) debts.push(k);
  };
  if (fam === "A") {
    while (order.length) base();
    const want = pays.filter(() => rnd() < 0.85);
    if (pays.length && rnd() < 0.2) add({ op: "yaz", key: pick(pays) }); // Karşılığını Yaz
    const mix = want.map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    for (const k of mix) { add({ op: "mark", key: k }); if (rnd() < 0.2) { const z = pick(mix); add({ op: "unmark", key: z }); } }
    for (const k of mix.slice().reverse()) add({ op: "mark", key: k });
    return { opening, ops };
  }
  const locked = rnd() < 0.15;
  let extra = int(3, 8);
  while (order.length || extra > 0) {
    if (order.length && (extra <= 0 || rnd() < 0.6)) { base(); continue; }
    extra -= 1;
    const roll = rnd();
    if (roll < 0.45 && pays.length) add({ op: rnd() < 0.75 ? "mark" : "unmark", key: pick(pays) });
    else if (roll < 0.55 && pays.length) add({ op: "edit", key: pick(pays), ...(rnd() < 0.5 ? { amount: tutar() } : { date: day() }) });
    else if (roll < 0.7 && debts.length) add({ op: "edit", key: pick(debts), ...(rnd() < 0.4 ? { amount: tutar() } : { date: day() }) });
    else if (roll < 0.78 && pays.length) add({ op: "del", key: pick(pays) });
    else if (roll < 0.85 && debts.length) add({ op: "del", key: pick(debts) });
    else if (roll < 0.93) add({ op: "restore" });
    else if (buys.length) add({ op: "iade", key: key(), of: pick(buys), date: day(), share: pick([0.25, 0.5, 1]) });
  }
  if (locked) add({ op: "lock", date: day() });
  const late = pays.filter(() => rnd() < 0.6);
  for (const k of late) add({ op: "mark", key: k });
  return { opening, ops, locked };
}

let serial = 0;
let seriNo = 0;
// Geriye tarihli belge: numara ile tarih sırası uyuşmalı kuralına takılmasın diye her belge ayrı seride.
const seri = async () => { seriNo += 1; const r = await api.put("/api/workspace/invoices/settings", { series: { paper: (12960 + seriNo).toString(36).toUpperCase().padStart(3, "0") } }); if (r.status !== 200) throw new Error(`seri ${r.status}`); };
const must = (r, what) => { if (r.status !== 200 && r.status !== 201) throw new Error(`${what} ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); return r.data; };
class Cari {
  constructor() { this.ids = new Map(); this.meta = new Map(); this.trash = []; this.ret = []; }
  async open(opening) {
    serial += 1;
    this.id = must(await api.post(ACC, { name: `Kişi ${serial}`, type: "supplier", registeredOn: "2026-08-15", ...(opening ? { openingBalance: String(opening.amount), openingSide: opening.side } : {}) }), "cari").id;
  }
  async put(k, body) {
    const m = this.meta.get(k);
    const next = { kind: m.kind, amount: String(body.amount ?? m.amount), date: body.date ?? m.date, note: k, method: "cash", cashForce: true, ...(body.expense !== undefined ? { expense: body.expense, ...(body.expense ? { expenseCode: "rent" } : {}) } : {}) };
    const r = await api.put(`${ACC}/${this.id}/entries/${this.ids.get(k)}`, next);
    if (r.status === 200) { m.amount = body.amount ?? m.amount; m.date = body.date ?? m.date; if (body.expense !== undefined) m.marked = body.expense; } else this.ret.push(`${k}:${r.status}:${r.code || ""}`);
    return r.status === 200;
  }
  async run(op, { marks = true } = {}) {
    const k = op.key;
    if (["in", "out", "credit", "debt"].includes(op.op)) {
      const marked = Boolean(op.marked && marks);
      const r = await api.post(`${ACC}/${this.id}/entries`, { kind: op.op, amount: String(op.amount), date: op.date, note: k, method: "cash", cashForce: true, similarOk: true, ...(marked ? { expense: true, expenseCode: "rent" } : {}), ...(op.link && this.ids.get(op.link) ? { invoiceId: this.ids.get(op.link) } : {}) });
      if (r.status !== 200) { this.ret.push(`${k}:${r.status}:${r.code || ""}`); if (!op.link) return; return this.run({ ...op, link: "" }, { marks }); }
      this.ids.set(k, r.data.entryId);
      this.meta.set(k, { kind: op.op, amount: op.amount, date: op.date, marked, want: Boolean(op.marked), link: op.link || "", alive: true, n: this.meta.size });
    } else if (op.op === "alis" || op.op === "satis") {
      serial += 1;
      if (op.op === "satis") await seri();
      const d = must(await api.post("/api/workspace/invoices", { kind: op.op === "alis" ? "purchase" : "sale", accountId: this.id, issueDate: op.date, ...(op.op === "alis" ? { number: `F${serial}` } : {}), lines: lines(4, op.amount / 4), payment: pay0, force: true, cashForce: true }), op.op);
      const inv = must(await api.get(`/api/workspace/invoices/${d.id}`), "oku");
      this.ids.set(k, d.id);
      this.meta.set(k, { kind: op.op, amount: op.amount, date: op.date, line: inv.lines[0].id, alive: true, n: this.meta.size });
    } else if (op.op === "cek") {
      serial += 1;
      const d = must(await api.post("/api/workspace/cheques", { direction: "out", instrument: "cheque", serialNo: `V${serial}`, bank: "Akbank", amount: String(op.amount), issueDate: op.date, dueDate: "2027-01-15", accountId: this.id }), "çek");
      this.meta.set(k, { kind: "cek", amount: op.amount, date: op.date, alive: true, n: this.meta.size }); this.ids.set(k, d.id);
    } else if (op.op === "iade") {
      const m = this.meta.get(op.of);
      const date = op.date < m.date ? m.date : op.date;
      await seri();
      const r = await api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: this.id, originalId: this.ids.get(op.of), issueDate: date, lines: [{ originLineId: m.line, ...lines(4 * op.share, m.amount / 4)[0] }], payment: pay0, force: true, cashForce: true });
      if (r.status === 200) this.meta.set(k, { kind: "iade", of: op.of, share: op.share, date, alive: true, n: this.meta.size }); else this.ret.push(`${k}:${r.status}`);
    } else if (op.op === "mark" || op.op === "unmark") {
      const m = this.meta.get(k);
      if (!m?.alive || m.off) return;
      const to = op.op === "mark";
      m.want = to;
      if (marks && m.marked !== to) await this.put(k, { expense: to });
    } else if (op.op === "yaz") {
      const item = (await api.get(`${ACC}/expense-candidates?entryId=${this.ids.get(k)}`)).data.items?.[0];
      if (!item || item.code) return;
      must(await api.post(`${ACC}/expense-offsets`, { items: [{ entryId: item.entryId, amount: item.amount, expenseCode: "rent" }] }), "karşılığını yaz");
      Object.assign(this.meta.get(k), { marked: true, off: true });
    } else if (op.op === "edit") {
      if (this.meta.get(k)?.alive) await this.put(k, op);
    } else if (op.op === "del") {
      const m = this.meta.get(k);
      if (!m?.alive) return;
      const r = await api.del(`${ACC}/${this.id}/entries/${this.ids.get(k)}?cashForce=1`);
      if (r.status === 200) { m.alive = false; this.trash.push(k); } else this.ret.push(`${k}:${r.status}`);
    } else if (op.op === "restore") {
      const k2 = this.trash.pop();
      if (!k2) return;
      const item = store.get("SELECT id FROM trash WHERE ref = ? AND restored_at IS NULL", this.ids.get(k2)) ;
      const r = await api.post("/api/admin/trash/restore", { id: item.id, cashForce: true });
      if (r.status === 200) this.meta.get(k2).alive = true; else this.ret.push(`geri ${k2}:${r.status}`);
    } else if (op.op === "lock") must(await api.put("/api/admin/period-lock", { lockedUntil: op.date, force: true }), "kilit");
  }
  async markAll(want) {
    const list = [...this.meta].filter(([k, m]) => m.kind === "out" && m.alive && want.has(k)).sort(([, a], [, b]) => (a.date === b.date ? a.n - b.n : a.date < b.date ? -1 : 1));
    for (const [k] of list) await this.put(k, { expense: true });
  }
  async sonuc() {
    const t = must(await api.get(`${ACC}/${this.id}`), "kart").totals;
    const gider = {};
    for (const [k, m] of this.meta) if (m.kind === "out" && m.alive) {
      const row = store.get("SELECT amount, expense_open_minor AS a FROM account_entries WHERE id = ?", this.ids.get(k));
      const pair = store.get("SELECT COALESCE(SUM(amount), 0) AS n, COUNT(*) AS c FROM account_entries WHERE source = 'expense' AND source_id = ?", this.ids.get(k));
      gider[k] = row.a < 0 ? null : Math.round(pair.n * 100);
      if (row.a >= 0 && Math.round(pair.n * 100) !== Math.max(0, Math.round(row.amount * 100) - row.a)) throw new Error("karşılık ≠ P − A");
      if (row.a < 0 && pair.c) throw new Error("işaretsizde karşılık");
    }
    return { bakiye: Math.round(t.balance * 100), gecikmis: Math.round(t.overdueDebt * 100), gider };
  }
}
const say = { toplam: 0, hata: 0 };
const out = [];
const t0 = Date.now();
for (let i = Number(firstText); i < Number(firstText) + Number(countText); i += 1) {
  state = (Number(seedText) * 100003 + i * 7919) | 0;
  const p = plan(FAM);
  // TARIH=1: yalnız alış / Alacak Yaz satırının tarihi değişen diziler (öbürlerinde "1:kutu" ile "1" aynı kod yoludur).
  if (process.env.TARIH === "1" && !p.ops.some(op => op.op === "edit" && op.date && p.ops.some(x => x.key === op.key && ["credit", "alis"].includes(x.op)))) continue;
  const row = { i, p };
  try {
    let v = null;
    for (const yol of (process.env.YOLLAR || ",1,2").split(",")) {
      [process.env.GS_YOL, process.env.GS_TET = ""] = yol.split(":"); // "1:mark+putdebt": yol ve hangi işlemlerde çalıştığı
      const c = new Cari(); await c.open(p.opening);
      for (const op of p.ops) await c.run(op);
      if (p.locked) must(await api.put("/api/admin/period-lock", { lockedUntil: "", force: true }), "kilit kalkar");
      row[`v${yol}`] = await c.sonuc();
      c.ret = [...c.ret];
      // İKİZ: geri alınan işlem (kutuyu çevirip geri çevirmek; borcun tarihini ileri alıp geri almak) hiç yapılmamış gibi mi?
      if (FAM === "B") {
        const ayni = async () => JSON.stringify(await c.sonuc());
        const once = await ayni();
        const list = f => [...c.meta].filter(([, m]) => m.alive && f(m)).map(([k]) => k);
        const o = list(m => m.kind === "out" && !m.link)[0], b = list(m => m.kind === "credit")[0];
        row[`ikiz${yol}`] = [];
        if (o) { const m = c.meta.get(o).marked; const s1 = await c.put(o, { expense: !m }); console.log(o, m, 'önce', once); console.log('  çevrildi', s1, await ayni()); const s2 = await c.put(o, { expense: m }); console.log('  geri', s2, await ayni()); row[`ikiz${yol}`].push(once === await ayni()); }
        const ara = await ayni();
        if (b) { const d = c.meta.get(b).date; if (await c.put(b, { date: "2026-12-10" }) && await c.put(b, { date: d })) row[`ikiz${yol}`].push(ara === await ayni()); }
        // Geriye tarihli işaretli ödeme yazılıp silinir.
        const son = await ayni();
        await c.run({ op: "out", key: "ikiz", date: "2026-09-25", amount: 5000, marked: true });
        if (c.ids.has("ikiz")) { await c.run({ op: "del", key: "ikiz" }); c.meta.delete("ikiz"); c.trash.pop(); row[`ikiz${yol}`].push(son === await ayni()); }
      }
      if (!yol) { v = c; row.ret = c.ret; } else if (JSON.stringify(c.ret) !== JSON.stringify(row.ret)) row.retFark = c.ret;
    }
    process.env.GS_YOL = "";
    const isaretli = new Set([...v.meta].filter(([, m]) => m.kind === "out" && m.alive && m.marked).map(([k]) => k));
    const r1 = new Cari(); await r1.open(p.opening);
    for (const op of p.ops) if (op.op !== "lock") await r1.run(op, { marks: false });
    await r1.markAll(isaretli);
    row.r1 = await r1.sonuc();
    // Yeni kodun kendi "eskiden yeniye" sonucu: sıra bağımsızlığının ölçüsü.
    if (process.env.YENI_SIRA === "1") for (const yol of (process.env.YOLLAR || "").split(",").filter(Boolean)) {
      [process.env.GS_YOL, process.env.GS_TET = ""] = yol.split(":");
      const n = new Cari(); await n.open(p.opening);
      for (const op of p.ops) if (op.op !== "lock") await n.run(op, { marks: false });
      await n.markAll(isaretli);
      row[`n${yol}`] = await n.sonuc();
    }
    process.env.GS_YOL = "";
    const r2 = new Cari(); await r2.open(p.opening);
    const live = [...v.meta].filter(([, m]) => m.alive).sort(([, a], [, b]) => (a.date === b.date ? a.n - b.n : a.date < b.date ? -1 : 1));
    for (const [k, m] of live) await r2.run({ op: m.kind, key: k, amount: m.amount, date: m.date, marked: isaretli.has(k), link: m.link, of: m.of, share: m.share });
    row.r2 = await r2.sonuc();
  } catch (error) { row.hata = String(error.message).slice(0, 300); say.hata += 1; await api.put("/api/admin/period-lock", { lockedUntil: "", force: true }); }
  say.toplam += 1;
  out.push(row);
}
writeFileSync(OUT, JSON.stringify(out));
console.log(JSON.stringify({ ...say, sn: Math.round((Date.now() - t0) / 1000) }));
process.exit(0);
