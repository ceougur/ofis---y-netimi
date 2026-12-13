// 2.5.3 P2d — açılış artığının ölçüsü (dk-p2c Y-1c gerilemesi + Y-1 kalıntısı E2).
// Kararlar (docs/devir/2.5.3-IS-LISTESI.md D): S-D4A8-2 = B (önceki yılların mahsupsuz ayı açılışla devreder, 191 bakiyesi aynı — işareti ne olursa olsun artığa GİRMEZ) ve
// S-P2-ESKI-B = A (2.5.2'nin devirden önce yaptığı Ocak mahsubunun taşıması geçerli; Geri Al + yeniden mahsupta artık yine Ocak'a taşınır). Beklenen sayılar görev metninin
// KABUL TABLOSU'ndan (ana oturumun hesabı — kararlardan ve devirsiz eşten; programın kodundan TÜRETİLMEDİ) ve C kiplerinde devirsiz eşten (aynı kodun KAYNAK dosyasında Ocak 2027 mahsubu).
//   2.5.3'ün KENDİ devri (bu kodun API'siyle; devir 05.02.2027, K 31.12.2026; ortak: 10.11.2026 satış 1.000 + 200 / Kasım mahsubu; 10.12.2026 satış 500 + 100 / Aralık mahsubu;
//   03.01.2027 satış 200 + 40):
//     C0 önceki yıl yok. C1 güncellenmiş 2.4.x dosyası (kural geçiş günü 31.12.2025): 05.11.2025 alış 100 + 20, 05.12.2025 bu alışın eski yönlü iadesi (191 −20); 2025 mahsupsuz.
//     C2 05.12.2025 alış 50 + 10 (mahsupsuz). C3 (sıra TERS + iki önceki yıl): 05.12.2024 alış 100 + 20, 05.03.2025 bu alışın eski yönlü iadesi (−20), 05.09.2025 alış 50 + 10.
//   2.5.2 ile devredilmiş dosya (v2.5.2'nin GERÇEK koduyla; test/fixtures/p2c-v252/uret.mjs.txt KIP E1 / E2 / E3 / E5): açılış 191 hücreleri aşağıda (ön koşul).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (beklenen artık: C1 0, C3 0, E1 −60, E2 −60, E3 −60, E5 −80; saf satırlar aşağıda)
//   (i) P2c'nin sıralı eşlemesi: C1 −20 (devirli 60 ≠ 40), C3 −10 (50), E1 −80 (Ocak 'Değişti'), E2 −50 (90) → kırmızı.
//   (ii) yılın BÜTÜN hücrelerini netleştiren (P2b): E2 −50, E3 −40, E5 −70 (Ocak değişti) → kırmızı (C1, C3, E1 bu yolu ayırt etmez — net 0 / artı).
//   (iii) yalnız devredilen yılın hücreleri: E2 −50 (2026-01 +10 nete girer) → kırmızı; saf 'yıl aşan kısmi çift' ve 'önceki yıl eksisi tek başına' de.
//   (iv) eski yıl bloğunu net eksiyse de atan: saf 'önceki yıl eksisi tek başına' (−10 beklenir; bu dal karar bekliyor — P2c davranışı) → kırmızı.
//   (v) yıl aşan eşlemeyi 'en yakın' değil 'ilk' eksiyle yapan: saf 'en yakın eksi' satırı (beklenen −60; ilk eksiyle −70) → kırmızı. API verilerinde (E2, V3) önceki eksi tek
//       olduğundan bu yol AYIRT EDİLEMİYOR — bu yüzden saf satır eklendi.
//   AYIRT EDİLEMEYEN: C0, C2 bütün yollarda aynı (bekçi).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";
import { vatOpeningResidue } from "../server/lib/vat-carry.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const SUBAT = { time: "2027-02-10T10:00:00+03:00", fixed: true };
const sides = [];
const roots = [];
after(async () => {
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

const fixture = kip => [path.join(HERE, "fixtures", "p2c-v252", `${kip}-sonrasi.sqlite.gz`), path.join(HERE, "fixtures", "p2c-v252", `v252-${kip}.json`)];
async function ac(kip, now = SUBAT) {
  const [gz, json] = fixture(kip);
  const facts = JSON.parse(readFileSync(json, "utf8"));
  assert.equal(facts.kod, "v2.5.2", `${kip}: fikstür v2.5.2'nin gerçek koduyla üretilmeli`);
  const root = mkdtempSync(path.join(tmpdir(), `p2d-${kip}-`));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(gz)));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now, env: ENV });
  sides.push(side);
  return { api: side.api, facts };
}
const offsetsOf = async api => (await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset"))).offsets || [];
const activeOffsets = async api => (await offsetsOf(api)).filter(row => row.status === "active");
const reverse = async (api, month) => {
  const target = (await activeOffsets(api)).find(item => item.month === month);
  assert.ok(target, `${month} etkin mahsubu yok`);
  await must(`${month} Geri Al`, api.post(`/api/workspace/tax/vat-offset/${target.id}/reverse`, {}));
};
const offset = async (api, month) => (await must(`mahsup ${month}`, api.post("/api/workspace/tax/vat-offset", { month }))).offset;
const previewOf = async (api, month) => (await must(`ön izleme ${month}`, api.get(`/api/workspace/tax/vat-offset?month=${month}`))).preview;
const mizan = async (api, from = "2027-01-01", to = "2027-02-28") => {
  const trial = (await must("mizan", api.get(`/api/workspace/ledger?from=${from}&to=${to}`))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(row => String(row.code) === code)?.balance) || 0) * 100);
  return { m191: bal("191"), m360: bal("360") };
};
const ozetOf = async (api, from, to) => Object.fromEntries((await must("KDV Özeti", api.get(`/api/workspace/report-center/kdv-ozeti?from=${from}&to=${to}`))).summary);
async function devirOnIzleme(api, cutoff) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" });
  assert.equal(started.status, 200, `ön izleme başlamadı: ${JSON.stringify(started.data).slice(0, 400)}`);
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { state: job.state, durdurur: job.result?.onDenetim?.durdurur || [], uyarir: job.result?.onDenetim?.uyarir || [] };
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}

