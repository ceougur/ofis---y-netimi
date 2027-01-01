// 2.5.2 D4c TUR 3 (İş 5 (a) — BM-K4A-2; kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"): v2.5.1'in GERÇEK koduyla, kendi API'siyle üretilmiş bir yıl verisi (test/fixtures/d4a6-v251 —
// üretici uret.mjs.txt: cariler, taksit kartı, Excel kartı, fatura (Aralık alışının KDV dönemi Ocak), evrak, banka / POS, şüpheli alacak, stok, kayıt tahsilatı, K ve K+1 satırları) İKİ ŞİRKETTE
// (001 ve 002 — aynı dosya ikisine de konur; şema 54 → 63 zincirleme göç) devir → Devri Yenile (oturumda Aralık düzeltmesi) → Devri Geri Al.
// KÂHİN (ders 5): aynı düzeltmeler devirden ÖNCE girilmiş ayrı kurulumun programın KENDİ devriyle ürettiği açılışlar; Geri Al'da göçten sonraki devir öncesi dosyanın mantıksal özeti.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Hiçbir şey yapmayan / yalnız arşivi yenileyen Yenile: açılışlar öncekiyle aynı kalır (Zincir Ürünü Bir 300 Adet / 1.200,00 ≠ kâhin 299 Adet / 1.196,00;
// POS Müşterisi'nde 300,00 borç satırı yok ≠ var) → kırmızı; düzeltmeyi iki kez yazan Yenile: 298 Adet ve iki 300,00 satırı → kırmızı; Geri Al'ı Yenile öncesi yedeğe döndüren kod: Aralık düzeltmeleri dosyada kalır → özet farklı → kırmızı; 001'de yeniden başlatmayı
// beklemeden uygulayan / hiç uygulamayan kod: yeniden başlatmadan sonraki açılışlar kâhinden farklı → kırmızı.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, ROOT, dataDigest, devirYearsOf, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, geriAl, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { acilislar, bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { atq, bitir001, oturumOf } from "./fixtures/d4c3-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "d4a6-v251");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const roots = [];
const servers = [];
const track = side => {
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const root of roots) removeTestDir(root);
});
const userVersion = file => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare("PRAGMA user_version").get().user_version;
  } finally {
    db.close();
  }
};
const mutabakat = async (api, company) => {
  const integrity = await must(`Mutabakat ${company}`, api.get(atq("/api/workspace/ledger/integrity", company)));
  return (integrity.checks || []).filter(check => !check.ok).map(check => check.code);
};

/** 001 ve 002'ye v2.5.1 dosyası (aynı fikstür); ikisi de açılır (göç 54 → 63). Dönüş: { side, second }. */
async function kur() {
  const root = mkdtempSync(path.join(tmpdir(), "d4c3-v251-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  const fixture = gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz")));
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), fixture);
  const first = track(await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV }));
  const second = (await must("002", first.api.post("/api/companies", { name: "Zincir Şirketi" }))).company.id;
  const dir2 = dataDirOf(first, second);
  const side = track(
    await restart(first, {
      whileClosed: () => {
        for (const suffix of ["", "-wal", "-shm"]) rmSync(path.join(dir2, `destekofis.sqlite${suffix}`), { force: true });
        writeFileSync(path.join(dir2, "destekofis.sqlite"), fixture);
      },
    }),
  );
  await must("002 açılışı", side.api.get(atq("/api/workspace/accounts", second)));
  return { side, second };
}
/** Aralık düzeltmeleri (stok çıkışı 1 Adet + POS Müşterisi'ne 300,00 borç). job verilirse Yenile oturumuna. */
async function duzelt(api, company, job = null) {
  const url = u => (job ? oturumOf(u, company, job) : atq(u, company));
  const { u1, m2 } = OLD.kimlikler;
  await must("Aralık stok çıkışı", api.post(url(`/api/workspace/stock/${u1}/moves`), { pay: "none", note: "Aralık düzeltmesi", kind: "out", qty: "1", date: "2026-12-15" }));
  await must("Aralık borcu", api.post(url(`/api/workspace/accounts/${m2}/entries`), { similarOk: true, kind: "debt", amount: "300", date: "2026-12-20", note: "Aralık düzeltmesi" }));
}
/** İki şirketin devri (002 hemen; 001 yeniden başlatmada). Dönüş: yeni taraf. */
async function devir(side, second) {
  const d2 = await takas(side.api, { company: second });
  assert.equal(d2.job.state, "done", `002 devri: ${JSON.stringify(d2.job.nedenler || d2.job.error || {}).slice(0, 1200)}`);
  const d1 = await takas(side.api, { company: ROOT });
  assert.equal(d1.job.state, "done", `001 devri: ${JSON.stringify(d1.job.nedenler || d1.job.error || {}).slice(0, 1200)}`);
  const next = track(await restart(side));
  assert.equal(next.server.app.stagedRestore?.ok, true, next.server.app.stagedRestore?.error);
  return next;
}

