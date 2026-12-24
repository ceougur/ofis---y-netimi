// 2.5.5 para-1 P40 (docs/devir/2.5.5-DEVAM/para-1-girdi.md §5; S-KD3-3 = a) — RASTGELE İKİZ: tohum başına en az 60 cari, aynı adımlar devredilmemiş ve programın kendi devriyle devredilmiş dosyada.
//   (a) devirli = ikiz (Gecikmiş, taksitler, şüpheli); (b) "geçmişi hepsinde oku" = "gerekirse oku" (ölçüt müşteri kaçırmaz); (c) birleşik girdi = ikizin girdisi (kimlikler sıra numarasıyla).
// Kapsam dışı (iş emri; ikisi de eski kodda AYNI): devirden önce kapatılmış kartın kendi Kalan'ı ve ona yeni yılda Taksit İadesi (program devredilmiş yılda kapatılmış karta dokundurmaz) ·
//   Aralık'ta satış ↔ alış netleşmiş carinin Açık Faturalar'ı (S-K4B2-4 = A: netleşme yerinde kalır, devirli dosya neti gösterir) ·
//   Mevcut Borç kartını yeni yılın iadesinin küçültmesi (kartın taksitlerini YAZAN kural eski yıl belgesini okumaz; §4 DOKUNULMAZ). Birincide Gecikmiş, bakiye ve şüpheli, ikincide bakiye ve şüpheli yine karşılaştırılır. Tek tohum: IKIZ_TOHUM=3 node --test test/devir-gecmis-rastgele-255.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createObligationInput } from "../server/lib/obligation-input.mjs";
import { buildObligations, devirSideOf } from "../server/lib/obligation-queue.mjs";
import * as ikizAdimlari from "./fixtures/ikiz-255-ortak.mjs";

const { MAYIS, OCAK, SUBAT, devret, gorunum, kos, sorgu } = ikizAdimlari;
const IKINCI_YIL = "2028-01-20";
// Adımın adı ve girdileri farkın dökümünde yazılır.
const adli = (ad, f) => (...girdi) => Object.assign(f(...girdi), { ad: `${ad}(${girdi.map(x => JSON.stringify(x)).join(",")})` });
const [alis, borcKarti, borcYaz, cek, dagit, elleKart, fatura, faturaya, iade, kart, karsiliksiz, kartiKapat, karttan, odeme, parcaliFatura, supheli, supheliyiCoz, tahsilat, taksitIadesi, taksitVadesi, taksite, taksitliFatura] =
  ["alis", "borcKarti", "borcYaz", "cek", "dagit", "elleKart", "fatura", "faturaya", "iade", "kart", "karsiliksiz", "kartiKapat", "karttan", "odeme", "parcaliFatura", "supheli", "supheliyiCoz", "tahsilat", "taksitIadesi", "taksitVadesi", "taksite", "taksitliFatura"].map(ad => adli(ad, ikizAdimlari[ad]));

const TOHUMLAR = process.env.IKIZ_TOHUM ? process.env.IKIZ_TOHUM.split(",").map(Number) : [1, 2, 3, 4, 5, 6, 7, 8];
const CARI = Number(process.env.IKIZ_CARI) || 64;
const OKUMALAR = [OCAK, SUBAT, MAYIS];

// mulberry32
const rastgele = tohum => {
  let a = tohum >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { r, sec: dizi => dizi[Math.floor(r() * dizi.length)], sans: p => r() < p };
};
/** Reddedilen adım iki dosyada da aynı biçimde reddedilmelidir (yanıt karşılaştırılır). */
const dene = adim => Object.assign([adim[0], async (p, o) => {
  try {
    await adim[1](p, o);
    (o.adimlar ||= []).push("tamam");
  } catch (error) {
    if (error?.code !== "ERR_ASSERTION" && !(error instanceof TypeError)) throw error;
    // Devirden önce kapanmış fatura devirli dosyada bağ hedefi değildir ("Kapatılacak Fatura"da yoktur): BİLİNEN SINIR (iş emri §9).
    (o.adimlar ||= []).push(/listesinde .* yok/.test(error.message) ? "listede yok" : `ret ${/"code":"([^"]+)"/.exec(error.message)?.[1] || /: (4\d\d) /.exec(error.message)?.[1] || error.message.slice(0, 120)}`);
  }
}], { ad: adim.ad });
const mahsup = adli("mahsup", (gun, satis, alisSirasi, tutar) => {
  const [gunu] = tahsilat(gun, 1);
  return ikizAdimlari.elle(gun, async (p, o) => p.mahsup(o.f[satis].arsiv || o.f[satis].id, "invoice", o.f[alisSirasi].arsiv || o.f[alisSirasi].id, tutar, gunu));
});

