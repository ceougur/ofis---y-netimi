// 2.5.5 para-1 düzeltme turu — iki bağımsız gözün bulduğu altı hata (docs/devir/2.5.5-DEVAM/ana-yanit/dk-para-devir.md, dk-para-sira.md). Ölçü S-KD3-3 = a (KULLANICI): devirli dosya, devredilmemiş
// ikiziyle aynıdır. Beklenen sayılar elle; aynı hücre devredilmemiş dosyada da okunur.
// DERS 59 — hangi yanlış kod hangi hücrede görünür: kilit anını Yenile'nin gününe yazan → G1 (0 · 300,300) · Yenile'yi açarken stok / kasa / banka soran → G2 (500) · iptalle büyüyen kartı 'iki yerde
//   değişti' sayan → G3 · iadenin kapattığı taksiti bugünkü vadelerle yeniden kuran → G4 (0,0,100) · 'hangi taksit' sorusunda geçmişi okumayan → G5, G7 (düğme ödenmiş taksitte) · net durumu olmayan
//   iadeyi silen → G6A · iadenin kaydını Yenile'de bugün duran satırlardan yeniden kuran → G11 (150,200,200), G12 · adı değişen kartı 'yeni yılda değişmiş' sayan → G13 (400) · kilit anını onarılan arşiv
//   kaydının anından okuyan → son test (0) · geçmişi yalnız taksitsiz tahsilatta okuyan → G8 (100 · 200,150) · netleşmeyi yalnız kendi kaleminde arayan → G6B (200) · taksitli faturanın iadesinden artan avansı iade satırı sayan → G9 (50), geçen yıl netleşen caride G10B · orada satışın iadesini silen → G10A · bozuk satırda bütün şirketi durduran → B3.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { alis, cek, devret, elle, elleKart, fatura, faturaya, g, iade, karsiliksiz, kart, kartiKapat, karttan, kos, once, ozet, parcaliFatura, tahsilat, taksite, taksitliFatura, taksitVadesi } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler } from "./fixtures/para-254-ortak.mjs";