// KABUL (2.5.2 ile devredilmiş): Ocak 2027 Etkin; KDV Özeti Ocak Ödenecek; Geri Al → ön izleme İ / ödenecek; yeniden mahsup; mizan 191 (önceki yılın mahsupsuz farkı yerinde) / 360 önce = sonra.
const KABUL_E = {
  E1: { acilis191: [["2025-11", 2000], ["2025-12", -2000], ["2026-12", -6000]], inMinor: -6000, payable: 10000, azalis: "Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)", m191: 0, m360: -34000 },
  E2: { acilis191: [["2025-10", -1000], ["2025-11", 1000], ["2026-01", 1000], ["2026-12", -6000]], inMinor: -6000, payable: 10000, azalis: "Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)", m191: 1000, m360: -38000 },
  E3: { acilis191: [["2024-06", 1000], ["2025-12", 1000], ["2026-12", -6000]], inMinor: -6000, payable: 10000, azalis: "Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)", m191: 2000, m360: -34000 },
  E5: { acilis191: [["2025-12", 1000], ["2026-11", -2000], ["2026-12", -6000]], inMinor: -8000, payable: 12000, azalis: "Önceki Dönem İndirilecek KDV Azalışı (Kasım 2026, Aralık 2026)", m191: 1000, m360: -34000 },
};
const tl = minor => `${(minor / 100).toFixed(2).replace(".", ",")} TL`;

