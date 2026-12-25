// 2.5.5 para-1 3.0b (iş emri P48–P51; S-254-DK5 = A, kullanıcı 23.12.2026) — devirden ÖNCE 'Borçta Kalsın' ile kapatılmış taksit kartının şüpheliye alınmış payı, yeni yılda şüpheli kayıtlara KARTIN günüyle
// dağıtılır. Eski davranış: payın günü boş kalıyor, 'her kayıttan eski' sayılıyor, ilk şüpheli kayıt yanlış borcu tutuyor, Gecikmiş eksik çıkıyordu (P48: 150 yerine 50; P49: 0).
// Her hücre devirli dosyada İKİ KEZ okunur: devrin yazdığı borç geçmişi (devir_history) varken ve satır TESTTE silinmişken (2.5.4 ile devredilmiş dosyanın hâli; bu düzeltmenin kendi kodunu o sınar).
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: günü boş bırakan (eski kod): P48, P49, P48b, P49b, P50; günü bilinen payı da kartın gününe çeken: P51 eşlerinden biri; kapatılan kartın kalanını taksit
//   vadesinde bırakan: P50 (150 / 300); bağlı tahsilatı yanlış kayda yazan: P48b (128 = 350), P49b (128 = 300).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import { withDevir } from "../server/lib/obligation-queue.mjs";
import { OCAK, SUBAT, dagit, fatura, faturaya, kart, kartiKapat, kos, ozet, supheli, supheliyiCoz } from "./fixtures/ikiz-255-ortak.mjs";

const A = kart("01.12", 1, 100, "12.12");
const B = kart("05.12", 1, 300, "10.01");
const P48 = [A, supheli("02.12", 100), B, supheli("10.12", 150), kartiKapat("15.12", 1), dagit("08.01", 0, 1, "10.06")];
const P49 = [fatura("01.12", 400, "10.06"), supheli("02.12", 400), kart("05.12", 1, 300, "10.01"), supheli("10.12", 150), kartiKapat("15.12", 0)];
const cikar = (adim, ...no) => adim.filter((_, i) => !no.includes(i));
// beklenen: [Gecikmiş 20.01, 20.02, bakiye, 128]; kartA: ilk kartın taksitleri (kapatılmış kartın kendi Kalan'ı bu adımın konusu değildir, okunmaz).
const HUCRELER = {
  P48: { ad: "iki kayıt; ikinci kart kapatılmış, ilk kart 10.06'ya alınır", adim: P48, beklenen: [150, 150, 400, 250], kartA: "100" },
  P49: { ad: "vadesi uzak fatura, kapatılmış kart, iki kayıt", adim: P49, beklenen: [150, 150, 700, 550] },
  P48b: { ad: "P48 + 500'lük fatura, üçüncü kayıt, faturaya bağlı 200", adim: [...P48, fatura("20.12", 500, "05.01"), supheli("22.12", 300), faturaya("12.01", 0, 200)], beklenen: [300, 300, 700, 400] },
  P49b: { ad: "P49 + faturaya bağlı 300", adim: [...P49, faturaya("12.01", 0, 300)], beklenen: [150, 150, 400, 250] },
  // Kapatılan kartın kalanı kapatmanın ertesi gününden gecikir (S205 = A): 300 gecikmiş, kalan 100'lük kayıt vadesi uzak faturadadır.
  P50: {
    ad: "kapatılmış iki taksitli kart; ikinci kayıt şüpheliden çıkarılır",
    adim: [fatura("01.12", 400, "10.06"), supheli("02.12", 100), kart("05.12", 2, 150, "10.01"), supheli("10.12", 150), kartiKapat("15.12", 0), supheliyiCoz("08.01", 150)],
    beklenen: [300, 300, 700, 100],
  },
  // P51 — doğru kalması gereken eşler.
  P51a: { ad: "P48, ikinci kart kapatılmadan", adim: cikar(P48, 4), beklenen: [150, 150, 400, 250] },
  P51b: { ad: "P48, ilk kart ileri alınmadan", adim: cikar(P48, 5), beklenen: [150, 150, 400, 250] },
  P51c: { ad: "P48, ilk kayıt hiç yazılmadan", adim: cikar(P48, 1), beklenen: [150, 150, 400, 150] },
  P51d: { ad: "P49, kart kapatılmadan", adim: cikar(P49, 4), beklenen: [150, 150, 700, 550] },
  P51e: { ad: "P49, kart devirden sonra kapatılır", adim: [...cikar(P49, 4), kartiKapat("08.01", 0)], beklenen: [150, 150, 700, 550] },
  P51f: {
    ad: "üç taksitli kart 10.07'ye alınır, fatura ikinci kayıtta",
    adim: [kart("01.12", 3, 100, "10.06"), supheli("02.12", 300), fatura("05.12", 300, "10.01"), supheli("10.12", 150), dagit("08.01", 0, 1, "10.07")],
    beklenen: [150, 150, 600, 450],
  },
};

