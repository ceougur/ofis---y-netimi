// node r-rastgele.mjs <tohum> <müşteri> : aynı dizi ESKİ / ÖNCEKİ / YENİ; N = baştan 2.5.8 ile yürütülmüş (S-258-81 = A'nın kendi sayısı)
import { ac, izler, klasor, kopya, oku, sil, yurut } from "./motor.mjs";
const [tohum = "1", adet = "40"] = process.argv.slice(2);
let x = Number(tohum) * 2654435761 % 4294967296;
const r = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sec = l => l[Math.floor(r() * l.length)], gun = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
const sen = {}, tip = {};
for (let i = 0; i < Number(adet); i++) {
  const ad = `m${i}`, adim = [], kartli = 1 + Math.floor(r() * 2.4);
  const tutar = {}; const isler = [];
  let g = "2026-09-01";
  const eski = Math.floor(r() * 3);
  for (let k = 0; k < eski; k++) { const t = sec([100, 250, 300, 600, 700]); adim.push([g, "fatura", `E${k}`, t, gun("2026-09-25", Math.floor(r() * 60))]); tutar[`E${k}`] = t; if (r() < 0.25) adim.push([g, "ode", t, `pe${k}`]); g = gun(g, 1); }
  for (let k = 0; k < kartli; k++) {
    const t = sec([300, 600, 900, 1200]); g = gun(g, 1 + Math.floor(r() * 3));
    adim.push([g, "fatura", `A${k}`, t, gun("2026-11-01", Math.floor(r() * 90))]); tutar[`A${k}`] = t; isler.push(`A${k}`); g = gun(g, 1);
    const n = sec([2, 3]), bas = Math.floor(r() * 50); adim.push([g, "kart", `K${k}`, Array.from({ length: n }, (_, j) => [gun("2026-10-28", bas + 30 * j), t / n])]);
  }
  g = gun(g, 2);
  const deg = [];
  const hedef = Object.keys(tutar), m = r() < 0.2 ? 0 : 1 + Math.floor(r() * 1.5);
  for (let k = 0; k < m; k++) {
    const f = sec(hedef), is = sec(["asagi", "yukari", "iade", "tamiade", "iptal", "geridon", "iadeiptal"]), t = tutar[f]; g = gun(g, 1);
    if (!t || deg.some(d => d.endsWith(f))) continue;
    if (is === "asagi") adim.push([g, "duzenle", f, t - 80]); if (is === "yukari") adim.push([g, "duzenle", f, t + 60]);
    if (is === "iade") adim.push([g, "iade", f, 50]); if (is === "tamiade") adim.push([g, "iade", f, t]); if (is === "iptal") adim.push([g, "iptal", f]);
    if (is === "geridon") adim.push([g, "duzenle", f, t - 50], [g, "duzenle", f, t]); if (is === "iadeiptal") adim.push([g, "iade", f, 50], [g, "iptal", `i${f}`]);
    deg.push(`${is}:${f}`);
  }
  if (r() < 0.3) adim.push([gun(g, 1), "ode", sec([50, 150, 300]), "ps"]);
  sen[ad] = adim; tip[ad] = `${kartli}kart ${deg.join("+") || "değişmez"}`;
}
if (process.env.DOK) { for (const ad of process.env.DOK.split(',')) { console.log(ad, tip[ad]); for (const a of sen[ad]) console.log('   ', JSON.stringify(a)); } process.exit(0); }
const gunler = ["2026-10-26", "2026-11-15", "2026-12-01", "2026-12-20", "2027-01-20"];
const S = {}, yer = klasor(), e = await ac("ESKI", yer, "2026-08-31"); await yurut(e, S, sen); await e.kapat();
const AG = (process.env.AG || "ESKI,ONCEKI,YENI").split(",");
const R = {}, I = {};
for (const a of AG) { const y = kopya(yer), o = await ac(a, y, gunler[0]); R[a] = await oku(o, S, gunler); I[a] = Object.fromEntries(Object.values(S).map(s => [s.ad, izler(o, s)])); await o.kapat(); sil(y); }
{ const y = klasor(), o = await ac("YENI", y, "2026-08-31"), T = {}; await yurut(o, T, sen); R.N = await oku(o, T, gunler); await o.kapat(); sil(y); for (const s of Object.values(T)) if (s.hata) R.N[s.ad] = ["HATA"]; }
sil(yer);
const dok = process.env.YAZ;
for (const s of Object.values(S)) {
  if (s.hata) continue;
  const N = R.N[s.ad]; if (N[0] === "HATA") continue;
  console.log(JSON.stringify({ t: tohum, ad: s.ad, tip: tip[s.ad], N: [...N], ...Object.fromEntries(AG.map(a => [a, [...R[a][s.ad]]])), iz: Object.fromEntries(AG.slice(1).map(a => [a, I[a][s.ad]])) }));
}
