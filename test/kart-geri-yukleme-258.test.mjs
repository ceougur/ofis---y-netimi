// 2.5.8 (S-258-12 = A) — silinen Mevcut Borç kartı Silinenler'den hiç silinmemiş gibi döner: parası cariden alınmış olsa da, silindikten SONRA para alınmış olsa da. Taksitlendirdiği borç artık
// yoksa (silindi, azaltıldı, başka karta alındı) dönmez ve hiçbir şey değişmez; silinmişken yazılmış iade ise kart dönünce taksitlerinden düşer (S-258-68 = A). Devredilmemiş = devredilmiş; beklenen sayılar ELLE, ayrıca kartı hiç silinmemiş ikizle karşılaştırılır.
// DERS 59: denetimi büsbütün kaldıran kod RET hücrelerinde, kartın yalnız kendi tahsilatını sayan eski ölçü ilk hücrede, parayı silme günündeki kalandan düşen kod "sildikten sonra 200" hücresinde,
// kapalı kartı denetlemeyen kod son RET hücresinde düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, borcKarti, elle, g, kartiKapat, karttan, kos, parcaliFatura, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const borc = (gun, tutar) => elle(gun, async (p, o) => { (o.b ||= []).push((await p.kayit(o.C, "debt", tutar, g(gun))).entryId); });
const para = (gun, tutar) => elle(gun, async (p, o) => { (o.h ||= []).push((await p.kayit(o.C, "in", tutar, g(gun))).entryId); });
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const hareketSil = (gun, liste, sira) => elle(gun, (p, o) => p.ok("sil", p.api.del(p.w(`accounts/${o.C}/entries/${o[liste][sira]}?cashForce=1`))));
const azalt = (gun, sira, tutar) => elle(gun, (p, o) => p.ok("borç düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.b[sira]}`), { kind: "debt", amount: String(tutar), date: g("01.11"), note: "düzeltildi", similarOk: true })));
const iade = (gun, tutar) => elle(gun, (p, o) => p.iade(o.C, o.f[0], g(gun), tutar / 10));
/** elleKart'ın Mevcut Borç hâli: toplamın yalnız verilen taksitleri bölünür. */
const kismi = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const { id, plan } = await p.ok("kart", p.api.post(p.w("plans"), { accountId: o.C, name: "Kısmî", total: String(toplam), mode: "manual", registeredOn: g(gun), coversBalance: true }));
  o.k.push(id ?? plan.id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id ?? plan.id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const cop = (p, url = "") => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
const geriYukle = (p, id) => p.api.post(cop(p, "/restore"), { id: `plan:${id}`, force: true, cashForce: true });
const SIL = "sil", GERI = "geri";
const kartSil = (gun, sira = 0) => Object.assign(elle(gun, (p, o) => p.ok("kart sil", p.api.del(p.w(`plans/${o.k[sira]}?cashForce=1`)))), { tur: SIL });
const kartGeri = (gun, sira = 0) => Object.assign(elle(gun, async (p, o) => { const r = await geriYukle(p, o.k[sira]); o.geri = [r.status, r.error || r.data?.error || ""]; if (r.status !== 200) o.red = o.k.splice(sira, 1)[0]; }), { tur: GERI });

const BIR = [borc("01.11", 900), borcKarti("05.11", "05.11", 900, 3, "05.12")];
const IKI = [...BIR, borc("06.11", 600), borcKarti("06.11", "06.11", 600, 2, "10.12")];
// bekle: [20.01 Gecikmiş, bakiye], sonra her kart [Toplam, Kalan]
const H = {
  "300 cariden alınmış": { adim: [...BIR, para("06.11", 300), kartSil("08.11"), kartGeri("09.11")], bekle: [[300, 600], [900, 600]] },
  "Alacak Yaz 300": { adim: [...BIR, alacakYaz("06.11", 300), kartSil("08.11"), kartGeri("09.11")], bekle: [[300, 600], [900, 600]] },
  "200 karttan, 300 cariden": { adim: [...BIR, karttan("06.11", 0, 200), para("07.11", 300), kartSil("08.11"), kartGeri("09.11")], bekle: [[100, 400], [900, 400]] },
  "tamamı cariden ödenmiş": { adim: [...BIR, para("06.11", 900), kartSil("08.11"), kartGeri("09.11")], bekle: [[0, 0], [900, 0]] },
  "100 fazla ödenmiş": { adim: [...BIR, para("06.11", 1000), kartSil("08.11"), kartGeri("09.11")], bekle: [[0, -100], [900, 0]] },
  // Kullanıcının örneği: 300 önce, 200 sildikten sonra → 900 / 500 / 400.
  "sildikten sonra 200": { adim: [...BIR, para("06.11", 300), kartSil("08.11"), para("09.11", 200), kartGeri("10.11")], bekle: [[100, 400], [900, 400]] },
  "sildikten sonra tamamı": { adim: [...BIR, kartSil("08.11"), para("09.11", 900), kartGeri("10.11")], bekle: [[0, 0], [900, 0]] },
  "sildikten sonra ödeme silinir": { adim: [...BIR, para("06.11", 300), kartSil("08.11"), hareketSil("09.11", "h", 0), kartGeri("10.11")], bekle: [[600, 900], [900, 900]] },
  "sildikten sonra yeni borç": { adim: [...BIR, para("06.11", 300), kartSil("08.11"), borc("09.11", 500), kartGeri("10.11")], bekle: [[800, 1100], [900, 600]] },
  "iki kart, ilki silinir": { adim: [...IKI, para("07.11", 400), kartSil("08.11"), kartGeri("09.11")], bekle: [[null, 1100], null, null], toplam: 1100 },
  "iki kart, ikincisi silinir": { adim: [...IKI, para("07.11", 400), kartSil("08.11", 1), kartGeri("09.11", 1)], bekle: [[null, 1100], null, null], toplam: 1100 },
  "iki kısmî kart": { adim: [borc("01.11", 600), kismi("02.11", 600, [["05.12", 300]]), borc("03.11", 600), kismi("04.11", 600, [["10.12", 300]]), para("07.11", 700), kartSil("08.11"), kartGeri("09.11")], bekle: [[null, 500], null, null], toplam: 500 },
  "Borçta Kalsın ile kapatılmış kart": { adim: [...BIR, para("06.11", 300), kartiKapat("07.11", 0), kartSil("08.11"), kartGeri("09.11")], bekle: [[600, 600], [900, 600]] },
  "100'ü şüpheli": { adim: [...BIR, para("06.11", 300), supheli("07.11", 100), kartSil("08.11"), kartGeri("09.11")], bekle: [[null, 600], null] },
  "faturanın borcu": { adim: [parcaliFatura("01.11", 900), borcKarti("05.11", "05.11", 900, 3, "05.12"), para("06.11", 300), kartSil("08.11"), kartGeri("09.11")], bekle: [[300, 600], [900, 600]] },
  // S-258-68 = A: silinmişken yazılmış iade, kart dönünce taksitlerinden düşer (vadesi önce gelenden: 0 / 200 / 300).
  "silinmişken satıştan 400 iade": { adim: [parcaliFatura("01.11", 900), borcKarti("05.11", "05.11", 900, 3, "05.12"), kartSil("08.11"), iade("09.11", 400), kartGeri("10.11")], bekle: [[200, 500], [500, 500]] },
  // Kart açılmadan önceki güne sonradan yazılan Alacak Yaz kartın borcunu küçültür ama borç durur: kart yine döner (S-258-85/6 denetimi bunu reddetmez).
  "kart öncesi tarihli Alacak Yaz": { adim: [...BIR, elle("06.11", (p, o) => p.kayit(o.C, "credit", 200, g("03.11"))), kartSil("08.11"), kartGeri("09.11")], bekle: [[600, 700], [900, 700]] },
  "silinmişken kart öncesi tarihli Alacak Yaz": { adim: [...BIR, kartSil("08.11"), elle("09.11", (p, o) => p.kayit(o.C, "credit", 200, g("03.11"))), kartGeri("10.11")], bekle: [[600, 700], [900, 700]] },
  "aralıkta silinir, ocakta döner": { adim: [...BIR, para("06.11", 300), kartSil("20.12"), tahsilat("11.01", 100), kartGeri("12.01")], bekle: [[200, 500], [900, 500]] },
  // Devirle gelen kart silinemez (devir açılış satırı).
  "ocakta silinir, ocakta döner": { devirsiz: true, adim: [...BIR, para("06.11", 300), kartSil("10.01"), tahsilat("11.01", 100), kartGeri("12.01")], bekle: [[200, 500], [900, 500]] },
};
const RET = {
  "borç silindi": [...BIR, para("06.11", 300), kartSil("08.11"), hareketSil("09.11", "b", 0), kartGeri("10.11")],
  "borç 400'e düzeltildi": [...BIR, kartSil("08.11"), azalt("09.11", 0, 400), kartGeri("10.11")],
  "kalan borca yeni kart açıldı": [...BIR, para("06.11", 300), kartSil("08.11"), borcKarti("09.11", "09.11", 600, 2, "05.12"), kartGeri("10.11")],
  "kapatılmış kartın borcuna yeni kart açıldı": [...BIR, kartiKapat("07.11", 0), kartSil("08.11"), borcKarti("09.11", "09.11", 900, 3, "05.12"), kartGeri("10.11")],
  // S-258-85/6 = A: borcun yerine yenisi yazılınca carinin borcu kartı karşılar, kartın KENDİ borcu karşılamaz (önceden kart Kalan 900, taksitleri 0 / 0 / 0 dönüyordu).
  "borç silindi, yerine aynı tutarda yenisi yazıldı": [...BIR, kartSil("08.11"), hareketSil("09.11", "b", 0), borc("09.11", 900), kartGeri("10.11")],
  "borç 400'e indi, 600 yeni borç yazıldı": [...BIR, kartSil("08.11"), azalt("09.11", 0, 400), borc("09.11", 600), kartGeri("10.11")],
  "kısmî kartın borcu 300'e indi, 600 yeni borç yazıldı": [borc("01.11", 900), kismi("02.11", 900, [["05.12", 300]]), kartSil("08.11"), azalt("09.11", 0, 300), borc("09.11", 600), kartGeri("10.11")],
};
/** İletinin parantezi: carinin borcu yetiyorsa kartın kendi borcu yazar. */
const KENDI = { "borç silindi, yerine aynı tutarda yenisi yazıldı": ["900,00", "0,00"], "borç 400'e indi, 600 yeni borç yazıldı": ["900,00", "400,00"], "kısmî kartın borcu 300'e indi, 600 yeni borç yazıldı": ["900,00", "300,00"] };
const sayi = r => [r.gecikmis, r.geciken, r.bakiye, r.supheli, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.join(" ")}`)];

describe("2.5.8 — silinen taksit kartı geri yüklenir (devirli = devirsiz)", { timeout: 600_000 }, () => {
  const r = {};
  before(async () => {
    for (const devirli of [false, true]) {
      const hucreler = {};
      for (const [ad, h] of Object.entries(H)) if (!devirli || !h.devirsiz) Object.assign(hucreler, { [ad]: h, [`${ad} — ikiz`]: { adim: h.adim.filter(x => !x.tur) } });
      r[devirli] = await kos({ devirli, hucreler, okumalar: ["2026-11-25", OCAK, MAYIS], raporlu: false, sonra: ({ O }) => Object.fromEntries(Object.keys(hucreler).map(ad => [ad, O[ad].geri])) });
    }
  });
  for (const devirli of [false, true]) for (const [ad, { toplam, devirsiz, bekle: [genel, ...kartlar] }] of Object.entries(H)) if (!devirli || !devirsiz) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    assert.deepEqual(r[devirli].ek[ad], [200, ""], "Silinenler › Geri Yükle");
    const [ocak, mayis] = [OCAK, MAYIS].map(gun => r[devirli][gun][ad]);
    assert.deepEqual([ocak.gecikmis, mayis.bakiye].map((x, i) => (genel[i] === null ? null : x / 100)), genel, "20.01 Gecikmiş Borç, bakiye");
    kartlar.forEach((beklenen, i) => beklenen && assert.deepEqual([mayis.kartlar[i].toplam, mayis.kartlar[i].kalan].map(x => x / 100), beklenen, "kart [Toplam, Kalan]"));
    if (toplam) assert.equal(mayis.kartlar.reduce((sum, kart) => sum + kart.kalan, 0) / 100, toplam, "kartların Kalan toplamı");
    for (const gun of ["2026-11-25", OCAK, MAYIS]) assert.deepEqual(sayi(r[devirli][gun][ad]), sayi(r[devirli][gun][`${ad} — ikiz`]), `hiç silinmemiş ikizi, ${gun}`);
  });
});

describe("2.5.8 — taksitlendirdiği borç kalmamış kart geri yüklenmez", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const hucreler = Object.fromEntries(Object.entries(RET).map(([ad, adim]) => [ad, { adim }]));
    const sonra = async ({ p, O }) => {
      const ek = {};
      for (const [ad, o] of Object.entries(O)) {
        const oku = async () => { const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`))); return [Number(c.totals.balance), Number(c.totals.overdueDebt), c.plans.length]; };
        const once = await oku();
        const [status, ileti] = o.geri;
        const cop1 = (await p.ok("Silinenler", p.api.get(cop(p)))).some(row => row.id === `plan:${o.red}`);
        ek[ad] = { status, ileti, cop: cop1, once };
      }
      return ek;
    };
    r.ek = (await kos({ devirli: false, hucreler, okumalar: [], raporlu: false, sonra })).ek;
  });
  const BAKIYE = { "borç silindi, yerine aynı tutarda yenisi yazıldı": 900, "borç 400'e indi, 600 yeni borç yazıldı": 1000, "kısmî kartın borcu 300'e indi, 600 yeni borç yazıldı": 900, "borç silindi": -300, "borç 400'e düzeltildi": 400, "kalan borca yeni kart açıldı": 600, "kapatılmış kartın borcuna yeni kart açıldı": 900 };
  for (const ad of Object.keys(RET)) it(ad, () => {
    const { status, ileti, cop: durur, once } = r.ek[ad];
    assert.equal(status, 409, ileti);
    assert.match(ileti, /^Bu kart geri yüklenemez: taksitlendirdiği borç bu arada silinmiş, azaltılmış ya da başka bir taksit kartına alınmış \((kartların kalanı [\d.,]+ TL, carinin borcu|kartın kalanı [\d.,]+ TL, taksitlendirdiği borçtan kalan) [\d.,]+ TL olurdu\)\./);
    const [kalan, kendi] = KENDI[ad] || [];
    assert.equal(ileti.includes(`(kartın kalanı ${kalan} TL, taksitlendirdiği borçtan kalan ${kendi} TL olurdu)`), Boolean(kalan), ileti);
    assert.equal(durur, true, "kart Silinenler'de kalır");
    assert.equal(once[0], BAKIYE[ad], "bakiye değişmez");
    assert.equal(once[2], ad.includes("yeni kart") ? 1 : 0, "carinin kartları");
  });
});