function hucre(z) {
  const { sec, sans } = z;
  const gun = (ay, a, b) => `${String(a + Math.floor(z.r() * (b - a + 1))).padStart(2, "0")}.${ay}`;
  const tutar = () => sec([50, 100, 150, 200, 250, 300, 400, 500]);
  const vade = () => sec(["20.12", "10.01", "25.01", "10.02", "10.03", "10.04"]);
  const adim = [];
  let f = 0;
  let k = 0;
  let c = 0;
  const ekle = a => adim.push(dene(a));
  for (let n = 1 + Math.floor(z.r() * 3); n > 0; n -= 1) {
    const tur = sec(["fatura", "parcali", "borc", "taksitli", "fatura"]);
    if (tur === "fatura") { ekle(fatura(gun("11", 2, 28), tutar(), vade())); f += 1; }
    if (tur === "parcali") { ekle(parcaliFatura(gun("11", 2, 28), sec([200, 300, 400]), vade())); f += 1; }
    if (tur === "borc") ekle(borcYaz(gun("11", 2, 28), tutar(), vade()));
    if (tur === "taksitli" && !k) { ekle(taksitliFatura(gun("11", 2, 28), sec([300, 600]), 3, sec(["10.12", "10.01"]))); f += 1; k += 1; }
  }
  if (sans(0.6)) {
    const g1 = gun("12", 1, 9);
    ekle(sec([() => kart(g1, sec([2, 3, 4]), sec([100, 150, 300]), sec(["20.12", "10.01", "01.02"])), () => elleKart(g1, 600, [["10.02", 200], ["10.03", 200]]), () => borcKarti(g1, g1, sec([200, 300, 400]), sec([2, 3]), sec(["20.12", "10.01"]))])());
    k += 1;
  }
  for (let n = Math.floor(z.r() * 4); n > 0; n -= 1) ekle(sec([() => tahsilat(gun("12", 1, 28), tutar()), () => (k ? taksite(gun("12", 10, 28), 0, sec([1, 2, 3]), sec([50, 100, 150, 300])) : tahsilat(gun("12", 1, 28), tutar())), () => (k ? karttan(gun("12", 10, 28), k - 1, sec([50, 100, 200])) : odeme(gun("12", 1, 28), 50)), () => (f ? faturaya(gun("12", 1, 28), 0, sec([50, 100])) : tahsilat(gun("12", 1, 28), tutar()))])());
  if (sans(0.25)) { ekle(cek(gun("12", 1, 20), sec([100, 200, 300]), sec(["28.12", "15.01"]))); c += 1; }
  if (f && sans(0.25)) ekle(iade(gun("12", 10, 28), 0, sec([50, 100])));
  let eskiAlis = false;
  if (sans(0.12)) { ekle(alis(gun("12", 1, 20), tutar(), vade())); f += 1; eskiAlis = true; if (f > 1 && sans(0.5)) ekle(mahsup("22.12", 0, f - 1, 50)); }
  if (sans(0.25)) ekle(supheli(gun("12", 20, 28), sec([50, 100, 200, 300])));
  if (sans(0.1)) ekle(supheli(gun("12", 29, 30), sec([50, 100])));
  if (k && sans(0.08)) ekle(kartiKapat("30.12", 0));
  // Yeni yıl.
  for (let n = Math.floor(z.r() * 4); n > 0; n -= 1) {
    const ay = sec(["01", "02"]);
    const gn = ay === "01" ? gun("01", 6, 19) : gun("02", 1, 19);
    const kartli = k ? [() => taksite(gn, k - 1, sec([1, 2, 3]), sec([50, 100, 200])), () => karttan(gn, 0, sec([50, 100, 300])), () => taksitIadesi(gn, k - 1, 50), () => dagit(gn, k - 1, sec([1, 2, 4]), sec(["10.02", "10.04"])), () => taksitVadesi(gn, 0, 2, sec(["10.06", "15.01"])), () => kartiKapat(gn, k - 1)] : [];
    const belgeli = f ? [() => faturaya(gn, 0, sec([50, 100, 200])), () => iade(gn, 0, sec([50, 100, 200]))] : [];
    const cekli = c ? [() => karsiliksiz(gn, 0)] : [];
    ekle(sec([() => tahsilat(gn, tutar()), () => odeme(gn, 50), () => alis(gn, tutar(), "10.03"), () => fatura(gn, tutar(), "10.03"), () => borcYaz(gn, tutar()), () => supheli(gn, sec([50, 100])), () => supheliyiCoz(gn), ...kartli, ...kartli, ...belgeli, ...belgeli, ...cekli, ...cekli])());
  }
  return { adim, eskiAlis };
}

