// 2.5.8 ET-63 (S-258-37 = A) — hem mal satılan hem mal alınan cari: bağımsız küçük model + tohumlu rastgele dizi. Model programın kodundan değil kullanıcı kararlarından yazıldı:
//   · iade önce kendi faturasından düşer (bağlı ve karttan alınan paradan sonra), artanı en eski borca · bağsız para en eski vadeden kapatır, artanı bekler;
//   · 25.10.2026 kararı (2.4.6-IS-LISTESI.md:60): müşteriye Ödeme / tedarikçiden Tahsilat önce açık iadeyi, sonra borç kapatmış iadeyi (en eski önce) geri öder, fazlası avans;
//   · S-258-37 = A: kendi iadesi yüzünden boşta kalan para "fazla" değildir. Modelde fazla para = o tarafın iadesi HİÇ OLMASAYDI da boşta kalacak para (programın formülü değil, kararın sözü).
// Tutarlar TL, yalnız programın kendi API'si. Reddedilen istek modele yazılmaz, yanıtı okumaya girer ve SAYILIR.
import { elle, g, kos, once } from "./ikiz-255-ortak.mjs";
import { rng } from "../mutabakat/motor.mjs";

const sirala = (a, b) => (a.gun !== b.gun ? (a.gun < b.gun ? -1 : 1) : a.sinif !== b.sinif ? a.sinif - b.sinif : a.no - b.no);
const vadeSirasi = (a, b) => (a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1) : sirala(a, b));
const DIGER = { r: "p", p: "r" };

/** Bir tarafın borçlarını kapatır. acikIade: öbür tarafın açık iadeleri (yalnız bağsız para kapatır); geri: iade → geri ödenen; giden: bağsız para → iadeye giden; iadesiz: bu tarafın iadeleri yokmuş gibi. */
function taraf(kayitlar, yon, { acikIade = [], geri = new Map(), giden = new Map(), iadesiz = false, yalnizBagli = false } = {}) {
  const buTaraf = kayitlar.filter(k => k.yon === yon);
  const borclar = [...buTaraf.filter(k => k.tur === "borc").flatMap(k => (k.taksitler || [[k.vade || k.gun, k.tutar]]).map(([vade, tutar]) => ({ borc: k, gun: k.gun, sinif: 0, no: k.no, vade, kalan: tutar }))),
    ...acikIade.map(({ iade, tutar }) => ({ iade, gun: iade.gun, sinif: 0, no: iade.no, vade: iade.gun, kalan: tutar, odeyen: [] }))];
  const paralar = buTaraf.filter(k => k.tur !== "borc" && !(iadesiz && k.tur === "iade")).map(k => ({ k, gun: k.gun, sinif: 1, no: k.no, kalan: k.tutar - (geri.get(k) || 0) - (giden.get(k) || 0), kapattigi: 0, kartDisi: 0 }));
  const kapat = (b, p) => {
    const pay = Math.min(b.kalan, p.kalan);
    if (!(pay > 0) || (b.iade && p.k.tur !== "para")) return;
    b.kalan -= pay;
    p.kalan -= pay;
    if (b.iade) b.odeyen.push([p.k, pay]);
    else {
      p.kapattigi += pay;
      if (!b.borc.kartli) p.kartDisi += pay;
    }
  };
  // Kendi faturasına gidenler: önce para, sonra iade; Mevcut Borç kartına giren faturada ise yazım sırasıyla (S255 = A: iadeden sonra yazılmış bağlı ödeme iadeden sonra).
  const onde = p => (p.k.hedef.ikiKart || p.k.tur === "bagli" ? 0 : 1);
  for (const p of paralar.filter(x => x.k.hedef).sort((a, b) => onde(a) - onde(b) || sirala(a, b))) for (const b of borclar.filter(x => x.borc === p.k.hedef).sort(vadeSirasi)) kapat(b, p);
  const gelenBorc = [];
  const gelenPara = [];
  for (const x of yalnizBagli ? [] : [...borclar, ...paralar].sort(sirala)) {
    if (x.sinif) {
      gelenPara.push(x);
      for (const b of gelenBorc.sort(vadeSirasi)) kapat(b, x);
    } else {
      gelenBorc.push(x);
      for (const p of gelenPara) kapat(x, p);
    }
  }
  return { borclar, paralar: paralar.sort(sirala) };
}

