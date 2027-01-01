// 2.5.8 (S-258-81 = A) — eski faturası açık müşteriye yeni iş için açılan Mevcut Borç kartı: tutarı açık borçlardan yalnız birine eşitse kart o borcun kartıdır (fatura da, Borç Yaz da), eski fatura
// kendi vadesiyle durur. Tutar hiçbirine eşit değilse S123 = C sürer. Devredilmemiş dosya ile devredilmiş ikizi; beklenen sayılar ELLE (sorunun örneğinden).
// Kartın borcu açılırken bir kez bulunup kartın açılış izine yazılır: fatura sonradan büyüse, karttan önceki ödeme silinse, kartın Toplam'ı inse de kart o borcun kartıdır ("sonradan" hücreleri).
// Açılırken tek borcu bulunmayan kart ("borcu belli değil" hücreleri) içine aldığı borçlarla kalır: sonradan değişen bir faturanın tutarı karta eşit düşse de o faturanın kartı olmaz.
// DERS 59: eşitliği sonradan da arayan kod "borcu belli değil" hücrelerinde Ekim'i 100 / 700 / 700 verir, hiç aramayan kod "belirsiz karttan sonra" hücresinde 0. Kartı en eski borçtan dolduran kod ilk hücrede Ekim'i 0, iade hücrelerinde kartın tutarını 500 verir; kartın yalnız bölünmüş kısmına eşit faturayı seçen kod "bölünmüş kısmı" hücresinde Ekim'i 300 verir.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, SUBAT, dagit, elle, faturaya, g, iade, karttan, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const OKUMALAR = ["2026-10-26", "2026-11-25", OCAK, SUBAT, MAYIS];
const borc = (gun, tutar, vade) => elle(gun, (p, o) => p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) }));
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }))).id;
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const eski = parcaliFatura("01.09", 100, "02.10");
const yeni = parcaliFatura("10.09", 600, "01.11");
const IKI = [["01.11", 300], ["01.02", 300]];
const is = [eski, yeni, kart("11.09", 600, IKI)];
const buyut = (gun, sira, tutar) => elle(gun, async (p, o) => {
  const d = await p.ok("fatura", p.api.get(p.w(`invoices/${o.f[sira].id}`)));
  await p.ok("düzenle", p.api.post(p.w(`invoices/${o.f[sira].id}/edit`), { kind: d.kind, accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { rest: "open", dueDate: d.dueDate } }));
});
const borcYaz = (gun, tutar, vade) => elle(gun, async (p, o) => { o.b = (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId; });
const borcDuzelt = (gun, tutar, tarih, vade) => elle(gun, (p, o) => p.ok("düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.b}`), { kind: "debt", amount: String(tutar), date: g(tarih), dueDate: g(vade), note: "düzeltme", similarOk: true })));
const bagliOdeme = (gun, sira, tutar) => elle(gun, async (p, o) => { o.odeme = (await p.kayit(o.C, "in", tutar, g(gun), { invoiceId: (await p.secici(o.C)).find(f => f.no === o.f[sira].no).id })).entryId; });
const odemeSil = gun => elle(gun, (p, o) => p.ok("sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.odeme}?cashForce=1`))));
const toplam = (gun, tutar, taksit) => elle(gun, async (p, o) => {
  const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
  await p.ok("taksit", p.api.put(p.w(`plans/${o.k[0]}/items/${k.items[taksit.sira].id}`), { amount: String(taksit.tutar), dueDate: g(taksit.vade) }));
  await p.ok("toplam", p.api.put(p.w(`plans/${o.k[0]}`), { total: String(tutar) }));
});
const kartSilGeri = gun => elle(gun, async (p, o) => {
  await p.ok("sil", p.api.del(p.w(`plans/${o.k[0]}`)));
  const cop = p.w("x").replace("/api/workspace/x", "/api/admin/trash");
  await p.ok("geri yükle", p.api.post(cop.replace("/trash", "/trash/restore"), { id: (await p.ok("Silinenler", p.api.get(cop))).find(row => row.ref === o.k[0] || row.id.endsWith(`:${o.k[0]}`)).id, cashForce: true }));
});
const topluTaksit = (gun, adet, ilk, ay) => elle(gun, async (p, o) => {
  const r = await p.ok("toplu taksit", p.api.post(p.w("accounts/bulk-plan"), { ids: [o.C], amountMode: "balance", count: adet, firstDue: g(ilk), everyMonths: ay }));
  assert.equal(r.created, 1);
  o.k.push((await p.ok("kartlar", p.api.get(p.w(`accounts/${o.C}`)))).plans.find(row => row.coversBalance).id);
});

// Beklenen: [Gecikmiş Borç (26.10, 25.11, 20.01, 20.02, 12.05), bakiye, kart [Tutar, Alınan, Kalan]] — ELLE.
const H = {
  "yeni fatura taksitli, eskisi açık": { adim: is, bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "yeni iş Borç Yaz": { adim: [eski, borc("10.09", 600, "01.11"), kart("11.09", 600, IKI)], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "eski iş Borç Yaz, yenisi fatura": { adim: [borc("01.09", 100, "02.10"), yeni, kart("11.09", 600, IKI)], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "300'ü bölünmemiş": { adim: [eski, yeni, kart("11.09", 600, [["01.02", 300]])], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "yeni faturanın 400'ü önceden ödenmiş": { adim: [eski, parcaliFatura("10.09", 1000, "01.11"), faturaya("10.09", 1, 400), kart("11.09", 600, IKI)], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "eski malın iadesi": { adim: [...is, iade("20.09", 0, 100)], bekle: [[0, 300, 300, 600, 600], 600, [600, 0, 600]] },
  "yeni maldan 200 iade": { adim: [...is, iade("20.09", 1, 200)], bekle: [[100, 200, 200, 500, 500], 500, [400, 0, 400]] }, // iade ilk açık taksitten düşer (tek işte de)
  "cariden 100": { adim: [...is, tahsilat("20.09", 100)], bekle: [[0, 300, 300, 600, 600], 600, [600, 0, 600]] },
  "karttan 100": { adim: [...is, karttan("20.09", 0, 100)], bekle: [[100, 300, 300, 600, 600], 600, [600, 100, 500]] },
  "karttan önceki güne sonradan yazılan 50": { adim: [...is, elle("20.09", (p, o) => p.kayit(o.C, "in", 50, g("05.09")))], bekle: [[50, 350, 350, 650, 650], 650, [600, 0, 600]] },
  "yeni fatura iptal": { adim: [...is, elle("20.09", (p, o) => p.iptal(o.f[1].id))], bekle: [[100, 100, 100, 100, 100], 100, null] },
  "sonradan yeni fatura 700 olur": { adim: [...is, buyut("20.09", 1, 700)], bekle: [[100, 500, 500, 800, 800], 800, [600, 0, 600]] },
  "sonradan 700 olur, sonra yine 600": { adim: [...is, buyut("20.09", 1, 700), buyut("21.09", 1, 600)], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "sonradan: karttan 300 alındı, fatura 700 olur": { adim: [...is, karttan("15.09", 0, 300), buyut("20.09", 1, 700)], bekle: [[100, 200, 200, 500, 500], 500, [600, 300, 300]] },
  "sonradan: iki iş de Borç Yaz, yenisi 700 olur": { adim: [borc("01.09", 100, "02.10"), borcYaz("10.09", 600, "01.11"), kart("11.09", 600, IKI), borcDuzelt("20.09", 700, "10.09", "01.11")], bekle: [[100, 500, 500, 800, 800], 800, [600, 0, 600]] },
  "sonradan: karttan önceki 100'lük ödeme silinir": { adim: [eski, parcaliFatura("10.09", 700, "01.11"), bagliOdeme("10.09", 1, 100), kart("11.09", 600, IKI), odemeSil("20.09")], bekle: [[100, 500, 500, 800, 800], 800, [600, 0, 600]] },
  "sonradan: eskinin ödemesi silinir, yenisi 700 olur": { adim: [eski, yeni, bagliOdeme("10.09", 0, 100), kart("11.09", 600, IKI), odemeSil("20.09"), buyut("21.09", 1, 700)], bekle: [[100, 500, 500, 800, 800], 800, [600, 0, 600]] },
  "sonradan kartın Toplam'ı 500'e iner": { adim: [...is, toplam("20.09", 500, { sira: 1, tutar: 200, vade: "01.02" })], bekle: [[100, 500, 500, 700, 700], 700, [500, 0, 500]] },
  "sonradan: kart silinip geri yüklenir, fatura 700 olur": { adim: [...is, kartSilGeri("15.09"), buyut("20.09", 1, 700)], bekle: [[100, 500, 500, 800, 800], 800, [600, 0, 600]] },
  "sonradan: taksitsiz açılan kart dağıtılır, fatura 700 olur": { adim: [eski, yeni, kart("11.09", 600, []), dagit("12.09", 0, 2, "01.11"), buyut("20.09", 1, 700)], bekle: [[100, 500, 800, 800, 800], 800, [600, 0, 600]] },
  "sonradan: Toplu Taksit'in kartı, eskinin ödemesi silinir, yenisi 700 olur": { adim: [eski, yeni, bagliOdeme("10.09", 0, 100), topluTaksit("11.09", 2, "01.11", 3), odemeSil("20.09"), buyut("21.09", 1, 700)], bekle: [[100, 500, 500, 800, 800], 800, [600, 0, 600]] },
  "yeni yılda: devreden 700'lük faturaya alınan 100 silinir": { adim: [eski, parcaliFatura("10.09", 700, "01.03"), bagliOdeme("08.01", 1, 100), kart("10.01", 600, [["01.03", 300], ["01.04", 300]]), odemeSil("12.01")], bekle: [[100, 100, 100, 100, 800], 800, [600, 0, 600]] },
  "borcu belli değil: kart iki borcu birden almış, yenisi 700 olur": { adim: [eski, yeni, kart("11.09", 700, [["01.11", 350], ["01.02", 350]]), buyut("20.09", 1, 700)], bekle: [[0, 450, 450, 800, 800], 800, [700, 0, 700]] },
  "borcu belli değil: eşit iki fatura, eskisi 700 olur": { adim: [parcaliFatura("01.09", 600, "02.10"), yeni, kart("11.09", 600, IKI), buyut("20.09", 0, 700)], bekle: [[100, 1000, 1000, 1300, 1300], 1300, [600, 0, 600]] },
  "borcu belli değil: eşit iki fatura, eskinin ödemesi silinir": { adim: [parcaliFatura("01.09", 700, "02.10"), yeni, bagliOdeme("10.09", 0, 100), kart("11.09", 600, IKI), odemeSil("20.09")], bekle: [[100, 1000, 1000, 1300, 1300], 1300, [600, 0, 600]] },
  // İlk kart 100 + 500'ü içine alır (600'lük iki fatura var: belli değil); ikinci kart tutarı eşit kalan faturanındır, birincinin 100'ü açıkta kalır.
  "belirsiz karttan sonra tutarı eşit ikinci kart": { adim: [eski, parcaliFatura("05.09", 600, "10.10"), yeni, kart("11.09", 600, IKI), kart("12.09", 600, IKI)], bekle: [[100, 700, 700, 1300, 1300], 1300, [600, 0, 600]] },
  // S123 = C yerinde: kartın tutarı (1.000) hiçbir faturaya eşit değil, yalnız bölünmüş kısmı (600) eşit.
  "yalnız bölünmüş kısmı bir faturaya eşit": { adim: [parcaliFatura("01.09", 300, "02.10"), yeni, parcaliFatura("10.09", 400, "01.12"), kart("11.09", 1000, [["01.02", 600]])], bekle: [[0, 300, 700, 1300, 1300], 1300, [1000, 0, 1000]] },
};

describe("2.5.8 — taksit kartı, tutarı eşit olan faturanın kartıdır; eski fatura kendi vadesiyle durur (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, o] of Object.entries(O)) {
        const { totals: t } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
        out[ad] = [Number(t.total), Number(t.paid), Number(t.remaining)];
      }
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: OKUMALAR, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [gecikmis, bakiye, beklenenKart] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const okunan = OKUMALAR.map(gun => r[devirli][gun][ad]);
    const row = r[devirli].ek[ad];
    assert.deepEqual({ gecikmis: okunan.map(o => o.gecikmis / 100), bakiye: okunan.at(-1).bakiye / 100, kart: beklenenKart === null && row[2] === 0 ? null : row }, { gecikmis, bakiye, kart: beklenenKart });
  });
});