const iadeIptali = gun => elle(gun, (p, o) => p.iptal(o.i[0].id ?? o.i[0]));
/** 100 peşin, kalanı 3 × 100 taksitli satış. */
const pesinliTaksitli = gun => [g(gun), async (p, o) => {
  const f = await p.fatura(o.C, g(gun), 40, { cash: [{ method: "cash", amount: 100 }], rest: "installments", installments: { count: 3, firstDue: "2027-01-10", everyMonths: 1 } }, { fiyat: 10 });
  o.f.push(f);
  o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
}];
const HUCRELER = {
  G1: { adim: [kart("01.12", 2, 300, "10.03"), fatura("05.12", 200, "20.03"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0)] },
  G1C: { adim: [fatura("01.12", 300, "15.01"), kart("02.12", 1, 300, "10.03"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0), tahsilat("20.01", 100)] },
  G3: { adim: [taksitliFatura("01.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01")] },
  G3B: { adim: [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01"), taksitVadesi("09.01", 0, 2, "25.02")] },
  G4: { adim: [taksitliFatura("01.11", 600, 3, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300), taksitVadesi("15.01", 0, 1, "20.04")] },
  // İki iade; ilki (G11) ya da aradaki tahsilat (G12) sonradan kalkar: ikinci iadenin kapattığı taksit yazıldığı günkü gibi kalır.
  G11: { adim: [taksitliFatura("10.11", 600, 3, "10.01"), iade("08.01", 0, 200), iade("09.01", 0, 50), iadeIptali("12.01")] },
  G12: { adim: [taksitliFatura("10.11", 600, 3, "10.01"), taksite("07.01", 0, 1, 200), iade("09.01", 0, 50), elle("12.01", async (p, o) => {
    const { entries } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("tahsilat sil", p.api.del(p.w(`plans/${o.k[0]}/entries/${entries.find(row => row.kind === "in" && row.amount === 200).id}?cashForce=1`)));
  })] },
  // G3'ün aynısı; kartın adı ve notu yeni yılda değişti.
  G13: { adim: [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01"), elle("09.01", async (p, o) => {
    const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("kartın adı", p.api.put(p.w(`plans/${o.k[0]}`), { name: "Ocak Adı", note: "ocak notu", groupId: k.groupId || "" }));
  })] },
  // G3'ün aynısı; yeni yılda yalnız Sıra No'su değişti (G14) ya da kart kapatıldı (G15).
  G14: { adim: [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01"), elle("09.01", async (p, o) => {
    const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("Sıra No", p.api.put(p.w(`plans/${o.k[0]}`), { name: k.name, refNo: "OCAK-14", note: k.note || "", groupId: k.groupId || "" }));
  })] },
  G15: { adim: [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01"), kartiKapat("09.01", 0)] },
  G5: { adim: [taksitliFatura("01.12", 600, 3, "10.01"), taksite("10.12", 0, 3, 200), iade("12.01", 0, 100)] },
  G6A: { adim: [parcaliFatura("10.11", 500, "10.12"), faturaya("20.11", 0, 500), iade("15.12", 0, 200)] },
  G6B: { adim: [parcaliFatura("12.11", 500, "31.12"), parcaliFatura("21.12", 300, "10.02"), iade("08.01", 0, 100), alis("10.01", 400, "20.01"), tahsilat("15.01", 100)] },
  G8: { adim: [fatura("24.11", 300, "20.12"), elleKart("02.12", 600, [["10.02", 200], ["10.03", 200]]), tahsilat("05.12", 200), karttan("23.12", 0, 200), taksite("12.02", 0, 2, 50)] },
  G7: { adim: [pesinliTaksitli("10.11"), taksite("10.12", 0, 3, 200), iade("22.01", 0, 50)] },
  G9A: { adim: [taksitliFatura("17.11", 600, 3, "10.01"), karttan("18.12", 0, 600), iade("20.12", 0, 50)] },
  G9B: { adim: [taksitliFatura("18.11", 600, 3, "10.01"), karttan("18.12", 0, 400), iade("21.12", 0, 300)] },
  // Geçen yıl satış ↔ alış netleşmesi olan caride (devirde yerinde kalır, S-K4B2-4) aynı iki iade: parası alınmış satışınki satırdır, taksitli faturanınki avanstır.
  G10A: { adim: [fatura("01.11", 300, "20.11"), alis("02.11", 300, "25.11"), parcaliFatura("10.11", 500, "10.12"), faturaya("20.11", 2, 500), iade("15.12", 2, 200)] },
  G10B: { adim: [fatura("01.11", 300, "20.11"), alis("02.11", 300, "25.11"), taksitliFatura("17.11", 600, 3, "10.01"), karttan("18.12", 0, 600), iade("20.12", 2, 50)] },
};
// İkinci devirden sonra (2028): biri taksitli, biri taksitsiz faturaya yeni yılda yazılan iade.
const IKINCI = {
  T: { adim: [taksitliFatura("17.11", 600, 3, "10.01"), karttan("18.12", 0, 600), iade("17.03", 0, 50)] },
  F: { adim: [parcaliFatura("17.11", 600, "10.01"), faturaya("18.12", 0, 600), iade("17.03", 0, 50)] },
};
const [SUBAT, MART] = ["2027-02-20", "2027-03-15"];
const toplam = kart => kart.toplam / 100;

// Açık Faturalar: iki yön birlikte [belge, taraf, kalan].
const acik = async (p, o) => {
  const rapor = await p.ok("Açık Faturalar", p.api.get(p.w(`report-center/acik-faturalar?account=${o.C}`)));
  const sutun = ad => rapor.headers.indexOf(ad);
  return rapor.rows.map(row => [row[sutun("Fatura No")], row[sutun("Taraf")], row[sutun("Kalan")]].join(" ")).sort();
};
const turler = async (p, o) => (await acik(p, o)).map(row => row.replace(/^\S+ /, "")).sort(); // belge numarasız

describe("2.5.5 para-1 — iki bağımsız gözün bulguları (devirli = devredilmemiş)", () => {
  const r = {};
  const pencere = async (p, o) => {
    const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    return { kalan: k.items.map(item => item.remaining).join(), kendi: k.items.map(item => item.ownRemaining).join(), oneri: `${k.ownNext?.dueDate} ${k.ownNext?.remaining}`, taksitler: k.items.map(item => item.id), ad: k.name, not: k.note || "", toplam: k.totals.total };
  };
  const taksiteYaz = async (p, o, no, tutar, gun) => {
    const { taksitler } = await pencere(p, o);
    const res = await p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: gun, itemId: taksitler[no - 1], similarOk: true, cashForce: true });
    return res.status === 200 ? "kabul" : `${res.status} ${res.data?.code || res.code || ""}`;
  };
  before(async () => {
    for (const devirli of [false, true]) {
      const ad = devirli ? "devirli" : "ikiz";
      const sonuc = await kos({
        devirli, hucreler: HUCRELER, raporlu: false, okumalar: ["2027-01-20", "2027-01-25", SUBAT, MART],
        devirdenSonra: null,
        sonra: async ({ p, O, side, company, s }) => {
          const ek = { G6A: await acik(p, O.G6A), G9: [await acik(p, O.G9A), await acik(p, O.G9B)], G10: [await turler(p, O.G10A), await turler(p, O.G10B)], G5: await pencere(p, O.G5), G7: await pencere(p, O.G7) };
          if (devirli) {
            // Düzeltmesiz Yenile: hiçbir sayı ikizden ayrılmaz.
            const yenile = async (isler = null) => {
              const job = await yenileBaslat(side.api, company);
              if (isler) {
                const o = islemler(side.api, company, url => oturum(url, company, job));
                await o.ok("oturumun kilidi", side.api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-10-31", force: true }));
                await isler(o);
              }
              const son = await bitir(side.api, job);
              const kalan = (son.uyarilar || []).filter(row => row.kod === "yenile:kart-yeni-yilda-kaldi");
              ek.uyarilar = kalan.map(row => row.neOldu);
              ek.kalanYol ||= kalan[0]?.neYapmali || "";
              if (son.state !== "done") await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
              return son.state === "done" ? "done" : (son.nedenler || []).filter(row => !row.ozet).map(row => row.kod).join();
            };
            ek.bos = await yenile();
            ek.yenilenen = {};
            ek.kalanKart = ek.uyarilar;
            ek.G13 = await pencere(p, O.G13);
            ek.G14 = await pencere(p, O.G14);
            ek.G15 = await pencere(p, O.G15);
            for (const no of ["G1", "G1C", "G4", "G11", "G12", "G13"]) ek.yenilenen[no] = await gorunenKart(p, O[no]);
            ek.G3once = [await pencere(p, O.G3), await acik(p, O.G3)];
            ek.G3Bonce = await pencere(p, O.G3B);
            ek.not = await yenile(async o => {
              const k = await o.ok("oku", o.api.get(o.w(`plans/${O.G3.k[0]}`)));
              await o.ok("kart düzelt", o.api.put(o.w(`plans/${O.G3.k[0]}`), { name: "Ayşe Kartı", note: "Aralık notu", groupId: k.groupId || "" }));
            });
            ek.G3sonra = await pencere(p, O.G3);
            ek.celisen = await yenile(o => o.ok("kart düzelt", o.api.put(o.w(`plans/${O.G3B.k[0]}`), { name: "İki Yerde" })));
            const eksik = await side.api.post(p.w("plans"), { name: "Eksik Kısım", registeredOn: MART, total: "200", accountId: O.G3B.C, mode: "auto", count: "1", firstDue: "2027-04-10", coversBalance: true });
            const yeniKart = (await side.api.get(p.w(`plans/${eksik.data?.id || eksik.data?.plan?.id}`))).data;
            ek.eksikKart = [eksik.status, yeniKart?.totals?.total, yeniKart?.totals?.remaining];
            ek.iptal = await yenile(o => o.iptal(O.G3.f[0].id));
            ek.G3iptal = (await p.ok("cari", p.api.get(p.w(`accounts/${O.G3.C}`)))).totals.balance;
            await p.mutabakat("yenilemelerden sonra");
          }
          s.gun("2027-06-23");
          ek.G5yaz = [await taksiteYaz(p, O.G5, 3, 10, "2027-06-23"), await taksiteYaz(p, O.G5, 1, 100, "2027-06-23")];
          ek.G7yaz = [await taksiteYaz(p, O.G7, 3, 10, "2027-06-23"), await taksiteYaz(p, O.G7, 2, 50, "2027-06-23")];
          await p.mutabakat(`${ad} sonunda`);
          return ek;
        },
      });
      r[ad] = sonuc;
    }
  }, { timeout: 900_000 });
  const gorunenKart = async (p, o) => {
    const cari = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
    return `${cari.totals.overdueDebt} · ${(await p.taksitler(o.k[0])).satirlar.map(row => Number(row.split("→")[1]) / 100).join()}`;
  };
  const ikisi = (ad, oku, beklenen) => {
    assert.deepEqual(oku(r.ikiz), beklenen, `${ad}: devredilmemiş dosya`);
    assert.deepEqual(oku(r.devirli), beklenen, `${ad}: devirli dosya`);
  };

  it("(G1) karşılıksız çıkan çek: kilitli dönemdeki kapanış durur; düzeltmesiz Devri Yenile sırayı değiştirmez", () => {
    ikisi("20.02", x => ozet(x[SUBAT].G1), "300 · 0,300");
    ikisi("15.03", x => ozet(x[MART].G1), "300 · 0,300");
    ikisi("faturası kapanmış", x => ozet(x[MART].G1C), "500 · 300");
    assert.equal(r.devirli.ek.bos, "done");
    assert.deepEqual([r.devirli.ek.yenilenen.G1, r.devirli.ek.yenilenen.G1C], ["300 · 0,300", "500 · 300"]);
  });
  it("(G3) yeni yılda iptal edilen iade: kart Yenile'de ikizdeki tutarına döner; oturumda kart düzeltmesi ve faturanın iptali durdurmaz", () => {
    assert.deepEqual([toplam(r.ikiz[SUBAT].G3.kartlar[0]), ozet(r.ikiz[SUBAT].G3)], [600, "600 · 300,300"]);
    const [kart, faturalar] = r.devirli.ek.G3once; // taksitli fatura Açık Faturalar'da yer almaz
    assert.deepEqual([kart.toplam, kart.kalan, faturalar], [600, "300,300", []], "düzeltmesiz Yenile'den sonra");
    assert.deepEqual([r.devirli.ek.not, r.devirli.ek.G3sonra.ad, r.devirli.ek.G3sonra.not, r.devirli.ek.G3sonra.kalan], ["done", "Ayşe Kartı", "Aralık notu", "300,300"]);
    assert.deepEqual([r.devirli.ek.iptal, r.devirli.ek.G3iptal], ["done", 0]);
  });
  it("(G3B) kart yeni yılda elle değişmişse yeni yıldaki hâli kalır; oturumda da değişirse 'iki yerde' ile durur", () => {
    assert.deepEqual([r.devirli.ek.G3Bonce.toplam, r.devirli.ek.G3Bonce.kalan], [400, "100,300"]);
    assert.equal(r.devirli.ek.celisen, "yenile:iki-yerde");
    assert.equal(r.devirli.ek.kalanKart.length, 1);
    // G14 (yalnız Sıra No) listede yok; kapatılan kart kendi nedeniyle söylenir.
    assert.match(r.devirli.ek.kalanKart[0], /^“[^”]+” \(Cari G3B\): taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı; “[^”]+” \(Cari G15\): kartı yeni yılda kapattığınız için Devri Yenile karta dokunmadı\.$/);
    // Cümlenin gösterdiği yol denenir: eksik 200 cari hesabında açık durur, Mevcut Borcu'ndan yeni karta alınır (karta taksit eklemek işe yaramıyordu: eklenen taksitin Kalan'ı 0 olurdu).
    assert.match(String(r.devirli.ek.kalanYol), /Kartın toplamı faturanın tutarından azsa fark cari hesabında açık borç olarak durur; onu da taksitlendirmek isterseniz cari kartında \+ Taksit Planı → Carinin Mevcut Borcu ile yeni kart açın/);
    assert.deepEqual(r.devirli.ek.eksikKart, [200, 200, 200], "[yanıt kodu, yeni kartın toplamı, kalanı]");
    assert.equal(r.devirli.ek.G14.toplam, 600, "Sıra No'su değişen kart tutarına döner");
    assert.equal(r.devirli.ek.G15.toplam, 400, "kapatılmış kart olduğu gibi kalır");
  });
  it("(G11, G12) ikinci iadenin kapattığı taksit yazıldığı günkü gibi kalır; düzeltmesiz Yenile onu bugün duran kayıtlardan yeniden kurmaz", () => {
    for (const no of ["G11", "G12"]) {
      ikisi(`${no} 20.02`, x => ozet(x[SUBAT][no]), "350 · 200,150,200");
      assert.equal(r.devirli.ek.yenilenen[no], "550 · 200,150,200", `${no}: Yenile'den sonra`);
    }
  });
  it("(G13) yeni yılda yalnız adı ve notu değişen kart Yenile'de tutarına döner, yeni adı kalır", () => {
    assert.equal(ozet(r.ikiz[SUBAT].G13), "600 · 300,300");
    assert.deepEqual([r.devirli.ek.G13.toplam, r.devirli.ek.G13.kalan, r.devirli.ek.G13.ad, r.devirli.ek.G13.not], [600, "300,300", "Ocak Adı", "ocak notu"]);
  });
  it("(G4) taksitin vadesi iadeden sonra değişmiş: iadenin kapattığı taksitler durur", () => {
    ikisi("15.03", x => ozet(x[MART].G4), "100 · 0,100,0");
    assert.equal(r.devirli.ek.yenilenen.G4, "100 · 0,100,0", "düzeltmesiz Yenile'den sonra");
  });
  it("(G5, G7) tahsilat düğmesi ve önerilen taksit açık taksittedir; ödenmiş taksite yazılmaz", () => {
    ikisi("G5 pencere", x => [x.ek.G5.kalan, x.ek.G5.kendi, x.ek.G5.oneri], ["100,200,0", "100,200,0", "2027-01-10 100"]);
    ikisi("G5 yazım", x => x.ek.G5yaz, ["409 installment-paid", "kabul"]);
    ikisi("G7 pencere", x => [x.ek.G7.kalan, x.ek.G7.kendi, x.ek.G7.oneri], ["0,50,0", "0,50,0", "2027-02-10 50"]);
    ikisi("G7 yazım", x => x.ek.G7yaz, ["409 installment-paid", "kabul"]);
  });
  it("(G8) taksit seçilerek yazılan ocak tahsilatı da geçen yılın kart parasını yeniden dağıtır", () => {
    // 20.01: 200'lük tahsilat bölünmemiş kalanı değil faturayı kapatır (kartın kendi parası önce kendi kalanına). 12.02'den sonra kartın parası kilit günündeki açığı kadar bağlanır: 10.02 taksiti kapanır, faturanın 300'ü açılır.
    ikisi("20.01", x => [ozet(x["2027-01-20"].G8), x["2027-01-20"].G8.acikFaturalar.map(row => row.kalan / 100)], ["100 · 200,200", [100]]);
    ikisi("20.02", x => [ozet(x[SUBAT].G8), x[SUBAT].G8.acikFaturalar.map(row => row.kalan / 100)], ["300 · 0,150", [300]]);
  });
  it("(G6A) parası alınmış satışın Aralık iadesi yeni yılda Açık Faturalar'da borcumuz olarak durur", () => {
    assert.equal(r.ikiz.ek.G6A.length, 1);
    assert.match(r.ikiz.ek.G6A[0], /Borç \(Satıştan İade\) 200,00/);
    assert.deepEqual(r.devirli.ek.G6A, r.ikiz.ek.G6A);
  });
  it("(G9) taksitli faturanın Aralık iadesinden artan (50 ve 100) avanstır: Açık Faturalar'da satır yok", () => {
    ikisi("Açık Faturalar", x => x.ek.G9, [[], []]);
    ikisi("bakiye", x => [x[MART].G9A.bakiye / 100, x[MART].G9B.bakiye / 100], [-50, -100]);
  });
  it("(G10) geçen yıl netleşen caride de parası alınmış satışın iadesi (200) satır, taksitli faturanın iadesinden artan (50) avanstır", () => {
    // İkizde iade önce öbür satışın kalanına gider (300 → 100 ve 250), iki yön ayrı durur; devirde satış ile alış geçen yıl birbirini kapatmıştır, yalnız net açık gelir. Bakiye aynı.
    assert.deepEqual(r.ikiz.ek.G10, [["Alacak (Satış) 100,00 TL", "Borç (Alış) 300,00 TL"], ["Alacak (Satış) 250,00 TL", "Borç (Alış) 300,00 TL"]]);
    assert.deepEqual(r.devirli.ek.G10, [["Borç (Satıştan İade) 200,00 TL"], []]);
    ikisi("bakiye", x => [x[MART].G10A.bakiye / 100, x[MART].G10B.bakiye / 100], [-200, -50]);
  });
  it("(G6B) yeni yılda alış ve tahsilat: iki satışın kalanı ayrı ayrı 300", () => {
    ikisi("20.01", x => x["2027-01-20"].G6B.acikFaturalar.map(row => row.kalan / 100), [300, 300]);
  });
});

