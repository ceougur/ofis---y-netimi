// 2.5.7 K1 (a) — işlem geçmişine yazılan her türün Türkçe adı var. Kaynak taraması: server/ altında izi yazan BÜTÜN yerler bulunur (audit(…), trace(…), audit: { type }, auditEntry,
// INSERT INTO audit_events, türü parametreyle taşıyan sarmalayıcılar); tür değişmez metinse adı aranır, şablonsa (`cheque.${action}`) AUDIT_TEMPLATES'ten bütün değerleri, değişkense kaynağı.
// ESKİ KODDA (v2.5.6) KIRMIZI: lib/audit-catalog.mjs yok; admin.js EVENT_LABELS 316 türün 170'ten çoğunu bilmiyordu.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? Yeni türü tanınmayan bir değişkenle yazan kod: taranamayan çağrı "ÇÖZÜLEMEDİ" sayılır ve kırmızı olur (aşağıda dişi denenir).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { AUDIT_GROUPS, AUDIT_LABELS, AUDIT_TEMPLATES, DELETIONS_FILTER, DELETION_TYPES, auditLabel } from "../server/lib/audit-catalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVER = path.join(ROOT, "server");
const files = readdirSync(SERVER, { recursive: true }).map(String).filter(name => name.endsWith(".mjs")).map(name => ({ name: name.replace(/\\/g, "/"), text: readFileSync(path.join(SERVER, name), "utf8") }));

