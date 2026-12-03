// 2.5.2 D4a TUR 6 — İş 1 (BM-D4A4-1 (3); tasarım docs/devir/2.5.2-DEVAM/d4a6-tasarim.md §1): kayıt (dosya) tahsilatlarının Sınıflandırılmamış Tahsilatlar (336.90) bakiyesi yeni yıla
// kayıt tahsilatı alt defterinin AÇILIŞI olarak geçer (göç 60 — payment_openings; devrin gününde, karşı 519); açılış Kayıt Tahsilatları / Kasa raporlarında Ocak hareketi SAYILMAZ;
// yeni yılda 336.90 devirli = devirsiz; kuru koşu ve takas durmaz.
// Tabanda (göç 60 yok): kuru koşunun 'devirli-devirsiz-bekleyen' değişmezi 336.90 beklenen −1.700,00 bulunan −200,00 (≤K kayıt tahsilatları budandı, bakiyenin yazılacak yeri yoktu); 519
// karşılığı +1.500,00; takas "Devir Denetimi Tutmadı" (100 bin veride +38.675.590,36).
// Senaryo (girdilerden elle — ders 5): KT-1 kaydına 10.11.2026 Kasa 1.000,00; KT-2 kaydına 15.12.2026 Kasa 500,00; KT-1 kaydına 03.01.2027 Kasa 200,00. Devirsiz: 336.90 = 1.700,00
// alacak, 100 = 1.700,00; Ocak Kayıt Tahsilatları 1 tahsilat / 200,00; Ocak Kasa girişi 200,00. Devirli yeni yılda AYNI sayılar; 336.90'ın 1.500,00'ı devrin açılışı (01.01.2027).
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3); iki TZ'de koşulur.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const JAN = "from=2027-01-01&to=2027-01-31";
async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-11-10T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  await must("KT-1 tahsilatı (Kasım)", api.post("/api/workspace/cases/KT-1/payments", { amount: "1000", date: "2026-11-10", method: "cash", note: "Kasım tahsilatı", caseTitle: "Kayıt Bir" }));
  clock.set("2026-12-15T10:00:00+03:00");
  await must("KT-2 tahsilatı (Aralık)", api.post("/api/workspace/cases/KT-2/payments", { amount: "500", date: "2026-12-15", method: "cash", note: "Aralık tahsilatı", caseTitle: "Kayıt İki" }));
  clock.set("2027-01-03T10:00:00+03:00");
  await must("KT-1 tahsilatı (Ocak)", api.post("/api/workspace/cases/KT-1/payments", { amount: "200", date: "2027-01-03", method: "cash", note: "Ocak tahsilatı", caseTitle: "Kayıt Bir" }));
  clock.set(NOW.time);
}
// 336.90 alt hesabı, 100, 519 (bakiyesi 0 olan satır karşılaştırılmaz — devirli dosyada 519'un açılış maddeleri borç = alacak).
const trialOf = async api => {
  const trial = (await must("mizan", api.get("/api/workspace/ledger"))).trial;
  const out = Object.fromEntries(trial.accounts.filter(row => /^(100|336|519)$/.test(row.code) && row.balance !== 0).map(row => [row.code, row.balance]));
  const sub = (trial.subs || trial.subAccounts || []).find(row => row.code === "336.90");
  if (sub) out["336.90"] = sub.balance;
  return out;
};
const integrity = async api => {
  const result = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
  return { ok: result.ok, red: result.checks.filter(check => !check.ok).map(check => ({ code: check.code, sample: (check.sample || []).slice(0, 3), difference: check.difference })) };
};
const summaryOf = async (api, id) => Object.fromEntries((await must(id, api.get(`/api/workspace/report-center/${id}?${JAN}`))).summary.map(([key, value]) => [key, value]));

