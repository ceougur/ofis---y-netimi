// 2.5.2 D4c TUR 4 — İş 1 (BM-D4A13-1 (3), YENİ BULGU B1): 2.4.9'da kilitlenmiş ve kilitten sonra Excel kartı yüklenmiş dosyada (sınıf (a); programın GERÇEK v2.4.9 → v2.5.1 koduyla
// üretilmiş — test/fixtures/d4a13-dka611/uretim.json, sha256 ef74dd5c…) kullanıcı önerilen yolu izleyip Kural Farkı Düzeltme Fişi'ni yazınca devir DURMAZ: kuru koşu ve takaslı devir
// 'done', yeni yılın Mutabakat'ı yeşil, devirli = devirsiz (Hesap 519 / 120, Cari Mizanı, cari bakiye). Kök: devrin değişmezleri Ana Defter'i güncel kuralla BAŞTAN türetiyordu
// (devir-worker.mjs build()), plan ise karma yevmiyeyi (kilitli dönem donmuş) okuyordu — fişin düzelttiği fark değişmezlerde İKİ KEZ sayılıyordu (519 beklenen 1.800 / bulunan 4.200).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Değişmezleri baştan türetmeyle ölçen kod (taban) kuru koşuda 'stopped' — kırmızı. Planı da baştan türetmeyle kuran kod (iki taraf aynı
// yanlış) devri 'done' yapardı ama yeni yılın 519 açılışı 4.200 olurdu (devirsiz 1.800) ve 602'nin 2.400'ü kapanış fişine girerdi — 519 satırı devirsizle karşılaştırıldığı için kırmızı.
// Fişin 519 satırını başka alt hesaba / cariye bağlayan kod: Hesap Planı Mizanı'nın 519 satırı (alt hesapsız) devirsizden ayrışır — kırmızı. Ayırt edemediği: yok (kart tek, tutarlar
// 2.400 / 600 / 1.800 birbirinden ayrık).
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
const FILE = path.join(HERE, "fixtures", "d4a13-dka611", "v249-251.sqlite.gz");
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const NAME = "Haziran Öğrencisi";
const roots = [];
const sides = [];

async function open() {
  const root = mkdtempSync(path.join(tmpdir(), "d4c4-b1-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(FILE)));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
  sides.push(side);
  await side.app.context.ledger.snapshots.runPending();
  return side;
}

/** Kullanıcının yolu: Yönetim › Sistem › Kural Farkı Düzeltme Fişi — ön izlemedeki fişi kaydet. */
async function fisYaz(api) {
  const view = await must("Kural Farkı ön izleme", api.get("/api/admin/ledger/rule-diff-correction"));
  assert.equal(view.totalMinor, 240000, JSON.stringify(view).slice(0, 600));
  const posted = await api.post("/api/admin/ledger/rule-diff-correction", { requestId: "d4c4-b1-fis-00000001", digest: view.digest, confirm: true });
  assert.equal(posted.status, 200, JSON.stringify(posted.data).slice(0, 600));
  return posted.data.voucher;
}

async function view(api) {
  const q = "from=2027-01-01&to=2027-01-31";
  const hesap = (await must("Hesap Planı Mizanı", api.get(`/api/workspace/report-center/hesap-mizani?${q}`))).rows;
  const account = (await must("cariler", api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === NAME);
  const cari = (await must("Cari Mizanı", api.get(`/api/workspace/report-center/mizan?${q}`))).rows.find(row => row[1] === NAME);
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  return {
    // Bakiye ve yönü (son iki sütun): devirsizde önceki yıl 'Devir' sütununda, devirlide 01.01 açılış fişiyle dönem sütununda — bakiye aynı olmalı.
    h519: hesap.find(row => row[0] === "519")?.slice(-2) || null,
    h120: hesap.find(row => row[0] === "120")?.slice(-2) || null,
    cariBakiye: cari?.[6] ?? null,
    bakiye: account?.balance ?? null,
    mutabakat: integ.ok,
    kirmizi: (integ.failures || []).map(item => item.code),
  };
}

after(async () => {
  for (const side of sides) await side?.server?.app?.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

describe("D4c TUR 4 — B1: Kural Farkı Düzeltme Fişi'nden sonra devir durmaz (2.4.9 kilidi + kilitten sonra Excel kartı)", () => {
  it("kuru koşu ve takaslı devir done; yeni yılın Mutabakat'ı yeşil; devirli = devirsiz (519 / 120 / Cari Mizanı / bakiye)", async () => {
    const devirsiz = await open();
    const kaynak = await open();
    for (const side of [devirsiz, kaynak]) {
      const fis = await fisYaz(side.api);
      assert.deepEqual(fis.lines.map(line => [line.account, line.sub, line.party, line.debit, line.credit]), [["519", "", "", 0, 240000], ["602", "", "", 240000, 0]]);
    }
    const dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    assert.equal(dry.job?.state, "done", `kuru koşu: ${JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 1200)}`);
    const done = await takas(kaynak.api, { option: "borc-alacak" });
    assert.equal(done.job.state, "done", `takas: ${JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 1200)}`);
    const devirli = await restart(kaynak);
    sides.push(devirli);
    await devirli.app.context.ledger.snapshots.runPending();
    const a = await view(devirsiz.api);
    const b = await view(devirli.api);
    assert.equal(a.bakiye, 1800, JSON.stringify(a));
    assert.equal(b.mutabakat, true, `devirli Mutabakat: ${JSON.stringify(b.kirmizi)}`);
    assert.deepEqual(b.h519, a.h519, `519 devirli ${JSON.stringify(b.h519)} ↔ devirsiz ${JSON.stringify(a.h519)}`);
    assert.deepEqual(b.h120, a.h120, `120 devirli ${JSON.stringify(b.h120)} ↔ devirsiz ${JSON.stringify(a.h120)}`);
    assert.equal(b.cariBakiye, a.cariBakiye);
    assert.equal(b.bakiye, a.bakiye);
    assert.match(JSON.stringify(a.h519), /1\.800,00/, "519 alacak 1.800 (fiş 2.400 − Excel'de ödenen 600)");
  });
});