describe("D4c TUR 3 — İş 5 (a): v2.5.1'in GERÇEK verisinde (001 + 002) devir → Devri Yenile → Devri Geri Al", () => {
  const kahin = {};
  const once = {};
  const yeni = {};
  let side;
  let second;
  before(async () => {
    assert.equal(OLD.kod, "v2.5.1", "ön koşul: fikstür v2.5.1'in gerçek koduyla üretildi");
    assert.equal(OLD.surum, 54, "ön koşul: dosya şeması 54");
    // Kâhin: düzeltmeler devirden ÖNCE, programın kendi devri (iki şirket).
    const ref = await kur();
    for (const company of [ref.second, ROOT]) await duzelt(ref.side.api, company);
    const refNext = await devir(ref.side, ref.second);
    kahin[ROOT] = acilislar(liveOf(refNext, ROOT));
    kahin["002"] = acilislar(liveOf(refNext, ref.second));
    // Sınanan kurulum: düzeltmesiz devir.
    ({ side, second } = await kur());
    for (const [key, company] of [[ROOT, ROOT], ["002", second]]) {
      const live = liveOf(side, company);
      once[key] = { surum: userVersion(live), ozet: dataDigest(live), mutabakat: await mutabakat(side.api, company) };
    }
    side = await devir(side, second);
    for (const [key, company] of [[ROOT, ROOT], ["002", second]]) once[key].acilis = acilislar(liveOf(side, company));
  });

  it("ön koşul: iki şirket şema 67, Mutabakat yeşil; devir açılışları kâhinden FARKLI (ders 59: stok ve cari)", () => {
    for (const key of [ROOT, "002"]) {
      assert.equal(once[key].surum, 73, `${key} şema`); // KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67 — bekleyen POS izinin rolü) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
      assert.deepEqual(once[key].mutabakat, [], `${key} Mutabakat`);
      assert.ok(once[key].acilis.cari.length > 0 && once[key].acilis.stok.length > 0, `${key} açılış var`);
      assert.notDeepEqual(once[key].acilis.stok, kahin[key].stok, `${key} stok`);
      assert.notDeepEqual(once[key].acilis.cari, kahin[key].cari, `${key} cari`);
    }
    const ozet = acilis => ({ stok: acilis.stok.map(row => `${row.urun}|${row.qty}|${row.tutar}`), pos: acilis.cari.filter(row => row.cari === "POS Müşterisi").map(row => `${row.kind}|${row.tutar}`) });
    console.log(`V251-DERS59 ${JSON.stringify({ tz: process.env.TZ || "", once: ozet(once[ROOT].acilis), kahin: ozet(kahin[ROOT]) })}`);
  });

  it("002: Devri Yenile (oturumda Aralık düzeltmesi) → Bitir → açılışlar kâhinle AYNI, Mutabakat yeşil", async () => {
    const job = await yenileBaslat(side.api, second);
    await duzelt(side.api, second, job);
    const result = await bitir(side.api, job);
    assert.equal(result.state, "done", JSON.stringify(result.nedenler || result).slice(0, 1200));
    yeni["002"] = acilislar(liveOf(side, second));
    for (const part of ["cari", "kasa", "stok", "kdv", "fis", "kdvDetay"]) assert.deepEqual(yeni["002"][part], kahin["002"][part], `002 ${part}`);
    assert.deepEqual(await mutabakat(side.api, second), [], "002 Mutabakat");
  });

  it("001: Devri Yenile → Bitir → yeniden başlatmada uygulanır; açılışlar kâhinle AYNI, Mutabakat yeşil", async () => {
    const job = await yenileBaslat(side.api, ROOT);
    await duzelt(side.api, ROOT, job);
    const result = await bitir001(side.api, job);
    assert.equal(result.state, "done", JSON.stringify(result.nedenler || result).slice(0, 1200));
    assert.equal(result.asama, "yeniden-baslatma-bekliyor");
    side = track(await restart(side));
    assert.equal(side.server.app.stagedRestore?.ok, true, side.server.app.stagedRestore?.error);
    yeni[ROOT] = acilislar(liveOf(side, ROOT));
    for (const part of ["cari", "kasa", "stok", "kdv", "fis", "kdvDetay"]) assert.deepEqual(yeni[ROOT][part], kahin[ROOT][part], `001 ${part}`);
    assert.deepEqual(await mutabakat(side.api, ROOT), [], "001 Mutabakat");
  });

  it("Devri Geri Al (002 hemen, 001 yeniden başlatmada) → ikisi de İLK devrin öncesine (göçten sonraki dosya; düzeltmeler gider)", async () => {
    const u2 = await geriAl(side.api, { company: second, code: "002" });
    assert.equal(u2.job.state, "done", JSON.stringify(u2.job.nedenler || u2.job).slice(0, 800));
    const u1 = await geriAl(side.api, { company: ROOT, code: "001" });
    assert.equal(u1.job.state, "done", JSON.stringify(u1.job.nedenler || u1.job).slice(0, 800));
    side = track(await restart(side));
    for (const [key, company] of [[ROOT, ROOT], ["002", second]]) {
      const live = liveOf(side, company);
      assert.deepEqual(devirYearsOf(live), [], `${key} devir yılı kalmadı`);
      assert.equal(dataDigest(live), once[key].ozet, `${key}: devir öncesi özet`);
      assert.equal(side.server.app.companies.archiveOf(company, "2026"), null, `${key} arşiv kaydı`);
      assert.deepEqual(await mutabakat(side.api, company), [], `${key} Mutabakat`);
    }
    console.log(`V251-ZINCIR ${JSON.stringify({ tz: process.env.TZ || "", stok001: yeni[ROOT]?.stok?.length, cari001: yeni[ROOT]?.cari?.length, stok002: yeni["002"]?.stok?.length, cari002: yeni["002"]?.cari?.length })}`);
  });
});