/** Yorumlar boşlukla değişir (metin ve şablon içindeki // korunur). */
function stripComments(source) {
  return source.replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (whole, text) => (text === undefined ? whole.replace(/[^\n]/g, " ") : text));
}
/** Açılış ayracından sonraki en dış düzey parçalar (virgülle). */
function argumentsAt(source, open) {
  const out = [];
  let depth = 0;
  let quote = "";
  let start = open + 1;
  for (let k = open; k < source.length; k += 1) {
    const ch = source[k];
    if (quote) {
      if (ch === "\\") k += 1;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if ("([{".includes(ch)) depth += 1;
    else if (")]}".includes(ch)) {
      depth -= 1;
      if (depth === 0) {
        out.push(source.slice(start, k));
        return out;
      }
    } else if (ch === "," && depth === 1) {
      out.push(source.slice(start, k));
      start = k + 1;
    }
  }
  return out;
}
const TYPE = /^[a-z][\w-]*(?:\.[a-z][\w-]*)+$/;
const literals = text => [...text.matchAll(/"([^"\\]*)"|'([^'\\]*)'|`([^`]*)`/g)].map(m => m[1] ?? m[2] ?? m[3]);

// Türü çağırandan alan sarmalayıcılar: çağrılarındaki kaçıncı parça tür (0'dan).
const WRAPPERS = { audit: 1, trace: 0, setE: 3, writeUndoTrace: null };
// İzin yazıldığı tek gövdeler (tür burada değişkendir; değerleri çağıranlardan toplanır).
const BODIES = [
  ["lib/audit.mjs", "type"], ["lib/bank/post.mjs", "auditEntry.type"], ["lib/ledger-snapshots.mjs", "type"], ["lib/devir/undo.mjs", "type"], ["routes/invoices.mjs", "action"],
];

function scan(list = files) {
  const constants = new Map();
  for (const { text } of list) for (const m of stripComments(text).matchAll(/\bconst (\w+) = ("[^"]*"|\{[^{}]*\});/g)) constants.set(m[1], [...(constants.get(m[1]) || []), ...literals(m[2]).filter(value => TYPE.test(value))]);
  const types = new Map();
  const unresolved = [];
  const add = (type, where) => types.set(type, [...(types.get(type) || []), where]);
  const resolve = (expression, name, where) => {
    const text = expression.trim();
    const found = literals(text);
    const templates = found.filter(value => value.includes("${"));
    const plain = found.filter(value => TYPE.test(value));
    for (const template of templates) {
      if (!Object.hasOwn(AUDIT_TEMPLATES, template)) unresolved.push(`${where}: \`${template}\``);
      else for (const value of AUDIT_TEMPLATES[template]) add(template.replace(/\$\{[^}]*\}/, value), where);
    }
    for (const type of plain) add(type, where);
    if (templates.length || plain.length) return;
    const constant = /^(\w+)(?:\[\w+\])?$/.exec(text)?.[1];
    if (constant && constants.get(constant)?.length) return constants.get(constant).forEach(type => add(type, where));
    if (!BODIES.some(([file, variable]) => file === name && variable === text)) unresolved.push(`${where}: ${text}`);
  };
  for (const { name, text } of list) {
    const source = stripComments(text);
    const lineOf = at => source.slice(0, at).split("\n").length;
    for (const m of source.matchAll(/(?<![\w.`])(?:(audit|trace|setE)(?:\?\.)?|createAudit\([^\n]*?\}\))\(/g)) {
      const before = source.slice(Math.max(0, m.index - 24), m.index);
      if (/function\s+$/.test(before) || /\bimport\b/.test(before)) continue;
      const args = argumentsAt(source, m.index + m[0].length - 1);
      const index = WRAPPERS[m[1] || "audit"];
      if (args.length <= index) continue;
      resolve(args[index], name, `${name}:${lineOf(m.index)}`);
    }
    // Bir satırda birden çok kayıt olabilir (koşullu auditEntry).
    for (const line of source.matchAll(/[^\n]*(?:\baudit: \{|\bauditEntry = )[^\n]*/g)) for (const m of line[0].slice(line[0].search(/\baudit: \{|\bauditEntry = /)).matchAll(/\btype: ([^,\n]+),/g)) resolve(m[1], name, `${name}:${lineOf(line.index)}`);
    for (const m of source.matchAll(/writeUndoTrace\([^)]*?type: ([^,\n]+),/gs)) resolve(m[1], name, `${name}:${lineOf(m.index)}`);
    // Doğrudan SQL: tür ya metnin içinde ya ikinci parametrede.
    for (const m of source.matchAll(/"INSERT INTO audit_events \([^)]*\) VALUES \(([^"]*)\)"/g)) {
      const second = m[1].split(",")[1].trim();
      const where = `${name}:${lineOf(m.index)}`;
      if (second !== "?") resolve(second, name, where);
      else {
        const open = source.lastIndexOf("(", m.index);
        resolve(argumentsAt(source, open)[2] || "", name, where);
      }
    }
    const all = [...source.matchAll(/INSERT INTO audit_events/g)].length;
    const seen = [...source.matchAll(/"INSERT INTO audit_events \([^)]*\) VALUES \(([^"]*)\)"/g)].length;
    if (all !== seen) unresolved.push(`${name}: çözülemeyen INSERT INTO audit_events (${all - seen})`);
  }
  return { types, unresolved };
}

describe("2.5.7 K1 — işlem geçmişi türlerinin Türkçe adı", () => {
  const { types, unresolved } = scan();
  it("izi yazan her yer çözüldü (değişkenli türler dahil)", () => {
    assert.deepEqual(unresolved, [], `türü okunamayan yazım: ${unresolved.join(" | ")}`);
    assert.ok(types.size >= 290, `taranan tür ${types.size}`);
  });
  it("adsız tür yok", () => {
    const missing = [...types].filter(([type]) => !Object.hasOwn(AUDIT_LABELS, type)).map(([type, where]) => `${type} (${where[0]})`);
    assert.deepEqual(missing, [], `Türkçe adı olmayan ${missing.length} tür: ${missing.join(", ")}`);
  });
  it("taranmayan ad yalnız eski sürümlerin yazdığı türlerde", () => {
    assert.deepEqual(Object.keys(AUDIT_LABELS).filter(type => !types.has(type)), ["source.excel.uploaded", "system.cloud_backup_set", "system.cloud_backup_cleared"]);
  });
  it("adlar Türkçe cümle: iç ad, boş ya da yinelenen ad yok", () => {
    const seen = new Map();
    for (const [type, label] of Object.entries(AUDIT_LABELS)) {
      assert.match(label, /^[A-ZÇĞİÖŞÜe].{4,}/u, type);
      assert.ok(!/[a-z]+\.[a-z]/.test(label.replace("(.zip)", "")), `${type}: ${label}`);
      assert.ok(!seen.has(label), `${type} ile ${seen.get(label)} aynı adı taşıyor: ${label}`);
      seen.set(label, type);
    }
  });
  it("tanınmayan tür (daha yeni sürümün kaydı) iç adıyla yazılmaz", () => {
    assert.equal(auditLabel("gelecek.surum.turu"), "Bu sürümde adı olmayan işlem");
    assert.equal(auditLabel("constructor"), "Bu sürümde adı olmayan işlem");
  });
  it("silme adı taşıyan her tür Silmeler süzgecinde", () => {
    const words = /\b(sildi|kaldırdı|sıfırladı|ters kaydetti)\b/;
    // Silme olmayan "kaldırdı"lar: ayar, bağlantı, işaret ve kendiliğinden yapılan işler.
    const other = new Set(["mobile.access.revoked", "whatsapp.connection.removed", "source.row.unflagged", "dataset.unlinked", "ledger.period.unlocked", "system.cloud_backup_cleared", "user.password_reset"]);
    const missing = Object.entries(AUDIT_LABELS).filter(([type, label]) => words.test(label) && !DELETION_TYPES.includes(type) && !other.has(type)).map(([type]) => type);
    assert.deepEqual(missing, []);
    for (const type of DELETION_TYPES) assert.ok(Object.hasOwn(AUDIT_LABELS, type), type);
  });
  it("ekrandaki her süzgeç bir şey bulur ve her tür en az bir süzgeçte", () => {
    const html = readFileSync(path.join(ROOT, "client", "admin.html"), "utf8");
    const select = /<select id="adm-audit-type">(.*?)<\/select>/s.exec(html)[1];
    const values = [...select.matchAll(/<option value="([^"]*)">/g)].map(m => m[1]).filter(Boolean);
    assert.ok(values.includes(DELETIONS_FILTER));
    const prefixes = value => (value === DELETIONS_FILTER ? DELETION_TYPES : Object.hasOwn(AUDIT_GROUPS, value) ? AUDIT_GROUPS[value] : [value]);
    const covers = (value, type) => prefixes(value).some(prefix => type.startsWith(prefix));
    for (const value of values) assert.ok([...types.keys()].some(type => covers(value, type)), `boş süzgeç: ${value}`);
    assert.deepEqual([...types.keys()].filter(type => !values.some(value => value !== DELETIONS_FILTER && covers(value, type))), []);
    for (const key of Object.keys(AUDIT_GROUPS)) assert.ok(values.includes(key), `ekranda olmayan süzgeç: ${key}`);
  });
  it("taramanın dişi: adsız tür, listede olmayan şablon ve çözülemeyen değişken yakalanır", () => {
    const probe = scan([...files, { name: "routes/deneme.mjs", text: 'audit(user, "deneme.yeni", id, {});\naudit(user, `deneme.${x}`, id, {});\naudit?.(user, gizliTur, id);\n// audit(user, "yorum.satiri", id);' }]);
    assert.ok(probe.types.has("deneme.yeni"));
    assert.ok(!probe.types.has("yorum.satiri"));
    assert.deepEqual(probe.unresolved, ["routes/deneme.mjs:2: `deneme.${x}`", "routes/deneme.mjs:3: gizliTur"]);
  });
});
