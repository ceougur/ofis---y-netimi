// 2.5.2 D4a TUR 5 — İş 2 (2b; tasarım docs/devir/2.5.2-DEVAM/d4a5-tasarim.md): devirle gelen (≤K tarihli, K'de açık) şüpheli alacak kaydı yeni yılda ≤K "Şüpheli Alacağa Al" ve ≤K karşılık
// maddesi ÜRETMEZ; K'deki açık tutar 128 ve karşılık 129 devrin gününde (K+1) açılış olarak gelir (N-12); carinin kartı = kontrol hesabı + 128 (M13 değişmezi; devrin cari şüpheli satırı);
// ayırıcı devrin açılış alacaklarını (kimlik devir-<yıl>-…) şüpheliden düşen tahsilat saymaz. Devirli = devirsiz: mizan 120 / 128 / 129 (6xx hareketleri devirden SONRA aynı), carinin kartı,
// şüpheli listesi, kuyruk (gecikmiş borç / şüpheli payı); Ocak'ta tahsilat, ek karşılık, Değersiz Yaz, Şüpheliden Çıkar, K+1 günü yeni Şüpheliye Al; Mutabakat yeşil.
// Tabanda (bu turdan önce): kuru koşu değişmezlerinde yeni-k-oncesi-madde (≤K "Al" / karşılık maddesi) + 128 / 129 bekleyen farkı; takas ölçüm kancasız yapılmıyordu; zorla yapılınca
// carinin kartı 128 payı kadar eksik, 128 eksiye, karşılık 644'e çözülüyor; Mutabakat doubtful:records / ledger:rule-diff kırmızı.
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3). İki devir seçeneği (Borç ve Alacakları Aktar / Bakiyeyi Aktar).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { trialBalances } from "./banka-210-hesap-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { readAll, restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { OPENING_CLASS as GL_OPENING_CLASS, OPENING_GL as GL_OPENING_GL } from "../server/lib/general-ledger.mjs";

