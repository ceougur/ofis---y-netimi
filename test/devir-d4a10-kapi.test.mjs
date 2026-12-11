// 2.5.2 D4a TUR 10 — İş 2 (DK-D4a2345 B1, YÜKSEK — hız; BM-DKD4A2345 AYNEN): devir evrakının defter satırı (routes/ledger.mjs `account:devir-cheque:<evrak>`) kapı süzgecinin evrak bazında
// sapma ölçümünde (lib/integrity.mjs chequeDriftOf) sahibine bağlanır — devir evrakı "evrak bazında eski sapma" kümesine düşmez, ona dokunan yazım SÜZGEÇLİ yoldan geçer (100 bin veride tam yol
// yazım başına ~8 sn). KAPI YOLU TESTİ: devirli dosyada evrak vade / tahsil / ciro / karşılıksız; devirsiz dosyada aynı yazımlar AYNEN süzgeçli.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, integrityOk, must } from "./banka-210-ortak.mjs";
import { K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

async function kur(side) {
  const { api, server } = side;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  server.clock.set("2026-12-06T10:00:00+03:00");
  const ids = {};
  ids.m = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Evrak Müşterisi", type: "customer" }))).id;
  ids.t = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Ciro Tedarikçisi", type: "supplier" }))).id;
  for (const [key, no, amount] of [["vade", "KP-1", "800"], ["tahsil", "KP-2", "1200"], ["ciro", "KP-3", "500"], ["karsiliksiz", "KP-4", "300"]]) {
    ids[key] = (await must(`çek ${no}`, api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: no, bank: "Akbank", accountId: ids.m, amount, issueDate: "2026-12-05", dueDate: "2027-03-04" }))).id;
  }
  server.clock.set(NOW.time);
  return ids;
}

/**
 * Dört evrak yazımı; her birinin kapı kararı SAYAÇTAN (integrity.stats().tally — süzgeç temizse "temiz", değilse tam yolun nedeni: "evrak bazında eski sapma" …). Testlerde kapı
 * doğrulama kipinde (gateVerify) temiz kararı da tam denetimle sınar — gate.path orada her zaman "full (doğrulama)" olur; süzgecin kararı sayaçtadır.
 */
async function yazimlar(side, ids) {
  const { api } = side;
  const tally = () => ({ ...(side.server.app.integrity?.stats?.().tally || {}) });
  const out = {};
  const yaz = async (label, promise) => {
    const before = tally();
    const r = await promise;
    assert.equal(r.status, 200, `${label}: ${r.status} ${JSON.stringify(r.data?.error || r.data).slice(0, 300)}`);
    const after = tally();
    out[label] = Object.keys(after).filter(key => (after[key] || 0) > (before[key] || 0)).sort().join(", ");
  };
  const current = (await must("evrak", api.get(`/api/workspace/cheques/${ids.vade}`)));
  await yaz("evrak vade", api.put(`/api/workspace/cheques/${ids.vade}`, { ...(current.cheque || current), dueDate: "2027-03-05" }));
  await yaz("evrak tahsil", api.post(`/api/workspace/cheques/${ids.tahsil}/actions`, { action: "collect", date: "2027-01-05", method: "cash", cashForce: true }));
  await yaz("evrak ciro", api.post(`/api/workspace/cheques/${ids.ciro}/actions`, { action: "endorse", date: "2027-01-05", accountId: ids.t }));
  await yaz("evrak karşılıksız", api.post(`/api/workspace/cheques/${ids.karsiliksiz}/actions`, { action: "bounce", date: "2027-01-05" }));
  out.sayac = side.server.app.integrity?.stats?.().tally || {};
  return out;
}

describe("D4a TUR 10 — İş 2: devir evrakına dokunan yazım kapıda süzgeçli yoldan geçer", () => {
  let devirsiz;
  let devirli;
  let sonuc;
  before(async () => {
    devirsiz = await boot({ now: { time: "2026-12-06T10:00:00+03:00", fixed: true } });
    const ids = await kur(devirsiz);
    const kaynak = await boot({ now: { time: "2026-12-06T10:00:00+03:00", fixed: true } });
    const idsK = await kur(kaynak);
    devirli = await devirliKur(kaynak, { K, now: { time: NOW.time, fixed: true } });
    await kaynak.server.close().catch(() => {});
    sonuc = { devirli: await yazimlar(devirli, idsK), devirsiz: await yazimlar(devirsiz, ids) };
  });
  after(async () => {
    await devirli?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
  });
  it("devirli dosyada dört evrak yazımı süzgeçli (sayaç 'temiz'); 'evrak bazında eski sapma' sayacı yok", t => {
    t.diagnostic(`KAPI ${JSON.stringify(sonuc)}`);
    for (const label of ["evrak vade", "evrak tahsil", "evrak ciro", "evrak karşılıksız"]) assert.equal(sonuc.devirli[label], "temiz", `${label}: ${sonuc.devirli[label]}`);
    assert.equal(sonuc.devirli.sayac["evrak bazında eski sapma"], undefined);
  });
  it("devirsiz dosyada aynı yazımlar AYNEN süzgeçli", () => {
    for (const label of ["evrak vade", "evrak tahsil", "evrak ciro", "evrak karşılıksız"]) assert.equal(sonuc.devirsiz[label], "temiz", `${label}: ${sonuc.devirsiz[label]}`);
    assert.equal(sonuc.devirsiz.sayac["evrak bazında eski sapma"], undefined);
  });
  it("Mutabakat yeşil (iki dosya)", async () => {
    await integrityOk(devirli.api, "devirli");
    await integrityOk(devirsiz.api, "devirsiz");
  });
});
