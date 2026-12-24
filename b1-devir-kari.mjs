// dk-tablo-hesap B-1'in ana oturumdaki yeniden üretimi (ders 16): devredilmiş dosyada yeni yılın Bilanço'su. 2026: 5.000 satış (KDV yok) = kâr 5.000; 2027: 1.000 satış = kâr 1.000.
// Karar S-1 = A: önceki yılın kârı "Geçmiş Yıllar" altında ayrı satır, Dönem Net Kârı yalnız 1.000. Zarar dosyası: 2026'da 5.000 satış − 8.000 gider = −3.000.
import { boot, saat, dosyaAc, yurut, fat, bitis, guvenli } from "../para/ortak-kabul.mjs";
const s = saat("2026-10-01"), side = await boot({ now: s.now }), api = side.api;
const gider = (g, t) => [g, async p => { await p.ok("gider", api.post(p.w("cash"), { kind: "out", amount: String(t), description: "Kira", date: g, cashForce: true, force: true })); }];
const H = { A: { ad: "kâr", adim: [fat("f", "2026-12-01", 5000, "2027-02-10"), fat("g", "2027-01-10", 1000, "2027-03-10")] } };
const Z = { A: { ad: "zarar", adim: [fat("f", "2026-12-01", 5000, "2027-02-10"), gider("2026-12-05", 8000), fat("g", "2027-01-10", 1000, "2027-03-10")] } };
const D = { devirli: await dosyaAc(api, "Devirli", H, { devir: { "2027-01-05": "2026-12-31" } }), ikiz: await dosyaAc(api, "İkiz", H, { kilit: { "2027-01-05": "2026-12-31" } }) };
await yurut({ s, api, H, dosyalar: D });
const D2 = { zarar: await dosyaAc(api, "Zarar", Z, {}) };
s.gun("2027-01-31");
const oku = async d => {
  const q = async u => (await d.p.ok(u, api.get(d.p.w(u))));
  const bl = await q("report-center/bilanco?from=2027-01-31&to=2027-01-31"), gt = await q("report-center/gelir-tablosu?from=2027-01-01&to=2027-01-31");
  const satir = (r, ad) => r.rows.filter(x => x.some(c => String(c).includes(ad))).map(x => x.join(" | "));
  return { durdu: d.durdu || "", ret: d.O.A.ret, bl: bl.rows.map(x => x.join(" | ")).filter(x => /Öz|Yıllar|Net|590|591|570|580|Yılı/.test(x)), gt: satir(gt, "Net Kâr"), foot: bl.footers?.map(f => f.join(" | ")) };
};
for (const ad of ["devirli", "ikiz"]) console.log(ad, JSON.stringify(await oku(D[ad]), null, 1));
process.exit(0);