describe("2.5.5 para-1 — taksitli faturanın iadesinden artan müşterinin avansıdır, Açık Faturalar'da iade satırı olmaz (G9)", () => {
  // İki tarih: iade devirden önce (G9A, G9B yukarıda okunur) ve ilk devirden sonra, ikinci devirde (IKINCI).
  const ikinci = {};
  before(async () => {
    for (const devirli of [false, true]) {
      ikinci[devirli ? "devirli" : "ikiz"] = (await kos({
        devirli, hucreler: IKINCI, raporlu: false, okumalar: ["2027-03-20"],
        sonra: async ({ p, O, side, company, s }) => {
          s.gun("2028-01-05");
          if (devirli) await devret(side.api, company, "2027-12-31");
          else await p.kilit("2027-12-31");
          s.gun("2028-01-20");
          const out = {};
          for (const no in O) out[no] = [await turler(p, O[no]), (await p.ok("cari", p.api.get(p.w(`accounts/${O[no].C}`)))).totals.balance];
          return out;
        },
      })).ek;
    }
  }, { timeout: 600_000 });
  it("ikinci devirden sonra taksitli faturanın iadesi satır değil, avans; taksitsiz faturanınki satırdır", () => {
    for (const ad of ["ikiz", "devirli"]) assert.deepEqual(ikinci[ad], { T: [[], -50], F: [["Borç (Satıştan İade) 50,00 TL"], -50] }, ad);
  });
});

