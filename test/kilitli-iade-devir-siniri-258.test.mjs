// 2.5.8 ET-06 (S-258-13 = A): dönem kilitliyken alınmış iade, yıl devrinden sonra da taksit kartının tahsilat sınırından düşer (devirli = devredilmemiş — S-KD3-3 = a; S118 = B, KS41-2 = B).
// Eski davranış: iade belgesi devirde arşive gidince kart sınırı onu görmüyordu — form 900 önerir, 900 tahsilat sorulmadan geçer, müşteri 300 alacaklı görünürdü (doğrusu 409 "kalan 600").
// Satış 900 = 3 × 300 (01.09; vade 15.12 / 15.02 / 15.04), Eylül kilitli (05.10), iade kilitten SONRA. İkiz: aynı adımlar, 05.01'de devir yerine 31.12 kilidi. Beklenen sayılar ELLE.
// NASIL BOZULUR: ikinci devir · devirden sonra Ocak'ın kilitlenmesi (aylık kilidi olan ve olmayan dosya) · Devri Yenile (iadenin oturumda iptali) · parası geri verilen iade · kart ödenmişken iade · iki iade (biri arşivde) · tahsilatın iadeden önce / sonra olması · Mevcut Borç kartı ·
//   Cari Listesi'nin toplu okuması · Aylık kilit yokken alınan iade (kartı keser, tutulan pay yok) · eski sürümle devredilmiş dosya.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Sınırı görünen Kalan'dan alan: E, M (cariden ayrıca alınan para: Kalan 300, sınır 600); geri verilen parayı düşmeyen: G, G1; iadeyi kartın 31.12'deki açılışına göre
//   kesen: C1 (taksit iadesinden sonra 0 der); yalnız arşivdeki ya da yalnız canlı iadeyi okuyan: F, K4; yalnız tek kartı düzeltip listeyi unutan: 'liste' sütunu; kilitsiz iadeyi iki kez düşen: N; iadenin
//   kilitliyken yazılıp yazılmadığına bakmayan: S; kilidin sonradan kaldırıldığını görmeyen: R.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { matchMobileWrite } from "../server/lib/mobile-write.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { rastgele } from "./fixtures/devir-rastgele-iade-258.mjs";
import { DEVIR_GUNU, borcYaz, devret, elle, g, iade, karttan, kos, once, parcaliFatura, tahsilat, taksitIadesi } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";

const satis = (pesin = 0) => once(elle("01.09", async (p, o) => {
  const f = await p.fatura(o.C, g("01.09"), 90, { cash: pesin ? [{ amount: pesin, method: "cash" }] : [], rest: "installments", installments: { count: 3, firstDue: "2026-12-15", everyMonths: 2 } }, { fiyat: 10 });
  o.f.push(f);
  o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
}));
const acikSatis = once(parcaliFatura("01.09", 900));
const borcKarti = once(elle("02.09", async (p, o) => { o.k.push(await p.borcKarti(o.C, g("02.09"), 900, 3, "2026-12-15")); }));
const eskiIade = (gun, tutar) => once(iade(gun, 0, tutar));
/** Parasının bir kısmı kasadan geri verilen iade. */
const paraliIade = (gun, tutar, geri) => once(elle(gun, (p, o) => p.ok("paralı iade", p.api.post(p.w("invoices"), {
  kind: "sale_return", accountId: o.C, originalId: o.f[0].id, issueDate: g(gun), lines: [{ originLineId: o.f[0].line, name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }],
  payment: { cash: [{ amount: geri, method: "cash" }], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true,
}))));
const kilit = (gun, son) => once(elle(gun, p => p.kilit(son)));

/** Tahsilat penceresinin, cari kartının ve Cari Listesi'nin sınırı; WhatsApp'ın sıradaki taksiti. */
async function sinirlar(p, o) {
  const kart = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
  const cari = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  const satir = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts.find(row => row.id === o.C);
  const { recipients } = await p.ok("WhatsApp", p.api.post(p.w("whatsapp/targets"), { kind: "message", ids: [o.C], preset: "thisMonth" }));
  const ozet = cari.plans.find(plan => plan.id === o.k[0]);
  return { form: kart.collectLeft ?? kart.totals.ownRemaining, cari: ozet.collectLeft ?? ozet.totals.ownRemaining, liste: satir.planOwnRemaining, kalan: kart.totals.remaining, wa: recipients[0].next ? [recipients[0].next.dueDate, recipients[0].next.amount] : null };
}
async function karttanDene(p, o, tutar, gun) {
  const res = await p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: gun, similarOk: true, cashForce: true });
  return res.status === 200 ? "alındı" : `${res.status} ${res.code} ${res.data?.remaining ?? res.remaining ?? /kalan[^\d]*([\d.,]+)/i.exec(res.error)?.[1]}`;
}