/** Dönüş: { acik: her belgenin ve iadenin kalanı (Map kayıt → TL; fatura durumu), net: tek sıradaki açık kalemler }; avanssiz: iki tarafın boşta kalan parası birbirini karşılamadan
 * (S98 kapanmış yılın parasında uygulanmaz: devir ve yıl kilidi o günkü dağılımı tutar). */
export function model(hepsi) {
  const kayitlar = hepsi.filter(k => !k.yok);
  const ilk = { r: taraf(kayitlar, "r"), p: taraf(kayitlar, "p") };
  const acikIade = yon => (kayitlar.some(k => k.yon === yon && k.tur === "para") ? ilk[DIGER[yon]].paralar.filter(p => p.k.tur === "iade" && p.kalan > 0).map(p => ({ iade: p.k, tutar: p.kalan })) : []);
  const ek = { r: { acikIade: acikIade("r") }, p: { acikIade: acikIade("p") } };
  const ikinci = { r: taraf(kayitlar, "r", ek.r), p: taraf(kayitlar, "p", ek.p) };
  const geri = new Map();
  const giden = new Map();
  const ode = (iade, para, tutar) => {
    geri.set(iade, (geri.get(iade) || 0) + tutar);
    giden.set(para, (giden.get(para) || 0) + tutar);
  };
  for (const yon of ["r", "p"]) {
    for (const b of ikinci[yon].borclar) for (const [para, tutar] of b.odeyen || []) ode(b.iade, para, tutar);
    const iadeler = ikinci[DIGER[yon]].paralar.filter(p => p.k.tur === "iade" && p.kartDisi > 0).map(p => ({ iade: p.k, kalan: p.kartDisi }));
    for (const fazla of taraf(kayitlar, yon, { ...ek[yon], iadesiz: true }).paralar) {
      if (fazla.k.tur !== "para") continue;
      for (const i of iadeler) {
        const pay = Math.min(i.kalan, fazla.kalan);
        if (!(pay > 0)) continue;
        i.kalan -= pay;
        fazla.kalan -= pay;
        ode(i.iade, fazla.k, pay);
      }
    }
  }
  const kalanlar = secim => {
    const acik = new Map();
    for (const x of faturaDurumu(kayitlar, { geri, giden, ...secim })) if (x.borc || x.k?.tur === "iade") acik.set(x.borc || x.k, (acik.get(x.borc || x.k) || 0) + x.kalan);
    return acik;
  };
  return { acik: kalanlar({}), avanssiz: kalanlar({ avansEslesir: false }), net: tekSira(kayitlar, { geri, giden }) };
}

/** Belgelerin kalanı: her taraf kendi parası ve iadesiyle; boşta kalan bağsız para karşı tarafın boşta kalan bağsız parasıyla aynı sıraya girer (S98 = A: avans da kalemdir, vadesi ödeme günüdür). */
function faturaDurumu(kayitlar, { geri, giden, avansEslesir = true }) {
  const hepsi = ["r", "p"].flatMap(yon => {
    const t = taraf(kayitlar, yon, { geri, giden, yalnizBagli: true });
    return [...t.borclar, ...t.paralar.map(p => ({ ...p, vade: p.gun }))].map(x => ({ ...x, yon }));
  }).sort(sirala);
  const gelen = [];
  const cariden = x => x.k && x.k.tur !== "iade" && !x.k.karttan; // karttan alınan paranın artanı avans sayılmaz, kartın borcunda kalır
  const kapanir = (x, y) => (x.yon === y.yon ? Boolean(x.borc) !== Boolean(y.borc) : avansEslesir && cariden(x) && cariden(y));
  for (const x of hepsi) {
    for (const y of gelen.filter(o => o.kalan > 0 && kapanir(x, o)).sort(vadeSirasi)) {
      const pay = Math.min(x.kalan, y.kalan);
      x.kalan -= pay;
      y.kalan -= pay;
    }
    gelen.push(x);
  }
  return hepsi;
}

