// 2.5.4 (BM-254-IKI-KART) — TOHUMLU TARAMA: rastgele müşteriler (1–3 kart, 0–2 açık fatura; ödemeler kartlardan önce / arada / sonra; Ocak kayıtları; seyrek: şüpheli, alış, kapanmış kart).
// Aynı adımlar devirsiz ve devirli koşulur; eski kodun kopyasında da devirli koşulur ve üçü karşılaştırılır. GERİLEME = eskide devirsizle aynı olup yenide farklı olan müşteri (0 olmalı).
// Kullanım: node test/iki-kart-devir-tarama-254.mjs kos <devirli|devirsiz> <tohum> <müşteri> <çıktı.json>
//           node test/iki-kart-devir-tarama-254.mjs karsilastir <devirsiz.json> <eski-devirli.json> <yeni-devirli.json>
import { readFileSync, writeFileSync } from "node:fs";
import { boot } from "./banka-210-ortak.mjs";
import { takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const OKUMALAR = ["2027-01-20", "2027-02-20", "2027-04-20"];
const DEVIR = "2027-01-05";

function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Müşterinin adımları yalnız tohumdan (programın yanıtından bağımsız): [{ gun, tur, ... }], gün sırasıyla (aynı günde üretim sırası). */
export function musteri(tohum) {
  const r = rastgele(tohum);
  const tam = (alt, ust) => alt + Math.floor(r() * (ust - alt + 1));
  const olur = p => r() < p;
  const aralik = (alt = 1, ust = 28) => `2026-12-${String(tam(alt, ust)).padStart(2, "0")}`;
  const vade = () => `2027-0${tam(1, 4)}-${String(tam(6, 27)).padStart(2, "0")}`;
  const adim = [];
  const kartlar = tam(1, 3);
  for (let i = 0; i < kartlar; i += 1) adim.push({ gun: aralik(), tur: olur(0.7) ? "faturaKarti" : "elKarti", adet: tam(1, 4), taksit: tam(1, 4), fiyat: tam(2, 8) * 50, vade: vade() });
  for (let i = tam(0, 2); i > 0; i -= 1) adim.push({ gun: aralik(), tur: "acik", adet: tam(1, 3), fiyat: tam(2, 8) * 50, vade: vade() });
  for (let i = tam(0, 3); i > 0; i -= 1) adim.push({ gun: aralik(2, 30), tur: "tahsilat", tutar: tam(1, 16) * 50 });
  if (olur(0.2)) adim.push({ gun: aralik(5, 30), tur: "karttan", sira: tam(0, kartlar - 1), tutar: tam(1, 6) * 50 });
  if (olur(0.1)) adim.push({ gun: aralik(10, 30), tur: "supheli", tutar: tam(1, 6) * 50 });
  if (olur(0.1)) adim.push({ gun: aralik(5, 30), tur: "alis", tutar: tam(1, 10) * 50, vade: vade() });
  if (olur(0.08)) adim.push({ gun: aralik(15, 30), tur: "kapat", sira: tam(0, kartlar - 1) });
  if (olur(0.15)) adim.push({ gun: `2027-01-0${tam(2, 4)}`, tur: olur(0.5) ? "tahsilat" : "iade", sira: 0, tutar: tam(1, 8) * 50 });
  if (olur(0.35)) adim.push({ gun: `2027-01-${tam(10, 18)}`, tur: "tahsilat", tutar: tam(1, 12) * 50 });
  if (olur(0.12)) adim.push({ gun: `2027-01-${tam(10, 18)}`, tur: "iade", sira: tam(0, 2) });
  if (olur(0.12)) adim.push({ gun: `2027-01-${tam(10, 18)}`, tur: "faturaKarti", adet: tam(1, 3), taksit: tam(1, 3), fiyat: 300, vade: "2027-02-10" });
  if (olur(0.1)) adim.push({ gun: `2027-01-${tam(10, 18)}`, tur: "karttan", sira: tam(0, kartlar - 1), tutar: tam(1, 6) * 50 });
  return adim.map((a, i) => ({ a, i })).sort((x, y) => (x.a.gun < y.a.gun ? -1 : x.a.gun > y.a.gun ? 1 : x.i - y.i)).map(({ a }) => a);
}
const taksitli = a => ({ cash: [], rest: "installments", installments: { count: a.taksit, firstDue: a.vade, everyMonths: 1 } });
const ISLEM = {
  async faturaKarti(p, o, a) {
    const f = await p.fatura(o.C, a.gun, a.adet, taksitli(a), { fiyat: a.fiyat });
    o.f.push(f);
    o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
  },
  elKarti: async (p, o, a) => o.k.push(await p.kart(o.C, a.gun, a.adet * a.fiyat, a.taksit, a.vade)),
  acik: async (p, o, a) => o.f.push(await p.fatura(o.C, a.gun, a.adet, { rest: "open" }, { fiyat: a.fiyat, vade: a.vade })),
  alis: (p, o, a) => p.fatura(o.C, a.gun, 1, { rest: "open" }, { kind: "purchase", fiyat: a.tutar, vade: a.vade }),
  tahsilat: (p, o, a) => p.kayit(o.C, "in", a.tutar, a.gun),
  karttan: (p, o, a) => (o.k[a.sira] ? p.karttan(o.C, a.tutar, a.gun, o.k[a.sira]) : null),
  supheli: (p, o, a) => p.supheli(o.C, a.tutar, a.gun),
  kapat: (p, o, a) => (o.k[a.sira] ? p.ok("kapat", p.api.put(p.w(`plans/${o.k[a.sira]}`), { status: "closed" })) : null),
  iade: (p, o, a) => (o.f[a.sira] ? p.iade(o.C, o.f[a.sira], a.gun, 1) : null),
};
async function kos(devirli, tohum, adet) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Tarama" })).data.company.id;
    const p = islemler(side.api, company);
    s.gun("2026-12-01");
    const liste = [];
    for (let i = 0; i < adet; i += 1) liste.push({ no: i, adim: musteri(tohum * 100_003 + i), C: await p.cari(`Müşteri ${i}`), k: [], f: [], red: [], oku: {} });
    const gunler = [...new Set([...liste.flatMap(o => o.adim.map(a => a.gun)), DEVIR, ...OKUMALAR])].sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (gun === DEVIR && devirli) {
        const { job } = await takas(side.api, { company });
        if (job.state !== "done") throw new Error(`devir: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 1500)}`);
        for (const o of liste) for (const f of o.f) f.arsiv = `arsiv:2026:${f.id}`;
      }
      for (const o of liste) for (const [i, a] of o.adim.entries()) {
        if (a.gun !== gun) continue;
        try {
          await ISLEM[a.tur](p, o, a);
        } catch (error) {
          // Programın reddettiği adım (ör. kartın kalanını aşan tahsilat) sayılır ve iki dosyada aynı olmalıdır.
          if (!/: 4\d\d /.test(String(error.message))) throw error;
          o.red.push(`${i}:${a.tur}:${/: (4\d\d)/.exec(error.message)[1]}`);
        }
      }
      if (!OKUMALAR.includes(gun)) continue;
      for (const o of liste) {
        const { bakiye, gecikmis, supheli } = await p.oku(o.C);
        const kartlar = [];
        for (const id of o.k) kartlar.push(await p.taksitler(id));
        o.oku[gun] = { bakiye, gecikmis, supheli, kalan: kartlar.map(k => k.kalan), taksit: kartlar.map(k => k.satirlar.map(x => Number(x.split("→")[1])).join("/")), acik: (await p.acikFaturalar(o.C)).satirlar.map(row => `${row.no} ${row.vade} ${row.kalan}`) };
      }
      await p.mutabakat(`${devirli ? "devirli" : "devirsiz"} ${gun}`);
    }
    return liste.map(({ no, adim, red, oku }) => ({ no, adim, red, oku }));
  } finally {
    await side.server.close();
  }
}
const [komut, ...arg] = process.argv.slice(2);
if (komut === "kos") {
  const sonuc = await kos(arg[0] === "devirli", Number(arg[1]), Number(arg[2]));
  writeFileSync(arg[3], JSON.stringify(sonuc));
  console.log(`${arg[0]} tohum ${arg[1]}: ${sonuc.length} müşteri, ${sonuc.reduce((n, o) => n + o.adim.length, 0)} adım, ${sonuc.reduce((n, o) => n + o.red.length, 0)} red`);
  process.exit(0);
} else if (komut === "karsilastir") {
  const [siz, eski, yeni] = arg.map(dosya => JSON.parse(readFileSync(dosya, "utf8")));
  // Devirden sonraki iadede devirli kartın Toplam'ı ve taksit düzeni küçülmez (bugünkü görünüm): o müşteride kartın Kalan'ı karşılaştırılır, taksitleri değil.
  const fark = (a, b) => {
    const iadeli = a.adim.some(x => x.tur === "iade" && x.gun > DEVIR);
    const alanlar = new Set(a.red.join() === b.red.join() ? [] : ["red"]);
    for (const gun of OKUMALAR) for (const alan of ["bakiye", "gecikmis", "supheli", "kalan", "taksit", "acik"]) if (!(iadeli && alan === "taksit") && JSON.stringify(a.oku[gun][alan]) !== JSON.stringify(b.oku[gun][alan])) alanlar.add(alan);
    return [...alanlar];
  };
  const tablo = siz.map((a, i) => ({ no: a.no, tur: [...new Set(a.adim.map(x => x.tur))].filter(t => ["alis", "supheli", "kapat", "iade"].includes(t)).join("+") || "yalın", kart: a.adim.filter(x => /Karti$/.test(x.tur) && x.gun < "2027").length, eski: fark(a, eski[i]), yeni: fark(a, yeni[i]) }));
  const gerileme = tablo.filter(x => !x.eski.length && x.yeni.length);
  const say = (liste, anahtar) => JSON.stringify(liste.reduce((n, x) => ({ ...n, [anahtar(x)]: (n[anahtar(x)] || 0) + 1 }), {}));
  console.log(`müşteri ${tablo.length} (birden çok kartlı ${tablo.filter(x => x.kart > 1).length}) · eski kodda farklı ${tablo.filter(x => x.eski.length).length} · yeni kodda farklı ${tablo.filter(x => x.yeni.length).length} · GERİLEME ${gerileme.length}`);
  console.log(`yeni kodda kalan farklar: ${say(tablo.filter(x => x.yeni.length), x => `${x.tur}: ${x.yeni.join(",")}`)}`);
  if (gerileme.length) console.log(`gerileme: ${JSON.stringify(gerileme)}`);
  for (const x of tablo.filter(y => y.yeni.length).slice(0, Number(process.env.GOSTER) || 0)) for (const gun of OKUMALAR) console.log(x.no, x.tur, gun, "\n  siz ", JSON.stringify(siz[x.no].oku[gun]), "\n  eski", JSON.stringify(eski[x.no].oku[gun]), "\n  yeni", JSON.stringify(yeni[x.no].oku[gun]), gun === OKUMALAR[0] ? `\n  ${JSON.stringify(siz[x.no].adim)}` : "");
  process.exit(gerileme.length ? 1 : 0);
}
