// I13: iki kartlı müşterinin dosyası bir yıl sonra (31.12.2027) YENİDEN devredilir — hiç devredilmemiş ikizle aynı (2028'in okumaları).
import { ac, defter } from "./ortak.mjs"; import { oku, taksitli } from "./ortak-ik.mjs";
const D = defter(), G = ["2028-01-20", "2028-02-20", "2028-04-20"], O0 = {};
const f = (ad, gun, adet, fiyat, n, ilk) => [gun, async (d, o) => { o[ad] = await d.fatura(o.C, gun, adet, fiyat, taksitli(n, ilk)); }], ode = (gun, tutar) => [gun, (d, o) => d.kayit(o.C, "in", tutar, gun)];
const A = f("a", "2026-12-01", 6, 300, 6, "2027-11-01"), B = f("b", "2026-12-20", 4, 300, 4, "2027-12-15");
const K = {
  J1: { ad: "A 6×300 (01.11.27'den), ödeme 600, B 4×300 (15.12.27'den); 2027'de hareket yok", adim: [A, ode("2026-12-05", 600), B] },
  J2: { ad: "J1 + 10.06.27 bağsız 300", adim: [A, ode("2026-12-05", 600), B, ode("2027-06-10", 300)] },
  J3: { ad: "J1 + 15.06.27 yeni kart C 2×310 (10.01.28'den) + 20.07.27 bağsız 500", adim: [A, ode("2026-12-05", 600), B, f("c", "2027-06-15", 2, 310, 2, "2028-01-10"), ode("2027-07-20", 500)] },
  J4: { ad: "J1 + 2027'de bağsız 500, SONRA yeni kart C (15.11.27'den)", adim: [A, ode("2026-12-05", 600), B, ode("2027-06-10", 500), f("c", "2027-06-15", 2, 310, 2, "2027-11-15")] },
  J5: { ad: "tek kart A (değişmez) + ödeme 450", adim: [A, ode("2026-12-05", 450), ode("2027-06-10", 300)] },
  J6: { ad: "2027'de iki kart (ilk devirde kart yok), ödeme arada", adim: [f("a", "2027-06-01", 3, 300, 3, "2028-02-01"), ode("2027-06-05", 600), f("b", "2027-06-20", 2, 300, 2, "2028-01-15")] },
};
async function kos(devirli) {
  const d = await ac("2026-01-02"), O = {}, c = {}, hata = {}; d.devirli = devirli;
  try {
    const co = await d.sirket(devirli ? "Devirli" : "Devirsiz"); d.gun("2026-11-01"); let n = 0; for (const no in K) O[no] = { ad: `Müşteri ${++n}` }; for (const no in O) O[no].C = await d.cari(O[no].ad);
    const isler = []; for (const no in K) K[no].adim.forEach(([gun, g], i) => isler.push([gun, i, no, g])); isler.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]));
    const yap = async L => { for (const [gun, , no, g] of L) { d.gun(gun); try { await g(d, O[no]); } catch (e) { hata[no] = String(e.message || e).slice(0, 240); } } };
    await yap(isler.filter(x => x[0] < "2027-01-05")); d.gun("2027-01-05"); if (devirli) await d.devir(); await yap(isler.filter(x => x[0] >= "2027-01-05")); d.gun("2028-01-05"); if (devirli) await d.devir({ cutoff: "2027-12-31" });
    for (const g of G) { d.gun(g); c[g] = await oku(d, O); c[g].mutabakat = await d.mutabakat(); }
    return { c, hata };
  } finally { await d.kapat(); }
}
const siz = await kos(false), li = await kos(true);
for (const no in K) await D.hucre(`${no}i`, `ikiz: ${K[no].ad}`, () => { if (siz.hata[no] || li.hata[no]) throw new Error(`devirsiz ${siz.hata[no] || "-"} | devirli ${li.hata[no] || "-"}`);
  const b = [], g = []; for (const gun of G) for (const k in siz.c[gun][no]) if (siz.c[gun][no][k] !== li.c[gun][no][k]) { b.push(`${gun} ${k}: ${siz.c[gun][no][k]}`); g.push(`${gun} ${k}: ${li.c[gun][no][k]}`); } return [b.join(" ‖ ") || "aynı", g.join(" ‖ ") || "aynı"]; });
for (const g of G) await D.hucre(`M${g}`, "Mutabakat Testi (devirsiz · devirli)", () => ["temiz · temiz", `${siz.c[g].mutabakat} · ${li.c[g].mutabakat}`]);
process.exitCode = D.bitir((process.env.BUGUN_TUTMAZ || "").split(" ").filter(Boolean)); process.exit();
