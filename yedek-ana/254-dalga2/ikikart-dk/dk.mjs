// Dar kontrol dk-ikikart: rastgele müşteriler; KOD=<ağaç>. kos <devirli|devirsiz> <tohum> <adet> <kilit> <çıktı> ; kars <siz> <eski> <yeni>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEVIR = "2027-01-05", OKU = ["2027-01-07", "2027-01-20", "2027-02-20", "2027-04-20"];
const rnd = t => { let a = t >>> 0; return () => { a = (a + 0x9e3779b9) >>> 0; let x = a ^ (a >>> 16); x = Math.imul(x, 0x21f0aaad); x ^= x >>> 15; x = Math.imul(x, 0x735a2d97); x ^= x >>> 15; return (x >>> 0) / 4294967296; }; };
export function musteri(tohum) {
  const r = rnd(tohum); r(); r();
  const n = (a, b) => a + Math.floor(r() * (b - a + 1)), p = q => r() < q, sec = l => l[n(0, l.length - 1)];
  const ara = (a = 1, b = 28) => `2026-12-${String(n(a, b)).padStart(2, "0")}`;
  const vade = () => (process.env.PROFIL ? vadeT() : sec(["2026-12-29", "2027-01-15", "2027-01-15", "2027-02-01", "2027-02-01", "2027-02-10", "2027-03-05", "2027-01-31"]));
  const PR = process.env.PROFIL || ""; const kullan = new Set();
  const vade0 = vade; const vadeT = () => { for (;;) { const g = n(0, 100), d = new Date(Date.UTC(2027, 0, 6 + g)).toISOString().slice(0, 10); const h = d.slice(8); if (+h > 27 || kullan.has(h)) continue; kullan.add(h); return d; } };
  const para = () => (p(0.3) ? n(3000, 60000) / 100 : n(1, 14) * 50);
  const A = [], k = n(1, 4), sade = p(process.env.PROFIL === "sup" ? 0 : 0.45);
  for (let i = 0; i < k; i += 1) {
    const tur = sec(sade ? ["fk", "ek", "fk"] : ["fk", "ek", "fk", "pes", "eksik", "bk", "exc"]);
    A.push({ gun: ara(1, 26), tur, adet: n(1, 3), fiyat: p(0.3) ? n(10000, 50000) / 100 : n(2, 8) * 50, taksit: n(1, 4), vade: vade(), pesin: n(1, 4) * 25 });
  }
  for (let i = n(0, 2); i > 0; i -= 1) A.push({ gun: ara(), tur: "acik", adet: n(1, 3), fiyat: n(2, 8) * 50, vade: vade() });
  for (let i = n(0, 3); i > 0; i -= 1) A.push({ gun: ara(2, 30), tur: sade ? "tah" : sec(["tah", "tah", "tahF", "cek"]), sira: n(0, 1), tutar: para() });
  if (p(0.25)) A.push({ gun: ara(5, 30), tur: "kar", sira: n(0, k - 1), tutar: para() });
  if (!sade) {
    if (p(0.12)) A.push({ gun: ara(5, 30), tur: "borc", tutar: para() });
    if (p(PR === "sup" ? 1 : PR ? 0 : 0.2)) A.push({ gun: ara(10, 30), tur: "sup", tutar: para() });
    if (p(PR ? 0 : 0.08)) A.push({ gun: ara(5, 30), tur: "alis", tutar: para(), vade: vade() });
    if (p(0.1)) A.push({ gun: ara(12, 30), tur: "kap", sira: n(0, k - 1) });
    if (p(0.12)) A.push({ gun: ara(20, 30), tur: "iade", sira: n(0, 2) });
    if (p(0.12)) A.push({ gun: `2027-01-0${n(2, 4)}`, tur: sec(["iade", "tah", "tahF", "kar", "kap"]), sira: n(0, 1), tutar: para() });
  }
  // devirden sonra
  if (p(0.35)) A.push({ gun: `2027-01-${n(10, 18)}`, tur: "tah", tutar: para() });
  if (p(0.15)) A.push({ gun: `2027-01-${n(10, 18)}`, tur: "kar", sira: n(0, k - 1), tutar: para() });
  if (p(0.12)) A.push({ gun: `2027-01-${n(10, 18)}`, tur: "iade", sira: n(0, 2) });
  if (p(0.12)) A.push({ gun: `2027-01-${n(10, 18)}`, tur: "fk", adet: n(1, 3), fiyat: 300, taksit: n(1, 3), vade: "2027-02-10" });
  if (p(PR === "degis" ? 0.65 : PR === "sup" ? 0.3 : 0.12)) A.push({ gun: `2027-01-0${n(8, 9)}`, tur: "dag", sira: n(0, k - 1), taksit: n(1, 5), vade: sec(["2027-01-15", "2027-02-01", "2027-03-05"]) });
  if (p(PR === "degis" ? 0.35 : 0.08)) A.push({ gun: `2027-01-${n(10, 18)}`, tur: "kap", sira: n(0, k - 1) });
  if (p(0.08)) A.push({ gun: "2027-01-19", tur: "tahSil" });
  if (p(0.1)) A.push({ gun: `2027-01-${n(10, 18)}`, tur: "ad", sira: n(0, k - 1) });
  return A.map((a, i) => ({ a, i })).sort((x, y) => (x.a.gun < y.a.gun ? -1 : x.a.gun > y.a.gun ? 1 : x.i - y.i)).map(({ a }) => a);
}
async function yukle(KOD) {
  const m = u => import(pathToFileURL(`${KOD}/${u}`).href);
  const [{ boot, xlsxSheets }, { takas }, { islemler, saat }] = [await m("test/banka-210-ortak.mjs"), await m("test/fixtures/devir-d4b2-ortak.mjs"), await import(pathToFileURL(`${process.env.ORTAK || KOD}/test/fixtures/para-254-ortak.mjs`).href)];
  return { boot, xlsxSheets, takas, islemler, saat };
}
const tak = a => ({ cash: [], rest: "installments", installments: { count: a.taksit, firstDue: a.vade < a.gun ? "2027-01-15" : a.vade, everyMonths: 1 } });
const vd = a => (a.vade < a.gun ? "2027-01-15" : a.vade);
let cekNo = 0;
export const ISLEM = {
  async fk(p, o, a) { const f = await p.fatura(o.C, a.gun, a.adet, tak(a), { fiyat: a.fiyat }); o.f.push(f); const pid = (await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId; if (pid) o.k.push(pid); },
  async pes(p, o, a) { const f = await p.fatura(o.C, a.gun, a.adet, { ...tak(a), cash: [{ method: "cash", amount: String(a.pesin) }] }, { fiyat: a.fiyat }); o.f.push(f); const pid = (await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId; if (pid) o.k.push(pid); },
  async ek(p, o, a) { o.k.push(await p.kart(o.C, a.gun, Math.round(a.adet * a.fiyat * 100) / 100, a.taksit, vd(a))); },
  // taksitlere bölünmemiş kalanı olan kart: taksitsiz açılır, iki elle taksit
  async eksik(p, o, a) { const t = Math.round(a.adet * a.fiyat * 100) / 100; const x = await p.ok("kart", p.api.post(p.w("plans"), { name: `Kart ${o.no}`, registeredOn: a.gun, total: String(t), accountId: o.C })); const id = x.id ?? x.plan.id; o.k.push(id); await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: vd(a), amount: String(Math.round(t * 40) / 100) })); if (a.taksit > 2) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: "2027-03-05", amount: String(Math.round(t * 20) / 100) })); },
  async bk(p, o, a) { const t = Math.round(a.adet * a.fiyat * 100) / 100; await p.kayit(o.C, "debt", t, a.gun); o.k.push(await p.borcKarti(o.C, a.gun, t, a.taksit, vd(a))); },
  async exc(p, o, a) { return ISLEM.ek(p, o, a); },
  acik: async (p, o, a) => { const f = await p.fatura(o.C, a.gun, a.adet, { rest: "open" }, { fiyat: a.fiyat, vade: vd(a) }); o.f.push(f); o.acik.push(f); },
  alis: (p, o, a) => p.fatura(o.C, a.gun, 1, { rest: "open" }, { kind: "purchase", fiyat: a.tutar, vade: vd(a) }),
  tah: async (p, o, a) => { const x = await p.kayit(o.C, "in", a.tutar, a.gun); if (a.gun > DEVIR) o.son = x.entry?.id || x.entryId || x.id; },
  borc: (p, o, a) => p.kayit(o.C, "debt", a.tutar, a.gun),
  tahF: (p, o, a) => { const f = o.acik[a.sira]; return f ? p.kayit(o.C, "in", a.tutar, a.gun, { invoiceId: f.id }) : null; },
  cek: (p, o, a) => p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", serialNo: `C${o.no}-${cekNo += 1}`, bank: "Akbank", accountId: o.C, amount: String(a.tutar), issueDate: a.gun, dueDate: "2027-06-15", allowDuplicate: true })),
  kar: (p, o, a) => (o.k[a.sira] ? p.karttan(o.C, a.tutar, a.gun, o.k[a.sira]) : null),
  sup: (p, o, a) => p.supheli(o.C, a.tutar, a.gun),
  kap: (p, o, a) => (o.k[a.sira] ? p.ok("kapat", p.api.put(p.w(`plans/${o.k[a.sira]}`), { status: "closed" })) : null),
  iade: (p, o, a) => (o.f[a.sira] ? p.iade(o.C, o.f[a.sira], a.gun, 1) : null),
  dag: (p, o, a) => (o.k[a.sira] ? p.ok("dağıt", p.api.post(p.w(`plans/${o.k[a.sira]}/distribute`), { count: a.taksit, firstDue: a.vade, everyMonths: 1 })) : null),
  vadeKay: async (p, o, a) => { const x = await p.ok("kart", p.api.get(p.w(`plans/${o.k[a.sira]}`))); await p.ok("vade", p.api.put(p.w(`plans/${o.k[a.sira]}/items/${x.items[a.taksit || 0].id}`), { dueDate: a.vade, amount: String(x.items[a.taksit || 0].amount) })); },
  ad: async (p, o, a) => { if (!o.k[a.sira]) return; await p.ok("ad", p.api.put(p.w(`plans/${o.k[a.sira]}`), { note: "yeni not", phone: "" })); },
  tahSil: (p, o) => (o.son ? p.ok("tahsilat sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.son}`))) : null),
};
const kur = v => Math.round((Number(v) || 0) * 100);
export async function okuHepsi(p, liste, xlsxSheets, gun) {
  const g = u => p.ok(u, p.api.get(p.w(u)));
  const xl = async u => { const r = await p.api.raw("GET", p.w(u)); if (r.status !== 200) throw new Error(`${u}: ${r.status}`); const b = r.buffer; return Object.values(xlsxSheets(b))[0]; };
  const [yas, vad, gec, kartlar, acikX, yasP] = [await xl("report-center/alacak-yaslandirma/xlsx"), await xl("report-center/taksit-vadeleri/xlsx?from=2026-01-01&to=2028-12-31&preset=custom"), await xl("report-center/geciken-taksitler/xlsx"), await xl("report-center/taksit-kartlari/xlsx?planStatus=all"), await xl("report-center/acik-faturalar/xlsx"), null];
  const lst = await g("accounts?status=all&limit=5000"), pl = await g("plans?status=all"), du = await g("dues"), na = await g(`overview/nakit-akisi?from=${gun.slice(0, 4)}-01-01&to=${gun.slice(0, 4)}-12-31&overdue=1`), vt = await g(`overview/vade-takip?from=${+gun.slice(0, 4) - 1}-01-01&to=${gun.slice(0, 4)}-12-31`);
  const wa = await p.ok("wa", p.api.post(p.w("whatsapp/targets"), { all: true, kind: "message" }));
  const nr = [...(na.rows || []), ...(na.overdue?.items || na.overdue?.rows || (Array.isArray(na.overdue) ? na.overdue : []))];
  const satir = (rows, ad) => (rows || []).filter(r => r.some(c => c === ad || String(c).startsWith(`${ad} `))).map(r => r.slice()).map(r => r.join("|")).sort();
  for (const o of liste) {
    const ad = o.ad, c = await g(`accounts/${o.C}`), t = c.totals, L = (lst.accounts || []).find(x => x.id === o.C) || {}, w = wa.recipients.find(x => x.id === o.C) || {};
    const ks = []; for (const id of o.k) { const x = await g(`plans/${id}`); ks.push({ top: kur(x.totals.total), kal: kur(x.totals.remaining), od: kur(x.totals.paid), gec: kur(x.totals.overdue), it: x.items.map(i => `${i.dueDate} ${kur(i.remaining)} ${i.state}`) }); }
    const plx = o.k.map(id => (pl.plans || []).find(x => x.id === id)).map(x => (x ? `${kur(x.totals.remaining)}/${kur(x.totals.overdue)}` : "yok"));
    const kimlikli = i => JSON.stringify(i).includes(o.C) || i.party === ad || i.person === ad || i.title === ad || JSON.stringify(i).includes(`"${ad}"`);
    const D = [...(du.items || [])].filter(kimlikli).map(i => `${i.date || i.dueDate || i.due} ${kur(i.amount)} ${i.state || ""}`).sort();
    const V = (vt.rows || vt.items || []).filter(kimlikli).map(i => `${i.date || i.dueDate} ${kur(i.amount)}`).sort();
    const N = nr.filter(kimlikli).map(i => `${i.date} ${kur(i.amount)}`).sort();
    const acik = await p.acikFaturalar(o.C);
    o.oku[gun] = {
      bakiye: kur(t.balance), gecikmis: `${kur(t.overdueDebt)}/${kur(t.overdueCredit ?? t.overduePayable)}`, supheli: kur(t.doubtfulQueue), kartGec: `${kur(t.overdue)}/${t.overdueCount}`,
      liste: `${kur(L.balance ?? L.totals?.balance)}/${kur(L.overdueDebt ?? L.totals?.overdueDebt)}`,
      kalan: ks.map(x => x.kal).join(" "), taksit: ks.map(x => x.it.join(",")).join(" ; "), toplam: ks.map(x => `${x.top}/${x.od}`).join(" "),
      planListe: plx.join(" "), taksitKartlari: satir(kartlar, ad), vadeListesi: satir(vad, ad), geciken: satir(gec, ad), yas: satir(yas, ad),
      acik: acik.satirlar.map(s => `${s.vade} ${s.kalan}`).sort(), acikTum: satir(acikX, ad),
      takvim: D, vadeTakip: V, nakit: N, wa: `${w.next ? `${w.next.dueDate} ${kur(w.next.amount)}` : "-"} ${w.overdue?.count}/${kur(w.overdue?.amount)} ${kur(w.balance)}`,
    };
  }
}
export async function kos({ KOD, devirli, tohum, adet, kilit, sayim = {}, musteriler = null, DBG = null }) {
  const { boot, xlsxSheets, takas, islemler, saat } = await yukle(KOD);
  const s = saat("2026-01-02"), side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Dar" })).data.company.id, p = islemler(side.api, company);
    s.gun("2026-12-01");
    const liste = [];
    for (let i = 0; i < adet; i += 1) { const ad = `Mst${String(i).padStart(4, "0")}`; liste.push({ no: i, ad, adim: musteriler ? musteriler[i] : musteri(tohum * 7919 + i * 31), C: await p.cari(ad), k: [], f: [], acik: [], red: [], oku: {} }); }
    const gunler = [...new Set([...liste.flatMap(o => o.adim.map(a => a.gun)), DEVIR, "2027-01-04", ...OKU])].sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (gun === DEVIR && devirli) {
        const { job } = await takas(side.api, { company });
        if (job.state !== "done") throw new Error(`devir: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 3000)}`);
        for (const o of liste) for (const f of o.f) f.arsiv = `arsiv:2026:${f.id}`;
      }
      for (const o of liste) for (const [i, a] of o.adim.entries()) {
        if (a.gun !== gun) continue;
        try { await ISLEM[a.tur](p, o, a); sayim[a.tur] = (sayim[a.tur] || 0) + 1; } catch (e) { if (!/: [45]\d\d /.test(String(e.message))) throw e; if (/: 5\d\d /.test(e.message) && !process.env.SUS) console.log("500:", o.no, a.tur, JSON.stringify(a)); o.red.push(`${i}:${a.tur}:${String(e.message).slice(0, 260)}`); }
      }
      if (gun === "2027-01-04" && kilit) await p.kilit("2026-12-31");
      if ((OKU.includes(gun)) && !(DBG && process.env.OKUSUZ && gun > process.env.OKUSUZ)) { await okuHepsi(p, liste, xlsxSheets, gun); await p.mutabakat(gun); }
      if (DBG) await DBG({ gun, p, liste, side, s, company, xlsxSheets, takas, islemler, devirli });
    }
    return liste.map(({ no, ad, adim, red, oku }) => ({ no, ad, adim, red, oku }));
  } finally { await side.server.close(); }
}
const [komut, ...arg] = process.argv.slice(2);
if (komut === "kos") {
  const sayim = {}, x = await kos({ KOD: process.env.KOD, devirli: arg[0] === "devirli", tohum: +arg[1], adet: +arg[2], kilit: +arg[3], sayim });
  writeFileSync(arg[4], JSON.stringify(x)); console.log(`${process.env.KOD.slice(-8)} ${arg[0]} t${arg[1]} kilit${arg[3]}: ${x.length} müşteri, red ${x.reduce((n, o) => n + o.red.length, 0)}, ${JSON.stringify(sayim)}`); process.exit(0);
} else if (komut === "kars") {
  const [S, E, Y] = arg.map(f => JSON.parse(readFileSync(f, "utf8")));
  const ALAN = Object.keys(S[0].oku[OKU[0]]), say = {}, ger = {}, duz = {}; let mg = 0; const ayr = [];
  const kod = o => o.red.map(r => r.replace(/^(\d+:\w+:).*?: ([45]\d\d).*/s, "$1$2")).join();
  const redF = { eski: 0, yeni: 0, ger: [] };
  S.forEach((a, i) => {
    const re = kod(a) !== kod(E[i]), ry = kod(a) !== kod(Y[i]); redF.eski += re; redF.yeni += ry; if (!re && ry) redF.ger.push(a.no);
    let eF = false, yF = false; const g = new Set();
    for (const d of OKU) for (const al of ALAN) {
      const v = JSON.stringify(a.oku[d][al]), e = JSON.stringify(E[i].oku[d][al]) !== v, y = JSON.stringify(Y[i].oku[d][al]) !== v;
      if (["taksitKartlari", "vadeListesi", "geciken", "acikTum", "yas", "toplam"].includes(al) === false) { eF ||= e; yF ||= y; }
      say[al] ??= [0, 0]; say[al][0] += e; say[al][1] += y;
      if (!e && y) { ger[al] = (ger[al] || 0) + 1; g.add(`${d} ${al}`); } if (e && !y) duz[al] = (duz[al] || 0) + 1;
    }
    if (g.size) ayr.push({ no: a.no, tam: !eF, tur: a.adim.map(x => x.tur).join(","), g: [...g].slice(0, 6) }); if (!eF && yF) mg += 1;
  });
  console.log("alan [eski≠siz, yeni≠siz] müşteri×gün:", JSON.stringify(say)); console.log("alan bazında gerileme:", JSON.stringify(ger)); console.log("düzelen:", JSON.stringify(duz));
  console.log("red farkı:", JSON.stringify(redF)); console.log(`MÜŞTERİ GERİLEMESİ (bütün alanlar eskide eşit): ${mg}; alan gerilemeli müşteri ${ayr.length}`);
  for (const x of ayr.slice(0, +process.env.N || 12)) console.log(JSON.stringify(x));
}
