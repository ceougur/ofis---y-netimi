// node u5.mjs <ağaç> <tohum> <adet> — iki borç + iki kart + bir alış + ödenmiş taksit; iki borç silinir, geri yüklenir: kartlar silmeden öncekiyle aynı olmalı.
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [R, tohum, adet, tek = ""] = process.argv.slice(2);
const { boot } = await import(`${R}/test/banka-210-ortak.mjs`); const { at } = await import(`${R}/test/fixtures/devir-d4b2-ortak.mjs`); const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${R}/server/lib/logger.mjs`); const { rng } = await import(`${R}/test/mutabakat/motor.mjs`);
const s = saat("2026-01-01"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); const { api, w, ok } = p;
const X = Number(tohum) ? rng(Number(tohum)) : null; let BAS = 0; const gun = n => new Date(Date.UTC(2026, 0, 1) + (BAS + n) * 86400000).toISOString().slice(0, 10);
const uret = () => { const b = () => X.int(1, 8) * 100; const a = { t1: b(), t2: b(), n1: X.int(1, 3), n2: X.int(1, 3), alis: X.int(1, 40) * 10, yer: X.int(0, 2), od1: X.chance(0.8) ? X.int(1, 40) * 10 : 0, od2: X.chance(0.5) ? X.int(1, 40) * 10 : 0, sira: X.int(0, 3), kism: X.chance(0.3), v1: X.chance(0.5) ? X.int(20, 200) : 0, v2: X.chance(0.5) ? X.int(20, 200) : 0, i1: X.int(10, 80), i2: X.int(10, 80) }; return a; };
const L = tek ? JSON.parse(tek) : Array.from({ length: Number(adet) }, uret); let bozuk = 0; const say = {};
for (const [n, a] of L.entries()) {
  BAS += 12;
  s.gun(gun(0)); const C = await p.cari(`Cari ${n}`); const K = [], B = []; const dok = [];
  const kart = async (t, adetT, ilk) => { const id = (await ok("kart", api.post(w("plans"), { name: "K", registeredOn: gun(D), total: String(t), accountId: C, mode: "manual", coversBalance: true }))).id; K.push(id); const top = a.kism ? Math.max(10, Math.floor(t / 20) * 10) : t; let kal = top; for (let i = 0; i < adetT; i++) { const x = i === adetT - 1 ? kal : Math.floor(top / adetT / 10) * 10; if (x > 0) await ok("t", api.post(w(`plans/${id}/items`), { dueDate: gun(ilk + i * 30), amount: String(x) })); kal -= x; } };
  const oku = async () => { const c = (await ok("c", api.get(w(`accounts/${C}`)))).totals; const o = []; for (const id of K) { const r = await ok("k", api.get(w(`plans/${id}`))); o.push(`${r.totals.total}/öd${r.totals.paid}/kal${r.totals.remaining}/${r.status || r.plan?.status || ""}`); } return { b: c.balance, g: c.overdueDebt, k: o }; };
  let D = 1; const adim = async f => { s.gun(gun(D)); await f(); D += 1; };
  const alis = () => p.fatura(C, gun(D), a.alis / 10, { rest: "open" }, { kind: "purchase", fiyat: 10 }); let red = "";
  try {
    if (a.yer === 0) await adim(alis);
    await adim(async () => B.push((await p.kayit(C, "debt", a.t1, gun(D), a.v1 ? { dueDate: gun(a.v1) } : {})).entryId)); await adim(() => kart(a.t1, a.n1, a.i1)); if (a.yer === 1) await adim(alis);
    await adim(async () => B.push((await p.kayit(C, "debt", a.t2, gun(D), a.v2 ? { dueDate: gun(a.v2) } : {})).entryId)); await adim(() => kart(a.t2, a.n2, a.i2)); if (a.yer === 2) await adim(alis);
    if (a.od1) await adim(() => p.karttan(C, Math.min(a.od1, a.t1), gun(D), K[0])); if (a.od2) await adim(() => p.karttan(C, Math.min(a.od2, a.t2), gun(D), K[1]));
  } catch (e) { say.kurulum = (say.kurulum || 0) + 1; if (tek) console.log(String(e.message).slice(0, 300)); continue; }
  const once = await oku(); s.gun(gun(D)); const sil = a.sira & 1 ? [1, 0] : [0, 1]; let hata = "";
  const cz = a.yalniz ? sil.slice(0, 1) : sil; for (const i of cz) { const r = await api.del(w(`accounts/${C}/entries/${B[i]}?cashForce=1`)); if (r.status !== 200) hata += `sil ${r.status} ${r.data?.error || r.error}`; if (tek) console.log("  silindi", i + 1, JSON.stringify(await oku())); }
  const cop = async () => { const t = await ok("cop", api.get(at("/api/admin/trash", company))); return t.items || t.rows || t; };
  const T = await cop(); for (const i of a.sira & 2 ? [...cz].reverse() : cz) { const x = T.find(q => JSON.stringify(q).includes(B[i])); if (!x) { hata += `çöpte yok ${i} ${JSON.stringify(T[0] || {}).slice(0, 200)}`; continue; } const r = await api.post(at("/api/admin/trash/restore", company), { id: x.id }); if (r.status !== 200) hata += ` geri ${r.status} ${r.error || r.data?.error}`; if (tek) console.log("  geri", i + 1, JSON.stringify(await oku())); }
  const son = await oku(); const f = JSON.stringify(once) !== JSON.stringify(son); if (hata) { say.hata = (say.hata || 0) + 1; if (say.hata < 3) console.log("HATA", hata.slice(0, 300)); continue; } say.olculen = (say.olculen || 0) + 1;
  if (f) { const sinif = once.b !== son.b ? "BAKİYE" : once.g !== son.g ? "gecikmiş+kart" : "kart"; say[sinif] = (say[sinif] || 0) + 1; }
  if (a.care) { const r1 = await api.put(w(`plans/${K[1]}`), { total: String(a.t2) }); console.log("   ÇARE 1 kartın toplamını 300 yap", r1.status, JSON.stringify(r1.error || r1.data?.error || ""), JSON.stringify(await oku()));
    const it = (await ok("k", api.get(w(`plans/${K[1]}`)))).items; console.log("   taksitler", JSON.stringify(it.map(x => [x.dueDate, x.amount, x.remaining]))); if (r1.status === 200) { const r2 = await api.post(w(`plans/${K[1]}/items`), { dueDate: gun(a.i2), amount: "200" }); console.log("   + Taksit 200", r2.status, JSON.stringify(r2.error || r2.data?.error || ""), JSON.stringify(await oku())); } }
  if (f || tek) console.log(n, JSON.stringify(a), "\n   önce", JSON.stringify(once), "\n   sonra", JSON.stringify(son), f ? "<<< AYRI" : "aynı");
}
console.log("TOPLAM tohum", tohum, JSON.stringify(say)); side.server.close(); process.exit(0);
