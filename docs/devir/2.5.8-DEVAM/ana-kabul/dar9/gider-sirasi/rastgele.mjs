// node rastgele.mjs <ağaç> <tohum> <adet> <mod: saf|geri|karisik|isaret|sil> <çıktı json>
const [, , agac, tohum, adet, mod, cikti] = process.argv;
const fs = await import("node:fs");
const { bootGO } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
let t = Number(tohum) * 7919 + 17;
const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const sec = a => a[Math.floor(r() * a.length)];
const gun = (a, b) => new Date(Date.UTC(2026, 8, a + Math.floor(r() * (b - a)))).toISOString().slice(0, 10);
const tutar = () => 1000 * (1 + Math.floor(r() * 16));
let n = 0;
const kisi = () => go.cari(`R${(n += 1)}`, "other");
const yazKay = async (c, k) => { // k: {tur,a,d,m}
  if (k.tur === "al") return (await go.yaz(c, { kind: "in", amount: k.a, date: k.d })).entryId;
  if (k.tur === "mal") return (await go.alacak(c, k.a, k.d)).entryId;
  return (await (k.m ? go.gider(c, k.a, k.d) : go.odeme(c, k.a, k.d))).entryId;
};
const govde = k => (k.tur === "ode" ? { kind: "out", amount: k.a, date: k.d, note: k.not || "", expense: k.m, ...(k.m ? { expenseCode: "rent" } : {}) } : { kind: k.tur === "al" ? "in" : "credit", amount: k.a, date: k.d });
const out = []; const bas = Date.now();
for (let i = 0; i < Number(adet); i += 1) {
  const c = await kisi(); const kay = []; const cop = []; const iz = [];
  const ekle = async k => { k.id = await yazKay(c, k); kay.push(k); iz.push(`+${k.tur}${k.m ? "*" : ""} ${k.a} ${k.d.slice(5)} #${kay.length - 1}`); k.no = kay.length - 1; };
  await ekle({ tur: "al", a: tutar(), d: gun(1, 30) });
  const once = mod === "isaret" || mod === "sil"; // önce bütün para ve mal, sonra yalnız ödemeler
  if (once) for (let j = 1 + Math.floor(r() * 3); j > 0; j -= 1) await ekle({ tur: r() < 0.25 ? "al" : "mal", a: tutar(), d: gun(1, 50) });
  const adim = 3 + Math.floor(r() * 5);
  let hata = "";
  try {
    for (let j = 0; j < adim; j += 1) {
      const x = once ? 0.3 + 0.7 * r() : r(); const canli = kay.filter(k => !k.sil); const od = canli.filter(k => k.tur === "ode");
      if (x < 0.1) await ekle({ tur: "al", a: tutar(), d: gun(1, 60) });
      else if (x < 0.3) await ekle({ tur: "mal", a: tutar(), d: gun(1, 60) });
      else if (x < 0.55 || !od.length) await ekle({ tur: "ode", a: tutar(), d: gun(1, 60), m: r() < 0.6 });
      else if (x < 0.8 || mod === "saf" || mod === "isaret") { const k = sec(od); k.m = !k.m; k.son = true; await go.duzelt(c, k.id, govde(k)); iz.push(`${k.m ? "kutu" : "kutuyok"} #${k.no}`); }
      else if (x < 0.9 || mod === "geri" || mod === "sil") {
        const silik = od.length && r() < 0.55 ? null : sec(kay.filter(k => k.sil) || []);
        if (silik) { await go.geriAl(silik.id); silik.sil = false; iz.push(`geri #${silik.no}`); }
        else { const k = sec(od); await go.sil(c, k.id); k.sil = true; iz.push(`sil #${k.no}`); }
      } else { // düzeltme: tarih/tutar/not/mal silme
        const k = sec(canli); const y = r();
        if (y < 0.35) k.a = tutar(); else if (y < 0.7) k.d = gun(1, 60); else k.not = `n${j}`;
        await go.duzelt(c, k.id, govde(k)); iz.push(`düz #${k.no} ${k.a} ${k.d.slice(5)} ${k.not || ""}`);
      }
    }
  } catch (e) { hata = String(e.message).slice(0, 160); }
  const canli = kay.filter(k => !k.sil); const od = canli.filter(k => k.tur === "ode");
  const k1 = (await go.kart(c)).totals; const son = [k1.balance, k1.overdueDebt, od.map(o => go.tutar(o.id))];
  const dogru = [];
  const sirali = [...canli].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.no - b.no));
  for (const usul of ["sonradan", "bastan", "karma"]) {
    const c2 = await kisi(); const ids = new Map();
    for (const k of sirali) if (usul === "sonradan" || !(k.tur === "ode" && k.m) || (usul === "karma" && k.son)) ids.set(k, await yazKay(c2, { ...k, m: false }));
    for (const k of sirali) if (k.tur === "ode" && k.m) { if (usul === "sonradan" || (usul === "karma" && k.son)) await go.duzelt(c2, ids.get(k), govde(k)); else ids.set(k, await yazKay(c2, k)); }
    const k2 = (await go.kart(c2)).totals; dogru.push([k2.balance, k2.overdueDebt, od.map(o => go.tutar(ids.get(o)))]);
  }
  out.push({ i, iz, son, dogru, hata });
}
fs.writeFileSync(cikti, JSON.stringify(out));
let m = ""; try { await go.mutabakat("son"); m = "tamam"; } catch (e) { m = String(e.message).slice(0, 300); }
console.log("adet", out.length, "hata", out.filter(o => o.hata).length, (out.find(o => o.hata) || {}).hata || "", "mutabakat", m, Math.round((Date.now() - bas) / 1000), "sn");
process.exit(0);
