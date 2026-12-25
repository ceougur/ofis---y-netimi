// İkiz sınav: aynı diziler, bir kısmı 2026'da bir kısmı Ocak'ta; devirli = 1 ise 05.01.2027'de programın kendi devri. KOK=<kod> node ikiz.mjs <diziler.json> <çıktı.json> <0|1>
import path from "node:path"; import { readFileSync, writeFileSync } from "node:fs";
const { kos } = await import(path.join(process.env.KOK, "test/fixtures/ikiz-255-ortak.mjs"));
const D = JSON.parse(readFileSync(process.argv[2], "utf8")); const devirli = process.argv[4] === "1"; const isaret = { expense: true, expenseCode: "salary" };
const gun = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const hucreler = {};
D.forEach((E, k) => {
  const cut = 1 + (k % (E.length - 1)), dc = E[cut - 1].gun; // ilk `cut` olay 2026'da
  const at = e => (e.gun <= dc ? gun("2026-12-31", e.gun - dc) : gun("2027-01-05", e.gun - dc));
  const sira = {}; // olay no → o.f sırası
  const adim = [[at(E[0]), async (p, o) => { o.C = await p.cari(o.ad, "other"); o.g = []; o.olcu = []; }]];
  E.forEach((e, i) => {
    const d = at(e), T = e.n * 1000;
    if (e.tur === "satis" || e.tur === "alis") adim.push([d, async (p, o) => { sira[i] = o.f.push(await p.fatura(o.C, d, e.n, { rest: "open" }, { fiyat: 1000, ...(e.tur === "alis" ? { kind: "purchase" } : {}) })) - 1; }]);
    else if (e.tur === "iade") adim.push([d, (p, o) => p.iade(o.C, o.f[sira[e.ref]], d, e.n)]);
    else if (e.tur === "borc" || e.tur === "alacak") adim.push([d, (p, o) => p.kayit(o.C, e.tur === "borc" ? "debt" : "credit", T, d)]);
    else if (e.tur === "in" || e.tur === "out") adim.push([d, (p, o) => p.kayit(o.C, e.tur, T, d)]);
    else adim.push([d, async (p, o) => {
      const m = await p.ok("ölçü", p.api.get(p.w(`accounts/${o.C}/open-payable?date=${d}`)));
      const y = await p.kayit(o.C, "out", T, d, e.tur === "G" ? isaret : {});
      const r = e.tur === "G" ? y : await p.ok("düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${y.entryId}`), { cashForce: true, ...isaret }));
      o.g.push(r.expenseWritten?.amount ?? 0); o.olcu.push([m.open, m.received]);
    }]);
  });
  hucreler[String(k)] = { adim };
});
const son = [...new Set(Object.values(hucreler).flatMap(h => h.adim.map(([d]) => d)))].sort().at(-1);
const { ek } = await kos({ devirli, hucreler, okumalar: [son], raporlu: false, sonra: async ({ p, O }) => { const out = []; for (let k = 0; k < D.length; k += 1) out.push({ gider: O[k].g, olcu: O[k].olcu, bakiye: (await p.ok("cari", p.api.get(p.w(`accounts/${O[k].C}`)))).totals.balance }); return out; } });
writeFileSync(process.argv[3], JSON.stringify(ek)); console.log(D.length, "dizi", devirli ? "devirli" : "devirsiz", "mutabakat yeşil"); process.exit(0);
