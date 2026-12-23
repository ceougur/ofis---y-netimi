// kullanım: node seri.mjs <yeni|eski|s253> <li|siz> <tohum> <adet> <çıktı> [örnek.json]
import { writeFileSync, readFileSync } from "node:fs";
import { ac, devret, islemler, saat, kurus, hucreKurus } from "./ortak.mjs";
import { uret } from "./uret.mjs";
const [kod, taraf, tohum, adet, cikti, ornek] = process.argv.slice(2);
const li = taraf === "li";
const M = ornek ? JSON.parse(readFileSync(ornek, "utf8")) : uret(Number(tohum), Number(adet));
const OKU = ["2027-01-06", "2027-01-28", "2027-02-12", "2027-03-12", "2027-04-20"];
const s = saat("2026-01-02");
const S = await ac(kod, s.now);
try {
  const company = (await S.api.post("/api/companies", { name: "Seri" })).data.company.id;
  const p = islemler(S.api, company);
  s.gun("2026-11-01");
  const O = [];
  for (const m of M) O.push({ ad: `Musteri ${m.no}.`, m, k: [], f: [], ret: [], C: await p.cari(`Musteri ${m.no}.`) });
  const kalem = f => (li && f.gun <= "2026-12-31" && bugun >= "2027-01-05" ? `devir-2026-kalem-inv:${f.id}` : f.id);
  let bugun = "";
  const YAP = {
    faturaKart: async (o, a) => { const f = await p.fatura(o.C, a.gun, a.qty, { cash: a.pesin ? [{ amount: String(a.pesin), method: "cash" }] : [], rest: "installments", installments: { count: a.adet, firstDue: a.vade, everyMonths: 1 } }, { fiyat: a.fiyat }); f.gun = a.gun; o.f.push(f); f.planId = (await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).planId; o.k.push(f.planId); },
    elKart: async (o, a) => { o.k.push(await p.kart(o.C, a.gun, a.tutar, a.adet, a.vade)); },
    fatura: async (o, a) => { const f = await p.fatura(o.C, a.gun, a.qty, { rest: "open" }, { fiyat: a.fiyat, vade: a.vade }); f.gun = a.gun; o.f.push(f); o.a = [...(o.a || []), f]; },
    borc: (o, a) => p.kayit(o.C, "debt", a.tutar, a.gun, a.vade ? { dueDate: a.vade } : {}),
    odeme: (o, a) => p.kayit(o.C, "out", a.tutar, a.gun),
    iade: (o, a) => p.iade(o.C, o.f[a.f], a.gun, 1),
    tahsilat: (o, a) => p.kayit(o.C, "in", a.tutar, a.gun),
    bagli: (o, a) => p.kayit(o.C, "in", a.tutar, a.gun, { invoiceId: kalem((o.a || [])[a.f]) }),
    karttan: (o, a) => p.karttan(o.C, a.tutar, a.gun, o.k[a.k]),
    taksitIade: (o, a) => p.ok("t.iade", p.api.post(p.w(`plans/${o.k[a.k]}/entries`), { kind: "out", amount: String(a.tutar), method: "cash", date: a.gun, similarOk: true, cashForce: true })),
    supheli: (o, a) => p.supheli(o.C, a.tutar, a.gun),
    coz: async (o, a) => { const { records } = await p.ok("ş", p.api.get(p.w(`accounts/${o.C}/doubtful`))); const r = records.filter(x => x.status === "open"); await p.ok("çöz", p.api.post(p.w(`accounts/${o.C}/doubtful/${r[0].id}/release`), { date: a.gun, reason: "other", note: "x", ...(a.tutar ? { amount: String(a.tutar) } : {}) })); },
    vade: async (o, a) => { const { items } = await p.ok("k", p.api.get(p.w(`plans/${o.k[a.k]}`))); await p.ok("vade", p.api.put(p.w(`plans/${o.k[a.k]}/items/${items[a.i % items.length].id}`), { dueDate: a.vade, ...(a.tutar ? { amount: String(a.tutar) } : {}) })); },
    sil: async (o, a) => { const { items } = await p.ok("k", p.api.get(p.w(`plans/${o.k[a.k]}`))); await p.ok("sil", p.api.del(p.w(`plans/${o.k[a.k]}/items/${items[a.i % items.length].id}`))); },
    ekle: (o, a) => p.ok("ekle", p.api.post(p.w(`plans/${o.k[a.k]}/items`), { dueDate: a.vade, amount: String(a.tutar) })),
    dagit: (o, a) => p.ok("dagit", p.api.post(p.w(`plans/${o.k[a.k]}/distribute`), { count: a.adet, firstDue: a.vade, everyMonths: 1 })),
    kapat: (o, a) => p.ok("kapat", p.api.put(p.w(`plans/${o.k[a.k]}`), { status: "closed" })),
  };
  const gunler = [...new Set([...M.flatMap(m => m.adim.map(a => a.gun)), ...OKU, "2027-01-05"])].sort();
  const sonuc = Object.fromEntries(O.map(o => [o.m.no, { gun: {}, ret: o.ret }]));
  const mutabakat = {};
  for (const gun of gunler) {
    s.gun(gun); bugun = gun;
    if (li && gun === "2027-01-05") await devret(S.api, company, "2026-12-31");
    for (const o of O) for (const [i, a] of o.m.adim.entries()) if (a.gun === gun) { try { await YAP[a.t](o, a); } catch (e) { o.ret.push([i, a.t, String(e.message).slice(0, 170)]); } }
    if (!OKU.includes(gun)) continue;
    const R = {};
    for (const [id, qs] of [["alacak-yaslandirma", [""]], ["geciken-taksitler", [""]], ["taksit-kartlari", ["planStatus=all"]], ["taksit-vadeleri", ["from=2026-01-01&to=2027-02-28", "from=2027-03-01&to=2027-04-30", "from=2027-05-01&to=2030-12-31"]]]) {
      R[id] = [];
      for (const q of qs) { const { rows, total } = await p.rapor(id, q); if (rows.length !== total) (mutabakat.kesik ||= []).push(`${gun} ${id} ${rows.length}/${total}`); R[id].push(...rows); }
    }
    const dues = (await p.ok("dues", p.api.get(p.w("dues")))).items;
    for (const o of O) {
      const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
      const t = c.totals;
      const kart = [];
      for (const id of o.k) { const d = await p.ok("kart", p.api.get(p.w(`plans/${id}`))); kart.push(`${kurus(d.totals.remaining) / 100}: ` + d.items.map(x => `${x.dueDate.slice(2)}=${kurus(x.remaining) / 100}`).join(" ")); }
      const bul = id => R[id].filter(r => r.includes(o.ad)).map(r => r.map(String).join("|"));
      const af = (await p.acikFaturalar(o.C)).satirlar.map(r => `${r.vade} ${r.gun} ${r.kalan / 100}/${r.tutar / 100}`);
      sonuc[o.m.no].gun[gun] = {
        bakiye: t.balance, gecikmis: t.overdueDebt, adet: t.overdueDebtCount, supheli: t.doubtfulQueue, kart, acikF: af.sort(),
        yas: bul("alacak-yaslandirma"), geciken: bul("geciken-taksitler").sort(), tkart: bul("taksit-kartlari").sort(), vadeler: bul("taksit-vadeleri").sort(),
        takvim: dues.filter(d => JSON.stringify(d).includes(o.ad)).map(d => `${d.source || ""} ${d.date || d.due || d.dueDate || ""} ${d.amount ?? d.remaining ?? ""}`).sort(),
      };
      if (process.env.HAM) sonuc[o.m.no].ham = { t, dues: dues.filter(d => JSON.stringify(d).includes(o.ad)) };
    }
    const mz = (await p.ok("mizan", p.api.get(p.w("ledger")))).trial.accounts;
    const b = await p.ok("mut", p.api.get(p.w("ledger/integrity")));
    mutabakat[gun] = { ok: b.ok, bozuk: b.checks.filter(x => x.ok === false).slice(0, 3), h: Object.fromEntries(mz.filter(r => ["120", "128", "129", "100"].includes(String(r.code))).map(r => [r.code, r.balance])) };
  }
  writeFileSync(cikti, JSON.stringify({ kod, taraf, tohum, mutabakat, sonuc }));
  console.log(kod, taraf, tohum, "bitti", O.length, "ret", O.reduce((n, o) => n + o.ret.length, 0), JSON.stringify(mutabakat).slice(0, 700));
} finally { await S.kapat(); }
