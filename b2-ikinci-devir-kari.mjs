// S-255-21'in örneği (soru sorulmadan önce programda denenir): 2026 kârı 100.000, 2027 kârı 80.000; iki yıl da devredilir; 31.01.2028 Bilanço'su ne gösterir?
import { boot, saat, dosyaAc, yurut, fat } from "../para/ortak-kabul.mjs";
const s = saat("2026-10-01"), side = await boot({ now: s.now }), api = side.api;
const H = { A: { ad: "kâr", adim: [fat("f", "2026-12-01", 100000, "2026-12-20"), fat("g", "2027-06-10", 80000, "2027-07-10")] } };
const D = { iki: await dosyaAc(api, "İki Devir", H, { devir: { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31" } }) };
await yurut({ s, api, H, dosyalar: D });
const oku = async (d, gun) => {
  const q = async u => (await d.p.ok(u, api.get(d.p.w(u))));
  const bl = await q(`report-center/bilanco?from=${gun}&to=${gun}`);
  const mz = await q(`report-center/hesap-mizani?from=${gun.slice(0, 4)}-01-01&to=${gun}`).catch(e => ({ rows: [[String(e).slice(0, 200)]] }));
  return { durdu: d.durdu || "", ret: d.O.A.ret, bl: bl.rows.map(x => x.join(" | ")).filter(x => /Öz|Yıllar|Net|590|591|570|580|Yılı/.test(x)), mz: mz.rows.map(x => x.join(" | ")).filter(x => /^(57|58|59)|\b(570|580|590|591)\b/.test(x)) };
};
s.gun("2028-01-31");
console.log(JSON.stringify(await oku(D.iki, "2028-01-31"), null, 1));
process.exit(0);