describe("P2d — 2.5.2 ile devredilmiş dosya: önceki yılların mahsupsuz hareketi artığa girmez, yıl aşan S4 en yakın eksiyle eşleşir — KABUL TABLOSU", () => {
  for (const [kip, want] of Object.entries(KABUL_E)) {
    it(`${kip}: Ocak 2027 Etkin, KDV Özeti Ödenecek ${tl(want.payable)}; Geri Al → ön izleme İ ${want.inMinor / 100} / ${want.payable / 100}; yeniden mahsup ${want.payable / 100}; mizan 191 ${want.m191 / 100} / 360 ${want.m360 / 100} önce = sonra`, async () => {
      const { api, facts } = await ac(kip);
      assert.deepEqual(facts.kdvAcilislari.filter(row => row[0] === "191").map(row => [row[1], row[2]]), want.acilis191, "ön koşul: 2.5.2 devrinin 191 açılışı");
      const ocak = (await activeOffsets(api)).find(row => row.month === "2027-01");
      assert.deepEqual([ocak.outMinor, ocak.inMinor, ocak.payableMinor, ocak.stale], [4000, want.inMinor, want.payable, false], "Ocak 2027 (2.5.2'nin yazdığı) 'Mahsuptan Sonra Değişti' DEĞİL");
      assert.equal((await ozetOf(api, "2027-01-01", "2027-01-31"))["Ödenecek KDV"], tl(want.payable), "KDV Özeti Ocak 2027 Ödenecek KDV");
      assert.deepEqual(await mizan(api), { m191: want.m191, m360: want.m360 }, "mizan önce");
      await reverse(api, "2027-01");
      const zincir = await ozetOf(api, "2027-01-01", "2027-01-31");
      assert.deepEqual([zincir[want.azalis], zincir["Ödenecek KDV"]], [tl(-want.inMinor), tl(want.payable)], "KDV Özeti Ocak 2027 (Geri Al'dan sonra)");
      const view = await previewOf(api, "2027-01");
      assert.deepEqual([view.outMinor, view.inMinor, view.carriedInMinor, view.payableMinor, view.allowed], [4000, want.inMinor, want.inMinor, want.payable, true], "Geri Al → ön izleme: artık yine Ocak'a taşınır");
      const again = await offset(api, "2027-01");
      assert.deepEqual([again.outMinor, again.inMinor, again.payableMinor], [4000, want.inMinor, want.payable], "yeniden mahsup");
      assert.deepEqual((await activeOffsets(api)).filter(row => row.stale).map(row => row.month), []);
      assert.deepEqual(await mizan(api), { m191: want.m191, m360: want.m360 }, "mizan sonra: önceki yılların mahsupsuz 191'i yerinde (S-D4A8-2 = B)");
      assert.equal((await previewOf(api, "2027-02")).carriedInMinor, 0, "Şubat 2027'ye taşınan azalış yok");
    });
  }

  for (const kip of ["E1", "E2"]) {
    it(`${kip} ikinci devir (bugün 05.02.2028, K 31.12.2027; Ocak 2027 mahsubuna DOKUNULMADAN): KDV mahsubu yüzünden DURMAZ, 'kayıt girildi' cümlesi çıkmaz`, async () => {
      const { api } = await ac(kip, { time: "2028-02-05T10:00:00+03:00", fixed: true });
      assert.deepEqual((await activeOffsets(api)).filter(row => row.stale).map(row => row.month), [], "liste: Ocak 2027 'Mahsuptan Sonra Değişti' değil");
      const view = await devirOnIzleme(api, "2027-12-31");
      assert.deepEqual(view.durdurur.filter(row => /kdv-mahsup-sonrasi/.test(row.kod)).map(row => [row.kod, row.neOldu]), [], "KDV mahsubu nedeniyle durdurmaz");
      const cumleler = [...view.durdurur, ...view.uyarir].map(row => String(row.neOldu || ""));
      assert.deepEqual(cumleler.filter(text => /kayıt girildi/.test(text)), [], "kayıt girilmedi: 'kayıt girildi' diyen cümle yok");
    });
  }
});