describe("D4a TUR 6 — İş 1: kayıt tahsilatı (336.90) bakiyesi yeni yıla alt defter açılışıyla taşınır (göç 60; karşı 519)", () => {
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

  it("ön koşul (devirsiz): 100 = 1.700,00; 336 = 1.700,00 alacak; Mutabakat yeşil", async () => {
    const trial = await trialOf(devirsiz.api);
    assert.equal(trial[100], 1700);
    assert.equal(trial[336], -1700);
    assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
  });

  it("kuru koşu durmaz; BÜTÜN değişmezler yeşil (tabanda 'devirli-devirsiz-bekleyen' 336.90 beklenen −170.000 bulunan −20.000 kuruş, 519 beklenen 0 bulunan −150.000)", () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: row.ayrinti }));
    assert.deepEqual(red, []);
    assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 800));
  });

  it("takaslı devir biter ('done'); yeni yıl dosyası açılır", () => {
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    assert.equal(takasJob?.state, "done", JSON.stringify(takasJob?.nedenler || takasJob?.error || {}).slice(0, 1200));
    assert.ok(devirli, "yeni yıl dosyası açıldı");
  });

  it("yeni yıl: kayıt tahsilatı alt defterinin TEK açılışı (01.01.2027, −1.500,00, devir izli); ≤K kayıt tahsilatları budandı, Ocak tahsilatı AYNEN", () => {
    const store = devirli.app.store;
    const rows = store.all("SELECT account, sub, minor, date, devir_run AS run FROM payment_openings");
    assert.equal(rows.length, 1);
    assert.deepEqual({ account: rows[0].account, sub: rows[0].sub, minor: rows[0].minor, date: rows[0].date }, { account: "336", sub: "336.90", minor: -150000, date: "2027-01-01" });
    assert.ok(rows[0].run, "devir izli");
    assert.deepEqual(store.all("SELECT case_key AS k, amount, date FROM payments ORDER BY date").map(row => ({ ...row })), [{ k: "KT-1", amount: 200, date: "2027-01-03" }]);
  });

  it("devirli = devirsiz: mizan 100 / 336 / 336.90 (519 = 0); Mutabakat YEŞİL", async () => {
    const want = await trialOf(devirsiz.api);
    const got = await trialOf(devirli.api);
    assert.equal(got[100], want[100]);
    assert.equal(got[336], want[336]);
    if (want["336.90"] !== undefined || got["336.90"] !== undefined) assert.equal(got["336.90"], want["336.90"]);
    assert.equal(got[519] || 0, 0);
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });

  it("açılış Ocak hareketi SAYILMAZ: Kayıt Tahsilatları (Ocak) 1 tahsilat / 200,00 ve Kasa Hareketleri (Ocak) özeti devirli = devirsiz", async () => {
    const want = await summaryOf(devirsiz.api, "kayit-tahsilatlari");
    const got = await summaryOf(devirli.api, "kayit-tahsilatlari");
    assert.deepEqual(got, want);
    assert.equal(want.Tahsilat, "1");
    assert.deepEqual(await summaryOf(devirli.api, "kasa-hareketleri"), await summaryOf(devirsiz.api, "kasa-hareketleri"));
  });

  it("Yevmiye (Ocak): açılış maddesi 'Devir · Kayıt Tahsilatı Açılışı' (B 519 / A 336.90 1.500,00, 01.01.2027); kayıt tahsilatı maddesi olarak değil", async () => {
    const report = await must("yevmiye", devirli.api.get(`/api/workspace/report-center/yevmiye?${JAN}`));
    const rows = report.rows.filter(row => row.some(cell => /Kayıt Tahsilatı Açılışı/.test(String(cell))));
    assert.ok(rows.length >= 1, JSON.stringify(report.rows.slice(0, 4)).slice(0, 800));
    const text = JSON.stringify(rows);
    assert.match(text, /01\.01\.2027/);
    assert.match(text, /519/);
    assert.match(text, /336\.90|336/);
    assert.match(text, /1\.500,00/);
    // Devirsiz dosyada bu madde yok (kayıt tahsilatları kendi günlerinde).
    const plain = await must("yevmiye", devirsiz.api.get(`/api/workspace/report-center/yevmiye?${JAN}`));
    assert.equal(plain.rows.filter(row => row.some(cell => /Kayıt Tahsilatı Açılışı/.test(String(cell)))).length, 0);
  });
});
