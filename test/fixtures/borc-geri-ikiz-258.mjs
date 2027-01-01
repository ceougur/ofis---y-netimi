// 2.5.8 (S-258-14, S-258-37) — GERİ ALINAN İŞLEM HİÇ YAPILMAMIŞ GİBİ, taksit kartında: rastgele dizide Borç Yaz silinip geri yüklenir, stoktan iade / iade faturası yazılıp silinir; araya kalıcı işlemler
// girer. İkiz caride o çiftler hiç yoktur. "artis" (S-258-113): karttaki borç sonradan büyür, kimi zaman eski tutarına döner; ikizinde artış, aynı vadeyle o gün yazılmış ayrı bir borçtur (borçtan önce kapansın diye vadesi bir gün erken). Karşılaştırılan: dört günün Gecikmiş'i, bakiye, her kartın Toplam / Kalan'ı ve her taksitin tutarı ile kalanı. Yalnız programın kendi API'si; tohumlu.
import { boot } from "../banka-210-ortak.mjs";
import { rng } from "../mutabakat/motor.mjs";
import { createLogger } from "../../server/lib/logger.mjs";
import { islemler, saat } from "./para-254-ortak.mjs";

const KAPSAM = { artis: ["artis"], borc: ["borc"], "borc-stok": ["borc", "stokiade"], hepsi: ["borc", "borc", "stokiade", "iade"] };
const ILK = [2026, 8, 1];
const gun = n => new Date(Date.UTC(...ILK) + n * 86_400_000).toISOString().slice(0, 10);

/** Bir müşterinin dizisi. Tutarlar 10'un katı; k: kaçıncı gün; cift: ikizde olmayan adım (yerine varsa ikizde o yapılır); h: hedef adımın numarası. */
function diziUret(R, kapsam) {
  const pick = liste => liste[R.int(0, liste.length - 1)];
  const adim = [];
  let k = 1;
  const ekle = x => {
    adim.push({ no: adim.length, k: (k += R.int(0, 2)), ...x });
    return adim.at(-1);
  };
  const borclar = [];
  const kartSay = pick([1, 1, 2, 2, 2, 3]);
  const tam = R.chance(0.75);
  for (let i = 0; i < kartSay; i++) {
    let toplam = 0;
    for (let j = pick([1, 1, 2]); j > 0; j--) {
      const t = R.int(3, 60) * 10;
      toplam += t;
      borclar.push(ekle({ a: R.chance(0.65) ? "borc" : "fatura", t, v: R.int(40, 200) }));
    }
    const adet = R.int(1, 4);
    const bolunen = tam || R.chance(0.5) ? toplam : Math.floor((toplam * R.int(3, 9)) / 100) * 10;
    const taksitler = [];
    let kalan = bolunen;
    let ilk = R.int(20, 90);
    for (let j = 0; j < adet && kalan > 0; j++) {
      const t = Math.min(kalan, j === adet - 1 ? kalan : Math.max(10, Math.floor(bolunen / adet / 10) * 10));
      taksitler.push([ilk, t]);
      kalan -= t;
      ilk += R.int(10, 40);
    }
    ekle({ a: "kart", t: toplam, taksitler });
    if (R.chance(0.3)) ekle({ a: pick(["in", "karttan", "alacak", "alis"]), t: R.int(1, 25) * 10, i });
  }
  const acik = [];
  const silinmis = new Set();
  const cift = R.int(1, 3);
  let yazilan = 0;
  while (yazilan < cift || acik.length) {
    if (yazilan < cift && (!acik.length || R.chance(0.6))) {
      const tur = pick(KAPSAM[kapsam]);
      yazilan += 1;
      if (tur === "artis") {
        const h = pick(borclar);
        const x = ekle({ a: "artir", h: h.no, t: R.int(1, 40) * 10, cift: true, yerine: "ayri" });
        if (R.chance(0.5)) acik.push(x);
        continue;
      }
      const aday = borclar.filter(x => x.a === (tur === "iade" ? "fatura" : "borc") && !silinmis.has(x.no));
      if (tur !== "stokiade" && !aday.length) continue;
      const h = tur === "stokiade" ? null : pick(aday);
      if (tur === "borc") silinmis.add(h.no);
      if (tur === "borc") acik.push(ekle({ a: "borcsil", h: h.no, cift: true }));
      else if (tur === "iade") acik.push(ekle({ a: "iade", h: h.no, t: R.int(1, Math.max(1, Math.floor(h.t / 20))) * 10, cift: true }));
      else acik.push(ekle({ a: "stokiade", t: R.int(1, 25) * 10, cift: true }));
    } else {
      const [x] = acik.splice(R.int(0, acik.length - 1), 1);
      if (x.a === "borcsil") silinmis.delete(x.h);
      if (x.a === "artir") ekle({ a: "azalt", h: x.h, t: x.t, o: x.no, cift: true, yerine: "ayrisil" });
      else ekle({ a: { borcsil: "geriyukle", iade: "iadeiptal", stokiade: "stoksil" }[x.a], h: x.a === "borcsil" ? x.h : x.no, cift: true });
    }
    if (R.chance(0.4)) ekle({ a: pick(["in", "karttan", "alacak", "alis", "stokiade", "stokiade", "iade"]), t: R.int(1, 20) * 10, i: R.int(0, kartSay - 1), r: R.int(0, 9) });
  }
  // Büyüyen faturaya iade ikizinde başka borca düşer: karşılaştırılmaz.
  return kapsam === "artis" ? adim.filter(x => x.a !== "iade") : adim;
}
const yaz = x => `${x.no}@${x.k}:${x.a}${x.t ? ` ${x.t}` : ""}${x.v ? ` v${x.v}` : ""}${x.taksitler ? ` [${x.taksitler.map(z => z.join(":")).join(" ")}]` : ""}${x.h !== undefined ? ` ←${x.h}` : ""}${x.a === "karttan" ? ` kart ${x.i + 1}` : ""}`;

