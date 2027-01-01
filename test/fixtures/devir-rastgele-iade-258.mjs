// 2.5.8 ET-05 / ET-06 / ET-02 — tohumlu rastgele ikiz: kilitli dosyada taksitli fatura, Mevcut Borç kartı ve açık fatura; devirden önce ve sonra iade, iptal, düzeltme, stoktan iade, karttan ve çekle
// tahsilat, Fazlasını Avans Yaz, taksit iadesi, silme, geri yükleme. Adım listesi yalnız tohumdan çıkar (programa bakmaz); programın yanıtı (kabul / ret kodu) da okumaya girer.
import { elle, g, kos, once, OCAK } from "./ikiz-255-ortak.mjs";
import { kurus } from "./para-254-ortak.mjs";

const uretec = tohum => () => {
  tohum = (tohum + 0x6d2b79f5) | 0;
  let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const SON = "2027-02-25";
/** İstek; yanıtı o.yanit'a yazar, reddi adımı düşürmez. */
const dene = async (o, ad, istek) => {
  const res = await istek;
  o.yanit.push(`${ad}: ${res.status === 200 ? "oldu" : `${res.status} ${res.code || ""}`}`);
  return res.status === 200 ? res.data : null;
};
const iadeGovde = (o, gun, tutar, geri = 0) => ({
  kind: "sale_return", accountId: o.C, originalId: o.f[0].arsiv || o.f[0].id, issueDate: g(gun), lines: [{ originLineId: o.f[0].line, name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }],
  payment: { cash: geri ? [{ amount: geri, method: "cash" }] : [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true,
});
const ISLEMLER = {
  iade: (gun, tutar) => async (p, o) => { const r = await dene(o, `iade ${tutar}`, p.api.post(p.w("invoices"), iadeGovde(o, gun, tutar))); if (r && gun.endsWith(".01")) o.i.push({ id: r.id, gun, tutar }); },
  paraliIade: (gun, tutar) => async (p, o) => { const r = await dene(o, `paralı iade ${tutar}`, p.api.post(p.w("invoices"), iadeGovde(o, gun, tutar, tutar / 2))); if (r && gun.endsWith(".01")) o.i.push({ id: r.id, gun, tutar }); },
  stoktanIade: (gun, tutar) => async (p, o) => {
    p.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Koli", unit: "Adet" }))).id;
    await dene(o, `stoktan iade ${tutar}`, p.api.post(p.w(`stock/${p.urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 100), unitPrice: "100", pay: "account", accountId: o.C, date: g(gun) }));
  },
  karttan: (gun, tutar, zar, ek = {}) => async (p, o) => {
    if (!o.k[0]) return;
    const r = await dene(o, `karttan ${tutar}${ek.overpay ? " (fazlası avans)" : ""}`, p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: g(gun), similarOk: true, cashForce: true, ...ek }));
    if (r && gun.endsWith(".01")) o.t.push(r.entryId || r.entry?.id || r.id);
  },
  avansli: (gun, tutar, zar) => ISLEMLER.karttan(gun, tutar, zar, { overpay: true }),
  taksitIadesi: (gun, tutar) => async (p, o) => { if (o.k[0]) await dene(o, `taksit iadesi ${tutar}`, p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "out", amount: String(tutar), method: "cash", date: g(gun), similarOk: true, cashForce: true })); },
  tahsilat: (gun, tutar) => (p, o) => dene(o, `tahsilat ${tutar}`, p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: String(tutar), date: g(gun), method: "cash", similarOk: true, cashForce: true })),
  borc: (gun, tutar) => (p, o) => dene(o, `borç ${tutar}`, p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "debt", amount: String(tutar), date: g(gun), similarOk: true })),
  cek: (gun, tutar) => async (p, o) => {
    await dene(o, `çek ${tutar}`, p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, planId: o.k[0] || "", amount: String(tutar), issueDate: g(gun), dueDate: "2027-04-15", serialNo: `${o.ad}-${o.yanit.length}`, bank: "Ziraat" }));
  },
  // Yalnız yeni yılda, yeni yılın belgesine (geçen yılınki ikizde kilitli, devirlide arşivdedir):
  iptal: (gun, tutar, zar) => async (p, o) => { const [r] = o.i.splice(Math.floor(zar * o.i.length), 1); if (r) await dene(o, `iptal ${r.tutar} (${r.gun})`, p.api.post(p.w(`invoices/${r.id}/cancel`), { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true })); },
  duzelt: (gun, tutar, zar) => async (p, o) => { const r = o.i[Math.floor(zar * o.i.length)]; if (r) await dene(o, `düzelt ${r.tutar} → ${tutar} (${r.gun})`, p.api.post(p.w(`invoices/${r.id}/edit`), iadeGovde(o, r.gun, tutar))); },
  sil: (gun, tutar, zar) => async (p, o) => { const [id] = o.t.splice(Math.floor(zar * o.t.length), 1); if (id && (await dene(o, "tahsilat sil", p.api.del(p.w(`plans/${o.k[0]}/entries/${id}`))))) o.silinen = id; },
  geriYukle: () => async (p, o) => {
    if (!o.silinen) return;
    const cop = await p.ok("Silinenler", p.api.get(`/api/admin/trash?hofCompany=${p.company}`));
    const kayit = (cop.items || cop.rows || cop).find(row => JSON.stringify(row).includes(o.silinen));
    o.silinen = "";
    if (kayit) await dene(o, "geri yükle", p.api.post(`/api/admin/trash/restore?hofCompany=${p.company}`, { id: kayit.id, force: true, cashForce: true }));
    else o.yanit.push("geri yükle: kayıt yok");
  },
};
const ESKI = ["iade", "iade", "iade", "paraliIade", "stoktanIade", "karttan", "karttan", "avansli", "tahsilat", "borc", "cek", "taksitIadesi"];
const YENI = ["iptal", "iptal", "duzelt", "duzelt", "iade", "stoktanIade", "karttan", "karttan", "avansli", "taksitIadesi", "tahsilat", "cek", "sil", "geriYukle"];
const gun2 = n => String(n).padStart(2, "0");

/** Bir tohumun hücreleri: { no: { adim } }. kilitli: aylık kilit 30.09'a 05.10'da konur (sonraki iadeler kartı küçültmez). */
export function hucreler(tohum, adet) {
  const zar = uretec(tohum);
  const sec = list => list[Math.floor(zar() * list.length)];
  const tutar = () => 100 * (1 + Math.floor(zar() * 4));
  const out = {};
  const kilitli = tohum % 2 === 0;
  for (let n = 0; n < adet; n += 1) {
    const tur = zar();
    const satisGunu = zar() < 0.6 ? "02.09" : "01.12";
    const adim = [[g(satisGunu), async (p, o) => {
      Object.assign(o, { i: [], t: [], yanit: [] });
      o.f.push(await p.fatura(o.C, g(satisGunu), 90, tur < 0.65 ? { cash: [], rest: "installments", installments: { count: 3, firstDue: satisGunu === "02.09" ? "2026-12-15" : "2027-01-10", everyMonths: 1 } } : { rest: "open" }, { fiyat: 10 }));
      if (tur < 0.65) o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${o.f[0].id}`)))).planId);
      else if (tur < 0.85) o.k.push(await p.borcKarti(o.C, g(satisGunu), 900, 3, satisGunu === "02.09" ? "2026-12-15" : "2027-01-10"));
    }, { once: true }]];
    if (kilitli && n === 0) adim.push(once(elle("05.10", p => p.kilit("2026-09-30"))));
    const ekle = (liste, gunler, devirdenOnce) => {
      for (const gun of gunler) {
        const ad = sec(liste);
        const f = ISLEMLER[ad](gun, tutar(), zar());
        adim.push(devirdenOnce ? once(elle(gun, f)) : elle(gun, f));
      }
    };
    ekle(ESKI, ["05.12", "11.12", "20.12"].filter(() => zar() < 0.7), true);
    ekle(["iade", "iade", "karttan", "stoktanIade"], ["03.01", "04.01"].filter(() => zar() < 0.6), true);
    ekle(YENI, [7, 9, 11, 13, 15, 18].filter(() => zar() < 0.65).map(d => `${gun2(d)}.01`), false);
    out[`${tohum}-${n}`] = { adim };
  }
  return out;
}
/** Carinin ekranda gördüğü sayılar ve programın her adıma yanıtı. */
async function oku(p, O, faturalar) {
  const liste = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts;
  const out = {};
  for (const [no, o] of Object.entries(O)) {
    const { totals, plans } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
    const r = { bakiye: kurus(totals.balance), gecikmis: kurus(totals.overdueDebt), yanit: [...o.yanit].join(" · "), acik: (await p.acikFaturalar(o.C)).satirlar.reduce((t, row) => t + row.kalan, 0) };
    if (o.k[0]) {
      const kart = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
      const ozet = plans.find(row => row.id === o.k[0]);
      Object.assign(r, { kalan: kurus(kart.totals.remaining), sinir: kurus(kart.collectLeft ?? kart.totals.ownRemaining), cariSinir: kurus(ozet.collectLeft ?? ozet.totals.ownRemaining), listeSinir: kurus(liste.find(row => row.id === o.C).planOwnRemaining), toplam: kurus(kart.totals.total), taksitler: kart.items.map(row => kurus(row.remaining)).filter(Boolean).join("/") });
    }
    // ET-02 (eski kodda alan yoktur; karşılaştırma yalnız istenirse).
    if (faturalar) for (const pay of ["", "open", "overdue"]) {
      const d = await p.ok("Faturalar", p.api.get(p.w(`invoices?tab=sale&limit=1&pay=${pay}&account=${o.C}`)));
      r[`faturalar ${pay || "hepsi"}`] = [kurus(d.totals.open + (d.carried?.open || 0)), kurus(d.totals.overdue + (d.carried?.overdue || 0))].join("/");
    }
    out[no] = r;
  }
  return out;
}
export async function rastgele({ tohum, adet, devirli, faturalar = true }) {
  const { ek } = await kos({ devirli, hucreler: hucreler(tohum, adet), okumalar: [], raporlu: false, sonra: async ({ p, O, s }) => {
    const out = {};
    for (const gun of [OCAK, SON]) {
      s.gun(gun);
      out[gun] = await oku(p, O, faturalar);
      await p.mutabakat(`tohum ${tohum} ${gun}`);
    }
    return out;
  } });
  return ek;
}
