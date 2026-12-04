// 2.5.2 D4a TUR 5 — İş 5 (S-DKDV-1 = B; kullanıcı 03.12.2026 BM-SORU-1, AYNEN: "Açılış Eşleştirme ile yıl içinde 590'a yazılan tutar YILIN kârının parçası: arşivde 590 dahil, devir
// denetimi planın dönem sonucunu 590 / 591 açılışıyla birlikte karşılaştırır, tutar yeni yıla geçmiş yıl kârı olarak geçer").
// Tabanda: kuru koşu "Devir Denetimi Tutmadı" — değişmez 'arsiv-donem-sonucu' beklenen −12.373,00 bulunan −22.373,00 (Mutabakat yeşilken çıkmaz; devir birleşiminin dar kontrolü ORTA-6).
// Senaryo (dar kontrolün örneği): program 01.02.2026'da kullanılmaya başlanır; Kasa açılışı 50.000,00 (519'a); Açılış Eşleştirme 500'e 40.000,00 + 590'a 10.000,00; yıl içinde
// Borç Yaz 12.373,00 (602.90 — dönem sonucu kâr 12.373,00). BEKLENEN SAYILAR girdilerden elle (ders 5): arşivde 590 = 10.000 + 12.373 = 22.373,00 alacak; yeni yılda 590 açılışı
// 22.373,00 alacak (S-1 = A — aynen); 500 = 40.000,00, Kasa 50.000,00, cari 12.373,00 devirsizle aynı.
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3); iki TZ'de koşulur.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

let seq = 0;
const rid = () => `d4a5-donem-${process.pid}-${String(++seq).padStart(4, "0")}`;
async function build(side, variant = "esles") {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-02-01T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  await must("Kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "50.000", date: "2026-02-01" }));
  const cari = (await must("cari", api.post("/api/workspace/accounts", { name: "Eşleştirme Müşterisi", type: "customer", registeredOn: "2026-02-01" }))).id;
  const match = await must("Açılış Eşleştirme", api.post("/api/admin/ledger/opening-match", {
    requestId: rid(), date: "2026-02-01", confirm: true, lines: [{ account: "500", side: "credit", amount: "40.000" }, { account: "590", side: "credit", amount: "10.000" }],
  }));
  assert.equal(match.afterMinor, 0, "519 eşleştirmeyle sıfırlandı");
  if (variant === "ters") {
    // Eşleştirme ters kaydedilir (590 → 0, 519 yine 50.000), sonra 519 yalnız 500'e eşleştirilir: arşivde 590 = yalnız dönem sonucu 12.373,00.
    await must("eşleştirmeyi ters kaydet", api.post(`/api/admin/ledger/vouchers/${match.voucher.id}/reverse`, { requestId: rid() }));
    const again = await must("yeniden eşleştirme (yalnız 500)", api.post("/api/admin/ledger/opening-match", { requestId: rid(), date: "2026-02-01", confirm: true, lines: [{ account: "500", side: "credit", amount: "50.000" }] }));
    assert.equal(again.afterMinor, 0);
  }
  clock.set("2026-06-01T10:00:00+03:00");
  await must("Borç Yaz", api.post(`/api/workspace/accounts/${cari}/entries`, { kind: "debt", amount: "12.373", date: "2026-06-01", note: "Hizmet" }));
  clock.set(NOW.time);
}
const trialOf = async api => Object.fromEntries((await must("mizan", api.get("/api/workspace/ledger"))).trial.accounts.filter(row => /^(100|120|500|519|590|591|602)$/.test(row.code) && row.balance !== 0).map(row => [row.code, row.balance]));
const integrity = async api => {
  const result = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
  return { ok: result.ok, red: result.checks.filter(check => !check.ok).map(check => check.code) };
};

describe("D4a TUR 5 — S-DKDV-1 = B: Açılış Eşleştirme ile 590'a yazılan tutar yılın kârının parçası; devir denetimi dönem sonucunu bu açılışla birlikte karşılaştırır", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let started;
  let takasJob;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz);
    kaynak = await boot({ now: NOW });
    await build(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    ({ started } = await startTakas(kaynak.api));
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

  it("ön koşul (devirsiz): 590 = 10.000,00 alacak, 602 = 12.373,00 alacak, 500 = 40.000,00 alacak, 519 = 0; Mutabakat yeşil", async () => {
    assert.deepEqual(await trialOf(devirsiz.api), { 100: 50000, 120: 12373, 500: -40000, 590: -10000, 602: -12373 });
    assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
  });

  it("kuru koşu durmaz ve bütün değişmezleri yeşil (tabanda: 'arsiv-donem-sonucu' beklenen −1.237.300 bulunan −2.237.300 kuruş)", () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: row.ayrinti }));
    assert.deepEqual(red, []);
    assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 800));
    const row = (dry.job?.sonuc?.degismezler || []).find(item => item.kod === "arsiv-donem-sonucu");
    assert.ok(row && row.ok, `değişmez koşuldu: ${JSON.stringify(row)}`);
  });

  it("takaslı devir biter; yeni yılda 590 açılışı 22.373,00 alacak (eşleştirme 10.000 + dönem sonucu 12.373), 602 yok; öbür bilanço hesapları devirsizle aynı; Mutabakat yeşil", async () => {
    assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
    assert.equal(takasJob?.state, "done", JSON.stringify(takasJob?.error || takasJob?.nedenler || {}).slice(0, 1200));
    assert.ok(devirli, "devir yapıldı");
    const yeni = await trialOf(devirli.api);
    const eski = await trialOf(devirsiz.api);
    assert.equal(yeni[590], -22373, JSON.stringify(yeni));
    assert.equal(yeni[602], undefined, "gelir hesabı yeni yıla açılmaz");
    assert.equal(yeni[590], eski[590] + eski[602], "devirli 590 = devirsiz 590 + dönem sonucu");
    for (const code of ["100", "120", "500"]) assert.equal(yeni[code], eski[code], `hesap ${code}`);
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });
});

describe("D4a TUR 5 — S-DKDV-1 = B: ters kaydedilmiş Açılış Eşleştirme sayılmaz (ters kaydıyla birlikte 0); 590 yalnız dönem sonucu", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let started;
  let takasJob;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz, "ters");
    kaynak = await boot({ now: NOW });
    await build(kaynak, "ters");
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    ({ started } = await startTakas(kaynak.api));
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

  it("ön koşul (devirsiz): 590 = 0 (ters kayıtla), 500 = 50.000,00 alacak; Mutabakat yeşil", async () => {
    assert.deepEqual(await trialOf(devirsiz.api), { 100: 50000, 120: 12373, 500: -50000, 602: -12373 });
    assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
  });

  it("kuru koşu bütün değişmezleri yeşil; takaslı devir biter; yeni yılda 590 = 12.373,00 alacak (yalnız dönem sonucu)", async () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: row.ayrinti }));
    assert.deepEqual(red, []);
    assert.equal(takasJob?.state, "done", JSON.stringify(takasJob?.error || takasJob?.nedenler || {}).slice(0, 1200));
    assert.ok(devirli, "devir yapıldı");
    const yeni = await trialOf(devirli.api);
    assert.equal(yeni[590], -12373, JSON.stringify(yeni));
    assert.equal(yeni[500], -50000);
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });
});
