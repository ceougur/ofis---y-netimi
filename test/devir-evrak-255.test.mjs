// 2.5.5 — devirde çek / senet: iki kök. Sayılar elle.
// (A) "Carilere dokunmadan" Excel'den yüklenmiş evrak (açılış portföyü) 31 Aralık'ta kapanmamışsa Yıl Sonu Devri son denetimde duruyordu: evrak hem açılış işaretinden hem devir olayından
//     sayılıyordu (Açılış Karşılığı: beklenen iki katı). 2.5.2'den beri.
// (B) Geçen yıl ciro edilmiş evrak devirden sonra karşılıksız dönünce program kaydı reddediyordu (101 Alınan Çekler farkı): ciro olayı arşivde kaldığı için ciro edilen carinin alacağı yazılmıyordu.
//
// NASIL BOZULUR: alınan / verilen · çek / senet · portföyde / ciroda / bankada · keşideci cariyle eşleşir / eşleşmez · yeni yılda tahsil / karşılıksız / geri al · taksite sayılmış ciro · carisiz ciro.
// DERS 59 — ayırt ettiği yanlış kod: açılış evrakını hiç saymayan (1: yeni yılda carisiz karşılıksız 519'u bozar) · yalnız alınan evrakı düzelten (1: verilen 2.000) · ciro edilen cariye her
//   karşılıksızda alacak yazan (4: portföydeki çekte tedarikçi değişmez) · geri alınca alacağı bırakan (3).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const esit = assert.deepEqual;
const K = "2026-12-31";
const EK = { similarOk: true, force: true, cashForce: true };
const ROLLER = { 0: "direction", 1: "instrument", 2: "serial", 3: "bank", 4: "drawer", 5: "amount", 6: "due", 7: "issue" };

/** İki şirketli dosya: devredilen (ikinci şirket) ve onun kilitli devirsiz ikizi (devirli dosyanın kuralı S24 = A: "kilitli devirsiz"). excel: açılış portföyü yüklenir. */
function ikiz({ excel }) {
  const I = {};
  async function kur(D, name) {
    D.gun("2026-11-02");
    D.tik();
    const company = name ? (await D.ok("şirket", D.api.post("/api/companies", { name, select: false }))).company.id : "";
    const p = company ? islemler(D.srv.app, D.api, { adres: url => at(url, company) }) : D;
    const adres = url => (company ? at(url, company) : url);
    const S = { ad: name ? "devirli" : "devirsiz", company, p, cek: {} };
    S.excel = await p.cari("Excel Müşterisi", "customer");
    S.m = await p.cari("Müşteri", "customer");
    S.t = await p.cari("Tedarikçi", "supplier");
    D.gun("2026-12-28");
    D.tik();
    const satir = (yon, tur, no, kesideci, tutar) => [yon, tur, no, "Akbank", kesideci, tutar, "10.01.2027", "05.11.2026"];
    const listeler = [["in", [satir("Alınan", "Çek", "X-1", "Excel Müşterisi", "3.000,00"), satir("Alınan", "Senet", "X-2", "Eşleşmeyen Kişi", "700,00"), satir("Alınan", "Çek", "X-3", "Eşleşmeyen Kişi", "450,00")]], ["out", [satir("Verilen", "Çek", "X-4", "Tedarikçi", "2.000,00")]]];
    for (const [direction, rows] of excel ? listeler : []) {
      await D.ok("Excel", D.api.post(adres("/api/workspace/cheques/import"), { matrix: [["Yön", "Tür", "Seri No", "Banka", "Keşideci", "Tutar", "Vade", "Tarih"], ...rows], headerAt: 0, roles: ROLLER, fileName: `${direction}.xlsx`, post: false, direction }));
    }
    await p.kayit(S.m, "debt", 5000, "2026-11-02");
    await p.kayit(S.t, "credit", 5000, "2026-11-02");
    S.act = (no, action, date, ek = {}) => D.api.post(adres(`/api/workspace/cheques/${S.cek[no]}/actions`), { action, date, ...EK, ...ek });
    S.geriAl = no => D.ok("geri al", D.api.post(adres(`/api/workspace/cheques/${S.cek[no]}/undo`), {}));
    for (const [no, body] of [["C-1", { accountId: S.m, amount: "1000" }], ["C-2", { accountId: S.m, amount: "600", instrument: "note" }], ["C-3", { amount: "250" }], ["C-4", { accountId: S.m, amount: "320" }]]) {
      S.cek[no] = (await D.ok(no, D.api.post(adres("/api/workspace/cheques"), { direction: "in", instrument: "cheque", issueDate: "2026-11-05", dueDate: "2027-01-10", bank: "Akbank", drawer: "K", serialNo: no, ...EK, ...body }))).id;
      if (no !== "C-4") await D.ok(`${no} ciro`, S.act(no, "endorse", "2026-11-20", { accountId: S.t }));
    }
    for (const row of (await D.ok("liste", D.api.get(adres("/api/workspace/cheques?status=all&limit=500")))).cheques) S.cek[row.serialNo] = row.id;
    S.bakiye = async (...ids) => { const out = []; for (const id of ids) out.push((await p.oku(`accounts/${id}`)).totals.balance); return out; };
    S.mizan = async (...kodlar) => { const m = await p.mizan("2027-01-31"); return kodlar.map(k => m[k] || 0); };
    S.yesil = async ad => esit((await p.oku("ledger/integrity")).failures || [], [], `${S.ad} · ${ad}: Mutabakat Testi`);
    return S;
  }
  I.ac = async () => {
    const D = (I.D = await dosyaAc("2026-11-02"));
    I.dosyalar = [await kur(D, "Devirli"), await kur(D, "")];
  };
  /** Yıl Sonu Devri ikinci şirkette uygulanır; ikizin dönemi 31 Aralık'ta kilitlenir. Dönüş: devir işi. */
  I.devret = async () => {
    const { D, dosyalar: [S] } = I;
    D.gun("2027-01-04");
    const preview = await previewOf(D.api, { company: S.company, cutoff: K });
    assert.equal(preview.state, "done", JSON.stringify(preview.error || {}).slice(0, 300));
    const started = await D.api.post("/api/admin/devir/uygula", { company: S.company, cutoff: K, option: "borc-alacak", previewId: preview.id });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
    const job = await waitJob(D.api, started.data.id);
    await D.ok("kilit", D.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    D.gun("2027-01-12");
    return job;
  };
  I.kapat = async () => { await I.D?.close(); if (I.D) removeTestDir(I.D.yer.root); };
  return I;
}

describe("2.5.5 devirde çek / senet — Excel'den yüklenmiş açılış portföyü", () => {
  const I = ikiz({ excel: true });
  before(() => I.ac());
  after(() => I.kapat());

  it("1 — açık evrak (alınan çek ve senet, verilen çek) varken devir tamamlanır; açılışı bir kez yazılır", async () => {
    const job = await I.devret();
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || job).slice(0, 500));
    for (const S of I.dosyalar) {
      // Portföy: çek 3.000 + 450 + 320 = 3.770, senet 700, verilen 2.000. Ciroda olanlar (1.000, 600, 250) portföyde değildir.
      esit(await S.mizan("101", "121", "103"), [3770, 700, -2000], S.ad);
      await S.yesil("devirden sonra");
    }
  });

  it("2 — yeni yılda karşılıksız (cariyle ve carisiz), tahsil ve ödeme: iki dosyada aynı", async () => {
    for (const S of I.dosyalar) {
      esit([(await S.act("X-1", "bounce", "2027-01-12")).status, (await S.act("X-2", "bounce", "2027-01-12")).status, (await S.act("X-3", "collect", "2027-01-12", { method: "cash" })).status, (await S.act("X-4", "pay", "2027-01-12", { method: "cash" })).status], [200, 200, 200, 200], S.ad);
      // X-1 (3.000) karşılıksız: müşterisi 3.000 borçlu; portföyde yalnız C-4 (320) kalır.
      esit([await S.bakiye(S.excel), await S.mizan("101", "121", "103")], [[3000], [320, 0, 0]], S.ad);
      await S.yesil("açılış evrakı kapandı");
    }
  });
});

