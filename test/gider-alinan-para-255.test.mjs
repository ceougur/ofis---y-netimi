// 2.5.5 S-255-37 = A (KULLANICI 24.12.2026) — Gider Ödemesi ve cariden ALINMIŞ para: alınan para açık borç sayılmaz. Kutusu işaretli ödemenin karşılığı öbür açık borcu (alış, Alacak Yaz, açılış)
// aşan kısmıdır, alınan para borcumuz olarak kalır; işaretsiz ödeme bugünkü gibi alınan paradan düşer. Sayılar elle.
//
// NASIL BOZULUR: para nakit değil çekle alınmış · Alacak Yaz alınan paradan önce / sonra · kutu sonradan (Düzelt) işaretlenir ya da kaldırılır · ödeme alınan parayı aşar · alınan para
//   verilmiş avansın iadesidir · tutar düzeltilir · dosya devredilmiştir · İKİNCİ ay da ödeme yapılır · carinin bize de borcu vardır · tahsilat iade edilen satışındır · aynı gün iki ödeme.
// DERS 59 — ayırt ettiği yanlış kod: alınan parayı borç sayan (hücre 1: K 0, bakiye −30.000) · hiçbir borcu saymayan (2: K 12.000) · sonradan işarette yalnız bugünkü avansa bakan (3: K 0;
//   4: K 10.000) · sonradan işarette o günün borcunu atlayan (5: K 12.000) · avans iadesini yeniden gider yazan (7: K 9.000) · borca giden kısmı alınan paradan düşen (8: ikinci ay K 12.000,
//   fatura 8.000 açık) · karşı yönlü borçla kapanmış borcu yeniden açan (9: K 2.000; 14: K 0; 15: K 2.000) · sonradan işarette yeniden açan (9, 14, 15 "sonradan") · bağsız tahsilatlı satışın iadesini
//   alınan para sayan (10: K 12.000) · alınan payı ödeme varken / yokken farkından ölçen (11: K 2.000) · geçmişe işareti yazmayan (13: devirlide açık 8.100) · cümlede kayıttan önceki alınanı söyleyen (16: 10.000).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { alis, elle, faturaya, iade, kos, odeme, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";
import { ACC, bootGO, must, red } from "./gider-odemesi-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const esit = assert.deepEqual;

