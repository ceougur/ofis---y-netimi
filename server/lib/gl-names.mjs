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

/** Banka hesapları (gl_sub → "banka · ad") ve POS'lar (gl_sub → ad); tablo yoksa atlanır (banka modülü öncesinin arşivi). */
function bankSubNames(store) {
  const out = {};
  if (hasTable(store, "bank_accounts")) for (const row of store.all("SELECT gl_sub AS sub, bank_name AS bank, name FROM bank_accounts WHERE gl_sub <> '' ORDER BY gl_sub")) out[row.sub] = joined(row.bank, row.name);
  if (hasTable(store, "pos_terminals")) for (const row of store.all("SELECT gl_sub AS sub, name FROM pos_terminals WHERE gl_sub <> '' ORDER BY gl_sub")) out[row.sub] = joined(row.name);
  return out;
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