const okuyucu = (dosya, f) => {
  const db = new DatabaseSync(dosya, { readOnly: true });
  try {
    return f({ inTransaction: false, all: (sql, ...args) => db.prepare(sql).all(...args), get: (sql, ...args) => db.prepare(sql).get(...args) });
  } finally {
    db.close();
  }
};
/** Kimlikler ilk geçiş sırasıyla numaralanır; devir kimliği kalırsa olduğu gibi görünür (karşılaştırma düşer). */
const numarali = deger => {
  const no = new Map();
  return JSON.parse(JSON.stringify(deger).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, id => { if (!no.has(id)) no.set(id, `#${no.size + 1}`); return no.get(id); }));
};
const girdi = input => {
  const kimlik = new Set(input.lines.map(line => line.id));
  const kartlar = [...new Set(input.lines.filter(line => line.origin === "plan").map(line => line.planId))];
  const map = m => [...(m || [])].filter(([id]) => kimlik.has(id)).map(([id, v]) => [id, v]);
  const sirali = m => { const own = new Map(map(m)); return input.lines.filter(line => own.has(line.id)).map(line => [line.id, own.get(line.id)]); };
  return numarali({
    satir: input.lines.map(({ id, origin, kind, date, debit, credit, sourceId, planId, itemId, refundOf, method, opening, covers, coverTotal, coverGross }) => ({ id, origin, kind, date, debit, credit, sourceId, planId, itemId: itemId || "", refundOf, method: method || "", opening: Boolean(opening), covers: Boolean(covers), coverTotal, coverGross })),
    fatura: input.invoices.map(({ id, kind, status, payable, originalId, dueDate, planId, planTotal, schedule }) => ({ id, kind, status, payable, originalId: originalId || "", dueDate, planId: planId || "", planTotal, schedule })).sort((a, b) => input.lines.findIndex(l => l.sourceId === a.id) - input.lines.findIndex(l => l.sourceId === b.id)),
    bag: sirali(input.links), cek: sirali(input.chequeEvents), ters: sirali(input.reversals), vade: sirali(input.dueDates), soz: sirali(input.promises), pos: sirali(input.posRefunds),
    mahsup: input.offsets.map(({ invoiceId, counterType, counterId, amount, date }) => ({ invoiceId, counterType, counterId, amount, date })),
    taksit: kartlar.map(id => (input.schedules.get(id) || []).map(row => [row.id, row.seq, row.dueDate, row.amount])),
  });
};
const resim = (r, belgeler) => ({
  // Açık Faturalar'ın okuduğu fatura durumu (devrin yazdığı fatura ve iade belgesi kalemleri): kalan ve kapsanan.
  fatura: [...(devirSideOf(r) || [])].filter(([id, row]) => row.remaining && belgeler.has(id)).map(([id, row]) => [id, row.remaining, row.covered]).sort((a, b) => (a[0] < b[0] ? -1 : 1)),
  // Yükümlülük olmayan alacakta (avans, fazla ödeme) yalnız TOPLAM karşılaştırılır (iş emri 3.4 (S)); yükümlülüklerde sıra, vade, kalan ve şüpheli pay.
  avans: Math.round(r.items.filter(item => item.side === "payable" && !item.due).reduce((sum, item) => sum + item.remaining, 0) * 100),
  kalemler: r.items.filter(item => item.side !== "payable" || item.due).map(({ key, side, vade, remaining, doubtful, due }) => ({ key, side, vade, remaining, doubtful, due })),
  taksitler: [...r.installments].map(([id, map]) => [id, [...map].filter(([no, row]) => no !== "rest" || row.remaining).map(([no, { remaining, collected, returned }]) => [no, remaining, collected, returned])]),
});
const girdiler = (dosya, gun = MAYIS) => okuyucu(dosya, store => {
  const input = createObligationInput({ store });
  const oku = history => new Map([...input.batchInputs(gun, { history })].map(([id, own]) => [id, own]));
  const belgeler = new Set(store.all("SELECT id FROM account_entries WHERE id LIKE 'devir-____-kalem-inv:%' OR (id LIKE 'devir-____-kalem-line:%' AND note LIKE 'Devir: % İade (%')").map(row => row.id));
  const [gerek, hepsi] = [oku("needed"), oku("all")];
  return new Map([...gerek].map(([id, own]) => [id, { girdi: girdi(hepsi.get(id)), gerek: resim(buildObligations(own), belgeler), hepsi: resim(buildObligations(hepsi.get(id)), belgeler) }]));
});

