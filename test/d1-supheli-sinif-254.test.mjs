// 2.5.4 D1 — SINIF LİSTESİ (ders 53 (b)): şüpheli alacağı devirde faturanın kaleminde taşıyan yeni çekirdek (server/lib/devir/doubtful-piece.mjs) yayımlanmış 2.5.3'ün gerçek koduyla sınıf sınıf karşılaştırılır.
// Sınıf = borç türü (geçmiş / ileri vadeli fatura, Borç Yaz, taksit kartı, ikili karışımlar) × 31.12'deki şüpheli pay (yok / eksik / tam) × Ocak'ta devirden önceki para (yok / bağsız / faturaya bağlı: açığa sığan, açığı aşan).
// Üç koşu aynı adımlarla: devredilmeyen ve kilitlenmeyen ikiz (KÂHİN), yeni kodun devri, 2.5.3'ün devri. İki okuma: devirden hemen sonra ve her cariye 120'lik bağsız tahsilattan sonra.
// 2.5.3 sekiz sınıfı hiç devredemiyor ("Devir Denetimi Tutmadı": bir kısmı şüpheli faturaya Ocak'ta bağlanmış tahsilat 128'den düşmüyor) → onlar ayrı koşuda; yeni kod hepsini devreder.
//   GERİLEME = 2.5.3'te ikizle aynı olup yeni kodda farklı olan alan: hiç olmaz. Yeni kodun ikizden HER farkı BILINEN'de karar numarasıyla açıklanır; açıklaması olmayan fark testi düşürür.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Şüpheli faturayı yine gizleyen (2.5.3): 'tam' sınıflarının Açık Faturalar'ı; bağı hep bırakan: 'tam / aşan' sınıflarında devir durur; payı hareket günüyle dizen: FB'nin ikinci okuması.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { DEVIR, OKUMA, borc, cariler, devret, fatura, kart, okunan, siraliAdimlar, supheli, tahsilat, yuru } from "./fixtures/supheli-devir-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ESKI = "v2.5.3";
// Borç türleri: adımlar + 31.12 bakiyesi (Aralık'taki 200'lük bağsız tahsilattan sonra). X her zaman 600; 200'lük tahsilat en eski vadeye, X'e gider → X'in 31.12 açığı 400.
const X = fatura("X", 600, "2026-08-10", "2026-10-10");
const TURLER = {
  F: { ad: "geçmiş vadeli fatura", borclar: [X], bakiye: 400, faturali: true },
  V: { ad: "ileri vadeli fatura", borclar: [fatura("X", 600, "2026-08-10", "2027-02-15")], bakiye: 400, faturali: true },
  B: { ad: "Borç Yaz", borclar: [borc(600, "2026-08-10", "2026-10-10")], bakiye: 400 },
  K: { ad: "taksit kartı", borclar: [kart(600, "2026-08-10", "2026-10-10")], bakiye: 400 },
  FB: { ad: "fatura + ileri vadeli Borç Yaz", borclar: [X, borc(300, "2026-06-08", "2027-02-01")], bakiye: 700, faturali: true, ikili: true },
  FV: { ad: "iki fatura", borclar: [X, fatura("Y", 300, "2026-08-26", "2027-03-01")], bakiye: 700, faturali: true, ikili: true },
  FK: { ad: "fatura + taksit kartı", borclar: [X, kart(300, "2026-08-26", "2027-02-01")], bakiye: 700, faturali: true, ikili: true },
};
const SUPHELI = { yok: () => 0, eksik: () => 100, tam: tur => tur.bakiye };
const OCAK = {
  yok: { olur: () => true, adim: [] },
  bagsiz: { olur: () => true, adim: [tahsilat(150, "2027-01-03")] },
  sigan: { olur: tur => tur.faturali, adim: [tahsilat(300, "2027-01-03", "X")] },
  asan: { olur: tur => tur.ikili, adim: [tahsilat(500, "2027-01-03", "X")] },
};
const HUCRELER = {};
for (const [t, tur] of Object.entries(TURLER)) for (const [s, pay] of Object.entries(SUPHELI)) for (const [o, ocak] of Object.entries(OCAK)) {
  if (ocak.olur(tur)) HUCRELER[`${t}-${s}-${o}`] = [...tur.borclar, tahsilat(200, "2026-12-02"), ...(pay(tur) ? [supheli(pay(tur))] : []), ...ocak.adim, tahsilat(120, "2027-01-12")];
}
/** 2.5.3'ün devredemediği sınıflar: faturanın bir kısmı şüpheli + Ocak'ta o faturaya bağlı tahsilat. */
const eskideDurur = no => /-eksik-(sigan|asan)$/.test(no);
const sec = f => Object.fromEntries(Object.entries(HUCRELER).filter(([no]) => f(no)));
/** Yeni kodun ikizden bilinen farkları: "hücre alan" → karar numarası + tek cümle neden. */
const BILINEN = {};
const ILK_OKUMA = "2027-01-06";

