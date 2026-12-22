import { ac, say } from "../ortak.mjs";
const taks = p => p.items.map(i => `${i.dueDate.slice(5)} ${i.amount}:${i.paid}/${i.returned}/${i.remaining}`).join(" ");
const kur = async (d, C, { K = "2026-12-02" } = {}) => { const f = await d.fatura(C, "2026-12-01", 3, 300, { vade: "2026-12-01" }); const k = await d.kart(C, K, 900, 3, "2027-01-15"); return { f, k, C }; };
const oku = async (d, o) => { const p = await d.kartOku(o.k), c = (await d.cariOku(o.C)).totals; return `kart ${p.totals.total}/${p.totals.paid}/${p.totals.returned}/${p.totals.remaining} [${taks(p)}] bak ${c.balance} gec ${c.overdueDebt} sınır ${p.totals.collectLeft}/${p.collectLeft} ownNext ${JSON.stringify(p.ownNext)}`; };
const H = { h9: [], h10: [["i"], ["t", 100, "2027-01-15"]], h11: [["i"], ["t", 1, "2027-01-15"]], h12: [["t", 100, "2027-01-05"], ["i"]] };
H.h9 = [["i"]]; 
H.h13b = [["i"], ["c", 100, "2027-01-15"]];
for (const kip of ["kilitli", "kilitsiz", "devirli"]) {
  const d = await ac("2026-12-02"); try {
    await d.sirket("Deneme Şirketi"); const O = {};
    for (const h of Object.keys(H)) { d.gun("2026-12-02"); O[h] = await kur(d, await d.cari(`Cari ${h}`)); }
    d.gun("2027-01-04"); if (kip === "kilitli") await d.kilit("2026-12-31"); if (kip === "devirli") await d.devir();
    const adim = []; for (const [h, l] of Object.entries(H)) for (const a of l) adim.push([a[0] === "i" ? "2027-01-10" : a[2], h, a]);
    for (const [g, h, a] of adim.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0))) { d.gun(g); const o = O[h]; if (a[0] === "i") { if (kip === "devirli") o.f.arsiv = `arsiv:2026:${o.f.id}`; await d.iade(o.f, g, 1); } else if (a[0] === "c") await d.kayit(o.C, "in", a[1], g); else { const r = await d.karttan(o.k, a[1], g); if (r.status > 299) console.log(h, "tahsilat", r.status, JSON.stringify(r.data).slice(0, 200)); } }
    for (const g of ["2027-01-20", "2027-02-20"]) { d.gun(g); for (const h of Object.keys(H)) console.log(kip, g, h, await oku(d, O[h])); }
    if (kip === "kilitli") { await d.kilit(""); for (const h of Object.keys(H)) console.log("KİLİT KALKTI", h, await oku(d, O[h])); }
  } catch (e) { console.log(kip, "HATA", e.message); } finally { await d.kapat(); }
}
