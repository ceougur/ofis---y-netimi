# S-255-37 = A, düzeltme turu 1'in testleri. Kullanım: python3 -I alinan-para-2t.py <ağaç>
import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:160])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("test/gider-alinan-para-255.test.mjs", [
    ("""//   verilmiş avansın iadesidir · tutar düzeltilir · dosya devredilmiştir.
""", """//   verilmiş avansın iadesidir · tutar düzeltilir · dosya devredilmiştir · İKİNCİ ay da ödeme yapılır · carinin bize de borcu vardır · tahsilat iade edilen satışındır · aynı gün iki ödeme.
"""),
    ("""//   4: K 10.000) · sonradan işarette o günün borcunu atlayan (5: K 12.000) · avans iadesini yeniden gider yazan (7: K 9.000).
""", """//   4: K 10.000) · sonradan işarette o günün borcunu atlayan (5: K 12.000) · avans iadesini yeniden gider yazan (7: K 9.000) · borca giden kısmı alınan paradan düşen (8: ikinci ay K 12.000,
//   fatura 8.000 açık) · karşı yönlü borcu mahsup edip ölçen (9: baştan 7.000, sonradan 2.000) · bağsız tahsilatlı satışın iadesini alınan para sayan (10: K 12.000) · alınan payı ödeme varken /
//   yokken farkından ölçen (11: K 2.000) · geçmişe işareti yazmayan (13: devirlide açık 8.100).
"""),
    ("""import { ACC, bootGO, must } from "./gider-odemesi-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
""", """import { elle, iade, kos, parcaliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { ACC, bootGO, must, red } from "./gider-odemesi-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
"""),
    ("""    esit((await go.duzelt(id, p, { expense: true, expenseCode: "rent" })).expenseWritten, { amount: 5000, open: 4000 });
    esit(await go.bakiye(id), 0);
    await go.mutabakat("A7");
  });
});
""", """    esit((await go.duzelt(id, p, { expense: true, expenseCode: "rent" })).expenseWritten, { amount: 5000, open: 4000 });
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
  it("9 — carinin bize de borcu var (satış 5.000, alış 8.000), 10.000 ödenir: alış kapanır, 2.000 gider, satış 5.000 açık kalır", async () => {
    await ikiYol("A9", async id => {
      const [satis, alis] = [await go.satis(id, 5000, "2026-10-01"), await go.alis(id, 8000, "2026-10-05")];
      return async () => esit([await go.faturaKalan(satis.id), await go.faturaKalan(alis.id)], [5000, 0]);
    }, 10000, { gider: 2000, bakiye: 5000 });
  });
  it("10 — satış 10.000 tahsil edilip iade alındı (tahsilat faturaya bağlı ya da bağsız): iade borcu önce kapanır, 12.000 ödemede gider 2.000", async () => {
    for (const bagli of [false, true]) {
      await ikiYol(`A10 ${bagli ? "bağlı" : "bağsız"}`, async id => {
        const f = await go.satis(id, 10000, "2026-10-01");
        await go.yaz(id, { kind: "in", amount: 10000, date: "2026-10-02", ...(bagli ? { invoiceId: f.id } : {}) });
        const kart = await must("fatura", go.api.get(`/api/workspace/invoices/${f.id}`));
        await must("iade", go.api.post("/api/workspace/invoices", { kind: "sale_return", accountId: id, originalId: f.id, issueDate: "2026-10-05", lines: [{ originLineId: (kart.invoice || kart).lines[0].id, qty: 1 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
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
});
"""),
    ("""    esit(await sonuc(devirsiz), beklenen, "devirsiz");
    esit(await sonuc(devirli), beklenen, "devirli");
  });
});""", """    esit(await sonuc(devirsiz), beklenen, "devirsiz");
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
});"""),
])
