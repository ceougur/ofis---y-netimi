// D5 (S-D5-1 = A, S-KLDK-2 = A) ve D4'ün sunucu kısmı. D5 düzeni: fatura 900 (vade 01.12.2026), Mevcut Borç kartı 3 × 300 (15.01 / 15.02 / 15.03.2027), kilit 31.12.2026, 10.01'de 300 iade.
// Beklenen: ELLE (iade en eski borca) + devirli eş (aynı adımlar, kilit yerine yıl devri). Taksit yazımı: gün ödenen+iade→kalan.
import { ac, defter, say } from "./ortak.mjs";
const BUGUN_TUTMAZ = "K2a K2b K2d K3a K3b K3d K4a K4b K4d K6a K6b K6d K7a K7b K7d A1 A2 A5".split(" "), D = defter();
const i = ["iade", "2027-01-10"], t = (n, g) => ["tahsilat", g, n], b = (n, g) => ["bağsız", g, n];
const V = {
  K1: { ad: "karttan tahsilat YOK", a: [i], taks: "300→0 0→300 0→300", kal: 600, gec: "0 / 300", bak: 600 },
  K2: { ad: "iade, sonra karttan 100", a: [i, t(100, "2027-01-15")], taks: "300→0 100→200 0→300", kal: 500, gec: "0 / 200", bak: 500 },
  K3: { ad: "iade, sonra karttan 1", a: [i, t(1, "2027-01-15")], taks: "300→0 1→299 0→300", kal: 599, gec: "0 / 299", bak: 599 },
  K4: { ad: "karttan 100 iadeden ÖNCE", a: [t(100, "2027-01-05"), i], taks: "300→0 100→200 0→300", kal: 500, gec: "0 / 200", bak: 500 },
  K5: { ad: "iade, sonra bağsız cari tahsilatı 100", a: [i, b(100, "2027-01-15")], taks: "300→0 100→200 0→300", kal: 500, gec: "0 / 200", bak: 500 },
  // Ocak faturası 900: iade ve tahsilattan sonra en eski borç sırası. K6: 15.01 taksiti < 20.01 faturası → iadenin 200'ü 1. taksite, 100'ü Ocak faturasına. K7: 10.01 faturası taksitten eski → 300'ün hepsi faturaya.
  K6: { ad: "ayrıca Ocak faturası 900 (vade 20.01), karttan 100", j: "2027-01-20", a: [i, t(100, "2027-01-15")], taks: "300→0 0→300 0→300", kal: 600, gec: "0 / 1100", bak: 1400 },
  K7: { ad: "ayrıca Ocak faturası 900 (vade 10.01), karttan 100", j: "2027-01-10", a: [i, t(100, "2027-01-15")], taks: "100→200 0→300 0→300", kal: 800, gec: "800 / 1100", bak: 1400 },
  K8: { ad: "iade YOK, karttan 100", a: [t(100, "2027-01-15")], taks: "100→200 0→300 0→300", kal: 800, gec: "200 / 500", bak: 800 },
};
const oku = async (d, o) => { const p = await d.kartOku(o.k), c = (await d.cariOku(o.C)).totals; return { taks: p.items.map(x => `${say(x.amount - x.remaining)}→${x.remaining}`).join(" "), kal: say(p.totals.remaining), gec: say(c.overdueDebt), bak: say(c.balance) }; };
async function kos(kip) {
  const d = await ac("2026-12-01"), O = {}, S = {};
  try {
    await d.sirket("Deneme Şirketi");
    for (const h in V) { const o = (O[h] = { C: await d.cari(`Cari ${h}`) }); o.f = await d.fatura(o.C, "2026-12-01", 3, 300, { vade: "2026-12-01" }); o.k = await d.kart(o.C, "2026-12-01", 900, 3, "2027-01-15"); }
    d.gun("2027-01-04"); if (kip === "kilitli") await d.kilit("2026-12-31"); else { await d.devir(); for (const h in O) O[h].f.arsiv = `arsiv:2026:${O[h].f.id}`; }
    for (const h in V) if (V[h].j) await d.fatura(O[h].C, "2027-01-04", 3, 300, { vade: V[h].j });
    const adim = Object.entries(V).flatMap(([h, v]) => v.a.map((x, n) => [x[1], n, h, x])).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]));
    for (const [g, , h, x] of adim) { const o = O[h]; d.gun(g); if (x[0] === "iade") await d.iade(o.f, g, 1); else if (x[0] === "bağsız") await d.kayit(o.C, "in", x[2], g); else { const r = await d.karttan(o.k, x[2], g); if (r.status > 299) throw new Error(`${h} karttan ${r.status}`); } }
    d.gun("2027-01-20"); for (const h in V) S[h] = await oku(d, O[h]);
    d.gun("2027-02-20"); for (const h in V) { const s = await oku(d, O[h]); S[h].gec = `${S[h].gec} / ${s.gec}`; }
    S.mut = await d.mutabakat(); return S;
  } finally { await d.kapat(); }
}
const kl = await kos("kilitli"), dv = await kos("devirli");
for (const [h, v] of Object.entries(V)) {
  await D.hucre(`${h}a`, `taksitler (elle: iade en eski borca) — ${v.ad}`, () => [`${v.taks} · Kalan ${v.kal}`, `${kl[h].taks} · Kalan ${kl[h].kal}`]);
  await D.hucre(`${h}b`, `Gecikmiş 20.01 / 20.02 (elle) — ${v.ad}`, () => [v.gec, kl[h].gec]);
  await D.hucre(`${h}c`, `DEĞİŞMEZ: cari bakiyesi — ${v.ad}`, () => [v.bak, kl[h].bak]);
  await D.hucre(`${h}d`, `kilitli = devirli eş (Kalan, Gecikmiş 20.01 / 20.02) — ${v.ad}`, () => [`${dv[h].kal} · ${dv[h].gec}`, `${kl[h].kal} · ${kl[h].gec}`]);
}
await D.hucre("KM", "DEĞİŞMEZ: Mutabakat Testi (kilitli / devirli)", () => ["temiz / temiz", `${kl.mut} / ${dv.mut}`]);

