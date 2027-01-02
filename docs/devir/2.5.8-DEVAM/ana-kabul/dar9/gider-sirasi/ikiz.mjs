// node ikiz.mjs <ağaç> <tohum> <adet> — yap + geri al ikizi: durum öncesi ve sonrası aynı mı (kutu koy/kaldır, ekle/sil, sil/geri yükle)
const [, , agac, tohum, adet] = process.argv;
const { bootGO, ACC } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
let t = Number(tohum) * 7919 + 17;
const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const sec = a => a[Math.floor(r() * a.length)];
const gun = (a, b) => new Date(Date.UTC(2026, 8, a + Math.floor(r() * (b - a)))).toISOString().slice(0, 10);
const tutar = () => 1000 * (1 + Math.floor(r() * 16));
const govde = (k, m) => ({ kind: "out", amount: k.a, date: k.d, expense: m, ...(m ? { expenseCode: "rent" } : {}) });
const say = {};
for (let i = 0; i < Number(adet); i += 1) {
  const c = await go.cari(`I${i}`, "other"); const iz = []; const od = [];
  for (let j = 1 + Math.floor(r() * 2); j > 0; j -= 1) { const k = { a: tutar(), d: gun(1, 35) }; await go.yaz(c, { kind: "in", amount: k.a, date: k.d }); iz.push(`al ${k.a} ${k.d.slice(5)}`); }
  for (let j = 1 + Math.floor(r() * 3); j > 0; j -= 1) { const k = { a: tutar(), d: gun(1, 50) }; await go.alacak(c, k.a, k.d); iz.push(`mal ${k.a} ${k.d.slice(5)}`); }
  for (let j = 2 + Math.floor(r() * 2); j > 0; j -= 1) { const k = { a: tutar(), d: gun(10, 60), m: r() < 0.5, no: od.length }; k.id = (await (k.m ? go.gider(c, k.a, k.d) : go.odeme(c, k.a, k.d))).entryId; od.push(k); iz.push(`ode${k.m ? "*" : ""} ${k.a} ${k.d.slice(5)} #${k.no}`); }
  for (const k of od) if (!k.m && r() < 0.7) { await go.duzelt(c, k.id, govde(k, true)); k.m = true; iz.push(`kutu #${k.no}`); }
  const hal = async () => JSON.stringify([(await go.kart(c)).totals.balance, od.map(o => go.tutar(o.id))]);
  const dene = async (ad, f) => { const a = await hal(); const ek = await f(); const b = await hal(); say[ad] = say[ad] || [0, 0]; say[ad][0] += 1; if (a !== b) { say[ad][1] += 1; console.log(`FARK ${i} ${ad} ${ek || ""}: ${a} -> ${b} | ${iz.join(", ")}`); } };
  await dene("ekle-sil", async () => { const k = { a: tutar(), d: gun(5, 60) }; const id = (await go.gider(c, k.a, k.d)).entryId; const s = await hal(); await go.sil(c, id); return `${k.a} ${k.d} arada ${s}`; });
  const bos = od.filter(k => !k.m); if (bos.length) { const k = sec(bos); await dene("koy-kaldir", async () => { await go.duzelt(c, k.id, govde(k, true)); const s = await hal(); await go.duzelt(c, k.id, govde(k, false)); return `#${k.no} arada ${s}`; }); }
  const dolu = od.filter(k => k.m); if (dolu.length) { const k = sec(dolu); await dene("sil-geri", async () => { await go.sil(c, k.id); const s = await hal(); await go.geriAl(k.id); return `#${k.no} arada ${s}`; });
    await dene("kaldir-koy", async () => { await go.duzelt(c, k.id, govde(k, false)); const s = await hal(); await go.duzelt(c, k.id, govde(k, true)); return `#${k.no} arada ${s}`; }); }
}
let m = ""; try { await go.mutabakat("son"); m = "tamam"; } catch (e) { m = String(e.message).slice(0, 300); }
console.log(JSON.stringify(say), "mutabakat", m);
process.exit(0);
