// 2.5.8 — tohumlu rastgele ikiz: aynı işler iki dosyada (devirli / 31.12 kilitli devirsiz) iki yıl yürür; yeni yıllarda Kapatılacak Fatura listesinden rastgele belgeye bağlı tahsilat / ödeme ve Mahsup Et.
// Karşılaştırılan: bakiye, gecikmiş, kart, Açık Faturalar satırları, Kapatılacak Fatura'nın iki listesi, Vade Takip, Zil, Nakit Akışı ve Alacak Yaşlandırma (gün ve yön başına), her adımın yanıtı.
// Mutabakat her okumada yeşil. ayKilidi: 2027 Haziran'ı iki dosyada da Temmuz'da kilitlenir (Mahsup Et'in kilide sığmayan kısmı doğar).
import { boot } from "../banka-210-ortak.mjs";
import { devret } from "./ikiz-255-ortak.mjs";
import { islemler, saat } from "./para-254-ortak.mjs";

const OKUMA = ["2027-01-10", "2028-01-05", "2028-01-31"];
const rastgele = tohum => {
  let x = (tohum * 2654435761) >>> 0;
  return n => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), x | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
};
function adimlar(R) {
  const [adim, belge] = [[], []];
  const uret = (yil, ilkAy, sonAy, adet, yeni) => {
    const alisGun = new Set();
    const gunler = Array.from({ length: adet }, () => `${yil}-${String(ilkAy + R(sonAy - ilkAy + 1)).padStart(2, "0")}-${String(1 + R(28)).padStart(2, "0")}`).sort();
    for (const ham of gunler) {
      const gun = ham.startsWith("2028-01") && ham < "2028-01-06" ? "2028-01-06" : ham;
      const [tutar, zar] = [50 * (1 + R(12)), R(100)];
      if (zar < (yeni ? 40 : 60)) {
        const kind = R(2) || alisGun.has(gun) ? "sale" : "purchase";
        if (kind === "purchase") alisGun.add(gun);
        const vade = `${yil}-12-${10 + R(18)}`;
        belge.push(tutar / 50);
        adim.push({ gun, tur: "belge", sira: belge.length - 1, kind, tutar, vade: vade < gun ? gun : vade });
      } else if (zar < (yeni ? 45 : 65) && belge.some(Boolean)) {
        const sira = R(belge.length);
        if (!belge[sira]) continue;
        const adet2 = 1 + R(belge[sira]);
        belge[sira] -= adet2;
        adim.push({ gun, tur: "iade", sira, adet: adet2 });
      } else if (yeni && zar < 57) adim.push({ gun, tur: "bagli", kind: R(2) ? "in" : "out", r: R(1000), pay: [0.5, 1, 1, 1.5][R(4)] });
      else if (yeni && zar < 86) adim.push({ gun, tur: "mahsup", r: R(1000), q: R(1000), pay: [0.5, 1][R(2)] });
      else adim.push({ gun, tur: "kayit", kind: ["in", "out", "debt", "credit"][R(4)], tutar });
    }
  };
  uret(2026, 10, 12, 3 + R(4), false);
  uret(2027, 2, 12, 3 + R(4), true);
  uret(2028, 1, 1, 1 + R(2), true);
  return adim;
}
const sade = no => String(no).replace(/^A[0-9A-F]+-/, "A-");

/** Vade kalemleri gün ve yön başına toplanır: adları devirli dosyada ayrı olabilir ("(kalan)"), tutarları olamaz. */
const gunluk = satirlar => {
  const toplam = new Map();
  for (const row of satirlar) toplam.set(`${row.date || row.dueDate} ${row.direction}`, (toplam.get(`${row.date || row.dueDate} ${row.direction}`) || 0) + Math.round(row.amount * 100));
  return [...toplam].map(([ad, kurus]) => `${ad} ${kurus / 100}`).sort();
};