describe("2.5.5 3.0b — kapatılmış kartın şüpheli payı kendi gününde", () => {
  const sonuc = {};
  before(async () => {
    sonuc.devredilmemis = await kos({ devirli: false, hucreler: HUCRELER });
    sonuc.devirli = await kos({ devirli: true, hucreler: HUCRELER });
    sonuc["devirli, geçmiş satırı silinmiş"] = await kos({
      devirli: true, hucreler: HUCRELER,
      devirdenSonra: ({ dosya }) => {
        const db = new DatabaseSync(dosya);
        db.exec("DELETE FROM devir_history");
        db.close();
      },
    });
  }, { timeout: 600_000 });
  for (const dosya of ["devredilmemis", "devirli", "devirli, geçmiş satırı silinmiş"]) {
    for (const [no, h] of Object.entries(HUCRELER)) {
      it(`(${no}) ${dosya}: ${h.ad}`, () => {
        const [o, s] = [OCAK, SUBAT].map(gun => sonuc[dosya][gun][no]);
        assert.deepEqual([o.gecikmis, s.gecikmis, s.bakiye, s.supheli].map(n => n / 100), h.beklenen, `Gecikmiş 20.01, 20.02, bakiye, 128 (${ozet(s)})`);
        if (h.kartA) assert.equal(ozet({ gecikmis: 0, kartlar: [s.kartlar[0]] }), `0 · ${h.kartA}`);
      });
    }
  }
});

// Payın yazılı kartı carinin kartları arasında yoksa (kart silinmiş) gün bilinmez: bilinmeyen gün hiçbir yolda 'en eski' sayılmaz → carinin günleri KESİN değildir, dağılım 2.5.3'teki gibidir (holdDay yok).
describe("2.5.5 3.0b — kartı bulunamayan pay (elle kurulmuş girdi, ek denetim)", () => {
  const girdi = kartGunu => ({
    lines: [
      { id: "devir-2026-cari-C-devir-bakiyesi", origin: "account", kind: "debt", date: "2027-01-01", at: "1", debit: 0, credit: 0 },
      { id: "devir-2026-kalem-inv:F1", origin: "account", kind: "debt", date: "2027-01-01", at: "1", debit: 400, credit: 0, note: "Devir: F1 (01.12.2026)" },
      { id: "devir-2026-supheli-R:1t.T1", origin: "account", kind: "debt", date: "2026-12-10", at: "1", debit: 150, credit: 0, note: "", sourceId: "B" },
      ...(kartGunu ? [{ id: "plan:B", origin: "plan", kind: "plan", planId: "B", date: kartGunu, at: "0", debit: 0, credit: 0, devirCard: true, devirClosed: true, devirTotal: 300, devirPaid: 300, devirShare: 0 }] : []),
    ],
    schedules: new Map(), dueDates: new Map(), offsets: [],
  });
  const gunler = input => Object.fromEntries(withDevir(input).lines.filter(line => line.debit > 0 && line.id.startsWith("devir-")).map(line => [line.id.split("-")[2], line.devirHoldDay]));
  it("kart varsa: pay kartın gününde, kalem kendi gününde", () => {
    assert.deepEqual(gunler(girdi("2026-12-05")), { kalem: "2026-12-01", supheli: "2026-12-05" });
  });
  it("kart yoksa: hiçbir satır kesin gün almaz", () => {
    assert.deepEqual(gunler(girdi("")), { kalem: undefined, supheli: undefined });
  });
  it("sırayı veren gün (devirDay) değişmez: payın günü boş kalır", () => {
    assert.equal(withDevir(girdi("2026-12-05")).lines.find(line => line.id.includes("supheli")).devirDay, "");
  });
});