// adim: devirden önceki (once) ve yeni yıldaki adımlar. sinir: form = cari kartı (= liste, ayrıysa ayrıca) · kalan: kartın görünen Kalan'ı · fazla: reddedilen tutar · bakiye: sınır kadar tahsilattan sonra.
const H = {
  A: { ad: "300 iade", adim: [satis(), eskiIade("05.11", 300)], sinir: 600, kalan: 600, fazla: 900, bakiye: 0 },
  B: { ad: "tamamı iade", adim: [satis(), eskiIade("05.11", 900)], sinir: 0, kalan: 0, fazla: 300, bakiye: 0 },
  C: { ad: "önce karttan 300, sonra 300 iade", adim: [satis(), once(karttan("10.12", 0, 300)), eskiIade("12.12", 300)], sinir: 300, kalan: 300, fazla: 600, bakiye: 0 },
  // 700 alındıktan sonraki 300 iadenin yalnız 200'ü karta sığar; yeni yılda 100 geri verilince kartta 100 yer açılır.
  C1: { ad: "karttan 700, 300 iade, yeni yılda 100 taksit iadesi", adim: [satis(), once(karttan("10.12", 0, 700)), eskiIade("12.12", 300), taksitIadesi("08.01", 0, 100)], sinir: 100, kalan: 0, fazla: 200, bakiye: -100 },
  D: { ad: "kart ödenmişken iade", adim: [satis(), once(karttan("10.12", 0, 900)), eskiIade("12.12", 300)], sinir: 0, kalan: 0, fazla: 100, bakiye: -300 },
  E: { ad: "cariden ayrıca 300 alınmış: sınır kartın kendi hesabından (600), görünen Kalan 300", adim: [satis(), once(tahsilat("10.12", 300)), eskiIade("12.12", 300)], sinir: 600, kalan: 300, fazla: 900, bakiye: -300 },
  F: { ad: "iki iade: 200 arşivde, 200 yeni yılda", adim: [satis(), eskiIade("05.11", 200), iade("07.01", 0, 200)], sinir: 500, kalan: 500, fazla: 600, bakiye: 0 },
  G: { ad: "parasının tamamı geri verilen iade karttan düşmez", adim: [satis(), paraliIade("05.11", 300, 300)], sinir: 900, kalan: 900, fazla: 1000, bakiye: 0 },
  G1: { ad: "parasının 100'ü geri verilen iade: kalan 200 düşer", adim: [satis(), paraliIade("05.11", 300, 100)], sinir: 700, kalan: 700, fazla: 900, bakiye: 0 },
  L: { ad: "300 peşin + 3 × 200, 300 iade", adim: [satis(300), eskiIade("05.11", 300)], sinir: 300, kalan: 300, fazla: 600, bakiye: 0 },
  M: { ad: "yanında 500 borç, cariden 400", adim: [satis(), eskiIade("05.11", 300), once(borcYaz("06.11", 500)), once(tahsilat("10.12", 400))], sinir: 600, kalan: 600, fazla: 900, bakiye: 100 },
  K: { ad: "Mevcut Borç kartı, 300 iade", adim: [acikSatis, borcKarti, eskiIade("05.11", 300)], sinir: 600, liste: 900, kalan: 600, fazla: 900, bakiye: 0 },
  K2: { ad: "Mevcut Borç kartı, tamamı iade", adim: [acikSatis, borcKarti, eskiIade("05.11", 900)], sinir: 0, liste: 900, kalan: 0, fazla: 300, bakiye: 0 },
  K3: { ad: "Mevcut Borç kartı, cariden 200, 300 iade", adim: [acikSatis, borcKarti, once(tahsilat("10.12", 200)), eskiIade("12.12", 300)], sinir: 400, liste: 900, kalan: 400, fazla: 600, bakiye: 0 },
  K4: { ad: "Mevcut Borç kartı, biri arşivde iki iade", adim: [acikSatis, borcKarti, eskiIade("05.11", 200), iade("07.01", 0, 200)], sinir: 500, liste: 900, kalan: 500, fazla: 600, bakiye: 0 },
};
// Kilitsiz dosya (aylık kilit hiç konmamış): iade kartı keser, tutulan pay yoktur.
const KILITSIZ = { N: { ad: "kilit yokken alınan iade kartı keser: sınır 600, ikinci kez düşülmez", adim: [satis(), eskiIade("05.11", 300)], sinir: 600, kalan: 600, fazla: 900, bakiye: 0 } };
// Kilidi iadeden SONRA konmuş dosya: iade yazılırken kilit yoktu, kartı kesti; sonradan konan kilit onu tutulan pay yapmaz.
const SONRADAN = { S: { ad: "kilit iadeden sonra konmuş: 600, ikinci kez düşülmez", adim: [satis(), eskiIade("05.11", 300), kilit("10.11", "2026-10-31")], sinir: 600, kalan: 600, fazla: 900, bakiye: 0 } };
// Kilidi iadeden sonra kaldırılmış dosya: kart o gün iade kadar küçüldü (KS35-1 = A).
const KALKMIS = { R: { ad: "kilitliyken alınan iade, kilit kaldırılmış: kart 600, ikinci kez düşülmez", adim: [kilit("05.10", "2026-09-30"), satis(), eskiIade("05.11", 300), kilit("10.11", "")], sinir: 600, kalan: 600, fazla: 900, bakiye: 0 } };
// Aylık kilit hiç konmamış dosyada yeni yılda alınan iade: Ocak kilitlenince ya da 2027 de devredilince kilit zincirinde devrin 31.12'si durur (denetim izinde yoktur; unutan kod 900 önerir ve alır).
const OCAK_IADESI = {
  A2: { ad: "yeni yılda 300 iade", adim: [satis(), iade("07.01", 0, 300)], sinir: 600, kalan: 600, fazla: 900, bakiye: 0 },
  B2: { ad: "yeni yılda malın tamamı iade", adim: [satis(), iade("07.01", 0, 900)], sinir: 0, kalan: 0, fazla: 900, bakiye: 0 },
  K5: { ad: "Mevcut Borç kartı, yeni yılda 300 iade", adim: [acikSatis, borcKarti, iade("07.01", 0, 300)], sinir: 600, liste: 900, kalan: 600, fazla: 900, bakiye: 0 },
};
const OKUMA = "2027-01-09";
const hucreleri = H0 => Object.fromEntries(Object.entries(H0).map(([no, h]) => [no, { adim: h.adim }]));