async function yurut(cariler, devirli, say, ayKilidi) {
  const s = saat("2026-09-01");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Rastgele" })).data.company.id;
    const p = islemler(side.api, company);
    const O = [];
    for (let i = 0; i < cariler.length; i += 1) O.push({ C: await p.cari(`Cari ${i}`), f: [], yol: [], oku: {} });
    const liste = async (o, side2) => (await p.secici(o.C, side2)).map(row => ({ ...row, ad: `${sade(row.no)} ${row.kalan / 100}` })).sort((a, b) => (a.ad < b.ad ? -1 : 1));
    const oku = async ad => {
      await p.mutabakat(ad);
      const aralik = "from=2026-01-01&to=2029-12-31";
      const vade = (await p.ok("Vade Takip", p.api.get(p.w(`overview/vade-takip?${aralik}`)))).rows;
      const nakit = await p.ok("Nakit Akışı", p.api.get(p.w(`overview/nakit-akisi?${aralik}`)));
      const zil = (await p.ok("Zil", p.api.get(p.w("dues")))).items;
      const yaslandirma = (await p.rapor("alacak-yaslandirma")).rows;
      for (const [i, o] of O.entries()) {
        const benim = satirlar => gunluk(satirlar.filter(row => (row.party || row.person) === `Cari ${i}`));
        const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`);
        const sutun = ["Fatura Tarihi", "Taraf", "Kalan"].map(x => headers.indexOf(x));
        const { bakiye, gecikmis, kart } = await p.oku(o.C);
        o.oku[ad] = [bakiye, gecikmis, kart, rows.map(row => sutun.map(i => row[i]).join(" ")).sort(), (await liste(o, "sale")).map(row => row.ad), (await liste(o, "purchase")).map(row => row.ad), benim(vade), benim(zil), benim([...nakit.overdue, ...nakit.rows]), yaslandirma.filter(row => row[0] === `Cari ${i}`)];
      }
    };
    const yap = async (o, adim, a) => {
      if (a.tur === "belge") o.f[a.sira] = await p.fatura(o.C, a.gun, a.tutar / 50, { rest: "open" }, { kind: a.kind, fiyat: 50, vade: a.vade });
      else if (a.tur === "iade") return p.iade(o.C, o.f[a.sira], a.gun, a.adet).then(() => "ok", error => `ret ${/: (\d{3})/.exec(error.message)?.[1]}`);
      else if (a.tur === "kayit") await p.kayit(o.C, a.kind, a.tutar, a.gun);
      else if (a.tur === "bagli") {
        const adaylar = await liste(o, a.kind === "in" ? "sale" : "purchase");
        if (!adaylar.length) return "liste boş";
        const hedef = adaylar[a.r % adaylar.length];
        await p.kayit(o.C, a.kind, Math.max(1, Math.round((hedef.kalan / 100) * a.pay)), a.gun, { invoiceId: hedef.id });
        say.yapilan += 1;
        return hedef.ad;
      } else {
        // Bu yılın açık faturası, penceresinin gösterdiği adaylardan biriyle (fatura, Alacak Yaz / Borç Yaz).
        // Açık iade belgesinin devir kalemi ("Devir: … Alıştan İade") devirli dosyada aday, devirsizde değil: 2.5.8 / devir raporu, yeni bulgu 1 (kullanıcıya sorulur); burada seçilmez.
        const benim = [];
        for (const b of adim) {
          if (b.tur !== "belge" || !o.f[b.sira] || b.gun.slice(0, 4) !== a.gun.slice(0, 4)) continue;
          const d = await p.ok("Mahsup Et", p.api.get(p.w(`invoices/${o.f[b.sira].id}/offsets`)));
          const karsi = [...d.invoices.map(x => ({ tur: "invoice", id: x.id, ad: `${x.kindLabel} ${sade(x.displayNo)} ${x.issueDate}`, kalan: x.shownOpen })), ...d.entries.filter(x => !x.note.startsWith("Devir: ")).map(x => ({ tur: "entry", id: x.id, ad: `${sade(x.label).replace(/ A[0-9A-F]+-/, " A-")} ${x.date}`, kalan: x.left }))]
            .sort((x, y) => (x.ad === y.ad ? x.kalan - y.kalan : x.ad < y.ad ? -1 : 1));
          if (d.open > 0.004 && karsi.length) benim.push({ f: o.f[b.sira], open: d.open, karsi });
        }
        if (!benim.length) return "yok";
        const bu = benim[a.r % benim.length];
        const hedef = bu.karsi[a.q % bu.karsi.length];
        const tutar = Math.max(1, Math.floor(Math.min(bu.open, hedef.kalan) * a.pay));
        await p.mahsup(bu.f.id, hedef.tur, hedef.id, tutar, a.gun);
        say.mahsup += 1;
        if (hedef.ad.includes(" Yaz ")) say.elle += 1;
        return `${sade(bu.f.no)} ${bu.open} × ${bu.karsi.map(x => `${x.ad} ${x.kalan}`).join(", ")} ← ${tutar}`;
      }
      return "ok";
    };
    const gunler = [...new Set([...cariler.flat().map(a => a.gun), "2027-01-05", ...(ayKilidi ? ["2027-07-01"] : []), ...OKUMA])].sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (ayKilidi && gun === "2027-07-01") await p.kilit("2027-06-30");
      if (gun.endsWith("-01-05")) {
        const yil = String(Number(gun.slice(0, 4)) - 1);
        if (devirli) {
          await devret(side.api, company, `${yil}-12-31`);
          for (const [i, o] of O.entries()) for (const a of cariler[i]) if (a.tur === "belge" && a.gun.startsWith(yil) && o.f[a.sira]) o.f[a.sira].arsiv = `arsiv:${yil}:${o.f[a.sira].id}`;
        } else await p.kilit(`${yil}-12-31`);
      }
      for (const [i, adim] of cariler.entries()) for (const a of adim) if (a.gun === gun) O[i].yol.push(`${gun} ${a.tur} ${a.kind || ""} ${a.tutar || a.adet || ""} ${await yap(O[i], adim, a)}`);
      if (OKUMA.includes(gun)) await oku(gun);
    }
    return O.map(({ yol, oku: okunan }) => ({ yol, okunan }));
  } finally {
    await side.server.close();
  }
}
/** Dönüş: { fark: [ayrılan carinin ilk farkı: adım ya da okuma], say: devirli dosyada yapılan bağlı kayıt ve mahsup }. */
export async function rastgeleIkiz({ tohum, adet, ayKilidi = false }) {
  const R = rastgele(tohum);
  const cariler = Array.from({ length: adet }, () => adimlar(R).sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : 0)));
  const ikiz = await yurut(cariler, false, { yapilan: 0, mahsup: 0, elle: 0 }, ayKilidi);
  const say = { yapilan: 0, mahsup: 0, elle: 0 };
  const devirli = await yurut(cariler, true, say, ayKilidi);
  const fark = [];
  for (let i = 0; i < adet; i += 1) if (JSON.stringify(ikiz[i]) !== JSON.stringify(devirli[i])) {
    const adim = ikiz[i].yol.findIndex((satir, sira) => satir !== devirli[i].yol[sira]);
    const gun = adim < 0 ? OKUMA.find(g => JSON.stringify(ikiz[i].okunan[g]) !== JSON.stringify(devirli[i].okunan[g])) : "";
    fark.push(adim >= 0 ? `cari ${i} adım ${ikiz[i].yol[adim]} ↔ ${devirli[i].yol[adim]}` : `cari ${i} ${gun} ${JSON.stringify(ikiz[i].okunan[gun])} ↔ ${JSON.stringify(devirli[i].okunan[gun])}`);
  }
  return { fark, say };
}