/** Bir programda verilen hücreler: { hata, oku: { gün: { hücre: sayılar } } }. program: { api, kapat }. */
async function kos(program, s, devirli, hucreler = HUCRELER) {
  try {
    const company = (await program.api.post("/api/companies", { name: "D1 Sınıf" })).data.company.id;
    const p = islemler(program.api, company);
    const O = await cariler(p, hucreler, devirli);
    const isler = siraliAdimlar(hucreler);
    const hata = {};
    await yuru(p, s, isler.filter(is => is.gun < DEVIR), O, hata);
    s.gun(DEVIR);
    if (devirli) await devret(program.api, company, "2026-12-31");
    const oku = {};
    for (const gun of [ILK_OKUMA, OKUMA]) {
      await yuru(p, s, isler.filter(is => is.gun >= DEVIR && is.gun > (gun === OKUMA ? ILK_OKUMA : "") && is.gun <= gun), O, hata);
      s.gun(gun);
      oku[gun] = {};
      for (const no in hucreler) oku[gun][no] = await okunan(p, no, O[no]);
    }
    await p.mutabakat(devirli ? "devirli" : "devirsiz");
    return { hata, oku };
  } finally {
    await program.kapat();
  }
}
const bugunku = async s => { const side = await boot({ now: s.now }); return { api: side.api, kapat: () => side.server.close() }; };
const farklar = (a, b) => [ILK_OKUMA, OKUMA].flatMap(gun => Object.keys(b.oku[gun]).flatMap(no => Object.keys(a.oku[gun][no]).filter(alan => JSON.stringify(a.oku[gun][no][alan]) !== JSON.stringify(b.oku[gun][no][alan])).map(alan => `${gun} ${no} ${alan}`)));

describe("2.5.4 D1 — sınıf listesi: şüpheli alacağın devri, devirsiz ikiz ↔ yeni kod ↔ 2.5.3'ün gerçek kodu", { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok (git fetch --tags)` }, () => {
  let ikiz;
  let yeni;
  let eski;
  let duranlar;
  before(async () => {
    let s = saat("2026-01-02");
    ikiz = await kos(await bugunku(s), s, false);
    s = saat("2026-01-02");
    yeni = await kos(await bugunku(s), s, true);
    const eskiKos = async hucreler => {
      const kok = mkdtempSync(path.join(tmpdir(), "d1-sinif-"));
      try {
        s = saat("2026-01-02");
        const surum = await bootVersion(ESKI, { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
        return await kos({ api: await surum.login(), kapat: () => surum.close() }, s, true, hucreler);
      } finally {
        removeTestDir(kok);
      }
    };
    eski = await eskiKos(sec(no => !eskideDurur(no)));
    duranlar = await eskiKos(sec(eskideDurur)).then(() => "devretti", error => String(error.message));
  }, { timeout: 900_000 });
  it("ön koşul: 66 sınıfın bütün adımları üç programda da yapıldı", () => {
    assert.deepEqual([Object.keys(HUCRELER).length, Object.keys(sec(eskideDurur)).length], [66, 8]);
    assert.deepEqual([ikiz.hata, yeni.hata, eski.hata], [{}, {}, {}]);
  });
  it("yeni kodun devri ikizden yalnız BILINEN'de yazılı yerlerde ayrılır", () => {
    const satir = f => { const [gun, no, alan] = f.split(" "); return `${f}: ikiz ${JSON.stringify(ikiz.oku[gun][no][alan])} · yeni ${JSON.stringify(yeni.oku[gun][no][alan])} · 2.5.3 ${JSON.stringify(eski.oku[gun][no]?.[alan] ?? "devredemedi")}`; };
    assert.deepEqual(farklar(ikiz, yeni).filter(f => !BILINEN[f.slice(11)]).map(satir), []);
  });
  it("gerileme yok: 2.5.3'te ikizle aynı olan hiçbir sayı yeni kodda ayrılmaz", () => {
    const eskiFark = new Set(farklar(ikiz, eski));
    assert.deepEqual(farklar(ikiz, yeni).filter(f => eski.oku[ILK_OKUMA][f.split(" ")[1]] && !eskiFark.has(f)), []);
  });
  it("2.5.3 sekiz sınıfı devredemiyordu: devir 'Devir Denetimi Tutmadı' diye duruyordu", () => {
    assert.match(duranlar, /Devir Denetimi Tutmadı/);
  });
  it("testin dişi: 2.5.3 tamamı şüpheli faturayı devirden sonra göstermiyordu", () => {
    const eskiFark = farklar(ikiz, eski);
    for (const no of ["F-tam-yok", "V-tam-yok", "FB-tam-yok", "FV-tam-yok", "FK-tam-yok"]) assert.ok(eskiFark.includes(`${ILK_OKUMA} ${no} fatura`), `${no}: ${JSON.stringify(eski.oku[ILK_OKUMA][no])}`);
  });
});