async function dizi(hucreler, devirli, { yenile = false, ikinciDevir = false, ocakKilidi = false } = {}) {
  const kaynak = hucreleri(hucreler);
  if (hucreler === H) kaynak.A = { adim: [kilit("05.10", "2026-09-30"), ...kaynak.A.adim] };
  const { ek } = await kos({
    devirli, hucreler: kaynak, okumalar: [], raporlu: false,
    sonra: async ({ p, O, side, company, s }) => {
      s.gun(OKUMA);
      let gun = OKUMA;
      if (yenile && devirli) {
        const son = await bitir(side.api, await yenileBaslat(side.api, company));
        assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 600)}`);
      }
      if (ocakKilidi) {
        s.gun("2027-02-05");
        gun = "2027-02-05";
        await p.kilit("2027-01-31");
      }
      if (ikinciDevir) {
        s.gun("2028-01-05");
        gun = "2028-01-05";
        if (devirli) await devret(side.api, company, "2027-12-31");
        else await p.kilit("2027-12-31");
      }
      const out = {};
      for (const [no, o] of Object.entries(O)) {
        const h = hucreler[no];
        out[no] = { ...(await sinirlar(p, o)), fazla: await karttanDene(p, o, h.fazla, gun), tam: h.sinir ? await karttanDene(p, o, h.sinir, gun) : "", bakiye: (await p.oku(o.C)).bakiye / 100 };
      }
      await p.mutabakat("tahsilatlardan sonra");
      return out;
    },
  });
  return ek;
}
/** Elle beklenen. WhatsApp'ın sıradaki taksiti ikizle karşılaştırılır (aşağıda). */
const beklenen = h => ({ form: h.sinir, cari: h.sinir, liste: h.liste ?? h.sinir, kalan: h.kalan, fazla: h.sinir ? `409 plan-overpay ${h.sinir}` : "409 plan-paid 0", tam: h.sinir ? "alındı" : "", bakiye: h.bakiye });
const waSiz = ({ wa: _, ...r }) => r;

describe("2.5.8 ET-06 — kilitliyken alınmış iade devirden sonra kart sınırından düşer", () => {
  for (const [ad, hucreler, secim] of [["yeni devir", H, {}], ["Devri Yenile'den sonra", H, { yenile: true }], ["ikinci devirden sonra", H, { ikinciDevir: true }], ["aylık kilit hiç konmamış dosya", KILITSIZ, {}], ["aylık kilit iadeden sonra konmuş dosya", SONRADAN, {}], ["aylık kilidi kaldırılmış dosya", KALKMIS, {}], ["devirden sonra Ocak kilitlenince", OCAK_IADESI, { ocakKilidi: true }], ["aylık kilitsiz dosyada ikinci devirden sonra", OCAK_IADESI, { ikinciDevir: true }]]) {
    describe(ad, () => {
      let ikiz;
      let devirli;
      before(async () => {
        ikiz = await dizi(hucreler, false, secim);
        devirli = await dizi(hucreler, true, secim);
      }, { timeout: 600_000 });
      for (const [no, h] of Object.entries(hucreler)) {
        it(`(${no}) ${h.ad}`, () => {
          assert.deepEqual(waSiz(ikiz[no]), beklenen(h), "ikiz ↔ elle");
          assert.deepEqual(waSiz(devirli[no]), beklenen(h), "devirli ↔ elle");
          assert.deepEqual(devirli[no].wa, ikiz[no].wa, "WhatsApp'ın sıradaki taksiti");
        });
      }
    });
  }
  it("telefondan taksit tahsilatı aynı sunucu ucuna gider (sınır aynı hesaptan)", () => {
    const { route } = matchMobileWrite("POST", "/api/mobil/plans/p1/tahsilat?company=x");
    assert.equal(route.target("p1"), "/api/workspace/plans/p1/entries");
  });
});

describe("2.5.8 ET-06 — Devri Yenile oturumunda iptal edilen iade sınırdan çıkar", () => {
  it("fatura kartı ve Mevcut Borç kartı: 600 → 900; 900 alınır, bakiye 0", { timeout: 300_000 }, async () => {
    const hucreler = { A: { adim: [kilit("05.10", "2026-09-30"), ...H.A.adim] }, K: { adim: H.K.adim } };
    await kos({
      devirli: true, hucreler, okumalar: [], raporlu: false,
      sonra: async ({ p, O, side, company, s }) => {
        s.gun(OKUMA);
        const job = await yenileBaslat(side.api, company);
        const eski = islemler(side.api, company, url => oturum(url, company, job));
        await eski.ok("kilidi kaldır", side.api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "", force: true }));
        for (const o of Object.values(O)) await eski.iptal(o.i[0]);
        const son = await bitir(side.api, job);
        assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 600));
        for (const [no, o] of Object.entries(O)) {
          const r = await sinirlar(p, o);
          assert.deepEqual([r.form, r.cari, r.kalan], [900, 900, 900], no);
          assert.equal(await karttanDene(p, o, 900, OKUMA), "alındı", no);
          assert.equal((await p.oku(o.C)).bakiye, 0, no);
        }
        await p.mutabakat("oturumdan sonra");
      },
    });
  });
});

describe("2.5.8 ET-05 / ET-06 / ET-02 — tohumlu rastgele ikiz", () => {
  // 4: aylık kilit 30.09'da (iade kartta tutulur); 7: aylık kilit yok (iade kartı keser). Okuma programın her adıma yanıtını da içerir.
  for (const tohum of [4, 7]) it(`tohum ${tohum}: 16 caride bakiye, kart, sınır, Faturalar'ın açığı ve her adımın yanıtı devirli = devredilmemiş`, { timeout: 400_000 }, async () => {
    const [ikiz, devirli] = [await rastgele({ tohum, adet: 16, devirli: false }), await rastgele({ tohum, adet: 16, devirli: true })];
    const yanitlar = Object.values(ikiz)[0];
    for (const parca of ["iptal", "düzelt", "karttan", "çek"]) assert.ok(Object.values(yanitlar).some(r => r.yanit.includes(`${parca} `) && r.yanit.includes("oldu")), `karışımda ${parca} var`);
    assert.deepEqual(devirli, ikiz);
  });
});

