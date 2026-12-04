// 2.5.2 D4a TUR 2 — görev 8 (BM-DKDV (4) ölçümü): içe aktarma kaydının (plan_imports) devirdeki günü programın YEREL günüdür.
// Ölçüm (olc-planimp, iki saat dilimi): 01.01.2027 00:30 İstanbul'da (= 31.12.2026 21:30 UTC) yapılan Excel kart yüklemesi — kartın Kayıt Tarihi 01.01.2027, programın günü 01.01.2027 —
// ama kayıt UTC günüyle (substr(created_at, 1, 10) = 31.12.2026) arşiv yılına sayılıyor, yeni yıl dosyasından budanıyordu (yüklemenin Geri Al kaydı kayboluyordu).
// Düzeltme: lib/devir/plan-reader.mjs PLAN_IMPORT_DAY (sınıflama, ön izleme sayısı) + lib/devir/apply.mjs iki budama aynı ifadeyle. Beklenen her saat diliminde programın kendi gününden
// (period.today) — kâhin: "kayıt hangi günde yapıldıysa o yılın" (yerel gün; ders 13, 22). Sahte saat (NOW sabit).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { DEVIR_TABLE_CLASSES } from "../server/lib/devir/plan-reader.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const K = "2026-12-31";
const NOW = "2027-01-01T00:30:00+03:00";
const ROLES = { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" };
const HEAD = ["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"];
// Sınıflamanın KENDİ ifadesi (plan okuyucu tablosundan; eski kodda da okunur — kırmızının nedeni gün farkı olsun, eksik dışa aktarım değil).
const PLAN_IMPORT_DAY = DEVIR_TABLE_CLASSES.plan_imports.date;

describe("D4a tur 2 — içe aktarma kaydının devir günü yerel gün (01.01 00:30 İstanbul)", () => {
  let server;
  before(async () => {
    server = await startTestServer({ now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    const api = await loginAdmin(server);
    const res = await api.post("/api/workspace/plans/import", { matrix: [HEAD, ["Gece Yükleyen", "900", "3", "15.01.2027", "0", ""]], headerAt: 0, roles: ROLES, fileName: "gece.xlsx", linkRecords: false });
    assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 300));
  });
  after(() => server?.close());

  it("sınıflama ifadesi tek yerde: plan okuyucu ve uygulayıcı PLAN_IMPORT_DAY", () => {
    assert.equal(PLAN_IMPORT_DAY, "date(created_at, 'localtime')");
    const apply = readFileSync(path.join(HERE, "..", "server", "lib", "devir", "apply.mjs"), "utf8").split(/\r?\n/);
    const prunes = apply.filter(line => line.includes('del("plan_imports"'));
    assert.equal(prunes.length, 2);
    assert.ok(prunes.every(line => line.includes("${PLAN_IMPORT_DAY}")), prunes.join(" | "));
  });

  it("kaydın devir günü = programın günü = kartın Kayıt Tarihi (her saat diliminde); arşiv yılına sayılması bu güne göre", () => {
    const store = server.app.store;
    const today = server.app.period.today();
    const row = store.get(`SELECT ${PLAN_IMPORT_DAY} AS day, created_at AS at FROM plan_imports`);
    assert.equal(row.day, today, `damga ${row.at}`);
    assert.equal(store.get("SELECT registered_on AS reg FROM plans").reg, today);
    const archived = store.get(`SELECT COUNT(*) AS n FROM plan_imports WHERE ${PLAN_IMPORT_DAY} <= ?`, K).n;
    assert.equal(archived, today <= K ? 1 : 0, `programın günü ${today}`);
    if (process.env.TZ === "Europe/Istanbul") assert.equal(archived, 0, "İstanbul: 01.01.2027 yüklemesi yeni yılda kalır");
  });
});
