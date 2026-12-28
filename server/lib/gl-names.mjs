// Hesap adları tek yerden (2.5.5 tablo-m; Büyük Defter, Yevmiye Defteri, Gelir Tablosu ve Bilanço aynı adı yazar). Tutar okumaz ve döndürmez.
//   subNamesOf(store)  → { "102.01": "Örnek Bank · Ana Hesap", "770.90": "…", … } alt hesap kodu → ad (silinmiş banka hesabının / POS'un adı da gelir: geçmiş maddeleri durur)
//   glChoices(store)   → [["100", "100 Kasa"], ["102", "102 Bankalar"], ["102.01", "102.01 Örnek Bank · Ana Hesap"], …] hesap seçicisinin seçenekleri (kod sırasıyla)
// { banka: false }: banka hesaplarının ve POS'ların adı verilmez, seçenekte yalnız kodu yazılır (2.4.3 C14: banka hesabı adları Banka Raporları yetkisine — çağıran, kullanıcının
// "bank.reports" yetkisini verir).
import { DOCUMENT_SUB_NAMES, mainOfSub } from "./cheque-gl.mjs";
import { GT_SUB_NAMES } from "./financial-statements.mjs";
import { CHART, PLAN_SUBS, UNASSIGNED_SUBS } from "./general-ledger.mjs";

const hasTable = (store, name) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", name));
const joined = (...parts) => parts.map(part => String(part ?? "").trim()).filter(Boolean).join(" · ");

const parsed = value => {
  try {
    return JSON.parse(value || "{}") || {};
  } catch {
    return {};
  }
};

/** Banka hesapları (gl_sub → "banka · ad") ve POS'lar (gl_sub → ad); tablo yoksa atlanır (banka modülü öncesinin arşivi). */
function bankSubNames(store) {
  const out = {};
  if (hasTable(store, "bank_accounts")) for (const row of store.all("SELECT gl_sub AS sub, bank_name AS bank, name FROM bank_accounts WHERE gl_sub <> '' ORDER BY gl_sub")) out[row.sub] = joined(row.bank, row.name);
  if (hasTable(store, "pos_terminals")) for (const row of store.all("SELECT gl_sub AS sub, name FROM pos_terminals WHERE gl_sub <> '' ORDER BY gl_sub")) out[row.sub] = joined(row.name);
  return out;
}

/**
 * Banka Raporları yetkisi olmayana (2.4.3 C14) metinlerin içindeki banka hesabı / POS adı alt hesap koduyla yazılır (2.5.7): "Açılış Bakiyesi · Örnek Bank · Ana Hesap" →
 * "Açılış Bakiyesi · 102.01". Metinler yazıldıkları günkü adı taşır; adı sonradan değişen hesabın eski adları değişiklik kaydından alınır.
 */
export function bankNameMask(store) {
  const codes = new Map();
  const put = (label, sub) => label && !codes.has(label) && codes.set(label, sub);
  const old = new Map(); // hesap / POS → { banks, names }: değişiklik kaydındaki adlar
  const note = (id, { bank_name: bank, name } = {}) => {
    if (!old.has(id)) old.set(id, { banks: new Set(), names: new Set() });
    if (bank) old.get(id).banks.add(bank);
    if (name) old.get(id).names.add(name);
  };
  for (const row of hasTable(store, "audit_events") ? store.all("SELECT entity_id AS id, payload_json AS payload FROM audit_events WHERE type IN ('bank.account.created', 'bank.account.updated', 'bank.pos.created', 'bank.pos.updated')") : []) {
    const payload = parsed(row.payload);
    note(row.id, { bank_name: payload.bankName, name: payload.name });
    note(row.id, payload.previous);
    note(row.id, payload.next);
    for (const card of payload.cardsRenamed || []) note(card.id, { bank_name: card.previous });
  }
  const rows = [
    ...(hasTable(store, "bank_accounts") ? store.all("SELECT id, gl_sub AS sub, code, bank_name AS bank, name FROM bank_accounts WHERE gl_sub <> ''") : []),
    ...(hasTable(store, "pos_terminals") ? store.all("SELECT id, gl_sub AS sub, code, '' AS bank, name, 1 AS pos FROM pos_terminals WHERE gl_sub <> ''") : []),
  ];
  // Önce bugünkü adlar: eski adı başka hesabın bugünkü adı olan hesap onun kodunu almasın.
  for (const eski of [false, true]) {
    for (const row of rows) {
      const banks = new Set([row.bank, ...((eski && old.get(row.id)?.banks) || [])]);
      const names = new Set([row.name, ...((eski && old.get(row.id)?.names) || [])]);
      for (const name of names) {
        if (row.bank) for (const bank of banks) put(joined(bank, name), row.sub);
        put(`${row.sub} ${joined(row.code, name)}`, row.sub);
        if (row.pos) put(`POS Gün Sonu · ${name}`, `POS Gün Sonu · ${row.sub}`);
        else put(`Açılış Bakiyesi · ${name}`, `Açılış Bakiyesi · ${row.sub}`);
      }
    }
  }
  if (!codes.size) return value => value;
  // Uzun ad önce: "Örnek Bank · Ana" ile "Örnek Bank · Ana 2" karışmasın.
  const pattern = new RegExp([...codes.keys()].sort((a, b) => b.length - a.length).map(label => label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  return value => (typeof value === "string" ? value.replace(pattern, label => codes.get(label)) : value);
}

/** Devrin geçmiş yıl alt hesapları (fiş satırlarında bulunanlar): 570.<yıl> → "<yıl> Yılı Kârı", 580.<yıl> → "<yıl> Yılı Zararı". */
function priorYearSubNames(store) {
  if (!hasTable(store, "ledger_voucher_lines")) return {};
  const rows = store.all("SELECT DISTINCT sub FROM ledger_voucher_lines WHERE account IN ('570', '580') AND sub GLOB '5[78]0.[0-9][0-9][0-9][0-9]' ORDER BY sub");
  return Object.fromEntries(rows.map(({ sub }) => [sub, `${sub.slice(4)} Yılı ${sub.startsWith("570") ? "Kârı" : "Zararı"}`]));
}

/** Alt hesap kodu → ad. 770.90 ve 649.90'da Gelir Tablosu'nun satır adı geçer (GT_SUB_NAMES). */
export function subNamesOf(store, { banka = true } = {}) {
  return { ...PLAN_SUBS, ...DOCUMENT_SUB_NAMES, ...UNASSIGNED_SUBS, ...GT_SUB_NAMES, ...priorYearSubNames(store), ...(banka ? bankSubNames(store) : {}) };
}

/** Hesap seçicisinin seçenekleri: hesap planının bütün ana hesapları, her birinin altında alt hesapları. */
export function glChoices(store, { banka = true } = {}) {
  const names = subNamesOf(store);
  const hidden = banka ? {} : bankSubNames(store);
  const byMain = new Map();
  for (const sub of Object.keys(names)) {
    const main = mainOfSub(sub);
    if (!byMain.has(main)) byMain.set(main, []);
    byMain.get(main).push(sub);
  }
  const byCode = (a, b) => a.localeCompare(b, "en", { numeric: true });
  const out = [];
  for (const main of Object.keys(CHART).sort(byCode)) {
    out.push([main, `${main} ${CHART[main]}`]);
    for (const sub of (byMain.get(main) || []).sort(byCode)) out.push([sub, Object.hasOwn(hidden, sub) || !names[sub] ? sub : `${sub} ${names[sub]}`]);
  }
  return out;
}