/** Dönüş: { olculen, atlanan (iki dosyada da aynı olmayan ret), farklar: [okunur satır] }. */
export async function geriAlmaIkizi({ tohum, adet, kapsam = "hepsi" }) {
  const s = saat(gun(0));
  const side = await boot({ log: createLogger("silent"), now: s.now });
  try {
    const { api } = side;
    const p = islemler(api, (await api.post("/api/companies", { name: "İkiz" })).data.company.id);
    const { w, ok } = p;
    const cop = (url = "") => w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
    const urun = (await ok("ürün", api.post(w("stock"), { name: "Mal", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: gun(0) }))).id;
    const R = rng(tohum);
    const cariler = [];
    for (let n = 0; n < adet; n++) {
      const adim = diziUret(R, kapsam);
      for (const kim of ["A", "B"]) cariler.push({ n, adim: kim === "A" ? adim : adim.filter(x => !x.cift || x.yerine).map(x => (x.yerine ? { ...x, a: x.yerine } : x)), borc: new Map(adim.map(x => [x.no, { ...x }])), C: await p.cari(`Cari ${n} ${kim}`), id: {}, kart: [], fatura: [], ret: [], gecikmis: [] });
    }
    const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
    const satir = (t, ek = {}) => ({ name: "Hizmet", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek });
    const yap = async (o, x) => {
      const date = gun(x.k);
      const dene = async istek => {
        const r = await istek;
        if (r.status === 200) return r.data;
        o.ret.push(`${x.cift ? "çift " : ""}${x.a} ${r.status}`);
        return null;
      };
      const hareket = async (kind, ek = {}) => (await dene(api.post(w(`accounts/${o.C}/entries`), { kind, amount: String(x.t), date, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek })))?.entryId;
      const tutarla = async fark => {
        const h = o.borc.get(x.h);
        const t = h.t + fark;
        const d = h.a === "fatura" ? await ok("fatura", api.get(w(`invoices/${o.id[x.h].id}`))) : null;
        const oldu = d
          ? await dene(api.post(w(`invoices/${d.id}/edit`), { kind: d.kind, accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: [satir(t)], payment: { ...bos, dueDate: d.dueDate }, force: true, cashForce: true }))
          : await dene(api.put(w(`accounts/${o.C}/entries/${o.id[x.h]}`), { kind: "debt", amount: String(t), date: gun(h.k), dueDate: gun(h.v), similarOk: true, cashForce: true }));
        if (oldu) h.t = t;
      };
      const islem = {
        artir: () => tutarla(x.t),
        azalt: () => tutarla(-x.t),
        ayri: async () => (await dene(api.post(w(`accounts/${o.C}/entries`), { kind: "debt", amount: String(x.t), date: gun(o.borc.get(x.h).k), dueDate: gun(o.borc.get(x.h).v - ([60, 100, 140].includes(o.borc.get(x.h).v) ? 0 : 1)), note: "artış", similarOk: true })))?.entryId,
        ayrisil: () => dene(api.del(w(`accounts/${o.C}/entries/${o.id[x.o]}?cashForce=1`))),
        borc: () => hareket("debt", { dueDate: gun(x.v) }),
        in: () => hareket("in"),
        alacak: () => hareket("credit"),
        fatura: async () => {
          o.fatura.push(await p.fatura(o.C, date, x.t / 10, { rest: "open" }, { fiyat: 10, vade: gun(x.v) }));
          return o.fatura.at(-1);
        },
        alis: () => dene(api.post(w("invoices"), { kind: "purchase", accountId: o.C, issueDate: date, number: `A${o.C.slice(-9)}-${x.no}`, lines: [satir(x.t)], payment: bos, force: true, cashForce: true })),
        kart: async () => {
          const kart = await dene(api.post(w("plans"), { name: "K", registeredOn: date, total: String(x.t), accountId: o.C, mode: "manual", coversBalance: true }));
          if (!kart) return;
          o.kart.push(kart.id);
          for (const [vade, t] of x.taksitler) await dene(api.post(w(`plans/${kart.id}/items`), { dueDate: gun(vade), amount: String(t) }));
        },
        karttan: () => o.kart[x.i] && dene(api.post(w(`plans/${o.kart[x.i]}/entries`), { kind: "in", amount: String(x.t), method: "cash", date, similarOk: true, cashForce: true })),
        stokiade: async () => (await dene(api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(x.t / 10), unitPrice: "10", pay: "account", accountId: o.C, date })))?.moveId,
        stoksil: () => o.id[x.h] && dene(api.del(w(`stock/${urun}/moves/${o.id[x.h]}?cashForce=1&force=1`))),
        iade: async () => {
          const f = x.h === undefined ? o.fatura[x.r % Math.max(1, o.fatura.length)] : o.id[x.h];
          return f && (await dene(api.post(w("invoices"), { kind: "sale_return", accountId: o.C, originalId: f.id, issueDate: date, lines: [satir(x.t, { originLineId: f.line })], payment: bos, force: true, cashForce: true })))?.id;
        },
        iadeiptal: () => o.id[x.h] && dene(api.post(w(`invoices/${o.id[x.h]}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })),
        borcsil: () => dene(api.del(w(`accounts/${o.C}/entries/${o.id[x.h]}?cashForce=1`))),
        geriyukle: async () => {
          const row = (await ok("Silinenler", api.get(cop()))).find(r => r.ref === o.id[x.h] || r.id.endsWith(`:${o.id[x.h]}`));
          return dene(api.post(cop("/restore"), { id: row.id, force: true, cashForce: true }));
        },
      };
      const id = await islem[x.a]();
      if (id) o.id[x.no] = id;
    };
    const son = Math.max(...cariler.flatMap(o => o.adim.map(x => x.k)));
    for (let k = 1; k <= son; k++) {
      s.gun(gun(k));
      for (const o of cariler) for (const x of o.adim) if (x.k === k) await yap(o, x);
    }
    for (const k of [60, 100, 140, 205]) {
      s.gun(gun(Math.max(k, son + 1)));
      for (const o of cariler) {
        const { totals } = await ok("cari", api.get(w(`accounts/${o.C}`)));
        o.gecikmis.push(Number(totals.overdueDebt));
        o.bakiye = Number(totals.balance);
      }
    }
    const kartlar = async o => {
      const out = [];
      for (const id of o.kart) {
        const { status, totals, items } = await ok("kart", api.get(w(`plans/${id}`)));
        out.push(`${status} ${Number(totals.total)}/${Number(totals.remaining)}[${items.filter(i => Number(i.amount)).map(i => `${i.dueDate}:${Number(i.amount)}→${Number(i.remaining)}`).join(" ")}]`);
      }
      return out.join(" ");
    };
    const sonuc = { olculen: 0, atlanan: 0, farklar: [] };
    for (let i = 0; i < cariler.length; i += 2) {
      const [a, b] = [cariler[i], cariler[i + 1]];
      if (a.ret.join() !== b.ret.join()) {
        sonuc.atlanan += 1;
        continue;
      }
      sonuc.olculen += 1;
      const [ga, gb] = [`Gecikmiş ${a.gecikmis.join(", ")} bakiye ${a.bakiye} ${await kartlar(a)}`, `Gecikmiş ${b.gecikmis.join(", ")} bakiye ${b.bakiye} ${await kartlar(b)}`];
      if (ga !== gb) sonuc.farklar.push(`#${a.n} geri alınan: ${ga} · ikizi: ${gb} · ${a.adim.map(yaz).join(" · ")}`);
    }
    return sonuc;
  } finally {
    await side.server.close();
  }
}
