// 2.5.2 KTA-IADE (a) — S-KTAH-1 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula"): devirli dosyada Açık Faturalar'da devir satış kalemi, aynı carinin yeni
// yıldaki açık alış faturasıyla (Mahsup Et olmadan) DÜŞMEZ — devirli = devirsiz (belge bazında kapama). Cari bakiyesi, defter, Alacak Yaşlandırma özeti ve devirsiz dosya DEĞİŞMEZ.
// KÂHİN (ders 5): programın DEVİRSİZ dosyası (aynı veri, Dönem Kilidi K — devrin kilidiyle aynı) + elle yazılmış sayılar (aşağıda). Veri programın API'sinden (ders 17); devir programın
// KENDİ takaslı devriyle (devirliKur); saat sahte (ders 13); sayılar yanıt gövdesinden (ders 3, 12); iki TZ'de koşulur.
// TABANDA BEKLENEN KIRMIZI (t252-kta2-taban): devirli Açık Alacak 500,00 TL (kalem Kalan'ı NET görünümden: 1.200 − 100 tahsilat − 600 alış), devirsiz 1.100,00 TL.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · NET görünüm (taban): Açık Alacak 500 ≠ 1.100 — kırmızı.
//   · Kalemi belge tutarından (tahsilatsız) okuyan yanlış yama: 1.200 ≠ 1.100 — kırmızı (bu yüzden veride bağsız 100 tahsilat var).
//   · Alış faturasını da Açık Borç'tan düşen yanlış yama: Açık Borç 0 / 100 ≠ 600 — kırmızı.
//   · Cari bakiyesini / Yaşlandırma özetini / 120'yi değiştiren yanlış yama: 500 / özet / 120 devirsizden ayrışır — kırmızı.
//   · İkinci cari (aynı ad, karşı yönlü belgesi yok): kalanı 600 her iki görünümde aynı — ayırt etmez; kaymanın YALNIZ karşı yönlü caride olduğunu gösterir (yanlış carinin kalanını
//     değiştiren yama 600'ü bozar).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { hesapMizani } from "./fixtures/devir-d4a9-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

// Sahte saat (ders 13): 15.01.2027 — 05.01 belgeleri ileri tarihli olmasın.
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const tracked = [];
after(async () => {
  for (const side of tracked) {
    await side.server.close().catch(() => {});
    if (side.root) removeTestDir(side.root);
  }
});
const fatura = async (s, kind, accountId, day, unitPrice, number) =>
  (await must(`${kind} ${day}`, s.api.post("/api/workspace/invoices", { kind, accountId, number, issueDate: day, lines: [{ name: kind === "sale" ? "Hizmet" : "Malzeme", qty: 1, unitPrice, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id;

describe("KTA-IADE (a) — S-KTAH-1 = A: devirli Açık Faturalar'da devir satış kalemi karşı yönlü açık alışla düşmez (devirli = devirsiz)", () => {
  const sides = {};
  const ids = {};
  before(async () => {
    const side = await boot({ now: NOW });
    tracked.push(side);
    const api = side.api;
    ids.X = (await must("cari X", api.post("/api/workspace/accounts", { name: "Karşı Yönlü Cari", type: "customer" }))).id;
    ids.X2 = (await must("cari X2", api.post("/api/workspace/accounts", { name: "Karşı Yönlü Cari", type: "customer" }))).id;
    ids.S1 = await fatura(side, "sale", ids.X, "2026-12-10", 1000);
    ids.S2 = await fatura(side, "sale", ids.X2, "2026-12-12", 500);
    await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    const devirli = await devirliKur(side, { K, now: NOW });
    tracked.push(devirli);
    await must("Dönem Kilidi K", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    sides.devirsiz = side;
    sides.devirli = devirli;
    for (const s of [sides.devirsiz, sides.devirli]) {
      await fatura(s, "purchase", ids.X, "2027-01-05", 500, "KYA2027000000001");
      await must("bağsız tahsilat 100", s.api.post(`/api/workspace/accounts/${ids.X}/entries`, { kind: "in", amount: "100", date: "2027-01-05", method: "cash", cashForce: true }));
    }
  });

  it("Açık Faturalar: Açık Alacak 1.100 / Açık Borç 600, satış Kalan 1.100, ikinci cari 600 — devirli = devirsiz; bakiye, Yaşlandırma özeti, 120, Mutabakat aynı", async () => {
    const oku = async (s, ad) => {
      const acik = await must("Açık Faturalar", s.api.get("/api/workspace/report-center/acik-faturalar"));
      const yas = await must("Alacak Yaşlandırma", s.api.get("/api/workspace/report-center/alacak-yaslandirma"));
      const liste = await must("Cari Listesi", s.api.get("/api/workspace/accounts?status=all"));
      const integrity = await must("Mutabakat Testi", s.api.get("/api/workspace/ledger/integrity"));
      const no = row => String(row[1] || "");
      return {
        ozet: acik.summary,
        kalan: (acik.rows || []).filter(row => /^FIS2026/.test(no(row)) || /Devir/.test(no(row))).map(row => [row[0], row[6]]).sort(),
        alis: (acik.rows || []).filter(row => no(row) === "KYA2027000000001").map(row => row[6]),
        yas: yas.summary,
        bakiye: [ids.X, ids.X2].map(id => liste.accounts.find(row => row.id === id)?.balance),
        h120: (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows["120"]?.balance,
        mutabakat: Boolean(integrity.ok),
        ad,
      };
    };
    const r = { devirsiz: await oku(sides.devirsiz, "devirsiz"), devirli: await oku(sides.devirli, "devirli") };
    console.log(`KTAIADE-A ${JSON.stringify({ tz: process.env.TZ || "", r })}`);
    assert.deepEqual(r.devirsiz.ozet, [["Açık Alacak", "1.700,00 TL"], ["Açık Borç", "600,00 TL"]], "devirsiz özet (X 1.100 + X2 600; alış 600)");
    assert.deepEqual(r.devirli.ozet, r.devirsiz.ozet, "devirli Açık Faturalar özeti = devirsiz (S-KTAH-1 = A)");
    assert.deepEqual(r.devirli.alis, ["600,00 TL"], "alış Kalan 600 (devirli)");
    assert.deepEqual(r.devirsiz.alis, ["600,00 TL"], "alış Kalan 600 (devirsiz)");
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.kalan.map(row => row[1]).sort(), ["1.100,00 TL", "600,00 TL"], `${ad}: satış kalanları ${JSON.stringify(v.kalan)}`);
      assert.deepEqual(v.bakiye, [500, 600], `${ad}: cari bakiyeleri`);
      assert.equal(v.mutabakat, true, `${ad}: Mutabakat Testi`);
    }
    const esit = v => ({ ...v, ad: "", kalan: v.kalan.map(row => row[1]).sort() });
    assert.deepEqual(esit(r.devirli), esit(r.devirsiz), "devirli = devirsiz");
  });
});
