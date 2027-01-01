// 2.5.7 K1 — Değişiklik Geçmişi ve Hata Kaydı'nın yaşamı: göç 70 (yalnız ekleyici, eşgüçlü), geri yüklenen yedek, daha yeni sürümlü şirket, devir (arşiv yılı yalnız okunur, yeni yılda sürer).
// ESKİ KODDA (v2.5.6) KIRMIZI: göç 70 ve error_log yok; ?page= ile sayfa nesnesi dönmez; arşivde /audit/where 404.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Arşivde ya da yeni şemalı şirkette hata yazan: dosya satır sayısı aynı kalır. Devirde tabloyu yeni yılda ya da arşivde boşaltan: iki dosyada da eski satır.
// Yedeğe almayan: geri yüklemeden sonra yedekteki satır vardır, sonraki satır yoktur.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";
import { createStore } from "../server/lib/db.mjs";
import { LATEST_VERSION, MIGRATIONS, runMigrations } from "../server/lib/migrations.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { K, YEAR, at, basicScenario, readAll, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, loginAdmin, startTestServer } from "./helpers.mjs";

const W = "/api/workspace";
const veri = async (ad, promise) => {
  const response = await promise;
  assert.equal(response.status, 200, `${ad}: ${JSON.stringify(response.data)?.slice(0, 400)}`);
  return response.data?.data ?? response.data;
};
const sessiz = { info() {}, warn() {}, error() {}, debug() {} };
const sides = [];
after(async () => {
  for (const close of sides) await close().catch(() => {});
});

describe("2.5.7 K1 — göç 70", () => {
  const goc = MIGRATIONS.find(item => item.version === 70);
  it("eski dosyaya eklenir, hiçbir eski tablo ve satır değişmez; ikinci koşu ve yarım kalmış dosya sorunsuz", () => {
    assert.equal(LATEST_VERSION, 73); //2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    const store = createStore(new DatabaseSync(":memory:"));
    runMigrations(store);
    store.exec("DROP TABLE error_log; PRAGMA user_version = 69");
    store.run("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES ('e1', 'invoice.deleted', 'f1', 'u1', 'Bir', '{}', '2026-01-01T00:00:00.000Z')");
    const sema = () => store.all("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE '%error_log%' ORDER BY type, name");
    const once = sema();
    runMigrations(store);
    assert.deepEqual([store.get("PRAGMA user_version").user_version, sema()], [73, once]); //2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    assert.equal(store.get("SELECT payload_json AS p FROM audit_events WHERE id = 'e1'").p, "{}");
    // Yarım: tablo var, dizin yok.
    store.exec("DROP INDEX idx_error_log_sig");
    goc.up(store);
    goc.up(store);
    assert.deepEqual(store.all("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'error_log' AND sql IS NOT NULL ORDER BY name").map(row => row.name), ["idx_error_log_last", "idx_error_log_sig"]);
    // Silinenler'in ref dizini: geçmiş satırının adı silinen belgeden okunur; dizinsizken 10.000 silmenin Excel'i programı 11 sn bekletiyordu.
    store.exec("DROP INDEX idx_trash_ref");
    goc.up(store);
    assert.match(store.all("EXPLAIN QUERY PLAN SELECT kind, title, detail, payload_json FROM trash WHERE ref = ? ORDER BY rowid DESC LIMIT 1", "x").map(row => row.detail).join(), /USING INDEX idx_trash_ref/);
    assert.deepEqual(store.all("SELECT * FROM error_log"), []);
  });
});

