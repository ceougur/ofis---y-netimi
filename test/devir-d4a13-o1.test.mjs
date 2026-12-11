// 2.5.2 D4a TUR 13 — O1 (KULLANICI KARARI S-DKA611-1 = A, BM-SORU-13; bulgu BM-DKA611 ORTA-1): 2.5.0'dan ÖNCE (2.4.9 kuralıyla) kilitlenmiş dönemde Kayıt Tarihi bulunan Excel / tablo
// kartında "Excel'de ödenmiş" kısım cari tarafta da YÜKLEME GÜNÜNDE kalır (kilitli dönemin Cari Ekstresi ve Cari Mizanı 2.5.1'deki gibi, Ana Defter'le uyumlu); öbür kartlarda S-SUR7-2 = A
// düzeni (Kayıt Tarihi'nde) sürer. Veri programın GERÇEK eski koduyla üretildi (test/fixtures/d4a13-dka611/uretim.json): (a) v2.4.9'da yüklenip kilitlenmiş, v2.5.1'de açılmış dosya;
// (b) doğrudan v2.5.1'de yüklenip kilitlenmiş dosya. Beklenen sayılar ana oturumun ölçümü (kâhin: v2.5.1'in gerçek kodunun okuması — sınıf (a); taban kodunun okuması — sınıf (b)).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Ayrım yapmayan kod (her kart Kayıt Tarihi'nde — taban) sınıf (a)'da kırmızı (30.11 Cari Mizanı Alacak 600 / bakiye 1.800 ↔ 120 2.400);
// her kartı eski yerde tutan kod (yükleme gününde — 2.5.1) sınıf (b)'de kırmızı (30.11 Alacak 0 / 2.400 ↔ 120 1.800). İki sınıfın kartı, tutarı ve günleri AYNI; yalnız kilidin kuralı ayrışır.
// Devirli dosyada (programın KENDİ devri) iki sınıfta da cari tarafı devirli = devirsiz.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "d4a13-dka611");
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const DEC = { time: "2026-12-05T10:00:00+03:00", fixed: true };
const NAME = "Haziran Öğrencisi";
const roots = [];
const sides = [];