describe("2.5.5 para-1 — Devri Yenile, yeni yılda yapılmış iptali kopyada yeniden sormaz (G2)", () => {
  // Stok: 10 alınıp satıldı, 5'i iade edildi, o 5'i başkasına satıldı; iptal ancak yeni alıştan sonra mümkündü. Kasa: iade parası çıkmış kasadan. Banka: 'Eksi Bakiyeye İzin Verme' hesabı.
  it("stok, kasa ve banka kopyada eksiye düşse de oturum açılır; düzeltmesiz Bitir tamamlanır", async () => {
    const satir = (u, qty, fiyat, ek = {}) => ({ name: "Ürün", itemId: u, qty, unitPrice: fiyat, discountRate: 0, vatRate: 0, ...ek });
    const bos = { cash: [], cheques: [], endorse: [] };
    const belge = async (p, o, kind, gun, qty, fiyat, ek = {}) => {
      const f = await p.ok(`${kind} ${gun}`, p.api.post(p.w("invoices"), { kind, accountId: ek.cari || o.C, issueDate: gun, ...(kind === "purchase" ? { number: `A${gun}${o.ad}` } : {}), ...(ek.asil ? { originalId: ek.asil.id } : {}), lines: [satir(o.u, qty, fiyat, ek.asil ? { originLineId: ek.asil.line } : {})], payment: { ...bos, rest: "open", ...(ek.payment || {}) }, force: true, cashForce: true, negativeOk: true }));
      return { id: f.id, line: (await p.ok("oku", p.api.get(p.w(`invoices/${f.id}`)))).lines[0].id };
    };
    const kur = (gun, f) => once(elle(gun, f));
    const sonuc = await kos({
      devirli: true, raporlu: false, okumalar: ["2027-01-20"],
      hucreler: {
        STOK: { adim: [kur("01.12", async (p, o) => {
          o.T = await p.cari("Tedarikçi", "supplier");
          o.u = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Ürün S", unit: "adet" }))).id;
          await belge(p, o, "purchase", "2026-12-01", 10, 50, { cari: o.T });
        }), kur("10.12", async (p, o) => { o.s = await belge(p, o, "sale", "2026-12-10", 10, 100); }), kur("03.01", async (p, o) => { o.r = await belge(p, o, "sale_return", "2027-01-03", 5, 100, { asil: o.s }); }),
        kur("04.01", async (p, o) => { o.B = await p.cari("Başka Müşteri"); await belge(p, o, "sale", "2027-01-04", 5, 100, { cari: o.B }); }), elle("08.01", async (p, o) => { await belge(p, o, "purchase", "2027-01-08", 20, 50, { cari: o.T }); await p.iptal(o.r.id); })] },
        KASA: { adim: [kur("01.12", async (p, o) => {
          o.T = await p.cari("Tedarikçi 2", "supplier");
          o.u = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Ürün K", unit: "adet" }))).id;
          o.s = await belge(p, o, "purchase", "2026-12-01", 10, 50, { cari: o.T });
        }), kur("03.01", async (p, o) => { o.r = await belge(p, o, "purchase_return", "2027-01-03", 4, 50, { cari: o.T, asil: o.s, payment: { cash: [{ method: "cash", amount: 200 }] } }); }), kur("04.01", (p, o) => p.kayit(o.T, "out", 200, "2027-01-04")),
        elle("08.01", async (p, o) => { await p.kayit(o.C, "in", 5000, "2027-01-08"); await p.iptal(o.r.id); })] },
        BANKA: { adim: [kur("01.12", async (p, o) => {
          o.T = await p.cari("Tedarikçi 3", "supplier");
          o.u = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Ürün B", unit: "adet" }))).id;
          await p.api.post(p.w("bank/setup/dismiss"), {});
          o.h = (await p.ok("banka hesabı", p.api.post(p.w("bank/accounts"), { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", negativePolicy: "block", opening: { date: "2026-01-01", amount: "0", confirmed: true } })));
          o.h = o.h.id ?? o.h.account?.id;
          o.s = await belge(p, o, "purchase", "2026-12-01", 10, 50, { cari: o.T });
        }), kur("03.01", async (p, o) => { o.r = await belge(p, o, "purchase_return", "2027-01-03", 4, 50, { cari: o.T, asil: o.s, payment: { cash: [{ method: "bank", amount: 200, bankAccountId: o.h }] } }); }),
        kur("04.01", (p, o) => p.kayit(o.T, "out", 200, "2027-01-04", { method: "bank", bankAccountId: o.h })),
        elle("08.01", async (p, o) => { await p.kayit(o.C, "in", 5000, "2027-01-08", { method: "bank", bankAccountId: o.h }); await p.iptal(o.r.id); })] },
      },
      sonra: async ({ p, O, side, company, s }) => {
        const oku = async () => ({
          bakiye: await Promise.all(Object.values(O).flatMap(o => [o.C, o.T]).map(async C => (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).totals.balance)),
          stok: await Promise.all(Object.values(O).map(async o => (await p.ok("ürün", p.api.get(p.w(`stock/${o.u}`)))).qty)),
        });
        const once = await oku();
        s.gun("2027-02-20");
        const job = await yenileBaslat(side.api, company);
        const son = await bitir(side.api, job);
        await p.mutabakat("Yenile'den sonra");
        return { durum: son.state, nedenler: JSON.stringify(son.nedenler || []).slice(0, 600), once, sonra: await oku() };
      },
    });
    assert.equal(sonuc.ek.durum, "done", sonuc.ek.nedenler);
    assert.deepEqual(sonuc.ek.sonra, sonuc.ek.once, "bakiyeler ve stok aynı");
    assert.deepEqual(sonuc.ek.once.stok, [15, 10, 10], "10 − 10 + 5 − 5 + 20 − 5 · 10 − 4 + 4");
  }, { timeout: 600_000 });
});

describe("2.5.5 para-1 — bir carinin geçmiş satırı bozuksa program yeniden açılınca yalnız o cari etkilenir", () => {
  it("şirket açılır; öbür carinin sayısı doğru; bozuk cari açık hata verir ve Mutabakat Testi adını yazar; Devri Yenile düzeltir; arşiv kaydı kaybolsa da kilit anı ilk devrinkidir", async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "devir-goz-"));
    const ayar = { dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") };
    for (const klasor of Object.values(ayar)) mkdirSync(klasor, { recursive: true });
    const hucreler = { BOZUK: HUCRELER.G1, SAGLAM: HUCRELER.G1C };
    let ids;
    let dosyaYolu;
    let sirket;
    const ilk = await kos({ devirli: true, hucreler, raporlu: false, okumalar: [SUBAT], bootAyar: ayar, sonra: async ({ O, dosya, company }) => { [ids, dosyaYolu, sirket] = [Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.C])), dosya, company]; } });
    const db = new DatabaseSync(dosyaYolu);
    db.prepare("UPDATE devir_history SET data = substr(data, 1, length(data) - 20) WHERE account_id = ?").run(ids.BOZUK);
    db.close();
    const side = await boot({ ...ayar, now: () => new Date("2027-02-20T09:00:00Z") });
    try {
      const p = islemler(side.api, sirket);
      const liste = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts;
      const satir = no => liste.find(row => row.id === ids[no]);
      assert.equal(Math.round(Number(satir("SAGLAM").overdueDebt ?? satir("SAGLAM").overdue) * 100), ilk[SUBAT].SAGLAM.gecikmis);
      assert.equal(Math.round(Number(satir("BOZUK").balance) * 100), ilk[SUBAT].BOZUK.bakiye);
      const cari = await p.api.get(p.w(`accounts/${ids.BOZUK}`));
      assert.deepEqual([cari.status, cari.data?.code ?? cari.code], [500, "devir-history-unreadable"]);
      await p.kayit(ids.SAGLAM, "in", 10, "2027-02-20");
      const denetim = await p.ok("Mutabakat Testi", p.api.get(p.w("ledger/integrity")));
      const uyari = denetim.checks.find(row => row.code === "devir:history");
      assert.deepEqual([uyari?.ok, uyari?.sample], [false, ["Cari BOZUK"]]);
      const son = await bitir(side.api, await yenileBaslat(side.api, sirket));
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || []).slice(0, 600));
      const sonra = await p.ok("cari", p.api.get(p.w(`accounts/${ids.BOZUK}`)));
      assert.equal(Math.round(sonra.totals.overdueDebt * 100), ilk[SUBAT].BOZUK.gecikmis);
      await p.mutabakat("yenilemeden sonra");
    } finally {
      await side.server.close();
    }
    // Kayıt defterindeki arşiv kaydı kaybolur, açılışta diskten tanınır (işareti Yenile'nin anını taşır): ikinci Yenile ilk devrin kilit anını korur.
    const defter = path.join(ayar.dataDir, "sirketler.json");
    const kayit = JSON.parse(readFileSync(defter, "utf8"));
    const sirketKaydi = kayit.companies.find(row => row.id === sirket);
    assert.equal(sirketKaydi.archives.length, 1);
    delete sirketKaydi.archives;
    writeFileSync(defter, JSON.stringify(kayit));
    const yeniden = await boot({ ...ayar, now: () => new Date("2027-02-21T09:00:00Z") });
    try {
      const p = islemler(yeniden.api, sirket);
      assert.equal(JSON.parse(readFileSync(defter, "utf8")).companies.find(row => row.id === sirket).archives[0].recovered, true, "ön koşul: kayıt diskten tanındı");
      const son = await bitir(yeniden.api, await yenileBaslat(yeniden.api, sirket));
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || []).slice(0, 600));
      const sonra = await p.ok("cari", p.api.get(p.w(`accounts/${ids.BOZUK}`)));
      assert.equal(Math.round(sonra.totals.overdueDebt * 100), ilk[SUBAT].BOZUK.gecikmis, "ikinci yenilemeden sonra");
    } finally {
      await yeniden.server.close();
    }
  }, { timeout: 600_000 });
});