const ACC = "/api/workspace/accounts";
const NAMES = { s: "Şüpheli Müşteri", t: "Çıkarılmış Müşteri", u: "İki Kayıtlı Müşteri" };
async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-09-01T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const ids = {};
  for (const [key, name] of Object.entries(NAMES)) ids[key] = (await must(name, api.post(ACC, { name, type: "customer", registeredOn: "2026-09-01" }))).id;
  const entry = (label, id, body) => must(label, api.post(`${ACC}/${id}/entries`, body));
  await entry("S borç", ids.s, { kind: "debt", amount: "1000", date: "2026-09-01", note: "Satış" });
  await entry("T borç", ids.t, { kind: "debt", amount: "800", date: "2026-09-01", note: "Satış" });
  await entry("U borç", ids.u, { kind: "debt", amount: "2000", date: "2026-09-01", note: "Satış" });
  clock.set("2026-12-20T10:00:00+03:00");
  const takeOf = async (label, id, body) => {
    const out = await must(label, api.post(`${ACC}/${id}/doubtful`, { reason: "lawsuit", note: "Dava", ...body }));
    return out.id || out.record?.id;
  };
  ids.sRec = await takeOf("S Şüpheliye Al", ids.s, { date: "2026-09-15", amount: "600" });
  await must("S karşılık", api.post(`${ACC}/${ids.s}/doubtful/${ids.sRec}/provision`, { date: "2026-10-01", amount: "200" }));
  await entry("S tahsilat", ids.s, { kind: "in", amount: "100", date: "2026-11-01", method: "cash", note: "Tahsilat" });
  ids.tRec = await takeOf("T Şüpheliye Al", ids.t, { date: "2026-10-01", amount: "300" });
  await must("T Şüpheliden Çıkar", api.post(`${ACC}/${ids.t}/doubtful/${ids.tRec}/release`, { date: "2026-11-15", note: "Uzlaşıldı" }));
  ids.uRec1 = await takeOf("U Şüpheliye Al 1", ids.u, { date: "2026-10-01", amount: "500" });
  ids.uRec2 = await takeOf("U Şüpheliye Al 2", ids.u, { date: "2026-11-01", amount: "400" });
  await must("U karşılık", api.post(`${ACC}/${ids.u}/doubtful/${ids.uRec1}/provision`, { date: "2026-10-05", amount: "400" }));
  await entry("U tahsilat", ids.u, { kind: "in", amount: "300", date: "2026-11-20", method: "cash", note: "Tahsilat" });
  clock.set(NOW.time);
  return ids;
}
const idsOf = side => Object.fromEntries(readAll(side.server.app.config.dbPath, "SELECT id, name FROM accounts").map(row => [row.name, row.id]));
const BALANCE_SHEET = /^(100|120|128|129)$/;
const PNL = /^(644|654|659)$/;
async function snapshot(side) {
  const tb = await trialBalances(side.api);
  const ids = idsOf(side);
  const cards = {};
  const lists = {};
  for (const name of Object.values(NAMES)) {
    const card = await must(`cari kartı ${name}`, side.api.get(`${ACC}/${ids[name]}`));
    const t = card.totals;
    cards[name] = { balance: t.balance, overdueDebt: t.overdueDebt, doubtfulQueue: t.doubtfulQueue, doubtful: card.doubtful ? { openMinor: card.doubtful.openMinor, provisionMinor: card.doubtful.provisionMinor } : null };
    const list = await must(`şüpheli listesi ${name}`, side.api.get(`${ACC}/${ids[name]}/doubtful`));
    // ≤K'de kapanmış (çıkarılmış / bitmiş) kayıt yeni yılda budanır (arşivde) — karşılaştırma açık kayıtlarla ve Ocak'ta kapananlarla (kayıt sayısı kart özetinde de bu yüzden yok).
    lists[name] = list.records.filter(item => item.status === "open" || (item.closedDate || item.closedOn || "") > "2026-12-31").map(item => ({ date: item.date, amountMinor: item.amountMinor, status: item.status, remainingMinor: item.remainingMinor, provisionMinor: item.provisionMinor, collectedMinor: item.collectedMinor, writtenOffMinor: item.writtenOffMinor }));
  }
  return {
    sheet: Object.fromEntries(Object.entries(tb).filter(([code, balance]) => BALANCE_SHEET.test(code) && balance !== 0).sort()),
    pnl: Object.fromEntries(Object.entries(tb).filter(([code]) => PNL.test(code)).sort()),
    cards,
    lists,
  };
}
const pnlDelta = (now, base) => Object.fromEntries([...new Set([...Object.keys(now), ...Object.keys(base)])].sort().map(code => [code, Math.round(((now[code] || 0) - (base[code] || 0)) * 100) / 100]).filter(([, v]) => v !== 0));
const integrity = async api => {
  const result = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
  return { ok: result.ok, red: result.checks.filter(check => !check.ok).map(check => ({ code: check.code, sample: (check.sample || []).slice(0, 3) })) };
};
// Ocak'ta iki dosyada AYNI işlemler (kayıt kimlikleri dosyaya göre — listeden tarih / tutarla bulunur).
async function january(side, step) {
  const api = side.api;
  const ids = idsOf(side);
  const recordOf = async (name, date, amountMinor) => (await must("liste", api.get(`${ACC}/${ids[name]}/doubtful`))).records.find(item => item.date === date && item.amountMinor === amountMinor)?.id;
  if (step === "tahsilat") await must("S Ocak tahsilatı", api.post(`${ACC}/${ids[NAMES.s]}/entries`, { kind: "in", amount: "150", date: "2027-01-03", method: "cash", note: "Ocak tahsilatı" }));
  if (step === "ek-karsilik") await must("S ek karşılık", api.post(`${ACC}/${ids[NAMES.s]}/doubtful/${await recordOf(NAMES.s, "2026-09-15", 60000)}/provision`, { date: "2027-01-04", amount: "100" }));
  if (step === "degersiz") await must("U Değersiz Yaz", api.post(`${ACC}/${ids[NAMES.u]}/doubtful/${await recordOf(NAMES.u, "2026-10-01", 50000)}/write-off`, { date: "2027-01-05", amount: "200", note: "Kesinleşti" }));
  if (step === "yeni-kayit") await must("S K+1 Şüpheliye Al", api.post(`${ACC}/${ids[NAMES.s]}/doubtful`, { date: "2027-01-01", amount: "100", reason: "lawsuit", note: "Yeni dava" }));
  if (step === "cikar") await must("U Şüpheliden Çıkar", api.post(`${ACC}/${ids[NAMES.u]}/doubtful/${await recordOf(NAMES.u, "2026-11-01", 40000)}/release`, { date: "2027-01-05", note: "Uzlaşıldı" }));
}

