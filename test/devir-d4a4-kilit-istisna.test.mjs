// 2.5.2 D4a TUR 4 — BM-D4A2-AK-2 (b) / (e): D4a TUR 2'nin Ana Defter türetmesine eklediği devir sütunlarının (plans.devir_run, plans.devir_open_minor, plan_entries.devir_run,
// cheque_events.devir_run, cheque_events.to_status, vat_openings.*) kilit izinde OLMAMASININ ve vat_openings'in devir veri damgasında SAYILMAMASININ GEREKÇESİ, testle:
// bu sütunları / tabloyu YALNIZ yıl sonu devrinin uygulayıcısı (server/lib/devir/) yazar; programın başka hiçbir yolu (rota, servis, araç) yazmaz ya da değiştirmez. Evrak olayının
// yeni durumu (to_status) yalnız EKLEMEDE yazılır — hiçbir UPDATE cheque_events onu değiştirmez. Yeni bir yazıcı eklenirse bu test KIRILIR: o zaman sütun ya kilit izine
// (lib/integrity.mjs LOCK_SQL) ya da gerekçesiyle yeniden istisnaya alınır (test/defter-kaynak-iz-250.test.mjs EXCEPTIONS, test/devir-d3-damga-kaynak.test.mjs v-5).
// Yalnız kaynak okur. SQL deyimi çok satırlı olabilir: deyim, yazma anahtar sözcüğünden dize sınırlayıcısına (" ya da `) kadar okunur; satır sonu CRLF de olabilir (ders 27).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVER = path.join(ROOT, "server");
const rel = file => path.relative(ROOT, file).split(path.sep).join("/");
const files = [];
const walk = dir => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".mjs")) files.push(full);
  }
};
walk(SERVER);