async function open(file, now) {
  const root = mkdtempSync(path.join(tmpdir(), "d4a13-o1-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, file))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now, env: ENV });
  sides.push(side);
  await settle(side);
  return side;
}

/** Açılışın bekleyen dondurması (app.mjs: setImmediate → snapshots.runPending) bitene kadar beklenir: Mutabakat'ın "Kural Değişikliği Farkı" denetimi ancak dondurma bitince
 * görünür; beklenmezse sonuç yarışa bağlı (CI #1161 Linux Node 24: dondurma okumadan önce bitti → ok = false; yerelde bitmeden okundu → ok = true). BM-CI1161-1. */
async function settle(side) {
  await side.app.context.ledger.snapshots.runPending();
}

/** Cari Mizanı (Alacak · Bakiye) ve Hesap 120 (Alacak · Bakiye) — 30.06 / 30.11 / 31.12; kilitli dönemin Cari Ekstresi'nde açılış satırı; cari kartında Excel açılışının günü. */
async function read(api) {
  const out = {};
  for (const to of ["2026-06-30", "2026-11-30", "2026-12-31"]) {
    const q = `from=2026-01-01&to=${to}`;
    const cari = (await must("Cari Mizanı", api.get(`/api/workspace/report-center/mizan?${q}`))).rows.find(row => row[1] === NAME);
    const hesap = (await must("Hesap Planı Mizanı", api.get(`/api/workspace/report-center/hesap-mizani?${q}`))).rows.find(row => row[0] === "120");
    out[to] = { cari: [cari[5], cari[6]], hesap120: [hesap[4], hesap[5]] };
  }
  const account = (await must("cariler", api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === NAME);
  const ekstre = await must("Cari Ekstre", api.get(`/api/workspace/report-center/cari-ekstre?from=2026-01-01&to=2026-11-30&account=${account.id}`));
  out.ekstreAcilis = ekstre.rows.filter(row => /Açılış/.test(String(row[1]))).map(row => [row[0], row[4]]);
  const card = await must("cari kartı", api.get(`/api/workspace/accounts/${account.id}`));
  out.acilisGunu = (card.ledger || []).filter(line => line.kind === "plan-in").map(line => line.date);
  out.bakiye = account.balance;
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  // Başarısız denetimler (kod · fark): sınıf (a)'da 2.4.9 kuralıyla donmuş dönemin Kural Değişikliği Farkı UYARISI beklenir (2.5.1'in gerçek kodunda da aynı — BM-CI1161-1).
  out.mutabakat = (integ.failures || []).map(item => [item.code, item.difference ?? null]);
  return out;
}

after(async () => {
  for (const side of sides) await side?.server?.app?.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

describe("D4a TUR 13 — O1: 2.4.9'da kilitlenmiş dönemin Excel kartı cari tarafta eski yerinde (S-DKA611-1 = A)", () => {
  it("sınıf (a) — v2.4.9'da yüklenip kilitlenmiş, v2.5.1'den geçmiş dosya: kilitli dönemde Cari Mizanı = Hesap 120 (2.5.1'deki gibi)", async () => {
    const side = await open("v249-251.sqlite.gz", DEC);
    const got = await read(side.api);
    assert.deepEqual(got["2026-06-30"], { cari: ["0,00 TL", "2.400,00 TL"], hesap120: ["0,00 TL", "2.400,00 TL"] }, JSON.stringify(got));
    assert.deepEqual(got["2026-11-30"], { cari: ["0,00 TL", "2.400,00 TL"], hesap120: ["0,00 TL", "2.400,00 TL"] }, JSON.stringify(got));
    assert.deepEqual(got["2026-12-31"], { cari: ["600,00 TL", "1.800,00 TL"], hesap120: ["600,00 TL", "1.800,00 TL"] }, JSON.stringify(got));
    assert.deepEqual(got.ekstreAcilis, [], "kilitli dönemin Cari Ekstresi'nde 'Açılış (devir) · 1. taksit' satırı YOK");
    assert.deepEqual(got.acilisGunu, ["2026-12-03"], "Excel açılışı cari kartında yükleme gününde");
    assert.equal(got.bakiye, 1800);
    // 2.4.9 kuralıyla donmuş dönem (Excel açılışının karşılığı 602) ↔ bugünkü kural (519): yalnız Kural Değişikliği Farkı uyarısı, 2.400 TL — v2.5.1'in gerçek kodunda AYNI
    // (dondurma bittikten sonra okunduğunda); kullanıcı Kural Farkı Düzeltme Fişi ile kapatır. Başka başarısız denetim yok.
    assert.deepEqual(got.mutabakat, [["ledger:rule-diff", 2400]]);
  });
  it("sınıf (b) — doğrudan v2.5.1'de yüklenip kilitlenmiş dosya: her tarihte Cari Mizanı = Hesap 120 1.800 (S-SUR7-2 = A AYNEN)", async () => {
    const side = await open("v251.sqlite.gz", DEC);
    const got = await read(side.api);
    for (const to of ["2026-06-30", "2026-11-30", "2026-12-31"]) assert.deepEqual(got[to], { cari: ["600,00 TL", "1.800,00 TL"], hesap120: ["0,00 TL", "1.800,00 TL"] }, `${to}: ${JSON.stringify(got)}`);
    assert.deepEqual(got.ekstreAcilis, [["15.06.2026", "600,00 TL"]]);
    assert.deepEqual(got.acilisGunu, ["2026-06-15"], "Excel açılışı Kayıt Tarihi'nde");
    assert.equal(got.bakiye, 1800);
    assert.deepEqual(got.mutabakat, []);
  });
  // Sınıf (a) devirde: 2.4.9 kuralıyla donmuş dönemin Kural Değişikliği Farkı devri durdurur (S-3 = A); Kural Farkı Düzeltme Fişi yazıldıktan sonra kuru koşu 'Devir Denetimi Tutmadı'
  // (519 beklenen 1.800 ↔ bulunan 4.200) ile duruyor — tabanda da AYNI (bu turun değişikliğinden bağımsız; D4a TUR 13 raporu 'YENİ BULGU' — sonraki devir turuna). Bu yüzden devirli
  // karşılaştırma yalnız sınıf (b)'de; sınıf (a)'nın devri bulgu kapanınca bu teste eklenir.
  for (const [file, label] of [["v251.sqlite.gz", "(b)"]]) {
    it(`sınıf ${label} — programın KENDİ devrinden sonra cari tarafı devirli = devirsiz`, async () => {
      const devirsiz = await open(file, NOW);
      const kaynak = await open(file, NOW);
      const dry = await applyDry(kaynak.api, { option: "borc-alacak" });
      assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 900));
      const done = await takas(kaynak.api);
      assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 900));
      const devirli = await restart(kaynak);
      sides.push(devirli);
      await settle(devirli);
      const view = async api => {
        const account = (await must("cariler", api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === NAME);
        const card = await must("cari kartı", api.get(`/api/workspace/accounts/${account.id}`));
        const mizan = (await must("Cari Mizanı", api.get("/api/workspace/report-center/mizan?from=2027-01-01&to=2027-01-31"))).rows.find(row => row[1] === NAME);
        const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
        return { bakiye: account.balance, kart: card.totals?.balance, mizanBakiye: mizan?.[6], mutabakat: integ.ok };
      };
      const a = await view(devirsiz.api);
      const b = await view(devirli.api);
      assert.deepEqual(b, a, `devirli ${JSON.stringify(b)} ↔ devirsiz ${JSON.stringify(a)}`);
      assert.equal(a.bakiye, 1800);
    });
  }
});