describe("2.5.7 K1 — geri yüklenen yedek ve yeni sürümlü şirket", () => {
  it("002 yedekten döner: yedekteki silme ve hata satırı okunur, sonrakiler yoktur; geri yüklemenin kendisi geçmişte", async () => {
    const server = await startTestServer({ now: { time: "2026-12-26T14:32:00", fixed: true }, log: sessiz });
    sides.push(() => server.close());
    const admin = await loginAdmin(server);
    const { company: ikinci } = await veri("şirket", admin.post("/api/companies", { name: "İkinci Ltd", code: "002" }));
    const w = url => `${url}${url.includes("?") ? "&" : "?"}hofCompany=${ikinci.id}`;
    const cari = async ad => (await veri(ad, admin.post(w(`${W}/accounts`), { name: ad, type: "customer" }))).id;
    const sil = async ad => veri("sil", admin.del(w(`${W}/accounts/${await cari(ad)}`)));
    await sil("Yedekten Önce");
    const dolu = await cari("Hareketli");
    await veri("borç", admin.post(w(`${W}/accounts/${dolu}/entries`), { kind: "debt", amount: "5", date: "2026-12-01" }));
    assert.equal((await admin.del(w(`${W}/accounts/${dolu}`))).status, 409);
    await veri("yedek al", admin.post("/api/admin/backups", { company: ikinci.id }));
    const yedekler = await veri("yedekler", admin.get("/api/admin/backups"));
    const yedek = JSON.stringify(yedekler).match(/destekofis-002-[^"\\/]*?\.sqlite/)[0];
    await sil("Yedekten Sonra");
    await veri("geri yükle", admin.post("/api/admin/backups/restore", { name: yedek, company: ikinci.id, confirm: "002", password: ADMIN_PASSWORD }));
    const satirlar = (await veri("geçmiş", admin.get(w("/api/admin/audit?page=1&type=silmeler")))).rows;
    assert.ok(satirlar.some(row => row.detail.startsWith("Yedekten Önce")), JSON.stringify(satirlar.map(row => row.detail)));
    assert.ok(!satirlar.some(row => row.detail.startsWith("Yedekten Sonra")));
    const hatalar = await veri("hatalar", admin.get(w("/api/admin/audit/errors")));
    assert.deepEqual(hatalar.map(row => [row.kind, row.count]), [["refused", 1]]);
    // Sürüm kapısı: 002 daha yeni sürümle açılmış (user_version büyük) → geçmiş okunur, Hata Kaydı yazılmaz.
    const { dataDir, backupDir } = server;
    await server.app.close();
    const yol = `${dataDir}/sirketler/002/destekofis.sqlite`;
    const db = new DatabaseSync(yol);
    db.exec(`PRAGMA user_version = ${LATEST_VERSION + 1}`);
    db.close();
    const yeni = await startTestServer({ dataDir, backupDir, now: { time: "2026-12-26T15:00:00", fixed: true }, log: sessiz });
    sides.push(() => yeni.close());
    const a2 = await loginAdmin(yeni);
    assert.ok((await veri("okunur", a2.get(w("/api/admin/audit?page=1&type=silmeler")))).rows.length >= 1);
    assert.equal((await a2.del(w(`${W}/accounts/${dolu}`))).status, 409);
    assert.deepEqual((await veri("hatalar", a2.get(w("/api/admin/audit/errors")))).map(row => row.count), [1]);
  });
});

describe("2.5.7 K1 — devir: arşiv yılı yalnız okunur, yeni yılda geçmiş ve Hata Kaydı sürer", () => {
  it("arşivde sayfa / arama / nerede / Excel / Destek Dosyası okunur ve arşiv dosyası değişmez; yeni yılda aynı satırlar", async () => {
    let side = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    sides.push(() => side.server.app.close());
    const { api } = side;
    const ids = await basicScenario(api);
    const silinen = await veri("cari", api.post(`${W}/accounts`, { name: "Aralıkta Silinen", type: "customer" }));
    await veri("sil", api.del(`${W}/accounts/${silinen.id}`));
    assert.equal((await api.del(`${W}/accounts/${ids.c}`)).status, 409);
    const { job } = await takas(api);
    assert.ok(["done", "restarting", "restart"].includes(job.state) || job.takas, JSON.stringify(job).slice(0, 600));
    side = await restart(side);
    sides.push(() => side.server.app.close());
    const arsivli = url => `${at(url)}${url.includes("?") ? "&" : "?"}hofArchive=${YEAR}`;
    for (const [ad, adres] of [["arşiv", arsivli], ["yeni yıl", url => url]]) {
      const sayfa = await veri(ad, side.api.get(adres("/api/admin/audit?page=1&type=silmeler&q=aral%C4%B1kta")));
      assert.deepEqual([sayfa.total, sayfa.rows[0].label], [1, "Cariyi sildi"], ad);
      const { answers } = await veri(ad, side.api.get(adres("/api/admin/audit/where?q=aral%C4%B1kta")));
      assert.match(answers[0].text, /^Cari Aralıkta Silinen .* silindi\.$/, ad);
      assert.equal((await veri(ad, side.api.get(adres("/api/admin/audit/errors")))).length, 1, ad);
      const excel = await side.api.get(adres("/api/admin/audit/export.xlsx"));
      assert.equal(excel.status, 200, ad);
      assert.equal((await side.api.get(adres("/api/admin/audit/support.xlsx"))).status, 200, ad);
    }
    // Arşivde reddedilen silme ve indirme arşiv dosyasına satır eklemez.
    const { archiveFileOf } = await import("../server/lib/devir/archives.mjs");
    const { dataDirOf } = await import("./fixtures/devir-d4c1-ortak.mjs");
    const dosya = archiveFileOf(dataDirOf(side, "sirket-001"), YEAR);
    const say = () => readAll(dosya, "SELECT (SELECT COUNT(*) FROM audit_events) AS iz, (SELECT COUNT(*) FROM error_log) AS hata")[0];
    const once = say();
    assert.ok((await side.api.del(arsivli(`${W}/accounts/${ids.c}`))).status >= 400);
    assert.deepEqual(say(), once);
    assert.equal(once.hata, 1);
    assert.ok(K.startsWith(YEAR));
  });
});