for (const option of ["borc-alacak", "sadece-bakiye"]) {
  describe(`D4a TUR 5 — 2b: devirle gelen şüpheli alacak yeni yılda K+1 açılışıyla (${option})`, () => {
    let devirsiz;
    let kaynak;
    let devirli;
    let dry;
    let started;
    let takasJob;
    let baseDevirsiz;
    let baseDevirli;
    before(async () => {
      devirsiz = await boot({ now: NOW });
      await build(devirsiz);
      kaynak = await boot({ now: NOW });
      await build(kaynak);
      dry = await applyDry(kaynak.api, { option });
      ({ started } = await startTakas(kaynak.api, { option }));
      if (started.status === 200) {
        takasJob = await waitJob(kaynak.api, started.data.id);
        if (takasJob.state === "done") devirli = await restart(kaynak);
      }
    });
    after(async () => {
      await devirsiz?.server.close().catch(() => {});
      if (devirli) await devirli.server.close().catch(() => {});
      else await kaynak?.server.close().catch(() => {});
    });

    it("açılış hesabı ve sınıfı Ana Defter'inkiyle aynı (doubtful-gl ↔ general-ledger)", async () => {
      // Dinamik içe aktarma: tabanda bu adlar yok — dosyanın öbür testleri beklenen nedenle kırmızı görünsün (ders 38).
      const gl = await import("../server/lib/doubtful-gl.mjs");
      assert.equal(gl.OPENING_GL, GL_OPENING_GL);
      assert.equal(gl.OPENING_CLASS, GL_OPENING_CLASS);
    });

    it("ön koşul (devirsiz, K+5): 120 = 2.300, 128 = 1.100, 129 = −400 (U'nun karşılığı kalana iner); Mutabakat yeşil", async () => {
      const snap = await snapshot(devirsiz);
      assert.deepEqual(snap.sheet, { 100: 400, 120: 2300, 128: 1100, 129: -400 });
      assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
    });

    it("kuru koşunun bütün değişmezleri yeşil (tabanda: yeni-k-oncesi-madde, 128 / 129 bekleyen farkı)", () => {
      const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: JSON.stringify(row.ayrinti || {}).slice(0, 600) }));
      assert.deepEqual(red, []);
    });

    it("takas başlatılır ve ölçüm kancası OLMADAN biter", () => {
      assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 800)}`);
      assert.equal(takasJob?.state, "done", JSON.stringify(takasJob?.error || takasJob?.nedenler || {}).slice(0, 1200));
    });

    it("yeni yılda: ≤K kapanmış kayıt budandı; açık kayıtlar devir izli, açık tutar / karşılık K'deki; carinin şüpheli satırı K+1 açılış", () => {
      assert.ok(devirli, "devir yapıldı");
      const file = devirli.server.app.config.dbPath;
      const records = readAll(file, "SELECT date, amount_minor AS amountMinor, status, devir_run <> '' AS devir, devir_open_minor AS openMinor, devir_provision_minor AS provisionMinor FROM doubtful_receivables ORDER BY date, amount_minor");
      assert.deepEqual(records, [
        { date: "2026-09-15", amountMinor: 60000, status: "open", devir: 1, openMinor: 50000, provisionMinor: 20000 },
        { date: "2026-10-01", amountMinor: 50000, status: "open", devir: 1, openMinor: 20000, provisionMinor: 20000 },
        { date: "2026-11-01", amountMinor: 40000, status: "open", devir: 1, openMinor: 40000, provisionMinor: 0 },
      ]);
      const lines = readAll(file, "SELECT kind, amount, date, is_opening AS opening FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY amount");
      assert.deepEqual(lines, [
        { kind: "debt", amount: 200, date: "2027-01-01", opening: 1 },
        { kind: "debt", amount: 400, date: "2027-01-01", opening: 1 },
        { kind: "debt", amount: 500, date: "2027-01-01", opening: 1 },
      ]);
    });

    it("devirli = devirsiz (devirden hemen sonra): mizan 100 / 120 / 128 / 129, carinin kartı, kuyruk, şüpheli listesi; Mutabakat yeşil", async () => {
      assert.ok(devirli, "devir yapıldı");
      baseDevirsiz = await snapshot(devirsiz);
      baseDevirli = await snapshot(devirli);
      assert.deepEqual(baseDevirli.sheet, baseDevirsiz.sheet);
      assert.deepEqual(baseDevirli.cards, baseDevirsiz.cards);
      assert.deepEqual(baseDevirli.lists, baseDevirsiz.lists);
      assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
    });

    for (const step of ["tahsilat", "ek-karsilik", "degersiz", "yeni-kayit", "cikar"]) {
      it(`Ocak'ta ${step}: iki dosyada aynı mizan (6xx hareketi dahil), kart, kuyruk, liste; Mutabakat yeşil`, async () => {
        assert.ok(devirli && baseDevirli, "devir yapıldı");
        await january(devirsiz, step);
        await january(devirli, step);
        const a = await snapshot(devirsiz);
        const b = await snapshot(devirli);
        assert.deepEqual(b.sheet, a.sheet);
        assert.deepEqual(pnlDelta(b.pnl, baseDevirli.pnl), pnlDelta(a.pnl, baseDevirsiz.pnl));
        assert.deepEqual(b.cards, a.cards);
        assert.deepEqual(b.lists, a.lists);
        assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
        assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
      });
    }
  });
}