// 2.5.3'ün KENDİ devri: devirli Ocak 2027 mahsubu ve mizan 191 / 360 = devirsiz eşinki (aynı kodun KAYNAK dosyasında Ocak 2027 mahsubu).
const KABUL_C = {
  C0: { m191: 0, start: "2026-11-01" },
  C1: { m191: 0, start: "2025-11-01" },
  C2: { m191: 1000, start: "2025-12-01" },
  C3: { m191: 1000, start: "2024-12-01" },
};
async function kaynakKur(kip) {
  const side = await boot({ now: { time: `${KABUL_C[kip].start}T10:00:00+03:00`, fixed: true }, env: ENV });
  sides.push(side);
  const api = side.api;
  let cur = KABUL_C[kip].start;
  const at = day => {
    if (day > cur) {
      cur = day;
      side.server.clock.set(`${day}T10:00:00+03:00`);
    }
  };
  let n = 0;
  const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
  const inv = async (kind, acc, day, price, name) => {
    at(day);
    return (await must(name, api.post("/api/workspace/invoices", { kind, accountId: acc, number: kind === "purchase" ? `A-${(n += 1)}` : undefined, issueDate: day, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id;
  };
  const iade = async (originalId, acc, day) => {
    at(day);
    const lines = side.store.all("SELECT id FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", originalId);
    return (await must(`iade ${day}`, api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: acc, originalId, number: `I-${(n += 1)}`, issueDate: day, lines: lines.map(line => ({ originLineId: line.id, qty: 1 })), payment: pay, force: true }))).id;
  };
  const M = (await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const T = (await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  // Güncellenmiş 2.4.x dosyası: göç 51'in yazdığı kural geçiş günü (alıştan iade bu güne kadar eski yönde A 191).
  if (kip === "C1" || kip === "C3") side.store.run("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('ledger.ruleShiftThrough', '2025-12-31', '2024-11-01T07:00:00.000Z')");
  if (kip === "C1") {
    const p = await inv("purchase", T, "2025-11-05", 100, "2025 Kasım alış (+20)");
    await iade(p, T, "2025-12-05");
  }
  if (kip === "C2") await inv("purchase", T, "2025-12-05", 50, "2025 mahsupsuz alış");
  if (kip === "C3") {
    const p = await inv("purchase", T, "2024-12-05", 100, "2024 Aralık alış (+20)");
    await iade(p, T, "2025-03-05");
    await inv("purchase", T, "2025-09-05", 50, "2025 Eylül alış (+10)");
  }
  await inv("sale", M, "2026-11-10", 1000, "Kasım");
  at("2026-12-01");
  assert.equal((await offset(api, "2026-11")).payableMinor, 20000, "Kasım 2026 mahsubu 200");
  await inv("sale", M, "2026-12-10", 500, "Aralık");
  at("2027-01-02");
  assert.equal((await offset(api, "2026-12")).payableMinor, 10000, "Aralık 2026 mahsubu 100");
  await inv("sale", M, "2027-01-03", 200, "Ocak");
  at("2027-02-05");
  return side;
}

describe("P2d — 2.5.3'ün KENDİ devri: açılışta dönem etiketli artık doğmaz (devirli = devirsiz eş)", () => {
  for (const [kip, want] of Object.entries(KABUL_C)) {
    it(`${kip}: devirli Ocak 2027 ödenecek 40 = devirsiz; mizan 191 ${want.m191 / 100} / 360 −340 = devirsiz`, async () => {
      const source = await kaynakKur(kip);
      const d = await devirliKur(source, { K: "2026-12-31", now: { time: "2027-02-05T10:00:00+03:00", fixed: true } });
      sides.push({ server: d.server });
      roots.push(d.root);
      const view = await previewOf(d.api, "2027-01");
      assert.deepEqual([view.outMinor, view.inMinor, view.carriedInMinor, view.payableMinor], [4000, 0, 0, 4000], "devirli Ocak 2027 ön izleme: taşınan azalış yok");
      const ozet = await ozetOf(d.api, "2027-01-01", "2027-01-31");
      assert.deepEqual(Object.keys(ozet).filter(key => /Önceki Dönem İndirilecek KDV Azalışı/.test(key)), [], "KDV Özeti'nde 'Önceki Dönem İndirilecek KDV Azalışı' satırı yok");
      assert.equal(ozet["Ödenecek KDV"], "40,00 TL");
      const devirli = await offset(d.api, "2027-01");
      const devirsiz = await offset(source.api, "2027-01");
      assert.deepEqual([devirli.outMinor, devirli.inMinor, devirli.payableMinor], [devirsiz.outMinor, devirsiz.inMinor, devirsiz.payableMinor], "devirli = devirsiz eş");
      assert.deepEqual([devirli.outMinor, devirli.inMinor, devirli.payableMinor], [4000, 0, 4000], "Ocak 2027 ödenecek 40");
      const mDevirli = await mizan(d.api);
      const mDevirsiz = await mizan(source.api, "2024-01-01", "2027-02-28");
      assert.deepEqual(mDevirli, mDevirsiz, "mizan 191 / 360 devirli = devirsiz");
      assert.deepEqual(mDevirli, { m191: want.m191, m360: -34000 });
    });
  }
});

describe("P2d — saf: ölçünün kenar durumları (vatOpeningResidue)", () => {
  const open = (period, minor, date = "2027-01-01") => ({ id: `voucher-open:devir-vat:devir-2026-x:${period}`, date, lines: [{ account: "191", debit: Math.max(0, minor), credit: Math.max(0, -minor) }] });
  const r = cells => vatOpeningResidue(cells.map(([period, minor]) => open(period, minor)));
  const only = (month, minor) => [{ year: 2027, month, minor }];
  it("önceki yılın mahsupsuz ayları 'artı önce, eksi sonra' (C1 / E1 deseni): net sıfır → artık yok; artıkla birlikte yalnız artık", () => {
    assert.deepEqual(r([["2025-11", 2000], ["2025-12", -2000]]), []);
    assert.deepEqual(r([["2025-11", 2000], ["2025-12", -2000], ["2026-12", -6000]]), only("2026-12", -6000));
  });
  it("azalış ile onu karşılayan devredilen yıl mahsubu arasında mahsupsuz artı ay (E2): artık −60", () => {
    assert.deepEqual(r([["2025-10", -1000], ["2025-11", 1000], ["2026-01", 1000], ["2026-12", -6000]]), only("2026-12", -6000));
  });
  it("devredilen yılın artısı en YAKIN eksiyle eşleşir (ilk eksiyle değil): 2025-11 +10 / 2025-12 −10 / 2026-03 −20 / 2026-04 +20 / 2026-12 −60 → −60", () => {
    assert.deepEqual(r([["2025-11", 1000], ["2025-12", -1000], ["2026-03", -2000], ["2026-04", 2000], ["2026-12", -6000]]), only("2026-12", -6000));
  });
  it("aynı ayda hem artı hem eksi hücre (iki açılış maddesi) tek hücre olarak netleşir", () => {
    const cells = [open("2025-12", 2000), open("2025-12", -2000), open("2026-12", -6000)];
    assert.deepEqual(vatOpeningResidue(cells), only("2026-12", -6000));
  });
  it("kısmi yıl aşan çift (−30 / +10): eksinin kalanı (−20) eski yıl bloğunda NET EKSİ kalır — karar bekleyen dal, P2c'nin bugünkü ölçüsü (artığa girer)", () => {
    assert.deepEqual(r([["2025-12", -3000], ["2026-01", 1000], ["2026-12", -6000]]), [{ year: 2027, month: "2025-12", minor: -2000 }, { year: 2027, month: "2026-12", minor: -6000 }]);
  });
  it("kısmi yıl aşan çift (−10 / +30): artının kalanı (+20) devredilen yılda nete girer → −40", () => {
    assert.deepEqual(r([["2025-12", -1000], ["2026-01", 3000], ["2026-12", -6000]]), only("2026-12", -4000));
  });
  it("devredilen yılın artısı önce kendi yılındaki en yakın eksiyi, kalanı bir önceki eksiyi karşılar: 2025-12 −10 / 2026-02 −20 / 2026-03 +30 / 2026-12 −60 → −60", () => {
    assert.deepEqual(r([["2025-12", -1000], ["2026-02", -2000], ["2026-03", 3000], ["2026-12", -6000]]), only("2026-12", -6000));
  });
});
