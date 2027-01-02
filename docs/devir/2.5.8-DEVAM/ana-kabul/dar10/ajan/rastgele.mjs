// node rastgele.mjs <ağaç> <çıktı.json> <tohum> <adet> <kip>   kip: sade (al+mal önce, sonra ödeme işlemleri) | tarihli (kayıtlar tarih sırasıyla)
import { writeFileSync } from "node:fs";
const [agac, cikti, tohum, adet, kip = "sade"] = process.argv.slice(2);
const { bootGO, must, ACC } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
let t = Number(tohum);
const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const sec = n => Math.floor(r() * n);
const gunu = g => new Date(Date.UTC(2026, 8, 1 + g)).toISOString().slice(0, 10);
// Elle yazılmış ölçü: ödemeler tarih (sonra yazım) sırasıyla; önce o güne kadarki açık mal, (sonradan işaretli ise) artan o güne kadar alınan parada "kalır" = gider, kalanı sonra gelen mal / para.
function dogru(al, mal, odemeler) {
  const m = mal.map(x => ({ d: x.date, left: x.amount, no: x.no })).sort((a, b) => a.d.localeCompare(b.d));
  const para = al.map(x => ({ d: x.date, left: x.amount, para: true, no: x.no })).sort((a, b) => a.d.localeCompare(b.d));
  const out = new Map();
  for (const o of [...odemeler].sort((a, b) => a.date.localeCompare(b.date) || a.sira - b.sira)) {
    let rem = o.amount, pay = 0;
    for (const x of m) if (x.d <= o.date) { const k = Math.min(rem, x.left); x.left -= k; rem -= k; pay += k; }
    if (o.by === "mark") {
      rem -= Math.min(rem, para.filter(x => x.d <= o.date).reduce((s, x) => s + x.left, 0));
      for (const x of [...m, ...para].filter(x => x.d > o.date).sort((a, b) => a.d.localeCompare(b.d) || (a.para ? 1 : -1))) { const k = Math.min(rem, x.left); x.left -= k; rem -= k; pay += k; }
    }
    out.set(o.ad, o.amount - pay);
  }
  return out;
}
const sonuc = [];
for (let i = 0; i < Number(adet); i += 1) {
  const c = await go.cari(`Ortak ${i}`, "other");
  const tutar = () => 1000 * (1 + sec(16));
  const ufuk = kip === "gun" ? 4 : 30;
  const al = Array.from({ length: 1 + sec(2) }, () => ({ amount: tutar(), date: gunu(sec(Math.ceil(ufuk / 3))) }));
  const mal = Array.from({ length: 1 + sec(2) }, () => ({ amount: tutar(), date: gunu(sec(ufuk)) }));
  for (const x of al) await go.yaz(c, { kind: "in", ...x });
  for (const x of mal) await go.alis(c, x.amount, x.date);
  const P = []; const adim = []; let sira = 0;
  const hal = () => Object.fromEntries(P.filter(p => p.var).map(p => [p.ad, p.by ? go.tutar(p.id) : null]));
  const on = async (q) => { const a = await go.api.get(`${ACC}/${c}/open-payable?${q}`); return a.data ?? a; };
  const N = 3 + sec(6);
  let sozFark = [];
  const durumlar = [];
  for (let k = 0; k < N || P.some(p => p.var && !p.by) || P.some(p => !p.var && p.don); k += 1) {
    const canli = P.filter(p => p.var), olu = P.filter(p => !p.var && p.don);
    let ne = k >= N ? (olu.length ? "geri" : "kutu") : ["gider", "gider", "ode", "kutu", "kutu", "kaldir", "sil", "geri", "not"][sec(9)];
    if (P.length < 2) ne = r() < 0.6 ? "gider" : "ode";
    const once = hal(); let soz = null, hedef = null;
    if (ne === "gider" || ne === "ode") {
      if (P.length >= 4) { ne = "not"; } else {
        const p = { ad: `P${P.length + 1}`, amount: tutar(), date: gunu(sec(ufuk)), by: ne === "gider" ? "create" : "", var: true, sira: (sira += 1) };
        if (ne === "gider") soz = await on(`date=${p.date}&amount=${p.amount}`);
        p.id = (await go[ne === "gider" ? "gider" : "odeme"](c, p.amount, p.date)).entryId; P.push(p); hedef = p;
      }
    }
    if (ne === "kutu") { const l = canli.filter(p => !p.by); if (!l.length) continue; hedef = l[sec(l.length)]; soz = await on(`date=${hedef.date}&amount=${hedef.amount}&payment=${hedef.id}`); await go.duzelt(c, hedef.id, { kind: "out", amount: hedef.amount, date: hedef.date, expense: true, expenseCode: "rent" }); hedef.by = "mark"; }
    if (ne === "kaldir") { const l = canli.filter(p => p.by); if (!l.length) continue; hedef = l[sec(l.length)]; soz = await on(`date=${hedef.date}&amount=${hedef.amount}&payment=${hedef.id}&box=clear`); await go.duzelt(c, hedef.id, { kind: "out", amount: hedef.amount, date: hedef.date, expense: false }); hedef.by = ""; }
    if (ne === "sil") { if (!canli.length) continue; hedef = canli[sec(canli.length)]; await go.sil(c, hedef.id); hedef.var = false; hedef.don = kip !== "silkal"; }
    if (ne === "geri") { if (!olu.length) continue; hedef = olu[sec(olu.length)]; await go.geriAl(hedef.id); hedef.var = true; }
    if (ne === "not") { const l = canli.filter(p => p.by); if (!l.length) continue; hedef = l[sec(l.length)]; await go.duzelt(c, hedef.id, { kind: "out", amount: hedef.amount, date: hedef.date, note: `n${k}`, expense: true, expenseCode: r() < 0.5 ? "rent" : "other" }); }
    if (!hedef) continue;
    const sonra = hal();
    adim.push(`${ne} ${hedef.ad}${ne === "gider" || ne === "ode" ? ` ${hedef.date.slice(5)} ${hedef.amount}` : ""}`);
    const yasayan = P.filter(p => p.var), tam = yasayan.every(p => p.by), dg = tam ? dogru(al, mal, yasayan) : null;
    durumlar.push({ adim: adim.at(-1), sonra, tam, dogru: tam ? Object.fromEntries(yasayan.map(p => [p.ad, dg.get(p.ad)])) : null });
    if (soz) {
      const ot = P.filter(p => p !== hedef && p.var && p.by && once[p.ad] !== sonra[p.ad]).map(p => `${p.date}|${p.amount}|${once[p.ad]}|${sonra[p.ad]}`).sort();
      const s = (soz.others || []).map(o => `${o.date}|${o.amount}|${o.from}|${o.to}`).sort();
      if (JSON.stringify(ot) !== JSON.stringify(s) || (ne === "kutu" && soz.expense !== sonra[hedef.ad])) sozFark.push({ adim: adim.at(-1), yazilan: ot, soz: s, gider: [soz.expense, sonra[hedef.ad]] });
      if (ne === "kutu" && soz.received !== undefined && P.filter(p => p.var).every(p => p.by)) { /* borç olarak kalacak alınan para: bütün ödemeler işaretliyse alınanın tamamı */
        const b = al.reduce((s2, x) => s2 + x.amount, 0); if (soz.received && soz.received > b) sozFark.push({ adim: adim.at(-1), received: soz.received, alinan: b }); }
    }
  }
  const canli = P.filter(p => p.var);
  const d = dogru(al, mal, canli);
  const son = hal();
  const kart = (await go.kart(c)).totals;
  const bekBak = -al.reduce((s, x) => s + x.amount, 0) - mal.reduce((s, x) => s + x.amount, 0) + canli.reduce((s, p) => s + p.amount - d.get(p.ad), 0);
  sonuc.push({ i, al, mal, P: canli.map(p => `${p.ad} ${p.date} ${p.amount} ${p.by}`), adim, durumlar, son, dogru: Object.fromEntries(d), bakiye: kart.balance, bekBak, sozFark });
}
const pair = go.store.get("SELECT COALESCE(SUM(amount),0) AS n FROM account_entries WHERE source='expense'").n;
// A + K = P denetimi
const bozuk = go.store.all("SELECT e.id FROM account_entries e WHERE e.kind='out' AND e.expense_open_minor>=0 AND CAST(ROUND(e.amount*100) AS INTEGER) <> e.expense_open_minor + COALESCE((SELECT SUM(CAST(ROUND(p.amount*100) AS INTEGER)) FROM account_entries p WHERE p.source='expense' AND p.source_id=e.id),0)").length;
await go.mutabakat("son");
writeFileSync(cikti, JSON.stringify(sonuc));
const yanlis = sonuc.filter(s => JSON.stringify(s.son) !== JSON.stringify(s.dogru) ).length;
console.log(JSON.stringify({ agac: agac.split("/").pop(), adet: sonuc.length, yanlis, bakiyeYanlis: sonuc.filter(s => s.bakiye !== s.bekBak).length, sozFark: sonuc.filter(s => s.sozFark.length).length, pair, h770: go.hesap("770"), bozuk }));
await go.server.close();
process.exit(0);
