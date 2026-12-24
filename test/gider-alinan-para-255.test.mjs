// 2.5.5 S-255-37 = A (KULLANICI 24.12.2026) — Gider Ödemesi ve cariden ALINMIŞ para: alınan para açık borç sayılmaz. Kutusu işaretli ödemenin karşılığı öbür açık borcu (alış, Alacak Yaz, açılış)
// aşan kısmıdır, alınan para borcumuz olarak kalır; işaretsiz ödeme bugünkü gibi alınan paradan düşer. Sayılar elle.
//
// NASIL BOZULUR: para nakit değil çekle alınmış · Alacak Yaz alınan paradan önce / sonra · kutu sonradan (Düzelt) işaretlenir ya da kaldırılır · ödeme alınan parayı aşar · alınan para
//   verilmiş avansın iadesidir · tutar düzeltilir · dosya devredilmiştir.
// DERS 59 — ayırt ettiği yanlış kod: alınan parayı borç sayan (hücre 1: K 0, bakiye −30.000) · hiçbir borcu saymayan (2: K 12.000) · sonradan işarette yalnız bugünkü avansa bakan (3: K 0;
//   4: K 10.000) · sonradan işarette o günün borcunu atlayan (5: K 12.000) · avans iadesini yeniden gider yazan (7: K 9.000).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { ACC, bootGO, must } from "./gider-odemesi-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const esit = assert.deepEqual;

describe("2.5.5 Gider Ödemesi — cariden alınmış para açık borç sayılmaz (S-255-37 = A)", () => {
  let go;
  before(async () => (go = await bootGO()));
  after(() => go?.server.close());
  /** 01.10'da 50.000 alınmış cari ("Ortak"). */
  const ortak = async (ad, type = "other") => {
    const id = await go.cari(ad, type);
    await go.yaz(id, { kind: "in", amount: 50000, date: "2026-10-01" });
    return id;
  };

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
});