describe("2.5.5 devirde çek / senet — geçen yıl ciro edilmiş evrak yeni yılda karşılıksız döner", () => {
  const I = ikiz({ excel: false });
  before(async () => {
    await I.ac();
    assert.equal((await I.devret()).state, "done");
  });
  after(() => I.kapat());

  it("3 — müşteri borçlanır, tedarikçinin alacağı geri gelir (çek, senet, carisiz çek); Geri Al ikisini de kaldırır", async () => {
    for (const S of I.dosyalar) {
      // Müşteri 5.000 − 1.000 − 600 − 320 = 3.080 borçlu; tedarikçi 5.000 − (1.000 + 600 + 250) = 3.150 alacaklı.
      esit(await S.bakiye(S.m, S.t), [3080, -3150], `${S.ad}: önce`);
      const r = await S.act("C-1", "bounce", "2027-01-12");
      esit([r.status, r.error || ""], [200, ""], S.ad);
      esit(await S.bakiye(S.m, S.t), [4080, -4150], `${S.ad}: çek`);
      esit([(await S.act("C-2", "bounce", "2027-01-12")).status, (await S.act("C-3", "bounce", "2027-01-12")).status], [200, 200], S.ad);
      esit(await S.bakiye(S.m, S.t), [4680, -5000], `${S.ad}: senet ve carisiz çek`);
      esit(await S.mizan("101", "121"), [320, 0], `${S.ad}: portföy değişmez`);
      await S.yesil("karşılıksız");
      await S.geriAl("C-1");
      esit(await S.bakiye(S.m, S.t), [3680, -4000], `${S.ad}: geri al`);
      await S.yesil("geri al");
    }
  });

  it("4 — portföydeki (ciro edilmemiş) çek karşılıksız dönünce tedarikçi değişmez", async () => {
    for (const S of I.dosyalar) {
      esit((await S.act("C-4", "bounce", "2027-01-12")).status, 200, S.ad);
      esit(await S.bakiye(S.m, S.t), [4000, -4000], S.ad);
      await S.yesil("portföydeki çek");
    }
  });
});