/** Takvim, kart ve Gecikmiş Borç: iki tarafın kalemleri tek sırada — borç, alış ve boşta kalan para; en eski vade önce. Borç borçla netleşmişse sonradan gelen para netleşmeyi geri alır, kendi tarafını kapatır. */
function tekSira(kayitlar, { geri, giden }) {
  const isaret = { r: 1, p: -1 };
  const kalemler = [];
  for (const yon of ["r", "p"]) {
    const t = taraf(kayitlar, yon, { geri, giden, yalnizBagli: true });
    for (const b of t.borclar) kalemler.push({ ...b, isaret: isaret[yon], borcMu: true });
    for (const p of t.paralar) kalemler.push({ ...p, vade: p.gun, isaret: -isaret[yon], borcMu: false });
  }
  const gelen = [];
  const netlesen = [];
  const gel = x => {
    for (const o of gelen.filter(y => y.isaret !== x.isaret && y.kalan > 0).sort(vadeSirasi)) {
      const pay = Math.min(x.kalan, o.kalan);
      if (!(pay > 0)) break;
      x.kalan -= pay;
      o.kalan -= pay;
      if (x.borcMu && o.borcMu) netlesen.push({ [x.isaret]: x, [o.isaret]: o, pay });
    }
    for (const n of x.borcMu ? [] : netlesen) {
      const pay = Math.min(x.kalan, n.pay);
      if (!(pay > 0)) continue;
      n.pay -= pay;
      x.kalan -= pay;
      const acilan = n[x.isaret];
      acilan.kalan += pay;
      if (gelen.includes(acilan)) gelen.splice(gelen.indexOf(acilan), 1);
      gel(acilan);
    }
    if (!gelen.includes(x)) gelen.push(x);
  };
  for (const x of kalemler.sort(sirala)) if (x.kalan > 0) gel(x);
  return gelen.filter(x => x.kalan > 0);
}