// D4 — tahsilat sınırının alanı; kayıt sayfasının okuduğu yanıt = kart penceresinin yanıtı.
{
  const d = await ac("2026-12-01"); try {
    await d.sirket("Form Şirketi"); await d.tablo([["D-100", "Kendi Kartı", "0500 000 00 01"], ["D-101", "Başka Kişi", "0500 000 00 02"]]);
    const A = { C: await d.cari("Tek Taksit") }; A.f = await d.fatura(A.C, "2026-12-01", 3); A.k = await d.kart(A.C, "2026-12-01", 900, 1, "2027-02-01");
    const B = { C: await d.cari("Kendi Kartı", { caseKey: "D-100", caseTitle: "D-100 · Kendi Kartı" }) }; B.f = await d.fatura(B.C, "2026-12-01", 3, 300, { rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } });
    B.k = B.f.kart || (await d.cariOku(B.C)).plans[0]?.id;
    d.gun("2027-01-10"); await d.kilit("2026-12-31"); await d.iade(A.f, "2027-01-10", 1); await d.iade(B.f, "2027-01-10", 1); d.gun("2027-01-20");
    const pa = await d.kartOku(A.k), ca = (await d.cariOku(A.C)).plans[0], pb = await d.kartOku(B.k);
    const kayit = (await d.ok("kayıt sayfası", "get", "cases/D-100/plans")).plans[0];
    const alan = x => `üst düzey ${x.collectLeft ?? "yok"} · totals ${"collectLeft" in (x.totals || {}) ? x.totals.collectLeft : "yok"}`;
    await D.hucre("A1", "sınır alanı kart yanıtının üst düzeyinde (900 − 300)", () => ["üst düzey 600 · totals yok", alan(pa)]);
    await D.hucre("A2", "sınır alanı cari kartı yanıtının kart özetinde", () => ["üst düzey 600 · totals yok", alan(ca)]);
    await D.hucre("A3", "kayda bağlı kart, iki yoldan sınır", () => ["600 = 600", `${pb.collectLeft ?? pb.totals.collectLeft} = ${kayit.collectLeft ?? kayit.totals.collectLeft}`]);
    const siradaki = x => `${x.ownNext?.no}. taksit ${x.ownNext?.remaining} · kendi kalanlar ${x.items.map(r => r.ownRemaining).join(" ")} · kendi kalan ${x.totals.ownRemaining}`;
    await D.hucre("A4", "kart penceresi: sıradaki taksit iade düşülmüş hesaptan (iade 1. taksiti kapatır)", () => ["2. taksit 300 · kendi kalanlar 0 300 300 · kendi kalan 600", siradaki(pb)]);
    await D.hucre("A5", "kayıt sayfası = kart penceresi: sıradaki taksit ve taksitlerin kendi kalanı", () => ["2. taksit 300 · kendi kalanlar 0 300 300 · kendi kalan 600", siradaki(kayit)]);
    const r1 = await d.karttan(A.k, "600,01", "2027-01-20"), r2 = await d.karttan(A.k, "600", "2027-01-20");
    await D.hucre("A6", "DEĞİŞMEZ: 600,01 reddedilir, 600 yazılır", () => ["409 / 200", `${r1.status} / ${r2.status}`]);
  } catch (e) { await D.hucre("A", "D4 düzeni", () => { throw e; }); } finally { await d.kapat(); }
}
process.exitCode = D.bitir(BUGUN_TUTMAZ);