for (const tohum of TOHUMLAR) {
  test(`P40 rastgele ikiz, tohum ${tohum}: devirli dosya devredilmemiş ikiziyle aynı, ölçüt müşteri kaçırmıyor`, async () => {
    const z = rastgele(tohum * 7919);
    const hucreler = Object.fromEntries(Array.from({ length: CARI }, (_, index) => [`T${tohum}-${index}`, hucre(z)]));
    // İkinci yıl devri (31.12.2027; devirli dosyada geçmiş artık iki yılın geçmişidir): 2028'de sayılar ve ölçüt yine ikizle aynı.
    const sonra = async ({ p, O, dosya, side, company, s }) => {
      const ek = { O, carilar: girdiler(dosya) };
      s.gun("2028-01-05");
      if (sorgu(dosya, "SELECT COUNT(*) AS n FROM devir_history")[0].n) await devret(side.api, company, "2027-12-31");
      else await p.kilit("2027-12-31");
      s.gun(IKINCI_YIL);
      ek.ikinci = await gorunum(p, O, { raporlu: false });
      ek.ikinciGirdi = girdiler(dosya, IKINCI_YIL);
      await p.mutabakat(`${IKINCI_YIL}`);
      return ek;
    };
    const ortak = { hucreler, okumalar: OKUMALAR, raporlu: false, sonra };
    const ikiz = await kos({ devirli: false, ...ortak });
    const devirli = await kos({ devirli: true, ...ortak });
    const farklar = { adim: [], a: [], b: [], c: [] };
    let gecmisli = 0;
    let sinir = 0;
    let kartSiniri = 0;
    const onceKapali = no => hucreler[no].adim.some(adim => adim.ad.startsWith("kartiKapat(") && adim[0] <= "2026-12-31");
    const adlar = no => [...hucreler[no].adim].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(adim => adim.ad).join(" · ");
    for (const no of Object.keys(hucreler)) {
      const [i, d] = [ikiz.ek.O[no], devirli.ek.O[no]];
      // İkisinde de reddedilen adım aynıdır (ret kodu yeni yıl dosyasında daha dar bir nedeni söyleyebilir).
      const olan = yanit => (yanit === "tamam" ? "tamam" : "ret");
      const sira = i.adimlar.findIndex((yanit, n) => olan(yanit) !== olan(d.adimlar[n]));
      // Yeni yılın iadesi Mevcut Borç kartını devirli dosyada küçültmez (kart kuralı `para-3`te; o birleşince bu istisna kalkar): kartın taksit sayısı ve vadeleri ayrışabilir.
      const kartYazimi = hucreler[no].adim.some(adim => adim.ad.startsWith("borcKarti(")) && hucreler[no].adim.some(adim => adim.ad.startsWith("iade(") && adim[0] > "2026-12-31");
      if (sira >= 0) {
        const adim = [...hucreler[no].adim].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))[sira];
        if (d.adimlar[sira] === "listede yok" || (onceKapali(no) && adim.ad.startsWith("taksitIadesi(")) || (kartYazimi && /^(taksit|dagit)/.test(adim.ad))) sinir += 1;
        else farklar.adim.push(`${no}: ${sira + 1}. adım ikiz "${i.adimlar[sira]}" / devirli "${d.adimlar[sira]}" · ${adlar(no)}`);
        continue;
      }
      const [gi, gd] = [ikiz.ek.carilar.get(i.C), devirli.ek.carilar.get(d.C)];
      if (!gi || !gd) continue;
      gecmisli += 1;
      if (JSON.stringify(gd.gerek) !== JSON.stringify(gd.hepsi)) farklar.b.push(`${no} [${adlar(no)}]: ${JSON.stringify(gd.gerek)} / ${JSON.stringify(gd.hepsi)}`);
      if (kartYazimi) kartSiniri += 1;
      else try {
        assert.deepEqual(gd.girdi, gi.girdi);
      } catch (error) {
        farklar.c.push(`${no}: ${error.message.slice(0, 900)}`);
      }
      const kapali = onceKapali(no) || kartYazimi;
      const [i2, d2] = [ikiz.ek.ikinciGirdi.get(i.C), devirli.ek.ikinciGirdi.get(d.C)];
      if (d2 && JSON.stringify(d2.gerek) !== JSON.stringify(d2.hepsi)) farklar.b.push(`${no} 2028 [${adlar(no)}]: ${JSON.stringify(d2.gerek)} / ${JSON.stringify(d2.hepsi)}`);
      if (d2 && i2 && !kartYazimi && JSON.stringify(d2.girdi) !== JSON.stringify(i2.girdi)) farklar.c.push(`${no} 2028`);
      for (const gun of [...OKUMALAR, IKINCI_YIL]) {
        // Açık Faturalar ilk yılda belge belge (ikinci yılın belge adları ayrı iştir); taksitin KENDİ kalanı tahsilat düğmesinin yerini söyler.
        const belgeler = r => (hucreler[no].eskiAlis || gun === IKINCI_YIL ? {} : { acikFaturalar: r.acikFaturalar.map(row => [row.no, row.kalan]).sort() });
        // kartYazimi: vadeler, dolayısıyla Gecikmiş ayrışabilir.
        const oku = r => (kartYazimi ? { supheli: r.supheli, kuyrukSupheli: r.kuyrukSupheli, bakiye: r.bakiye } : { gecikmis: r.gecikmis, supheli: r.supheli, kuyrukSupheli: r.kuyrukSupheli, bakiye: r.bakiye, ...belgeler(r), ...(kapali ? {} : { kartlar: r.kartlar.map(x => [x.satirlar, gun === IKINCI_YIL ? [] : x.kendi]) }) });
        const [x, y] = [ikiz, devirli].map(r => oku(gun === IKINCI_YIL ? r.ek.ikinci[no] : r[gun][no]));
        if (JSON.stringify(x) !== JSON.stringify(y)) farklar.a.push(`${no} ${gun} [${adlar(no)}]: ikiz ${JSON.stringify(x)} / devirli ${JSON.stringify(y)}`);
      }
    }
    const ozet = Object.entries(farklar).map(([ad, liste]) => `${ad}: ${liste.length}`).join(", ");
    console.log(`P40 tohum ${tohum}: ${gecmisli} cari karşılaştırıldı (adımı ayrışan bilinen sınır: ${sinir}, yalnız kartı karşılaştırılmayan: ${kartSiniri}); fark ${ozet}`);
    const dok = Object.entries(farklar).flatMap(([ad, liste]) => liste.slice(0, Number(process.env.IKIZ_DOK) || 4).map(satir => `(${ad}) ${satir}`)).join("\n");
    assert.ok(gecmisli >= Math.min(CARI, 60) * 0.85, `karşılaştırılan cari sayısı: ${gecmisli} · ${farklar.adim.slice(0, 5).join(" | ")}`);
    assert.equal(Object.values(farklar).reduce((sum, liste) => sum + liste.length, 0), 0, `fark ${ozet}\n${dok}`);
  });
}