// Yazma deyimleri: anahtar sözcükten dizenin sonuna (" ya da `) kadar. Dinamik tablo adlı deyim (DELETE FROM ${table}) ayrıca: dosyada tablo adı geçiyorsa yazıcı sayılır (aşağıda).
const WRITE = /\b(INSERT(?:\s+OR\s+\w+)?\s+INTO|UPDATE|DELETE\s+FROM|REPLACE\s+INTO)\s+([\w${}]+)([^"`]*)/g;
function writesOf(text) {
  const out = [];
  for (const match of text.matchAll(WRITE)) out.push({ verb: match[1].split(/\s+/)[0].toUpperCase(), table: match[2], body: match[3] });
  return out;
}
// 2.5.2 D4a TUR 5 (2b): şüpheli kaydın devir karşılığı da (doubtful_receivables.devir_provision_minor) — türetme okur, yalnız devir uygulayıcısı yazar.
// 2.5.2 D4a TUR 6 — BİLEREK GENİŞLEDİ (İş 3; göç 62): devrin açık kaleminin tek borç sırasındaki rolü (account_entries.devir_role) da yalnız devir uygulayıcısının yazımı.
const DEVIR_COLUMNS = /\b(devir_run|devir_open_minor|devir_provision_minor|devir_role)\b/;
const ALLOWED = file => rel(file).startsWith("server/lib/devir/") || rel(file) === "server/lib/migrations.mjs";

describe("D4a TUR 4 — devir sütunlarının kilit izi / veri damgası istisnasının gerekçesi (kaynak taraması)", () => {
  it("tarama boş değil (ders 4): devir uygulayıcısının yazımları ve evrak olayının eklemesi bulunur", () => {
    const apply = writesOf(readFileSync(path.join(SERVER, "lib", "devir", "apply.mjs"), "utf8"));
    assert.ok(apply.some(w => w.verb === "UPDATE" && w.table === "plans" && /devir_open_minor/.test(w.body)), "apply.mjs: UPDATE plans SET devir_run, devir_open_minor");
    assert.ok(apply.some(w => w.verb === "INSERT" && w.table === "vat_openings"), "apply.mjs: INSERT INTO vat_openings");
    // 2.5.2 D4a TUR 6 (İş 1; göç 60): kayıt tahsilatı alt defterinin devir açılışı da yalnız devir uygulayıcısının yazımı.
    assert.ok(apply.some(w => w.verb === "INSERT" && w.table === "payment_openings"), "apply.mjs: INSERT INTO payment_openings");
    // 2.5.2 D4a TUR 6 (İş 3; göç 62 / 63): açık kalemin rolü ve KDV Özeti detayının devir açılışı.
    assert.ok(apply.some(w => w.verb === "INSERT" && w.table === "account_entries" && /devir_role/.test(w.body)), "apply.mjs: INSERT INTO account_entries (… devir_role)");
    assert.ok(apply.some(w => w.verb === "INSERT" && w.table === "vat_invoice_openings"), "apply.mjs: INSERT INTO vat_invoice_openings");
    assert.ok(apply.some(w => w.verb === "UPDATE" && w.table === "doubtful_receivables" && /devir_provision_minor/.test(w.body)), "apply.mjs: UPDATE doubtful_receivables SET devir_run, devir_open_minor, devir_provision_minor");
    assert.ok(apply.some(w => w.verb === "INSERT" && w.table === "cheque_events" && /to_status/.test(w.body) && DEVIR_COLUMNS.test(w.body)), "apply.mjs: devir olayı");
    const cheques = writesOf(readFileSync(path.join(SERVER, "routes", "cheques.mjs"), "utf8"));
    assert.ok(cheques.some(w => w.verb === "INSERT" && w.table === "cheque_events" && /to_status/.test(w.body)), "cheques.mjs: olay eklemesi to_status'u yazar");
    assert.ok(cheques.some(w => w.verb === "UPDATE" && w.table === "cheque_events"), "cheques.mjs: olay güncellemesi var (to_status'a dokunmadığı aşağıda)");
  });

  it("devir_run / devir_open_minor'ı yalnız devir uygulayıcısı yazar (lib/devir/ ve göç dışında yazma deyimi yok)", () => {
    const bad = [];
    for (const file of files) {
      if (ALLOWED(file)) continue;
      for (const w of writesOf(readFileSync(file, "utf8"))) if (DEVIR_COLUMNS.test(w.body) && w.verb !== "DELETE") bad.push(`${rel(file)}: ${w.verb} ${w.table}`);
    }
    assert.deepEqual(bad, []);
  });

  // 2.5.2 D4a TUR 6 — BİLEREK GENİŞLEDİ: payment_openings (göç 60 — kayıt tahsilatı açılışı) ve vat_invoice_openings (göç 63 — KDV Özeti detayı) da aynı gerekçeyle (yalnız devir
  // uygulayıcısı yazar).
  // 2.5.2 D4a TUR 12 — BİLEREK GENİŞLEDİ (DK B2 — BM-D4A10-1 (4)(5a)): Şirket Verisini Sıfırla (server/app.mjs resetData) KDV açılışını hareket tablosu olarak SİLER. Silme, devrin
  // yazdığı satırı değiştirmez, yalnız bütün tabloyu boşaltır (devir_run / devir_open_minor sütunlarının DELETE istisnasıyla aynı gerekçe). İstisna DAR: yalnız vat_openings, yalnız
  // app.mjs'in MOVEMENT_TABLES listesinin satırları ve yalnız app.mjs'in bütün dinamik yazımları DELETE iken (başka bir dinamik INSERT / UPDATE eklenirse istisna düşer, test kırılır).
  // 2.5.2 D4a TUR 13 — BİLEREK GENİŞLEDİ (O2 — BM-DKA611 ORTA-2; BM-D4A12-1 (3)(b)): devrin yazdığı öbür iki açılış tablosu (göç 60 payment_openings, göç 63 vat_invoice_openings) da
  // sıfırlamada silinir — aynı gerekçe, aynı dar istisna (yalnız app.mjs'in MOVEMENT_TABLES satırları, yalnız bütün dinamik yazımlar DELETE iken).
  // 2.5.5 — BİLEREK GENİŞLEDİ (göç 69): devrin borç sırası geçmişi (devir_history) aynı gerekçe, aynı dar istisna.
  const RESET_ALLOWED = new Set(["vat_openings", "payment_openings", "vat_invoice_openings", "devir_history"]);
  function resetListLines(file, text, table) {
    const out = new Set();
    if (rel(file) !== "server/app.mjs" || !RESET_ALLOWED.has(table)) return out;
    if (!writesOf(text).filter(w => w.table.includes("${")).every(w => w.verb === "DELETE")) return out;
    const lines = text.split(/\r?\n/);
    const start = lines.findIndex(line => /\bconst MOVEMENT_TABLES = \[/.test(line));
    if (start < 0) return out;
    for (let index = start; index < lines.length; index += 1) {
      out.add(index);
      if (/\];/.test(lines[index])) break;
    }
    return out;
  }
  it("sıfırlama istisnası dar (diş): app.mjs'in listesi dışında, başka tabloda ya da dinamik INSERT varken istisna yok", () => {
    const sample = 'const MOVEMENT_TABLES = ["a",\r\n  "vat_openings"];\r\nstore.run(`DELETE FROM ${table}`);\r\n';
    assert.equal(resetListLines(path.join(SERVER, "app.mjs"), sample, "vat_openings").size, 2);
    assert.equal(resetListLines(path.join(SERVER, "app.mjs"), sample, "payment_openings").size, 2);
    assert.equal(resetListLines(path.join(SERVER, "app.mjs"), sample, "vat_invoice_openings").size, 2);
    assert.equal(resetListLines(path.join(SERVER, "app.mjs"), sample, "devir_history").size, 2);
    assert.equal(resetListLines(path.join(SERVER, "app.mjs"), sample, "account_entries").size, 0, "istisna yalnız devrin yazdığı dört tablo");
    assert.equal(resetListLines(path.join(SERVER, "routes", "x.mjs"), sample, "vat_openings").size, 0);
    assert.equal(resetListLines(path.join(SERVER, "app.mjs"), `${sample}store.run(\`INSERT INTO \${table} VALUES (1)\`);`, "vat_openings").size, 0);
  });
  for (const table of ["vat_openings", "payment_openings", "vat_invoice_openings", "devir_history"]) {
    it(`${table}'i yalnız devir uygulayıcısı yazar (lib/devir/ ve göç dışında yazma deyimi ya da dinamik silme listesi yok)`, () => {
      const bad = [];
      const listed = new RegExp(`['"\`]${table}['"\`]`);
      for (const file of files) {
        if (ALLOWED(file)) continue;
        const text = readFileSync(file, "utf8");
        for (const w of writesOf(text)) if (w.table === table) bad.push(`${rel(file)}: ${w.verb}`);
        // Dinamik tablo adıyla yazan dosya (ör. DELETE FROM ${table}) tablo adını bir listede taşır: tablo adı geçen satırda okuma dışı bir şey varsa yazıcı sayılır.
        if (writesOf(text).some(w => w.table.includes("${"))) {
          const reset = resetListLines(file, text, table);
          text.split(/\r?\n/).forEach((line, index) => {
            if (listed.test(line) && !reset.has(index)) bad.push(`${rel(file)}:${index + 1} (dinamik yazıcının tablo listesi)`);
          });
        }
      }
      assert.deepEqual(bad, []);
    });
  }

  it("evrak olayının yeni durumu (to_status) yalnız eklemede yazılır: hiçbir UPDATE cheque_events to_status'a ya da devir_run'a dokunmaz", () => {
    const bad = [];
    for (const file of files) for (const w of writesOf(readFileSync(file, "utf8"))) if (w.verb === "UPDATE" && w.table === "cheque_events" && /\b(to_status|devir_run)\b/.test(w.body)) bad.push(`${rel(file)}: ${w.body.slice(0, 120)}`);
    assert.deepEqual(bad, []);
  });

  it("ders 27 / diş: tarayıcı çok satırlı ve CRLF'li deyimi bulur; eklenen bir yazıcı yakalanır", () => {
    const sample = 'x();\r\n    store.run(`UPDATE plans\r\n      SET devir_open_minor = ? WHERE id = ?`, 1, 2);\r\n    store.run("UPDATE cheque_events SET to_status = ? WHERE id = ?");\r\n';
    const found = writesOf(sample);
    assert.equal(found.length, 2);
    assert.ok(DEVIR_COLUMNS.test(found[0].body), "çok satırlı UPDATE plans gövdesi devir_open_minor'ı içerir");
    assert.ok(/to_status/.test(found[1].body), "UPDATE cheque_events gövdesi to_status'u içerir");
  });
});