const SURUMLER = ["v2.5.5", "v2.5.6", "v2.5.7"];
for (const surum of SURUMLER) {
  describe(`2.5.8 ET-05 / ET-06 — ${surum} koduyla devredilmiş dosya güncellemeyle düzelir (Devri Yenile gerekmez)`, { skip: tagsAvailable([surum]) ? false : `${surum} etiketi yok` }, () => {
    const kok = mkdtempSync(path.join(tmpdir(), "et06-eski-"));
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    after(() => removeTestDir(kok));
    it("sınır 600; Ocak iadesinin iptali kartı 900'e döndürür; Devri Yenile aynı sayılar", { timeout: 600_000 }, async () => {
      const hucreler = { A: [kilit("05.10", "2026-09-30"), ...H.A.adim], E: H.E.adim, K: H.K.adim, O: [satis(), once(iade("04.01", 0, 300))] };
      const s = saat("2026-09-01");
      const O = {};
      const eski = await bootVersion(surum, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
      let company = "";
      try {
        const api = await eski.login();
        company = (await api.post("/api/companies", { name: "Eski Devir" })).data.company.id;
        const p = islemler(api, company);
        for (const no in hucreler) O[no] = { ad: `Cari ${no}`, k: [], f: [], C: await p.cari(`Cari ${no}`) };
        // O: Ocak'ın ilk günlerinde alınan iade — Eylül kilidi satışı kapsamasın diye kartı kilitsiz keser: kilit iadelerden sonra kaldırılır.
        const gunler = [...new Set(Object.values(hucreler).flatMap(list => list.map(([gun]) => gun)))].sort();
        for (const gun of gunler) {
          s.gun(gun);
          if (gun > "2026-12-31") await p.kilit("");
          for (const [no, list] of Object.entries(hucreler)) for (const [adimGunu, f] of list) if (adimGunu === gun) await f(p, O[no]);
        }
        s.gun("2027-01-04");
        await p.kilit("2026-09-30");
        s.gun(DEVIR_GUNU);
        await devret(api, company);
      } finally {
        await eski.close();
      }
      const yeni = saat(OKUMA);
      const side = await boot({ ...dizin, now: yeni.now });
      try {
        const p = islemler(side.api, company);
        const oku = async () => Object.fromEntries(await Promise.all(["A", "E", "K"].map(async no => [no, waSiz(await sinirlar(p, O[no]))])));
        const bekle = { A: { form: 600, cari: 600, liste: 600, kalan: 600 }, E: { form: 600, cari: 600, liste: 600, kalan: 300 }, K: { form: 600, cari: 600, liste: 900, kalan: 600 } };
        assert.deepEqual(await oku(), bekle, "güncellemeden hemen sonra");
        assert.equal((await p.oku(O.O.C)).kart, "60000/0/0/60000", "ön koşul: Ocak iadesi kartı eski sürümde kesti");
        await p.iptal(O.O.i[0]);
        assert.equal((await p.oku(O.O.C)).kart, "90000/0/0/90000", "iptal: kart 900");
        const son = await bitir(side.api, await yenileBaslat(side.api, company));
        assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 600));
        assert.deepEqual(await oku(), bekle, "Devri Yenile'den sonra");
        assert.equal((await p.oku(O.O.C)).kart, "90000/0/0/90000", "Devri Yenile'den sonra kart 900");
        for (const [no, fazla, sinir, bakiye] of [["A", 900, 600, 0], ["E", 900, 600, -30000], ["K", 900, 600, 0]]) {
          assert.equal(await karttanDene(p, O[no], fazla, OKUMA), `409 plan-overpay ${sinir}`, no);
          assert.equal(await karttanDene(p, O[no], sinir, OKUMA), "alındı", no);
          assert.equal((await p.oku(O[no].C)).bakiye, bakiye, no);
        }
        await p.mutabakat("sonunda");
      } finally {
        await side.server.app.close();
      }
    });
  });
}
