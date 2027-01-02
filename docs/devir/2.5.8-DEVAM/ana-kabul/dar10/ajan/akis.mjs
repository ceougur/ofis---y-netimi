// node akis.mjs <ağaç> <çıktı> <tohum> <adet> [yalnız bu sıra noları: 3,7]  — gündelik akış: al / mal / ödeme tarih sırasıyla (günler ayrı); bazı ödemeler unutulup sonda yazılır; bazıları kutusuz yazılıp sonra kutulanır; sonda sil / geri / not / kaldır-koy
import { writeFileSync } from "node:fs";
const [agac, cikti, tohum, adet, yalniz = "", olay = "kutu"] = process.argv.slice(2);
const { bootGO, ACC } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
const gunu = g => new Date(Date.UTC(2026, 8, 1 + g)).toISOString().slice(0, 10);
function dogru(al, mal, odemeler) {
  const m = mal.map(x => ({ d: x.date, left: x.amount, no: x.no })).sort((a, b) => a.d.localeCompare(b.d));
  const para = al.map(x => ({ d: x.date, left: x.amount, para: true, no: x.no })).sort((a, b) => a.d.localeCompare(b.d));
  const out = {};
  for (const o of [...odemeler].sort((a, b) => a.date.localeCompare(b.date) || a.sira - b.sira)) {
    let rem = o.amount, pay = 0;
    for (const x of m) if (x.d <= o.date && x.no < o.an) { const k = Math.min(rem, x.left); x.left -= k; rem -= k; pay += k; }
    if (o.by === "mark") {
      rem -= Math.min(rem, para.filter(x => x.d <= o.date && x.no < o.an).reduce((s, x) => s + x.left, 0));
      for (const x of [...m, ...para].filter(x => x.d > o.date && x.no < o.an).sort((a, b) => a.d.localeCompare(b.d) || (a.para ? 1 : -1))) { const k = Math.min(rem, x.left); x.left -= k; rem -= k; pay += k; }
    }
    out[o.ad] = o.amount - pay;
  }
  return out;
}
const sonuc = [];
const nolar = yalniz ? yalniz.split(",").map(Number) : Array.from({ length: Number(adet) }, (_, i) => i);
for (const i of nolar) {
  let t = (Number(tohum) * 7919 + i * 104729 + 17) % 2147483648; const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; }; for (let k = 0; k < 5; k += 1) r();
  const sec = n => Math.floor(r() * n), tutar = () => 1000 * (1 + sec(15));
  const c = await go.cari(`Ortak ${i}`, "other");
  const nP = (olay === 'kutu' ? 2 : 3) + sec(2), gunler = Array.from({ length: 60 }, (_, g) => g); const al = [], mal = [], P = [], durumlar = [];
  const kalemler = [["al"], ["mal"], ...(r() < 0.3 ? [["al"]] : []), ...(r() < 0.4 ? [["mal"]] : []), ...Array.from({ length: nP }, () => ["ode"])].map(([tur]) => ({ tur, amount: tutar(), date: gunu(gunler.splice(sec(gunler.length), 1)[0]) })).sort((a, b) => a.date.localeCompare(b.date));
  const hal = () => Object.fromEntries(P.filter(p => p.var).map(p => [p.ad, p.by ? go.tutar(p.id) : null]));
  const kaydet = async adim => { const y = P.filter(p => p.var), tam = y.length > 0 && y.every(p => p.by); const d = tam ? dogru(al, mal, y) : null; durumlar.push({ adim, sonra: hal(), tam, dogru: d, ...(tam ? { bak: (await go.kart(c)).totals.balance, bek: -[...al, ...mal].reduce((s, x) => s + x.amount, 0) + y.reduce((s, p) => s + p.amount - d[p.ad], 0) } : {}) }); };
  let sira = 0, no = 0; const unutulan = []; const sozFark = [];
  const ekle = async (k, isaretli) => { const p = { ad: `P${P.length + 1}`, amount: k.amount, date: k.date, by: isaretli ? "create" : "", var: true, sira: (sira += 1), an: no };
    const once = hal(); const soz = isaretli ? (await go.api.get(`${ACC}/${c}/open-payable?date=${p.date}&amount=${p.amount}`)).data : null;
    p.id = (await go[isaretli ? "gider" : "odeme"](c, p.amount, p.date)).entryId; P.push(p); await kaydet(`${isaretli ? "gider" : "ode"} ${p.ad} ${p.date.slice(5)} ${p.amount}`); if (soz) sozBak(once, soz, p); };
  const sozBak = (once, soz, p) => { const s2 = hal(); const ot = P.filter(x => x !== p && x.var && x.by && once[x.ad] !== s2[x.ad]).map(x => `${x.date}|${once[x.ad]}|${s2[x.ad]}`).sort(), s = (soz.others || []).map(o => `${o.date}|${o.from}|${o.to}`).sort(); if (JSON.stringify(ot) !== JSON.stringify(s) || (soz.expense !== undefined && soz.expense !== s2[p.ad])) sozFark.push({ adim: durumlar.at(-1).adim, ot, s, e: [soz.expense, s2[p.ad]] }); };
  const kutu = async (p, on) => { const once = hal(); const soz = (await go.api.get(`${ACC}/${c}/open-payable?date=${p.date}&amount=${p.amount}&payment=${p.id}${on ? "" : "&box=clear"}`)).data; await go.duzelt(c, p.id, { kind: "out", amount: p.amount, date: p.date, expense: on, ...(on ? { expenseCode: "rent" } : {}) }); p.by = on ? "mark" : ""; p.an = no; await kaydet(`${on ? "kutu" : "kaldir"} ${p.ad}`); sozBak(once, soz, p); };
  for (const k of kalemler) {
    if (olay === 'ara' && r() < 0.35) { const b = P.filter(p => !p.by); if (b.length) await kutu(b[sec(b.length)], true); }
    if (k.tur === "al") { k.no = no++; al.push(k); await go.yaz(c, { kind: "in", amount: k.amount, date: k.date }); await kaydet(`al ${k.date.slice(5)} ${k.amount}`); }
    else if (k.tur === "mal") { k.no = no++; mal.push(k); await go.alis(c, k.amount, k.date); await kaydet(`mal ${k.date.slice(5)} ${k.amount}`); }
    else if (r() < 0.35) unutulan.push(k); else await ekle(k, r() < 0.65);
  }
  for (const k of unutulan) await ekle(k, r() < 0.5);
  const acik = P.filter(p => !p.by); while (acik.length) await kutu(acik.splice(sec(acik.length), 1)[0], true);
  const son = hal();
  const ikiz = []; // sil + geri yükle = hiç yapılmamış
  if (olay === "hepsi") {
    const secilen = P.filter(() => r() < 0.6), kar = l => { const a = [...l]; const o = []; while (a.length) o.push(a.splice(sec(a.length), 1)[0]); return o; };
    for (const p of kar(secilen)) { await go.sil(c, p.id); p.var = false; await kaydet(`sil ${p.ad}`); if (r() < 0.3) { const y = P.filter(x => x.var && x.by); if (y.length) { const q = y[sec(y.length)]; await go.duzelt(c, q.id, { kind: "out", amount: q.amount, date: q.date, note: `n${i}`, expense: true, expenseCode: "rent" }); await kaydet(`not ${q.ad}`); } } }
    for (const p of kar(secilen)) { await go.geriAl(p.id); p.var = true; await kaydet(`geri ${p.ad}`); }
    if (JSON.stringify(hal()) !== JSON.stringify(son)) ikiz.push({ tur: "sil+geri", son, simdi: hal() });
    const q = P[sec(P.length)], by = q.by, a = hal(); await kutu(q, false); await kutu(q, true); if (by === "mark" && JSON.stringify(hal()) !== JSON.stringify(a)) ikiz.push({ tur: "kaldır+koy", son: a, simdi: hal() });
  }
  sonuc.push({ i, al, mal, adim: durumlar.map(d => d.adim), durumlar, sozFark, ikiz });
}
await go.mutabakat("son");
const pair = go.store.get("SELECT COALESCE(SUM(amount),0) AS n FROM account_entries WHERE source='expense'").n, fat = sonuc.reduce((s, x) => s + x.mal.reduce((a, b) => a + b.amount, 0), 0);
writeFileSync(cikti, JSON.stringify(sonuc));
console.log(JSON.stringify({ agac: agac.split("/").pop(), adet: sonuc.length, sozFark: sonuc.filter(x => x.sozFark.length).length, ikiz: sonuc.filter(x => x.ikiz.length).length, sonYanlis: sonuc.filter(x => x.durumlar.at(-1).bak !== x.durumlar.at(-1).bek).length, h770: go.hesap("770"), satirlar: pair + fat }));
await go.server.close(); process.exit(0);