// ---- İşlemler: her biri programın isteği + modelin kaydı ----
const GUN = n => tarih(n)[0];
const tarih = n => {
  const d = new Date(Date.UTC(2026, 8, 1) + n * 86_400_000).toISOString().slice(0, 10);
  return [d, `${d.slice(8)}.${d.slice(5, 7)}`];
};
const KESIM = 121; // 31.12.2026
const bos = { cash: [], cheques: [], endorse: [] };
const ISLEM = {
  satis: async (x, d) => d.belge("r", "sale", x),
  alis: async (x, d) => d.belge("p", "purchase", x),
  taksitliSatis: async (x, d) => {
    const ilk = tarih(x.gunNo + 40)[0];
    const k = await d.belge("r", "sale", x, { cash: [], rest: "installments", installments: { count: 2, firstDue: ilk, everyMonths: 1 } });
    if (!k) return;
    const { items } = await d.p.ok("kart", d.p.api.get(d.p.w(`plans/${k.kart}`)));
    Object.assign(k, { kartli: true, taksitler: items.map(i => [i.dueDate, Number(i.amount)]) });
  },
  /** Tek satış, iki Mevcut Borç kartı (bir işin iki kartı). */
  ikiKartliSatis: async (x, d) => {
    if (d.kayitlar().some(k => k.yon === "r" || (k.yon === "p" && k.tur === "para"))) return; // kartlar yalnız bu satışı, tamamıyla böler
    const k = await d.belge("r", "sale", x);
    if (!k) return;
    Object.assign(k, { ikiKart: [], taksitler: [] });
    for (const [pay, gun] of [[x.tutar / 2, 30], [x.tutar / 2, 60]]) {
      const r = await d.dene("borç kartı", d.p.api.post(d.p.w("plans"), { name: "Kart", registeredOn: d.gun, total: String(pay), accountId: d.o.C, mode: "auto", count: "2", firstDue: tarih(x.gunNo + gun)[0], coversBalance: true }));
      if (!r) continue;
      k.ikiKart.push(r.id ?? r.plan.id);
      k.taksitler.push(...(await d.p.ok("kart", d.p.api.get(d.p.w(`plans/${k.ikiKart.at(-1)}`)))).items.map(i => [i.dueDate, Number(i.amount)]));
    }
    d.o.kartlar.push(...k.ikiKart);
  },
  satisIade: async (x, d) => d.iade("r", x),
  alisIade: async (x, d) => d.iade("p", x),
  stoktanSatisIade: async (x, d) => d.stok("r", { kind: "in", reason: "return" }, x),
  stoktanAlisIade: async (x, d) => d.stok("p", { kind: "out", reason: "preturn" }, x),
  tahsilat: async (x, d) => d.hareket("in", "r", "para", x),
  odeme: async (x, d) => d.hareket("out", "p", "para", x),
  borcYaz: async (x, d) => d.hareket("debt", "r", "borc", x),
  alacakYaz: async (x, d) => d.hareket("credit", "p", "borc", x),
  alinanCek: async (x, d) => d.cek("in", "r", x),
  verilenCek: async (x, d) => d.cek("out", "p", x),
  faturayaTahsilat: async (x, d) => d.bagli("in", "r", x),
  faturayaOdeme: async (x, d) => d.bagli("out", "p", x),
  karttan: async (x, d) => {
    const k = d.sec(d.kayitlar().filter(b => b.kart || b.ikiKart?.length), x);
    if (!k) return;
    const r = await d.dene("karttan", d.p.api.post(d.p.w(`plans/${k.kart || k.ikiKart[x.sira % k.ikiKart.length]}/entries`), { kind: "in", amount: String(x.tutar), method: "cash", date: d.gun, similarOk: true, cashForce: true }));
    if (r) d.yaz({ yon: "r", tur: "bagli", tutar: x.tutar, hedef: k, karttan: true });
  },
  borcSil: async (x, d) => {
    const k = d.sec(d.kayitlar().filter(b => b.entry && b.tur === "borc" && !b.eskiYil), x);
    if (k && (await d.dene("borç sil", d.p.api.del(d.p.w(`accounts/${d.o.C}/entries/${k.entry}?cashForce=1`))))) k.yok = true;
  },
  paraSil: async (x, d) => {
    const k = d.sec(d.kayitlar().filter(b => b.entry && b.tur === "para" && !b.eskiYil), x);
    if (k && (await d.dene("para sil", d.p.api.del(d.p.w(`accounts/${d.o.C}/entries/${k.entry}?cashForce=1`))))) k.yok = true;
  },
  // Şüpheli ve değersiz modele yazılmaz (kendi kuralları var): böyle carinin okuması "modelsiz"dir, yalnız iki sürüm karşılaştırılır.
  supheli: async (x, d) => { if (await d.dene("şüpheli", d.p.api.post(d.p.w(`accounts/${d.o.C}/doubtful`), { amount: String(x.tutar), date: d.gun, reason: "other" }))) d.o.modelsiz = true; },
  degersiz: async (x, d) => {
    const { records } = await d.p.ok("şüpheli kayıtlar", d.p.api.get(d.p.w(`accounts/${d.o.C}/doubtful`)));
    const k = records.find(row => row.status === "open");
    if (k) await d.dene("değersiz", d.p.api.post(d.p.w(`accounts/${d.o.C}/doubtful/${k.id}/write-off`), { amount: String(Math.min(x.tutar, k.remainingMinor / 100)), date: d.gun }));
  },
  iadeIptal: async (x, d) => {
    const k = d.sec(d.kayitlar().filter(b => b.iadeBelgesi && !b.eskiYil), x);
    if (k && (await d.dene("iade iptal", d.p.api.post(d.p.w(`invoices/${k.iadeBelgesi}/cancel`), { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true })))) Object.assign(k, { yok: true, iptal: true });
  },
  geriYukle: async (x, d) => {
    const k = d.sec(d.o.defter.filter(b => b.yok && !b.iptal && !b.eskiYil), x);
    if (!k) return;
    const cop = d.p.w("x").replace("/api/workspace/x", "/api/admin/trash");
    const satir = (await d.p.ok("Silinenler", d.p.api.get(cop))).find(row => row.ref === k.entry || row.id.endsWith(`:${k.entry}`));
    if (satir && (await d.dene("geri yükle", d.p.api.post(cop.replace("/trash", "/trash/restore"), { id: satir.id, force: true, cashForce: true })))) k.yok = false;
  },
};
function surucu(p, o, x, gun) {
  const d = {
    p, o, gun,
    kayitlar: () => o.defter.filter(k => !k.yok),
    sec: (liste, { sira }) => liste[sira % Math.max(1, liste.length)],
    yaz: k => {
      o.defter.push({ no: o.defter.length, gun, ...k });
      return o.defter.at(-1);
    },
    dene: async (ad, istek) => {
      const r = await istek;
      o.yanit.push(`${ad} ${r.status === 200 ? "oldu" : `${r.status} ${r.code || r.data?.code || r.error || r.data?.error || ""}`}`);
      return r.status === 200 ? r.data : null;
    },
    belge: async (yon, kind, { tutar, vadeGun }, payment = { rest: "open", ...(vadeGun ? { dueDate: GUN(vadeGun) } : {}) }) => {
      const r = await d.dene(kind, p.api.post(p.w("invoices"), { kind, accountId: o.C, issueDate: gun, ...(kind === "purchase" ? { number: `AL-${o.ad.slice(5)}-${o.defter.length}` } : {}), lines: [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...bos, ...payment }, force: true, cashForce: true }));
      if (!r) return null;
      const f = await p.ok("fatura", p.api.get(p.w(`invoices/${r.id}`)));
      if (f.planId) o.kartlar.push(f.planId);
      return d.yaz({ yon, tur: "borc", tutar, fatura: r.id, satir: f.lines[0].id, ...(vadeGun ? { vade: GUN(vadeGun) } : {}), belgeNo: f.number, kart: f.planId || "" });
    },
    iade: async (yon, { tutar, sira }) => {
      const k = d.sec(d.kayitlar().filter(b => b.yon === yon && b.fatura && !b.iadeBelgesi), { sira });
      if (!k) return;
      const onceki = d.kayitlar().filter(b => b.hedef === k && b.tur === "iade").reduce((q, b) => q + b.tutar, 0);
      const t = Math.min(tutar, k.tutar - onceki);
      if (!(t > 0)) return;
      const r = await d.dene(`${yon} iade`, p.api.post(p.w("invoices"), { kind: yon === "r" ? "sale_return" : "purchase_return", accountId: o.C, originalId: k.eskiYil && o.devirli ? `arsiv:2026:${k.fatura}` : k.fatura, issueDate: gun, lines: [{ originLineId: k.satir, name: "Hizmet", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }));
      if (r) d.yaz({ yon, tur: "iade", tutar: t, hedef: k, iadeBelgesi: r.id });
    },
    stok: async (yon, govde, { tutar }) => {
      p.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Mal", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
      if (await d.dene(`stoktan ${yon} iade`, p.api.post(p.w(`stock/${p.urun}/moves`), { ...govde, qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: gun }))) d.yaz({ yon, tur: "iade", tutar });
    },
    hareket: async (kind, yon, tur, { tutar }, ek = {}, kayit = {}) => {
      const r = await d.dene(kind, p.api.post(p.w(`accounts/${o.C}/entries`), { kind, amount: String(tutar), date: gun, note: `${kind} ${tutar}`, method: "cash", similarOk: true, cashForce: true, ...ek }));
      return r && d.yaz({ yon, tur, tutar, entry: r.entryId, ...kayit });
    },
    bagli: async (kind, yon, { tutar, sira }) => {
      const k = d.sec(d.kayitlar().filter(b => b.yon === yon && b.fatura && !b.kart && !b.eskiYil), { sira });
      if (k) await d.hareket(kind, yon, "bagli", { tutar: Math.min(tutar, k.tutar) }, { invoiceId: k.fatura }, { hedef: k });
    },
    cek: async (direction, yon, { tutar }) => {
      if (await d.dene(`çek ${direction}`, p.api.post(p.w("cheques"), { direction, instrument: "cheque", accountId: o.C, amount: String(tutar), issueDate: gun, dueDate: "2027-04-15", serialNo: `${o.ad.slice(5)}-${o.defter.length}`, bank: "Ziraat" }))) d.yaz({ yon, tur: "para", tutar });
    },
  };
  return d;
}

/** Bir müşterinin ekranda gördüğü: her belgenin kalanı (Açık Faturalar + Fatura listesi), kartların Kalan'ı, bakiye, Gecikmiş, takvim; yanında modelin beklediği. */
async function oku(p, o, ad) {
  const { acik: beklenen, avanssiz, net } = model(o.defter);
  const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`);
  const kalan = new Map(rows.map(row => [row[headers.indexOf("Fatura No")], Number(String(row[headers.indexOf("Kalan")]).replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""))]));
  const liste = new Map((await p.ok("fatura listesi", p.api.get(p.w(`invoices?tab=all&limit=200&account=${o.C}`)))).invoices.map(row => [row.id, Number(row.open)]));
  const belgeler = [];
  for (const k of o.defter.filter(x => x.fatura && !x.yok)) {
    const listede = liste.has(k.fatura);
    // Kartlı satışın borcu kartında durur: belgenin kendi açığı fatura penceresinden. Arşive gitmiş kartlı belgenin böyle bir ekranı yoktur (program: null → karşılaştırılmaz, kartın Kalan'ı okunur).
    let program = kalan.get(k.belgeNo) || 0;
    if (k.kart || k.ikiKart) {
      const f = listede ? await p.ok("fatura", p.api.get(p.w(`invoices/${k.fatura}`))) : null;
      program = f && Number(f.ownOpen ?? f.open) + (k.kart ? Number(f.noted) || 0 : 0);
    }
    belgeler.push({ no: k.no, yon: k.yon, kart: Boolean(k.kart || k.ikiKart), program, liste: listede && !k.kart && !k.ikiKart ? liste.get(k.fatura) : null, model: beklenen.get(k), avanssiz: avanssiz.get(k) });
  }
  const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  const kartlar = [];
  for (const id of o.kartlar) kartlar.push(Number((await p.ok("kart", p.api.get(p.w(`plans/${id}`)))).totals.remaining));
  const takvim = (await p.ok("takvim", p.api.get(p.w("dues")))).items.filter(i => i.person === o.ad).map(i => `${i.label.replace(/ [A-Z].*$/, "")} ${i.amount}`).join(", ");
  const canli = o.defter.filter(k => !k.yok);
  const bakiye = canli.reduce((q, k) => q + (k.yon === "r" ? 1 : -1) * (k.tur === "borc" ? 1 : -1) * k.tutar, 0);
  const bugun = ad.slice(-10);
  const modelGecikmis = net.filter(x => x.isaret > 0 && x.vade < bugun).reduce((q, x) => q + x.kalan, 0);
  const modelKart = net.filter(x => x.borc?.kart || x.borc?.ikiKart).reduce((q, x) => q + x.kalan, 0);
  o.okuma.push({ ad, modelsiz: Boolean(o.modelsiz), belgeler, kartlar, modelGecikmis, modelKart, bugunYazilan: o.defter.filter(k => k.gun === bugun).reduce((q, k) => q + k.tutar, 0), bakiye: Number(totals.balance), modelBakiye: bakiye, gecikmis: Number(totals.overdueDebt), takvim, ikiYon: ["r", "p"].every(yon => canli.some(k => k.tur === "iade" && k.yon === yon)), dokum: canli.map(k => `${k.gun.slice(5)} ${k.yon}:${k.tur} ${k.tutar}${k.hedef ? `→${k.hedef.no}` : ""}${k.kart ? " (taksitli)" : ""}${k.ikiKart ? " (iki kart)" : ""} #${k.no}`).join(" · ") });
}

const KARISIM = {
  // Ödemesi bağsız, kartsız: müşterinin anlattığı iş.
  bagsiz: ["satisIade", "satisIade", "alisIade", "alisIade", "tahsilat", "tahsilat", "odeme", "odeme", "alinanCek", "verilenCek", "stoktanSatisIade", "stoktanAlisIade", "satis", "alis", "borcYaz", "alacakYaz", "borcSil", "paraSil", "geriYukle", "geriYukle", "iadeIptal"],
  // Şüpheli / değersiz: satışın yarısı, iadeler seyrek (tek yönlü ve iadesiz cari çok).
  supheli: ["supheli", "supheli", "degersiz", "degersiz", "satisIade", "alisIade", "stoktanSatisIade", "stoktanAlisIade", "tahsilat", "odeme", "satis", "alis", "borcYaz", "iadeIptal"],
  kartli: ["satisIade", "satisIade", "alisIade", "alisIade", "tahsilat", "odeme", "odeme", "alinanCek", "verilenCek", "karttan", "karttan", "karttan", "stoktanSatisIade", "stoktanAlisIade", "alis", "borcYaz", "borcSil", "paraSil", "geriYukle", "iadeIptal"],
  hepsi: ["satisIade", "satisIade", "alisIade", "alisIade", "tahsilat", "odeme", "faturayaTahsilat", "faturayaTahsilat", "faturayaOdeme", "faturayaOdeme", "alinanCek", "verilenCek", "karttan", "stoktanSatisIade", "stoktanAlisIade", "satis", "alis", "borcYaz", "alacakYaz", "borcSil", "paraSil", "geriYukle", "iadeIptal"],
};
/** Bir tohumun dizileri — yalnız tohumdan çıkar (programa bakmaz). */
export function diziler(tohum, adet, { karisim = "bagsiz", boy = 8, yeniYil = 3, vadeli = false } = {}) {
  const R = rng(tohum * 7919 + 13);
  return Array.from({ length: adet }, () => {
    const adim = [];
    let gunNo = 1;
    const ekle = ad => adim.push({ ad, gunNo, tutar: R.int(1, 12) * 50, sira: R.int(0, 97), ...(vadeli && (ad === "satis" || ad === "alis") ? { vadeGun: gunNo + R.int(0, 80) } : {}) });
    const ilk = karisim === "bagsiz" || karisim === "supheli" ? "satis" : R.pick(["satis", "taksitliSatis", "ikiKartliSatis"]);
    for (const ad of [ilk, "alis"]) { ekle(ad); adim.at(-1).tutar = R.int(8, 24) * 50; gunNo += R.int(1, 3); }
    for (let i = 0; i < boy; i++) { ekle(R.pick(KARISIM[karisim])); gunNo += R.int(1, Math.max(1, Math.floor((KESIM - 12) / boy))); }
    gunNo = KESIM + 6;
    for (let i = 0; i < yeniYil; i++) { ekle(R.pick(KARISIM[karisim])); gunNo += R.int(1, 4); }
    return adim;
  });
}

/** Dönüş: { no: { okuma: [...], yanit: [...] } }. devirli null: yıl sonu yok (kilit de devir de); kilit: aylık kilit 31.10 sonuna (05.11'de konur). */
export async function yurut({ dizi, devirli = false, kilit = false, mutabakat = true }) {
  const sonuc = {};
  const hucreler = Object.fromEntries(dizi.map((adimlar, no) => [no, { adim: adimlar.flatMap((x, i) => {
    const [gun, kisa] = tarih(x.gunNo);
    const f = elle(kisa, async (p, o) => {
      if (!o.defter) sonuc[no] = Object.assign(o, { devirli: Boolean(devirli), defter: [], yanit: [], okuma: [], kartlar: [] });
      if (gun > "2027-01-05") for (const k of o.defter) if (k.gun <= "2026-12-31") k.eskiYil = true;
      await ISLEM[x.ad](x, surucu(p, o, x, gun));
      await oku(p, o, `${i + 1}. ${x.ad} ${x.tutar} ${gun}`);
    });
    return [gun < "2027-01-05" ? once(f) : f];
  }) }]));
  if (kilit) hucreler[0].adim.push(once(elle("05.11", p => p.kilit("2026-10-31"))));
  await kos({ devirli: Boolean(devirli), kilit: devirli !== null, hucreler, okumalar: [], raporlu: false, sonra: ({ p }) => (mutabakat ? p.mutabakat("dizinin sonunda") : null) });
  return Object.fromEntries(Object.entries(sonuc).map(([no, o]) => [no, { okuma: o.okuma, yanit: o.yanit }]));
}
