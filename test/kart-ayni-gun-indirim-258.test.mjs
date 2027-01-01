// 2.5.8 (S-258-42 = A; S-256-7 = A) — kartın açıldığı gün Alacak Yaz / alış yazılmışsa da Borç Yaz silinince (azalınca) kart küçülür: Kalan bakiyeyi aşmaz. Devredilmemiş = devredilmiş; beklenen sayılar ELLE.
// DERS 59: kartı hep silinen tutar kadar kesen kod "karta girmemiş borç" hücresinde, son taksitten kesen kod Ocak Gecikmiş'inde, geri yüklemeyi unutan kod "geri yüklenir" hücresinde düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, SUBAT, alis, borcKarti, elle, g, kartiKapat, kos, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const borc = (gun, tutar) => elle(gun, async (p, o) => { (o.b ||= []).push((await p.kayit(o.C, "debt", tutar, g(gun))).entryId); });
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const sil = (gun, sira) => elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira]}`))));
const azalt = (gun, sira, tutar) => elle(gun, (p, o) => p.ok("borç düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.b[sira]}`), { kind: "debt", amount: String(tutar), date: g("01.11"), note: "düzeltildi", similarOk: true })));
const geri = (gun, sira) => elle(gun, async (p, o) => {
  const cop = url => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
  const satir = (await p.ok("Silinenler", p.api.get(cop("")))).find(row => row.ref === o.b[sira] || row.id.endsWith(`:${o.b[sira]}`));
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id: satir.id, force: true, cashForce: true }));
});
const BIR = (...son) => [borc("01.11", 200), borc("02.11", 1000), borcKarti("05.11", "05.11", 1200, 6, "05.12"), ...son];
// bekle: [20.01, 20.02, 12.05 Gecikmiş, bakiye], sonra her kart [Toplam, Kalan] (null = denetlenmez)
const H = {
  "indirim 200, 200'lük borç silinir": { adim: BIR(alacakYaz("05.11", 200), sil("08.11", 0)), bekle: [[200, 400, 800, 800], [1000, 800]] },
  "aynısı, sonra 150 tahsilat": { adim: BIR(alacakYaz("05.11", 200), sil("08.11", 0), tahsilat("09.11", 150)), bekle: [[50, 250, 650, 650], [1000, 650]] },
  "120 + 180 + 490, indirim 200, 120'lik borç silinir": { adim: [borc("01.11", 120), borc("02.11", 180), borc("03.11", 490), borcKarti("05.11", "05.11", 790, 4, "05.12"), alacakYaz("05.11", 200), sil("08.11", 0)], bekle: [[275, 470, 470, 470], [670, 470]] },
  "indirim yerine alış": { adim: BIR(alis("05.11", 200), sil("08.11", 0)), bekle: [[200, 400, 800, 800], [1000, 800]] },
  "silinen borç geri yüklenir": { adim: BIR(alacakYaz("05.11", 200), sil("08.11", 0), geri("09.11", 0)), bekle: [[400, 600, 1000, 1000], [1200, 1000]] },
  "silinmez, 50'ye düzeltilir": { adim: BIR(alacakYaz("05.11", 200), azalt("08.11", 0, 50)), bekle: [[250, 450, 850, 850], [1050, 850]] },
  "indirim ertesi gün": { adim: BIR(alacakYaz("06.11", 200), sil("08.11", 0)), bekle: [[0, 200, 800, 800], [1000, 800]] },
  "100'ü şüpheli": { adim: BIR(alacakYaz("05.11", 200), sil("08.11", 0), supheli("09.11", 100)), bekle: [[null, null, null, 800], [1000, 800]] },
  // Avans silinen borcu değil kartın borcunu kapatır: Kalan zaten bakiyedir, kart küçülmez.
  "önce 100 avans": { adim: [tahsilat("31.10", 100), borc("01.11", 200), borc("02.11", 1000), borcKarti("05.11", "05.11", 1100, 5, "05.12"), alacakYaz("05.11", 200), sil("08.11", 0)], bekle: [[null, null, 700, 700], [1100, 700]] },
  "karta girmemiş borç silinir": { adim: BIR(alacakYaz("05.11", 200), borc("07.11", 300), sil("08.11", 2)), bekle: [[400, 600, 1000, 1000], [1200, 1000]] },
  "iki kart, ikisi de aynı gün": { adim: [borc("01.11", 200), borc("02.11", 1000), borcKarti("05.11", "05.11", 1200, 6, "05.12"), borc("05.11", 300), borcKarti("05.11", "05.11", 300, 3, "20.12"), alacakYaz("05.11", 200), sil("08.11", 0)], bekle: [[null, null, null, 1100], null, null], toplam: 1100 },
  "Borçta Kalsın ile kapatılmış kart": { adim: BIR(alacakYaz("05.11", 200), kartiKapat("06.11", 0), sil("08.11", 0)), bekle: [[null, null, 800, 800], [1000, 800]] },
};

describe("2.5.8 — kart açıldığı gün indirim yazılmış müşteride borç silinir (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => { for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: [OCAK, SUBAT, MAYIS], raporlu: false }); });
  for (const devirli of [false, true]) for (const [ad, { toplam, bekle: [genel, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const [ocak, subat, mayis] = [OCAK, SUBAT, MAYIS].map(gun => r[devirli][gun][ad]);
    const olculen = (degerler, beklenen) => degerler.map((deger, i) => (beklenen[i] === null ? null : deger / 100));
    assert.deepEqual(olculen([ocak.gecikmis, subat.gecikmis, mayis.gecikmis, mayis.bakiye], genel), genel, "20.01, 20.02, 12.05 Gecikmiş Borç, bakiye");
    kartlar.forEach((beklenen, i) => beklenen && assert.deepEqual(olculen([mayis.kartlar[i].toplam, mayis.kartlar[i].kalan], beklenen), beklenen, "kart [Toplam, Kalan]"));
    if (toplam) assert.equal(mayis.kartlar.reduce((sum, kart) => sum + kart.kalan, 0) / 100, toplam, "kartların Kalan toplamı");
  });
});
