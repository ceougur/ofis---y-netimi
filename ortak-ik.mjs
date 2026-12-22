// BİRDEN ÇOK TAKSİT KARTI (BM-254-IKI-KART) — kabul denemelerinin ortak verisi. KÂHİN: aynı kayıtların DEVİRSİZ ikizi (S-KD3-3 = a: devirli dosyanın sırası devirsizinkiyle aynıdır) + elle yazılmış sayılar. Uydurma veri.
import { ac, say } from "./ortak.mjs";
export const taksitli = (count, firstDue) => ({ rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
export const GUNLER = ["2027-01-20", "2027-02-20", "2027-04-20"], DEVIR = "2027-01-05";
const A3 = ["2026-12-01", async (d, o) => { o.a = await d.fatura(o.C, "2026-12-01", 3, 300, taksitli(3, "2027-02-01")); }];
const B2 = ["2026-12-20", async (d, o) => { o.b = await d.fatura(o.C, "2026-12-20", 2, 300, taksitli(2, "2027-01-15")); }];
const ode = (gun, tutar, ek) => [gun, (d, o) => d.kayit(o.C, "in", tutar, gun, ek)];
const elle = (ad, gun, toplam, n, ilk, ek = {}) => [gun, async (d, o) => { o[ad] = { kart: await d.kart(o.C, gun, toplam, n, ilk, { coversBalance: false, ...ek }) }; }];
const iade = (ad, gun, adet) => [gun, (d, o) => d.iade({ ...o[ad], ...(d.devirli && gun >= DEVIR ? { arsiv: `arsiv:2026:${o[ad].id}` } : {}) }, gun, adet)];
const kapat = (ad, gun, kalan) => [gun, async (d, o) => d.ok("kart kapat", "put", `plans/${o[ad].kart}`, { status: "closed", closeRemaining: kalan })];
const temel = [A3, ode("2026-12-05", 600), B2];
// bekle: elle yazılan sayılar — "bakiye/gecikmiş/şüpheli · kart kalanları (toplam:kalan[taksit kalanları])" 20.01 ve 20.02.
export const H = {
  I1: { ad: "faturalı A 3×300, 05.12 bağsız 600, sonra faturalı B 2×300 (vadesi önce)", adim: temel, bekle: ["900/300/0 · 900:300[0/0/300] 600:600[300/300]", "900/600/0 · 900:300[0/0/300] 600:600[300/300]"] },
  I2: { ad: "elle açılmış iki kart, aynı tutarlar", adim: [elle("a", "2026-12-01", 900, 3, "2027-02-01"), ode("2026-12-05", 600), elle("b", "2026-12-20", 600, 2, "2027-01-15")], bekle: ["900/300/0 · 900:300[0/0/300] 600:600[300/300]", "900/600/0 · 900:300[0/0/300] 600:600[300/300]"] },
  I3: { ad: "ödeme iki karttan SONRA (25.12): en eski vadeler kapanır", adim: [A3, B2, ode("2026-12-25", 600)], bekle: ["900/0/0 · 900:600[0/300/300] 600:300[0/300]", "900/300/0 · 900:600[0/300/300] 600:300[0/300]"] },
  I4: { ad: "kısmi: 05.12'de 450", adim: [A3, ode("2026-12-05", 450), B2], bekle: ["1050/300/0 · 900:450[0/150/300] 600:600[300/300]", "1050/600/0 · 900:450[0/150/300] 600:600[300/300]"] },
  I5: { ad: "üç kart: A 01.12, B 03.12, ödeme 10.12 700, C 20.12", adim: [A3, ["2026-12-03", async (d, o) => { o.b = await d.fatura(o.C, "2026-12-03", 2, 300, taksitli(2, "2027-02-10")); }], ode("2026-12-10", 700), ["2026-12-20", async (d, o) => { o.c = await d.fatura(o.C, "2026-12-20", 2, 310, taksitli(2, "2027-01-15")); }]], bekle: ["1420/310/0 · 600:300[0/300] 620:620[310/310] 900:500[0/200/300]", "1420/620/0 · 600:300[0/300] 620:620[310/310] 900:500[0/200/300]"] },
  I6: { ad: "I1 + 10.01'de bağsız 300 → B'nin 15.01'i kapanır", adim: [...temel, ode("2027-01-10", 300)], bekle: ["600/0/0 · 900:300[0/0/300] 600:300[0/300]", "600/300/0 · 900:300[0/0/300] 600:300[0/300]"] },
  I6b: { ad: "I1 + 10.01'de bağsız 500", adim: [...temel, ode("2027-01-10", 500)], bekle: ["400/0/0 · 900:300[0/0/300] 600:100[0/100]", "400/100/0 · 900:300[0/0/300] 600:100[0/100]"] },
  I6c: { ad: "I1 + 10.01'de A kartından 200", adim: [...temel, ["2027-01-10", async (d, o) => { const r = await d.karttan(o.a.kart, 200, "2027-01-10"); if (r.status > 299) throw new Error(`karttan ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); }]] },
  I6d: { ad: "I1 + 10.01'de B kartından 200", adim: [...temel, ["2027-01-10", async (d, o) => { const r = await d.karttan(o.b.kart, 200, "2027-01-10"); if (r.status > 299) throw new Error(`karttan ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); }]] },
  I7: { ad: "I1 + devirden SONRA (10.01) A'dan 300 iade", adim: [...temel, iade("a", "2027-01-10", 1)] },
  I7b: { ad: "I1 + devirden SONRA (10.01) B'den 300 iade", adim: [...temel, iade("b", "2027-01-10", 1)] },
  I7c: { ad: "I1 + devirden ÖNCE, Ocak tarihli (03.01) A'dan 300 iade", adim: [...temel, iade("a", "2027-01-03", 1)] },
  I7d: { ad: "I1 + devirden ÖNCE, Ocak tarihli (03.01) B'den 300 iade", adim: [...temel, iade("b", "2027-01-03", 1)] },
  I7e: { ad: "I1 + Aralık'ta (28.12) A'dan 300 iade", adim: [...temel, iade("a", "2026-12-28", 1)] },
  I8: { ad: "I1 + 28.12'de 300 şüpheli", adim: [...temel, ["2026-12-28", (d, o) => d.supheli(o.C, 300, "2026-12-28")]] },
  I8b: { ad: "I1 + 28.12'de 700 şüpheli (iki karta yayılır)", adim: [...temel, ["2026-12-28", (d, o) => d.supheli(o.C, 700, "2026-12-28")]] },
  I8c: { ad: "I1 + 28.12'de 900 şüpheli (tamamı)", adim: [...temel, ["2026-12-28", (d, o) => d.supheli(o.C, 900, "2026-12-28")]] },
  I8d: { ad: "A + 600 ödeme + A'nın kalanı 300 şüpheli (06.12), SONRA B", adim: [A3, ode("2026-12-05", 600), ["2026-12-06", (d, o) => d.supheli(o.C, 300, "2026-12-06")], B2] },
  I9: { ad: "kart A + ödeme 600 + açık fatura 1.500 + Mevcut Borcu Taksitlendir 620", adim: [A3, ode("2026-12-05", 600), ["2026-12-20", async (d, o) => { o.b = await d.fatura(o.C, "2026-12-20", 5, 300, { vade: "2027-01-10" }); }], ["2026-12-21", async (d, o) => { o.m = { kart: await d.kart(o.C, "2026-12-21", 620, 2, "2027-01-15") }; }]] },
  I9b: { ad: "A + 600 ödeme + A 'Borçta Kalsın' ile kapanır (06.12) + B", adim: [elle("a", "2026-12-01", 900, 3, "2027-02-01"), ode("2026-12-05", 600), kapat("a", "2026-12-06", 300), elle("b", "2026-12-20", 600, 2, "2027-01-15")] },
  I9c: { ad: "I2 + Ocak'ta B kapatılır (kalan borçta)", adim: [elle("a", "2026-12-01", 900, 3, "2027-02-01"), ode("2026-12-05", 600), elle("b", "2026-12-20", 600, 2, "2027-01-15"), kapat("b", "2027-01-10", 600)] },
  I10: { ad: "I1 + 10.01'de A yeniden dağıtılır (aynı toplam, 3 taksit, 01.03'ten)", adim: [...temel, ["2027-01-10", (d, o) => d.ok("dağıt", "post", `plans/${o.a.kart}/distribute`, { count: "3", firstDue: "2027-03-01", everyMonths: "1" })]] },
  I10b: { ad: "I1 + 10.01'de B yeniden dağıtılır (4 taksit, 10.02'den)", adim: [...temel, ["2027-01-10", (d, o) => d.ok("dağıt", "post", `plans/${o.b.kart}/distribute`, { count: "4", firstDue: "2027-02-10", everyMonths: "1" })]] },
  I15: { ad: "aynı vadeli iki kart (15.01), ödeme arada 500", adim: [["2026-12-01", async (d, o) => { o.a = await d.fatura(o.C, "2026-12-01", 3, 300, taksitli(3, "2027-01-15")); }], ode("2026-12-05", 500), B2], bekle: ["1000/400/0 · 900:400[0/100/300] 600:600[300/300]".replace("1000/400", "1000/300"), "1000/700/0 · 900:400[0/100/300] 600:600[300/300]"] },
  I16: { ad: "elle kart 900'ün 600'ü taksitli (300 bölünmemiş), 05.12 400, sonra B", adim: [["2026-12-01", async (d, o) => { const k = await d.ok("kart", "post", "plans", { name: "Kart", registeredOn: "2026-12-01", total: "900", accountId: o.C, mode: "none", coversBalance: false }); o.a = { kart: k.id ?? k.plan?.id }; for (const [dueDate, amount] of [["2027-02-01", "300"], ["2027-03-01", "300"]]) await d.ok("taksit", "post", `plans/${o.a.kart}/items`, { dueDate, amount }); }], ode("2026-12-05", 400), elle("b", "2026-12-20", 600, 2, "2027-01-15")] },
  I17: { ad: "peşin fazla: 05.12'de 1.000 (A 900 biter, 100 avans), sonra B", adim: [A3, ode("2026-12-05", 1000), B2], bekle: ["500/200/0 · 900:0[0/0/0] 600:500[200/300]", "500/500/0 · 900:0[0/0/0] 600:500[200/300]"] },
  I18: { ad: "A, ödeme 600, vadesi 10.01 açık fatura 300, sonra B", adim: [A3, ode("2026-12-05", 600), ["2026-12-10", async (d, o) => { o.x = await d.fatura(o.C, "2026-12-10", 1, 300, { vade: "2027-01-10" }); }], B2] },
  I18b: { ad: "I18 + açık faturaya bağlı 100 (15.12) + Ocak'ta bağsız 350", adim: [A3, ode("2026-12-05", 600), ["2026-12-10", async (d, o) => { o.x = await d.fatura(o.C, "2026-12-10", 1, 300, { vade: "2027-01-10" }); }], ["2026-12-15", (d, o) => d.kayit(o.C, "in", 100, "2026-12-15", { invoiceId: o.x.id })], B2, ode("2027-01-12", 350)] },
  I19: { ad: "A, ödeme 300, B, ödeme 300 (28.12), sonra C (10.01'den)", adim: [A3, ode("2026-12-05", 300), B2, ode("2026-12-28", 300), ["2026-12-29", async (d, o) => { o.c = await d.fatura(o.C, "2026-12-29", 2, 310, taksitli(2, "2027-01-10")); }]] },
  I20: { ad: "I1 + Ocak'ta yeni kart C (yeni fatura)", adim: [...temel, ["2027-01-08", async (d, o) => { o.c = await d.fatura(o.C, "2027-01-08", 2, 310, taksitli(2, "2027-02-05")); }], ode("2027-01-12", 400)] },
  I21: { ad: "I1 + Borç Yaz 250 (22.12, bağsız borç)", adim: [...temel, ["2026-12-22", (d, o) => d.kayit(o.C, "debt", 250, "2026-12-22")]] },
  I22: { ad: "Borç Yaz 250 (30.11) + I1", adim: [["2026-11-30", (d, o) => d.kayit(o.C, "debt", 250, "2026-11-30")], ...temel] },
  I23: { ad: "tek kart (değişmez): A, ödeme 450, açık fatura 300", adim: [A3, ode("2026-12-05", 450), ["2026-12-10", async (d, o) => { o.x = await d.fatura(o.C, "2026-12-10", 1, 300, { vade: "2027-01-10" }); }]] },
};
/** Kararlı tasarım (yıl sonu netleşmesi): ikizle değil BUGÜNKÜ sayılarla karşılaştırılır. */
export const BUGUNKU = {
  I11: { ad: "I1 + 15.12 alış faturası 400 (karşı yön)", adim: [...temel, ["2026-12-15", (d, o) => d.fatura(o.C, "2026-12-15", 1, 400, { kind: "purchase", vade: "2027-01-05" })]] },
  I11b: { ad: "I1 + 28.12 müşteriye ödeme 200 (out)", adim: [...temel, ["2026-12-28", (d, o) => d.kayit(o.C, "out", 200, "2026-12-28")]] },
};
const sutun = (r, ad) => r.headers.indexOf(ad);
/** Bir günün bütün raporları bir kez okunur, müşteri adına bölünür. */
async function raporlar(d) {
  const R = {};
  for (const [id, kim, al] of [["alacak-yaslandirma", "Cari / Kişi", null], ["geciken-taksitler", "Cari", ["Vade", "Tutar", "Kalan"]], ["taksit-vadeleri", "Cari", ["Vade", "Tutar", "Kalan"]], ["taksit-kartlari", "Cari", ["Kayıt", "Toplam", "Kalan", "Geciken", "Sıradaki Vade", "Durum"]], ["acik-faturalar", "Cari", ["Vade", "Taraf", "Kalan"]]]) {
    const r = await d.ok(id, "get", `report-center/${id}`), k = sutun(r, kim); if ((r.total ?? r.rows.length) > r.rows.length) throw new Error(`${id}: rapor kesildi (${r.rows.length} / ${r.total})`); if (k < 0) throw new Error(`${id}: ${kim} sütunu yok (${r.headers.join("|")})`);
    R[id] = {}; for (const x of r.rows) (R[id][x[k]] ??= []).push((al ? al.map(a => { const i = sutun(r, a); if (i < 0) throw new Error(`${id}: ${a} yok`); return x[i]; }) : x.filter((_, i) => i !== k)).join("|"));
    for (const n in R[id]) R[id][n].sort();
  }
  const L = await d.ok("Taksitler", "get", "plans"); R.liste = {}; for (const p of L.plans) (R.liste[p.accountName] ??= []).push(`${say(p.totals.total)}:${say(p.totals.remaining)}:${say(p.totals.overdue)}:${p.next?.dueDate || "-"}:${p.state}`); for (const n in R.liste) R.liste[n].sort();
  return R;
}
export async function oku(d, O, tamam = true) {
  const R = tamam ? await raporlar(d) : null, s = {};
  for (const no in O) { const c = await d.cariOku(O[no].C), t = c.totals, K = [];
    for (const p of c.plans || []) { const k = await d.kartOku(p.id); K.push(`${say(k.totals.total)}:${say(k.totals.remaining)}[${k.items.map(i => say(i.remaining)).join("/")}]`); }
    K.sort((a, b) => (O[no].sira ? 0 : 0) || a.localeCompare(b, "en"));
    s[no] = { para: `${say(t.balance)}/${say(t.overdueDebt)}/${say(t.doubtfulQueue)}`, kart: K.join(" ") };
    if (R) for (const id in R) s[no][id] = (R[id][O[no].ad] || []).join(" ; ");
  }
  return s;
}
/** Bütün müşteriler tek şirkette; devirli: 05.01'de devir. Dönüş: gün → müşteri → okumalar + mutabakat + mizan. */
export async function kos(KUME, devirli, { ac: acan = {}, sonra = null, gunler = GUNLER } = {}) {
  const d = await ac("2026-01-02", acan), O = {}, cikti = {}, hata = {}; d.devirli = devirli;
  try {
    const co = await d.sirket(devirli ? "Devirli" : "Devirsiz"); d.gun("2026-11-01"); let n = 0;
    for (const no in KUME) O[no] = { ad: `Müşteri ${String(++n).padStart(4, "0")}`, C: "" }; for (const no in O) O[no].C = await d.cari(O[no].ad);
    const isler = []; for (const no in KUME) KUME[no].adim.forEach(([gun, f], i) => isler.push([gun, i, no, f])); isler.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
    let bu = ""; const yap = async L => { for (const [gun, , no, f] of L) { if (gun !== bu) { d.gun(gun); bu = gun; } try { await f(d, O[no]); } catch (e) { hata[no] = String(e.message || e).slice(0, 260); } } };
    await yap(isler.filter(x => x[0] < DEVIR)); d.gun(DEVIR); if (devirli) await d.devir(); await yap(isler.filter(x => x[0] >= DEVIR));
    for (const g of gunler) { d.gun(g); cikti[g] = await oku(d, O); cikti[g].mutabakat = await d.mutabakat(); const m = await d.ok("defter", "get", "ledger"); cikti[g].mizan = (m.trial?.accounts || []).map(t => `${t.code}=${say(t.balance)}`).join(" "); }
    if (sonra) await sonra(d, O, co, cikti);
    return { cikti, hata, O };
  } finally { await d.kapat(); }
}