describe("2.5.5 Gider Ödemesi — cariden alınmış para açık borç sayılmaz (S-255-37 = A)", () => {
  let go;
  before(async () => (go = await bootGO()));
  after(() => go?.server.close());
  const fatura = body => must("fatura", go.api.post("/api/workspace/invoices", { payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...body }));
  /** adet × 1.000 TL satış; iadesi adetle alınır. */
  const adetliSatis = async (accountId, qty, issueDate) => {
    const { id } = await fatura({ kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty, unitPrice: 1000, discountRate: 0, vatRate: 0 }] });
    const kart = await must("fatura", go.api.get(`/api/workspace/invoices/${id}`));
    return { id, line: (kart.invoice || kart).lines[0].id };
  };
  const iadeAl = (accountId, f, qty, issueDate) => fatura({ kind: "sale_return", accountId, originalId: f.id, issueDate, lines: [{ originLineId: f.line, qty }] });
  /** 01.10'da 50.000 alınmış cari ("Ortak"). */
  const ortak = async (ad, type = "other") => {
    const id = await go.cari(ad, type);
    await go.yaz(id, { kind: "in", amount: 50000, date: "2026-10-01" });
    return id;
  };

  // Bağımsız ölçü (borç sırası okunmadan): açık borç + alınan para = carinin alacaklı bakiyesi; işaretli ödeme bakiyeyi yalnız açık borç kadar değiştirir. Her cari kendi haftasında (fatura
  // numarası tarih sırası ister), bu yüzden öbür hücrelerden önce.
  it("0 — rastgele kayıtlar (3 tohum; satış, alış, iade, Borç / Alacak Yaz, tahsilat, ödeme): açık borç + alınan para = alacaklı bakiye; baştan ve sonradan işaretlenen ödeme aynı gideri yazar", async () => {
    const turler = ["borc", "alacak", "satis", "satis", "alis", "in", "in", "out", "iade", "iade"];
    const gunNo = Date.parse("2026-01-10T00:00:00Z");
    let hafta = 0;
    for (const tohum of [1, 2, 3]) {
      let x = tohum * 7919;
      const sec = n => (x = (x * 1103515245 + 12345) % 2147483648) % n;
      for (let k = 0; k < 6; k += 1) {
        const adimlar = Array.from({ length: 3 + sec(4) }, () => [turler[sec(10)], 1 + sec(9)]);
        const tutar = 1000 * (1 + sec(20));
        const ad = `${tohum}-${k} ${adimlar.map(([tur, bin]) => `${tur} ${bin}.000`).join(", ")} | ödeme ${tutar}`;
        const okunan = [];
        for (const yol of ["baştan", "sonradan"]) {
          const gun = n => new Date(gunNo + (hafta * 7 + n) * 86_400_000).toISOString().slice(0, 10);
          const id = await go.cari(`A0 ${tohum} ${k} ${yol}`);
          const satislar = [];
          for (const [n, [tur, bin]] of adimlar.entries()) {
            if (tur === "in" || tur === "out") await go.yaz(id, { kind: tur, amount: bin * 1000, date: gun(n) });
            else if (tur === "satis") satislar.push({ kalan: bin, ...(await adetliSatis(id, bin, gun(n))) });
            else if (tur !== "iade") await go[tur](id, bin * 1000, gun(n));
            else {
              const f = satislar.find(row => row.kalan > 0);
              if (!f) continue;
              const adet = Math.min(bin, f.kalan);
              f.kalan -= adet;
              await iadeAl(id, f, adet, gun(n));
            }
          }
          const acikOku = () => must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=${gun(6)}`));
          const [once, acik] = [await go.bakiye(id), await acikOku()];
          esit(acik.open + acik.received, Math.max(0, -once), `${ad}: açık borç + alınan para`);
          const { entryId, expenseWritten } = yol === "baştan" ? await go.gider(id, tutar, gun(6)) : await go.odeme(id, tutar, gun(6));
          const yazilan = yol === "baştan" ? expenseWritten : (await go.duzelt(id, entryId, { expense: true, expenseCode: "rent" })).expenseWritten;
          esit([yazilan.amount, await go.bakiye(id)], [Math.max(0, tutar - acik.open), once + Math.min(tutar, acik.open)], `${ad}: ${yol}`);
          const sonra = await acikOku();
          okunan.push([yazilan, sonra.open, sonra.received]);
          hafta += 1;
        }
        esit(okunan[0], okunan[1], `${ad}: iki yol`);
      }
    }
    await go.mutabakat("A0");
  });
  it("1 — 50.000 alındı, 20.000 maaş işaretli ödendi: 20.000 gider, borcumuz 50.000 kalır", async () => {
    const [g770, kasa] = [await go.mizan("770"), await go.kasa()];
    const id = await ortak("A1 Ortak");
    esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 0, received: 50000 });
    const yanit = await go.gider(id, 20000, "2026-10-16", "salary");
    esit(yanit.expenseWritten, { amount: 20000, open: 0 });
    esit([await go.bakiye(id), (await go.mizan("770")) - g770, (await go.kasa()) - kasa, await go.vade(id)], [-50000, 20000, 30000, []]);
    // Tutar düzeltmesinde de alınan para sayılmaz (S-PG-8: bölünme korunur).
    esit((await go.duzelt(id, yanit.entryId, { amount: 25000 })).expenseWritten, { amount: 25000, open: 0 });
    esit(await go.bakiye(id), -50000);
    await go.mutabakat("A1");
  });

  it("2 — Alacak Yaz 3.000 alınan paradan önce de sonra da olsa önce o kapanır: 12.000 ödemede gider 9.000", async () => {
    for (const [ad, gun] of [["önce", "2026-09-15"], ["sonra", "2026-10-10"]]) {
      const id = await ortak(`A2 ${ad}`);
      await go.alacak(id, 3000, gun);
      esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 3000, received: 50000 });
      esit((await go.gider(id, 12000, "2026-10-16")).expenseWritten, { amount: 9000, open: 3000 }, ad);
      esit(await go.bakiye(id), -50000, ad);
    }
    await go.mutabakat("A2");
  });

  it("3 — işaretsiz ödeme alınan paradan düşer; Düzelt'te kutu işaretlenince baştan işaretlenmiş gibi, kaldırılınca eski hâli", async () => {
    const id = await ortak("A3 Sonradan");
    const { entryId: p } = await go.odeme(id, 20000, "2026-10-16");
    esit([await go.bakiye(id), go.karsilik(p).length], [-30000, 0]);
    esit((await go.duzelt(id, p, { expense: true, expenseCode: "salary" })).expenseWritten, { amount: 20000, open: 0 });
    esit([await go.bakiye(id), go.tutar(p)], [-50000, 20000]);
    await go.duzelt(id, p, { expense: false });
    esit([await go.bakiye(id), go.karsilik(p).length], [-30000, 0]);
    await go.mutabakat("A3");
  });

  it("4 — alınan parayı aşan işaretsiz ödeme (60.000) sonradan işaretlenir: tamamı gider, borcumuz yine 50.000", async () => {
    const id = await ortak("A4 Aşan");
    const { entryId: p } = await go.odeme(id, 60000, "2026-10-16");
    esit(await go.bakiye(id), 10000);
    esit((await go.duzelt(id, p, { expense: true, expenseCode: "rent" })).expenseWritten, { amount: 60000, open: 0 });
    esit([await go.bakiye(id), await go.vade(id)], [-50000, []]);
    await go.mutabakat("A4");
  });

  it("5 — Alacak Yaz 3.000 + alınan para, ödeme 12.000 sonradan işaretlenir: gider 9.000 (hücre 2 ile aynı)", async () => {
    for (const [ad, gun] of [["önce", "2026-09-15"], ["sonra", "2026-10-10"]]) {
      const id = await ortak(`A5 ${ad}`);
      await go.alacak(id, 3000, gun);
      const { entryId: p } = await go.odeme(id, 12000, "2026-10-16");
      esit(await go.bakiye(id), -41000, ad);
      esit((await go.duzelt(id, p, { expense: true, expenseCode: "rent" })).expenseWritten, { amount: 9000, open: 3000 }, ad);
      esit(await go.bakiye(id), -50000, ad);
    }
    await go.mutabakat("A5");
  });

  it("6 — para çekle alınmışsa da aynı; tedarikçide alış faturası önce kapanır", async () => {
    const id = await go.cari("A6 Çek Veren");
    await must("alınan çek", go.api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "S25537", bank: "Akbank", amount: "50000", issueDate: "2026-10-01", dueDate: "2026-12-30", accountId: id }));
    esit((await go.gider(id, 20000, "2026-10-16", "salary")).expenseWritten, { amount: 20000, open: 0 });
    esit(await go.bakiye(id), -50000);
    const ted = await go.cari("A6 Tedarikçi", "supplier");
    await go.alis(ted, 5000, "2026-10-01");
    await go.yaz(ted, { kind: "in", amount: 2000, date: "2026-10-05" });
    esit((await go.gider(ted, 8000, "2026-10-16", "freight")).expenseWritten, { amount: 3000, open: 5000 });
    esit(await go.bakiye(ted), -2000);
    await go.mutabakat("A6");
  });

  it("7 — alınan para verilmiş avansın iadesiyse (9.000 ödeme, 4.000 geri geldi) sonradan işaretlenince yalnız kalan 5.000 gider", async () => {
    const id = await go.cari("A7 Avans İadesi");
    const { entryId: p } = await go.odeme(id, 9000, "2026-10-16");
    await go.yaz(id, { kind: "in", amount: 4000, date: "2026-10-20" });
    esit(await go.bakiye(id), 5000);
    esit((await go.duzelt(id, p, { expense: true, expenseCode: "rent" })).expenseWritten, { amount: 5000, open: 4000 });
    esit(await go.bakiye(id), 0);
    await go.mutabakat("A7");
  });

  // Bağımsız göz (24.12.2026) B-1: işaretli ödemenin borca giden kısmı borcu KAPATIR; alınan para eksilmez, aynı borç sonraki ay yeniden sayılmaz.
  it("8 — 50.000 alındı, 8.000 alış, her ay 20.000 maaş: ilk ay 12.000, sonra 20.000 gider; fatura ilk ödemede kapanır, borcumuz hep 50.000", async () => {
    const g770 = await go.mizan("770");
    const id = await go.cari("A8 Ortak");
    await go.yaz(id, { kind: "in", amount: 50000, date: "2026-07-01" });
    const fatura = await go.alis(id, 8000, "2026-07-05");
    const okunan = [];
    for (const gun of ["2026-07-10", "2026-08-10", "2026-09-10", "2026-10-10"]) {
      const { open } = await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=${gun}`));
      const { expenseWritten } = await go.gider(id, 20000, gun, "salary");
      okunan.push([open, expenseWritten.amount, await go.bakiye(id), await go.faturaKalan(fatura.id)]);
    }
    esit(okunan, [[8000, 12000, -50000, 0], [0, 20000, -50000, 0], [0, 20000, -50000, 0], [0, 20000, -50000, 0]]);
    // 770: dört ayın 80.000'i (8.000'i alış faturasından).
    esit([(await go.mizan("770")) - g770, await go.vade(id), (await go.rapor("acik-faturalar")).rows.filter(row => row.join().includes("A8 Ortak"))], [80000, [], []]);
    await go.mutabakat("A8");
  });

  // Baştan işaretlenen = işaretsiz girilip hemen işaretlenen ödeme; Düzelt penceresinin cümlesi de yazılacak tutarın kendisi.
  const ikiYol = async (ad, kur, tutar, { gider, kalan = 0, bakiye }) => {
    for (const yol of ["baştan", "sonradan"]) {
      const id = await go.cari(`${ad} ${yol}`);
      const ek = await kur(id);
      if (yol === "baştan") esit((await go.gider(id, tutar, "2026-10-16", "salary")).expenseWritten, { amount: gider, open: tutar - gider }, `${ad} ${yol}`);
      else {
        const { entryId } = await go.odeme(id, tutar, "2026-10-16");
        esit(await must("ön okuma", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16&payment=${entryId}&amount=${tutar}`)), { date: "2026-10-16", expense: gider, received: kalan }, `${ad}: cümle`);
        esit((await go.duzelt(id, entryId, { expense: true, expenseCode: "salary" })).expenseWritten, { amount: gider, open: tutar - gider }, `${ad} ${yol}`);
      }
      esit(await go.bakiye(id), bakiye, `${ad} ${yol}: bakiye`);
      await ek?.(id);
    }
    await go.mutabakat(ad);
  };
  // S-PG-3 (G2, G4): açık borç = o gün AÇIK duran ödenecek kalemler. Bağımsız göz dk-gider-2 B-1: carinin bize olan borcuyla kapanmış borcumuz yeniden açılıp "açık borç" sayılıyordu.
  it("9 — carinin bize de borcu var (satış 5.000, alış 8.000), 10.000 ödenir: açık borcumuz aradaki 3.000'dir, 7.000 gider, bakiye 0", async () => {
    await ikiYol("A9", async id => {
      const [satis, alis] = [await go.satis(id, 5000, "2026-10-01"), await go.alis(id, 8000, "2026-10-05")];
      return async () => esit([await go.faturaKalan(satis.id), await go.faturaKalan(alis.id)], [5000, 5000], "iki fatura birbirini yalnız Mahsup Et ile kapatır (karar (5))");
    }, 10000, { gider: 7000, bakiye: 0 });
  });
  it("10 — satış 10.000 tahsil edilip iade alındı (tahsilat faturaya bağlı ya da bağsız): iade borcu önce kapanır, 12.000 ödemede gider 2.000", async () => {
    for (const bagli of [false, true]) {
      await ikiYol(`A10 ${bagli ? "bağlı" : "bağsız"}`, async id => {
        const f = await adetliSatis(id, 10, "2026-10-01");
        await go.yaz(id, { kind: "in", amount: 10000, date: "2026-10-02", ...(bagli ? { invoiceId: f.id } : {}) });
        await iadeAl(id, f, 10, "2026-10-05");
      }, 12000, { gider: 2000, bakiye: 0 });
    }
  });
  it("11 — aynı gün iki işaretsiz ödemenin (8.000 + 8.000; alınmış 10.000) ilki sonradan işaretlenir: 8.000 gider, borcumuz 2.000", async () => {
    const id = await go.cari("A11 Aynı Gün");
    await go.yaz(id, { kind: "in", amount: 10000, date: "2026-10-01" });
    const { entryId: ilk } = await go.odeme(id, 8000, "2026-10-16");
    await go.odeme(id, 8000, "2026-10-16");
    esit(await go.bakiye(id), 6000);
    esit((await go.duzelt(id, ilk, { expense: true, expenseCode: "rent" })).expenseWritten, { amount: 8000, open: 0 });
    esit([await go.bakiye(id), await go.vade(id)], [-2000, []]);
    await go.mutabakat("A11");
  });
  it("12 — Düzelt'in ön okuması: tutarın bir kısmı alınan paradan; başka carinin hareketi, tahsilat ve sıfır tutar reddedilir", async () => {
    await ikiYol("A12", async id => { await go.yaz(id, { kind: "in", amount: 50000, date: "2026-10-01" }); await go.alacak(id, 3000, "2026-10-10"); }, 12000, { gider: 9000, kalan: 50000, bakiye: -50000 });
    const id = await ortak("A12 Ret");
    const { entryId } = await go.odeme(id, 100, "2026-10-16");
    const tahsilat = go.store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'in'", id).id;
    const adres = (cari, payment, amount) => go.api.get(`${ACC}/${cari}/open-payable?date=2026-10-16&payment=${payment}&amount=${amount}`);
    red(await adres(await go.cari("A12 Başka"), entryId, 100), 404, undefined);
    red(await adres(id, tahsilat, 100), 404, undefined);
    red(await adres(id, entryId, 0), 400, undefined);
  });
  it("14 — birbirini kapatmış iki eski kayıt açık borç değildir (bakiye 0): 3.000 kira ödemesinin tamamı gider, bakiye 0, Vade Takip boş", async () => {
    for (const [ad, kur] of [
      ["Borç Yaz 5.000, Alacak Yaz 5.000", async id => { await go.borc(id, 5000, "2026-10-01"); await go.alacak(id, 5000, "2026-10-05"); }],
      ["satış 5.000, alış 5.000", async id => { await go.satis(id, 5000, "2026-10-01"); await go.alis(id, 5000, "2026-10-05"); }],
    ]) {
      await ikiYol(`A14 ${ad}`, async id => {
        await kur(id);
        esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 0, received: 0 }, ad);
        const once = await go.vade(id);
        return async () => esit(await go.vade(id), once, `${ad}: ödeme eski kaydı yeniden açmaz`);
      }, 3000, { gider: 3000, bakiye: 0 });
    }
  });
  it("14b — alınan para eski Borç Yaz'ı kapatmışsa Alacak Yaz yeniden açılır (S95 = A): açık borç 5.000, alınandan 45.000; 8.000 ödemede gider 3.000, borcumuz 45.000", async () => {
    await ikiYol("A14b", async id => {
      await go.borc(id, 5000, "2026-10-01");
      await go.alacak(id, 5000, "2026-10-03");
      await go.yaz(id, { kind: "in", amount: 50000, date: "2026-10-05" });
      esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 5000, received: 45000 });
    }, 8000, { gider: 3000, kalan: 45000, bakiye: -45000 });
  });
  it("15 — kısmen tahsil edilmiş satışın tamamı iade alındı (satış 10.000, tahsilat 6.000): borcumuz 6.000'dir, 12.000 ödemede gider 6.000, bakiye 0, iade edilen fatura kapalı", async () => {
    for (const bagli of [false, true]) {
      await ikiYol(`A15 ${bagli ? "bağlı" : "bağsız"}`, async id => {
        const f = await adetliSatis(id, 10, "2026-10-01");
        await go.yaz(id, { kind: "in", amount: 6000, date: "2026-10-02", ...(bagli ? { invoiceId: f.id } : {}) });
        await iadeAl(id, f, 10, "2026-10-05");
        return async () => esit(await go.faturaKalan(f.id), 0, "iade edilen fatura");
      }, 12000, { gider: 6000, bakiye: 0 });
    }
    // Satış, tahsilat ve iade aynı gün: para o satışındır.
    await ikiYol("A15 aynı gün", async id => {
      const f = await adetliSatis(id, 10, "2026-10-05");
      await go.yaz(id, { kind: "in", amount: 6000, date: "2026-10-05" });
      await iadeAl(id, f, 10, "2026-10-05");
    }, 12000, { gider: 6000, bakiye: 0 });
    // Tek tahsilat, iki satış, ikisinin de tamamı iade: borcumuz alınan 8.000'dir (iki kez sayılmaz).
    await ikiYol("A15 iki satış", async id => {
      const satislar = [await adetliSatis(id, 10, "2026-10-05"), await adetliSatis(id, 5, "2026-10-05")];
      await go.yaz(id, { kind: "in", amount: 8000, date: "2026-10-06" });
      for (const [n, f] of satislar.entries()) await iadeAl(id, f, n ? 5 : 10, "2026-10-07");
    }, 20000, { gider: 12000, bakiye: 0 });
  });
  it("16 — Düzelt'in cümlesi kayıttan SONRAKİ alınan parayı söyler: 10.000 alındı, 12.000 işaretsiz ödendi, sonra 3.000 alış → gider 10.000, alınandan 8.000 kalır", async () => {
    const id = await go.cari("A16 Cümle");
    await go.yaz(id, { kind: "in", amount: 10000, date: "2026-10-01" });
    const { entryId } = await go.odeme(id, 12000, "2026-10-16");
    await go.alis(id, 3000, "2026-10-20");
    const cumle = await must("ön okuma", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16&payment=${entryId}&amount=12000`));
    esit([cumle, (await go.duzelt(id, entryId, { expense: true, expenseCode: "rent" })).expenseWritten], [{ date: "2026-10-16", expense: 10000, received: 8000 }, { amount: 10000, open: 2000 }]);
    const sonra = await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-20`));
    // 2.5.8 (dokuzuncu bağımsız kontrol): yeni ödemenin formu sıradaki ölçüyü söyler: 3.000'lik malın 2.000'ini bu ödeme kapattı; açık 1.000, alınan 10.000'in tamamı borçtur.
    esit([sonra.open, sonra.received, await go.bakiye(id)], [1000, 10000, -11000]);
    await go.mutabakat("A16");
  });
  it("17 — tahsil edilmeden iade alınmış satıştan SONRA alınan para o satışın değildir: 50.000 alınan paradır, iki kez 20.000 ödeme 20.000'er gider, borcumuz 50.000", async () => {
    for (const [ad, adet, once] of [["tam iade", 10, []], ["kısmi iade", 4, [["2026-10-09", 6000]]]]) {
      await ikiYol(`A17 ${ad}`, async id => {
        const f = await adetliSatis(id, 10, "2026-10-07");
        await iadeAl(id, f, adet, "2026-10-08");
        for (const [date, amount] of [...once, ["2026-10-10", 50000]]) await go.yaz(id, { kind: "in", amount, date });
        esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 0, received: 50000 }, ad);
        return async () => {
          esit(await go.faturaKalan(f.id), 0, "iade edilen fatura");
          esit([(await go.gider(id, 20000, "2026-10-30")).expenseWritten, await go.bakiye(id)], [{ amount: 20000, open: 0 }, -50000], `${ad}: ikinci ödeme`);
        };
      }, 20000, { gider: 20000, kalan: 50000, bakiye: -50000 });
    }
  });
  it("19 — iadenin parası kısmen geri verilmişse kalan borç o kadardır: aradaki kutusuz ya da kutulu ödeme aynı parayı ikinci kez borç saydırmaz", async () => {
    // Satış 10.000, tahsilat 6.000, tam iade, 4.000 geri verildi → borcumuz 2.000.
    await ikiYol("A19 geri verilmiş", async id => {
      const f = await adetliSatis(id, 10, "2026-10-11");
      await go.yaz(id, { kind: "in", amount: 6000, date: "2026-10-12" });
      await iadeAl(id, f, 10, "2026-10-13");
      await go.odeme(id, 4000, "2026-10-14");
      esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 2000, received: 0 });
    }, 12000, { gider: 10000, bakiye: 0 });
    // Önce para (8.000), sonra satış ve tam iade; iki kutulu ödeme: ilki 8.000 borcu kapatır, ikincisinin tamamı giderdir.
    await ikiYol("A19 iki kutulu", async id => {
      await go.yaz(id, { kind: "in", amount: 8000, date: "2026-10-12" });
      const f = await adetliSatis(id, 10, "2026-10-13");
      await iadeAl(id, f, 10, "2026-10-14");
      return async () => esit([(await go.gider(id, 12000, "2026-10-30")).expenseWritten, await go.bakiye(id)], [{ amount: 12000, open: 0 }, 0], "ikinci ödeme");
    }, 12000, { gider: 4000, bakiye: 0 });
    // Tek tahsilat (8.000), iki satış, ikisine de tam iade; iki ay 20.000: ilkinde 8.000 borç kapanır, ikincisinin tamamı giderdir.
    await ikiYol("A19 iki iade, iki ay", async id => {
      const satislar = [await adetliSatis(id, 10, "2026-10-14"), await adetliSatis(id, 5, "2026-10-14")];
      await go.yaz(id, { kind: "in", amount: 8000, date: "2026-10-14" });
      for (const [n, f] of satislar.entries()) await iadeAl(id, f, n ? 5 : 10, "2026-10-14");
      return async () => esit([(await go.gider(id, 20000, "2026-10-30")).expenseWritten, await go.bakiye(id)], [{ amount: 20000, open: 0 }, 0], "ikinci ay");
    }, 20000, { gider: 12000, bakiye: 0 });
    // İadeden sonra alınan 50.000'in 5.000'i kutusuz geri verildi: kalan 45.000 yine alınan paradır.
    await ikiYol("A19 sonradan alınan", async id => {
      await iadeAl(id, await adetliSatis(id, 10, "2026-10-14"), 10, "2026-10-14");
      await go.yaz(id, { kind: "in", amount: 50000, date: "2026-10-15" });
      await go.odeme(id, 5000, "2026-10-15");
    }, 20000, { gider: 20000, kalan: 45000, bakiye: -45000 });
  });
});

describe("2.5.5 Gider Ödemesi — alınan para devredilmiş dosyada (S-KD3-3 = a: devirli = devirsiz)", () => {
  let D;
  before(async () => (D = await dosyaAc("2026-11-10")));
  after(async () => { await D?.close(); if (D) removeTestDir(D.yer.root); });

  it("50.000 2026'da alındı; Ocak'ta 20.000 maaş: iki dosyada da 20.000 gider, borç 50.000; işaretsiz ödeme alınan paradan düşer", async () => {
    // En çok iki şirket kurulur: devredilen ikinci şirket, devredilmeyen dosyanın kendi şirketi.
    const kur = async name => {
      D.gun("2026-11-10");
      D.tik();
      const company = name ? (await D.ok("şirket", D.api.post("/api/companies", { name, select: false }))).company.id : "";
      const p = company ? islemler(D.srv.app, D.api, { adres: url => at(url, company) }) : D;
      const [isaretli, isaretsiz] = [await p.cari("Ortak İşaretli", "other"), await p.cari("Ortak İşaretsiz", "other")];
      for (const C of [isaretli, isaretsiz]) await p.kayit(C, "in", 50000, "2026-11-10");
      return { company, p, isaretli, isaretsiz };
    };
    const [devirli, devirsiz] = [await kur("Devirli"), await kur("")];
    D.gun("2027-01-04");
    const preview = await previewOf(D.api, { company: devirli.company, cutoff: "2026-12-31" });
    assert.equal(preview.state, "done", JSON.stringify(preview.error || {}).slice(0, 300));
    const started = await D.api.post("/api/admin/devir/uygula", { company: devirli.company, cutoff: "2026-12-31", option: "borc-alacak", previewId: preview.id });
    assert.equal(started.status, 200, JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 400));
    const job = await waitJob(D.api, started.data.id);
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || job).slice(0, 400));
    D.gun("2027-01-20");
    const sonuc = async ({ p, isaretli, isaretsiz }) => {
      const y1 = await p.kayit(isaretli, "out", 20000, "2027-01-20", { expense: true, expenseCode: "salary" });
      const y2 = await p.kayit(isaretsiz, "out", 20000, "2027-01-20");
      const once = (await p.oku(`accounts/${isaretsiz}`)).totals.balance;
      const y3 = await p.yaz("düzelt", `accounts/${isaretsiz}/entries/${y2.entryId}`, { cashForce: true, expense: true, expenseCode: "salary" }, "put");
      return [y1.expenseWritten, (await p.oku(`accounts/${isaretli}`)).totals.balance, once, y3.expenseWritten, (await p.oku(`accounts/${isaretsiz}`)).totals.balance];
    };
    const beklenen = [{ amount: 20000, open: 0 }, -50000, -30000, { amount: 20000, open: 0 }, -50000];
    esit(await sonuc(devirsiz), beklenen, "devirsiz");
    esit(await sonuc(devirli), beklenen, "devirli");
  });

  it("13 — geçen yıl işaretli ödemeyle kapanmış borç, Ocak'ta geçen yılın faturasına iade gelince de kapalı kalır: açık borç yalnız iadenin 100'ü, gider 19.900", async () => {
    // 50.000 alındı, Alacak Yaz 8.000, satış 100; 20.000 işaretli ödeme (8.000 borç + 12.000 gider). İade carinin eski yıl geçmişini okutur (lib/devir/history.mjs).
    const adim = [
      elle("10.11", async (p, o) => { o.C = await p.cari(o.ad, "other"); await p.kayit(o.C, "in", 50000, "2026-11-10"); }),
      elle("12.11", (p, o) => p.kayit(o.C, "credit", 8000, "2026-11-12")),
      parcaliFatura("13.11", 100),
      elle("20.11", (p, o) => p.kayit(o.C, "out", 20000, "2026-11-20", { expense: true, expenseCode: "salary" })),
      iade("06.01", 0, 100),
    ];
    const sonra = async ({ p, O: { A13: { C } } }) => {
      const oku = async () => p.ok("open-payable", p.api.get(p.w(`accounts/${C}/open-payable?date=2027-01-20`)));
      const ilk = await oku();
      const { expenseWritten } = await p.kayit(C, "out", 20000, "2027-01-20", { expense: true, expenseCode: "salary" });
      return [[ilk.open, ilk.received], expenseWritten, (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).totals.balance, (await oku()).received];
    };
    const beklenen = [[100, 49900], { amount: 19900, open: 100 }, -49900, 49900];
    for (const devirli of [false, true]) esit((await kos({ devirli, hucreler: { A13: { adim } }, okumalar: ["2027-01-20"], raporlu: false, sonra })).ek, beklenen, devirli ? "devirli" : "devirsiz");
  });

  it("18 — geçen yıldan kalan iade borcu Ocak'ta da açık borçtur: baştan ve sonradan işaretli ödeme, iki dosyada aynı gider ve aynı bakiye", async () => {
    // hücre: adımlar · Ocak ödemesi · [açık borç, alınan para] · gider · bakiye
    const cari = gun => elle(gun, async (p, o) => { o.C = await p.cari(o.ad, "other"); });
    const hucre = {
      TAM: [[cari("01.11"), parcaliFatura("02.11", 10000), tahsilat("03.11", 10000), iade("05.11", 0, 10000)], 12000, [10000, 0], 2000, 0],
      KISMI_TAHSIL: [[cari("01.11"), parcaliFatura("02.11", 10000), tahsilat("03.11", 6000), iade("05.11", 0, 10000)], 12000, [6000, 0], 6000, 0],
      KISMI_IADE: [[cari("01.11"), parcaliFatura("02.11", 10000), tahsilat("03.11", 10000), iade("05.11", 0, 4000)], 12000, [4000, 0], 8000, 0],
      BAGLI: [[cari("01.11"), parcaliFatura("02.11", 10000), faturaya("03.11", 0, 6000), iade("05.11", 0, 10000)], 12000, [6000, 0], 6000, 0],
      SONRA_ALINAN: [[cari("01.11"), parcaliFatura("02.11", 10000), iade("05.11", 0, 10000), tahsilat("10.11", 50000)], 20000, [0, 50000], 20000, -50000],
      YALNIZ_ALINAN: [[cari("01.11"), tahsilat("10.11", 50000)], 20000, [0, 50000], 20000, -50000],
      // Geçen yıl 9.000 alındı, 2.000 alış; Ocak'ta 1.000 kutusuz geri verildi: borç 2.000 + alınan 8.000 (sonradan işaretleme de geçen yılı okur).
      ARADA_KUTUSUZ: [[cari("01.11"), tahsilat("02.11", 9000), alis("05.11", 2000), odeme("10.01", 1000)], 7000, [2000, 8000], 5000, -8000],
    };
    const yollar = Object.keys(hucre).flatMap(ad => [[ad, "bastan"], [ad, "sonradan"]]);
    const hucreler = Object.fromEntries(yollar.map(([ad, yol]) => [`${ad} ${yol}`, { adim: hucre[ad][0] }]));
    const isaret = { expense: true, expenseCode: "salary" };
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, yol] of yollar) {
        const { C } = O[`${ad} ${yol}`];
        const olcu = await p.ok("open-payable", p.api.get(p.w(`accounts/${C}/open-payable?date=2027-01-20`)));
        const y = await p.kayit(C, "out", hucre[ad][1], "2027-01-20", yol === "bastan" ? isaret : {});
        const { amount } = (yol === "bastan" ? y : await p.ok("düzelt", p.api.put(p.w(`accounts/${C}/entries/${y.entryId}`), { cashForce: true, ...isaret }))).expenseWritten;
        out[`${ad} ${yol}`] = [[olcu.open, olcu.received], amount, (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).totals.balance];
      }
      return out;
    };
    const beklenen = Object.fromEntries(yollar.map(([ad, yol]) => [`${ad} ${yol}`, hucre[ad].slice(2)]));
    for (const devirli of [false, true]) esit((await kos({ devirli, hucreler, okumalar: ["2027-01-20"], raporlu: false, sonra })).ek, beklenen, devirli ? "devirli" : "devirsiz");
  });
});
