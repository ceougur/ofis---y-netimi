// 2.5.5 para-1 5b (docs/devir/2.5.5-DEVAM/para-1-girdi.md) — yaşayan mutantların hücreleri: devrin ön geçişi (withDevir) GEÇMİŞSİZ dosyada (2.5.4 ile devredilmiş). Yalnız test; program değişmez.
// Girdiler elle kurulmuştur (ek denetim), beklenenler iş emrinin tablosundan (d5-bos: elle). Her hücre adını taşıyan mutantla KIRMIZI görülür (rapor).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { buildObligations, lockAtOf, withDevir } from "../server/lib/obligation-queue.mjs";
import { SUBAT, dagit, fatura, kart, kos, ozet, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const GUN = "2027-01-01";
const net = tutar => ({ id: "devir-2026-cari-C-devir-bakiyesi", origin: "account", kind: "debt", date: GUN, at: "1", debit: tutar, credit: 0, note: "" });
const pay = (sira, ek, tutar, { kart: planId = "", note = "" } = {}) => ({ id: `devir-2026-supheli-R:${sira}${ek}`, origin: "account", kind: "debt", date: GUN, at: "1", debit: tutar, credit: 0, note, sourceId: planId });
const kartSatiri = (planId, toplam, odenen, kartPayi, gun = "2026-12-01") => [
  { id: `plan:${planId}`, origin: "plan", kind: "plan", planId, date: gun, at: "0", debit: 0, credit: 0, devirCard: true, devirClosed: false, devirTotal: toplam, devirPaid: odenen, devirShare: kartPayi },
  { id: `plan-entry:devir-2026-kart-${planId}`, origin: "plan", kind: "plan-in", planId, itemId: "", date: GUN, at: "1", debit: 0, credit: odenen, opening: true, devirOpening: true },
];
const taksit = (id, seq, dueDate, amount) => ({ id, seq, dueDate, amount });
const kosDevir = ({ lines, schedules = {}, dueDates = {} }) => {
  const input = withDevir({ lines, schedules: new Map(Object.entries(schedules)), dueDates: new Map(Object.entries(dueDates)), offsets: [] });
  const satir = id => input.lines.find(line => line.id === id);
  return { satir, acilis: planId => satir(`plan-entry:devir-2026-kart-${planId}`).credit, kart: planId => satir(`plan:${planId}`) };
};

describe("2.5.5 5b — geçmişsiz yolun mutant hücreleri", () => {
  it("havuz-biri-yeter: payların yalnız biri kartını yazmışsa havuz kurulmaz", () => {
    const [p1, p2] = [pay(1, "t.A1", 100, { kart: "A" }), pay(2, "t.SILINMIS", 100)];
    const r = kosDevir({ lines: [net(300), p1, p2, ...kartSatiri("A", 300, 0, 200), ...kartSatiri("B", 300, 100, 100)], schedules: { A: [taksit("A1", 1, "2027-02-01", 300)], B: [taksit("B1", 1, "2027-03-01", 300)] } });
    assert.deepEqual([r.satir(p2.id).debit, r.acilis("B")], [0, 100]);
  });
  it("fold-vade-satirdan / fold-vade-yok / fold-sira-ters: taksiti silinmiş paylardan en geç VADELİ olan önce yerleşir", () => {
    const [p1, p2] = [pay(1, "t.S1", 100, { kart: "A" }), pay(2, "t.S2", 100, { kart: "A" })];
    const r = kosDevir({ lines: [net(0), p1, p2, ...kartSatiri("A", 150, 0, 0)], schedules: { A: [taksit("A1", 1, "2027-02-10", 150)] }, dueDates: { [p1.id]: "2027-03-01", [p2.id]: "2027-02-01" } });
    assert.deepEqual([r.satir(p1.id).debit, r.satir(p2.id).debit], [0, 100]);
    const ters = kosDevir({ lines: [net(0), p2, p1, ...kartSatiri("A", 150, 0, 0)], schedules: { A: [taksit("A1", 1, "2027-02-10", 150)] }, dueDates: { [p1.id]: "2027-02-01", [p2.id]: "2027-03-01" } });
    assert.deepEqual([ters.satir(p1.id).debit, ters.satir(p2.id).debit], [100, 0], "satır kimliği tersken de vade belirler");
  });
  it("hareket-gunu-yok: faturasız payın günü açıklamadaki hareket günüdür, Vade Tarihi değil", () => {
    const p = pay(1, "f", 100, { note: "Şüpheli Alacak (R · Kalem 10.11.2026)" });
    assert.equal(kosDevir({ lines: [net(0), p], dueDates: { [p.id]: "2027-02-20" } }).satir(p.id).devirDay, "2026-11-10");
  });
  it("fatura-payi-gunu-tasinmaz: günü yazılı olmayan pay, aynı vadede öne geçen kalemin gününü alır", () => {
    const kalem = { ...net(100), id: "devir-2026-kalem-inv:F1", note: "Devir: F1 (01.12.2026)" };
    const p1 = pay(1, "i.F1", 200);
    const p2 = pay(2, "t.SILINMIS", 50);
    const dueDates = Object.fromEntries([kalem.id, p1.id, p2.id].map(id => [id, "2027-02-10"]));
    const r = kosDevir({ lines: [net(0), kalem, p1, p2], dueDates });
    assert.equal(r.satir(kalem.id).debit, 300, "fatura payı kalemine konur");
    assert.equal(r.satir(p2.id).devirDay, "2026-12-01");
  });
  it("en-eskiden-konur: taksiti silinmiş pay kartın en YENİ boş taksitine konur", () => {
    const p = pay(1, "t.SILINMIS", 100, { kart: "A" });
    const r = kosDevir({ lines: [net(0), p, ...kartSatiri("A", 200, 0, 0)], schedules: { A: [taksit("A1", 1, "2027-02-01", 100), taksit("A2", 2, "2027-03-01", 100)] } });
    assert.deepEqual([...r.kart("A").devirPlaces], [["A2", p.id]]);
  });
  it("vadeye-bakilmaz: aynı gün açılmış iki kartın sırası, vadeleri ayrılınca vadedir (gerçek devir, geçmiş satırı silinmiş)", async () => {
    const adim = [fatura("01.12", 300, "15.01"), kart("01.12", 1, 300, "15.01"), kart("01.12", 1, 300, "10.01"), supheli("28.12", 450), dagit("06.01", 1, 1, "15.02"), tahsilat("08.01", 300)];
    const devirdenSonra = ({ dosya }) => {
      const db = new DatabaseSync(dosya);
      db.exec("DELETE FROM devir_history");
      db.close();
    };
    const okunan = [];
    for (const devirli of [false, true]) okunan.push(ozet((await kos({ devirli, hucreler: { V: { adim } }, okumalar: [SUBAT], devirdenSonra, raporlu: false }))[SUBAT].V).split(" · ")[1]);
    assert.deepEqual(okunan, ["300 / 300", "300 / 300"]);
  });
  // Tohumlu aramayla (tohum 255, 20.000 girdi; 9'unda fark) bulunan en küçük girdi. Beklenen elle: 100 avans F1'in 100'ünü kilitli dönemde kapattı; kart F1'in kalan 50'sini taşır. F1'e bağlı 200'ün
  // 50'si F1'i (kartı) kapatır, 150'si bağsız para gibi F2'ye gider: kart 0, F2 150.
  it("d5-bos: kilitten sonra bağlı tahsilat, faturanın kalanını taşıyan Mevcut Borç kartını kapatır", () => {
    const satir = (id, origin, kind, date, ek) => ({ id, origin, kind, date, at: `${date}T10:00:00.000Z`, debit: 0, credit: 0, ...ek });
    const belge = (id, payable, date) => ({ id, kind: "sale", status: "issued", payable, dueDate: date, planId: "", issuedAt: `${date}T10:00:00.000Z` });
    const r = buildObligations({
      lines: [
        satir("P1", "account", "in", "2026-01-16", { credit: 100 }),
        satir("F1", "invoice", "debt", "2026-01-21", { sourceId: "F1", debit: 150 }),
        satir("F2", "invoice", "debt", "2026-01-22", { sourceId: "F2", debit: 300 }),
        satir("plan:C", "plan", "plan", "2026-02-18", { planId: "C", covers: true, coverTotal: 50, coverGross: 50 }),
        satir("P2", "account", "in", "2026-02-19", { credit: 200 }),
      ],
      invoices: [belge("F1", 150, "2026-01-21"), belge("F2", 300, "2026-01-22")], links: new Map([["P2", "F1"]]), schedules: new Map([["C", [taksit("C1", 1, "2026-03-10", 50)]]]), today: "2026-04-30",
      lockAt: lockAtOf([{ at: "2026-02-12T00:00:00.000Z", value: "2026-02-07" }]),
    });
    assert.deepEqual(r.items.map(item => [item.key, item.side, item.remaining]), [["inv:F2", "receivable", 150]]);
    assert.equal(r.installments.get("C").get("C1").remaining, 0);
  });
});
