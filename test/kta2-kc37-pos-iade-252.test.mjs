// 2.5.2 KTA-2 (e) — S-KC37-1 = B (KULLANICI KARARI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula."): kilitli / devredilmiş dönemde kartla (POS) tahsil edilmiş faturanın
// yeni yıldaki POS iadesi, devirsiz kilitli dosyadaki gibi AYRI kalemdir — 'POS İadesi 08.01' 200 TL, vadesi iade günü; F1 yeniden açılmaz (kapalı dönem değişmez); bakiye aynı.
// Önce ölçüldü (docs/kanit/2026-12-10/kta2-e/): dört düzen × iki saat dilimi, taban ve bu dal AYNI (B) — kod değişmedi, bu test kuralı tutar. Kilitsiz dosyada S-SUR-1 = B AYNEN (iade tahsilattan
// düşer, F1 kendi vadesiyle yeniden açılır) — gerileme satırı.
// Örnek: 15.12 F0 100 (vade 25.01), F1 800 kartla (POS) tahsil — K'den önce bankaya geçmiş (22.12, valör 24.12) ya da K'de bekleyen (30.12); K = 31.12 (Dönem Kilidi ya da programın devri);
// 08.01 POS iadesi 200; okuma 08.01 ve 20.01.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Kilitli dönemdeki tahsilatın iadesini tahsilattan düşen (S-KD3-1 = a dalını atlayan) kod: F1 30.12 vadesiyle 200 açılır → 08.01'de gecikmiş 200 (beklenen 0), Açık Faturalar'da F1 200 görünür.
//   - İadeyi K'ye (31.12) ya da F1'in vadesine tarihleyen kod: 08.01'de gecikmiş 200 (beklenen 0; iade o gün vadeli, gecikme 09.01'den).
//   - İadeyi alacak yönüne yazan kod: bakiye 300 değil 700 olur, kalem kalmaz.
//   - Kilitsiz dosyada da ayrı kalem yazan kod (S-SUR-1 = B'yi bozan): kilitsiz satırda F1 30.12 200 yerine iade kalemi çıkar, 08.01 gecikmiş 0 olur (beklenen 200).
// BİLİNEN SINIR (rapora): devirli dosyada F1'e BAĞLI, K'de bekleyen POS tahsilatında devir bugün 'Devir Denetimi Tutmadı' ile durur (taban da; KTA-POS'un alanı) — bu düzen bağsız tahsilatla denenir.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";
import { takas, restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { createObligationInput } from "../server/lib/obligation-input.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });

async function duzen({ duzen: kind, option = "borc-alacak", bagli = true }) {
  const devirli = kind === "devirli-gecmis" || kind === "devirli-bekleyen";
  const gecmis = kind === "kilitli-gecmis" || kind === "devirli-gecmis";
  let ctx = await P.bootBank({ now: { time: "2026-12-01T10:00:00+03:00", fixed: true } });
  try {
    let api = ctx.api;
    const clock = iso => ctx.server.clock.set(iso);
    const acc = await P.openAcceptanceAccounts(api);
    const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
    const party = (await P.must("cari", api.post("/api/workspace/accounts", { name: "KC37 Carisi", type: "customer" }))).id;
    clock("2026-12-15T10:00:00+03:00");
    const f0 = await P.must("F0", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-15", lines: [L("Hizmet F0", 100)], payment: { ...pay, dueDate: "2027-01-25" }, force: true }));
    const day = gecmis ? "2026-12-22" : "2026-12-30";
    clock(`${day}T10:00:00+03:00`);
    const f1 = await P.must("F1", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: day, lines: [L("Hizmet F1", 800)], payment: { ...pay, dueDate: day }, force: true }));
    await P.must("F1 POS tahsilatı", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", method: "card", amount: "800", date: day, posId: pos.id, note: "POS", ...(bagli ? { invoiceId: f1.id } : {}) }));
    if (gecmis) {
      clock("2026-12-28T10:00:00+03:00");
      await P.settle(api);
    }
    const saleOf = () => ctx.server.app.store.get("SELECT s.id, (SELECT GROUP_CONCAT(i.status, ',') FROM pos_items i WHERE i.sale_id = s.id) AS items FROM pos_sales s WHERE s.kind = 'sale' AND s.gross_minor = 80000");
    assert.equal(saleOf().items, gecmis ? "settled" : "pending", "POS satışının K'deki durumu");
    if (kind === "kilitli-gecmis" || kind === "kilitli-bekleyen") {
      clock("2027-01-02T09:00:00+03:00");
      await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    } else if (devirli) {
      clock("2027-01-05T10:00:00+03:00");
      const done = await takas(api, { option });
      assert.equal(done.job.state, "done", `devir: ${JSON.stringify(done.job.nedenler || []).slice(0, 600)}`);
      const side = await restart({ server: ctx.server, api: ctx.api }, { now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
      ctx = { ...ctx, server: side.server, api: side.api };
      api = side.api;
    }
    ctx.server.clock.set("2027-01-08T10:00:00+03:00");
    const sale = saleOf();
    if (sale) {
      await P.must("POS iadesi", api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: "200", date: "2027-01-08", note: "POS İadesi" }));
    } else {
      // Devredilmiş satış arşivde: yeni yılda POS iadesi cari kartından (kaynaksız POS İadesi).
      assert.ok(devirli && gecmis, "satış yalnız bankaya geçmiş devirli düzende arşivde kalır");
      await P.must("POS iadesi (cari)", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "out", method: "card", amount: "200", date: "2027-01-08", posId: pos.id, posRefund: true, posSourceless: true, note: "POS İadesi", similarOk: true }));
    }
    const read = dayIso => {
      const r = buildObligations(createObligationInput({ store: ctx.server.app.store }).accountInput(party, dayIso));
      return {
        kalemler: r.items.filter(item => item.remaining > 0.005).map(item => [item.invoiceId === f0.id || item.kind === "entry" ? "F0" : item.invoiceId === f1.id ? "F1" : "iade", item.vade, Math.round(item.remaining * 100)]),
        gecikmis: Math.round(r.overdue(dayIso).amount * 100),
      };
    };
    const g08 = read("2027-01-08");
    ctx.server.clock.set("2027-01-20T10:00:00+03:00");
    const g20 = read("2027-01-20");
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${party}`));
    const acik = await P.must("Açık Faturalar", api.get(`/api/workspace/report-center/acik-faturalar?account=${party}`));
    return { g08, g20, bakiye: Math.round(Number(card.totals.balance) * 100), gecikmisKart: Math.round(Number(card.totals.overdueDebt) * 100), acik: acik.rows.map(row => row[6]) };
  } finally {
    await ctx.server.close();
  }
}

const AYRI = { kalemler: [["iade", "2027-01-08", 20000], ["F0", "2027-01-25", 10000]] };
function ayriKalem(r, label) {
  assert.deepEqual(r.g20.kalemler, AYRI.kalemler, `${label}: 20.01 kalemleri (ayrı 'POS İadesi 08.01' 200 + F0 100; F1 yeniden açılmaz)`);
  assert.deepEqual(r.g08.kalemler, AYRI.kalemler, `${label}: 08.01 kalemleri`);
  assert.equal(r.g08.gecikmis, 0, `${label}: 08.01 gecikmiş (iade o gün vadeli)`);
  assert.equal(r.g20.gecikmis, 20000, `${label}: 20.01 gecikmiş`);
  assert.equal(r.gecikmisKart, 20000, `${label}: cari kartı Gecikmiş`);
  assert.equal(r.bakiye, 30000, `${label}: bakiye`);
  assert.deepEqual(r.acik, ["100,00 TL"], `${label}: Açık Faturalar yalnız F0 (F1 kapalı)`);
}

describe("KTA-2 (e) — S-KC37-1 = B: kilitli / devredilmiş dönemde POS'la tahsil edilmiş faturanın yeni yıldaki iadesi ayrı kalem", { timeout: 900_000 }, () => {
  it("(i) devirsiz, kilit 31.12, POS K'den önce bankaya geçmiş", async () => ayriKalem(await duzen({ duzen: "kilitli-gecmis" }), "(i)"));
  it("(ii) devirsiz, kilit 31.12, POS K'de bekleyen", async () => ayriKalem(await duzen({ duzen: "kilitli-bekleyen" }), "(ii)"));
  for (const option of ["borc-alacak", "sadece-bakiye"]) {
    it(`(iii) devirli (${option}), POS K'den önce bankaya geçmiş — iade yeni yılda cari kartından`, async () => ayriKalem(await duzen({ duzen: "devirli-gecmis", option }), `(iii) ${option}`));
    it(`(iv) devirli (${option}), POS K'de bekleyen (KTA-X izi), tahsilat faturaya bağsız`, async () => ayriKalem(await duzen({ duzen: "devirli-bekleyen", option, bagli: false }), `(iv) ${option}`));
  }
  it("kilitsiz (gerileme — S-SUR-1 = B AYNEN): iade tahsilattan düşer, F1 kendi vadesiyle (30.12) 200 açılır", async () => {
    const r = await duzen({ duzen: "kilitsiz" });
    const beklenen = [["F1", "2026-12-30", 20000], ["F0", "2027-01-25", 10000]];
    assert.deepEqual(r.g20.kalemler, beklenen);
    assert.deepEqual(r.g08.kalemler, beklenen);
    assert.equal(r.g08.gecikmis, 20000);
    assert.equal(r.g20.gecikmis, 20000);
    assert.equal(r.bakiye, 30000);
    assert.deepEqual(r.acik, ["200,00 TL", "100,00 TL"]);
  });
});
