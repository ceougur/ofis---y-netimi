// 2.5.8 Teklif yetkileri (docs/devir/2.5.8-TEKLIF-PLANI.md kural 19): yerleşik roller offers.* yetkisini matristen alır (lib/permissions.mjs); yöneticinin tanımladığı rol ve kişiye özel ayar
// göç 71'de fatura yetkisine bakılarak yazılır — "Faturaları Görme" olana Teklifleri Görme, "Fatura Kesme ve İptal" olana Teklif Yönetimi. Kişiden fatura yetkisi kaldırılmışsa teklif yetkisi de
// kaldırılmış yazılır (rolünden gelmesin). Yalnız ekler; ikinci koşuda sonuç aynıdır. Göçten sonra yöneticinin seçimi geçerlidir (göç bir kez koşar).
import { ADMIN_ONLY, PERMISSIONS, permissionsFor } from "./permissions.mjs";

const PAIRS = Object.freeze({ "offers.view": "invoices.view", "offers.manage": "invoices.manage" });
const known = key => typeof key === "string" && Object.hasOwn(PERMISSIONS, key) && !ADMIN_ONLY.includes(key);
const parse = (value, fallback) => {
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
};
const strings = value => (Array.isArray(value) ? value.filter(item => typeof item === "string") : []);
/** Fatura yetkilerinden doğan teklif yetkileri. */
export const offerGrantsFor = permissions => new Set(Object.entries(PAIRS).filter(([, invoice]) => permissions.has(invoice)).map(([offer]) => offer));
const withAll = (list, extra) => [...list, ...extra.filter(key => !list.includes(key))];

/** Özel rollerin (roles) ve kişiye özel ayarların (users.grants_json) teklif yetkileri. Bir işlemin içinde çağrılır. Dönüş: değişen satır sayıları. */
export function migrateOfferGrants(store) {
  const has = table => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));
  const changed = { roles: 0, users: 0 };
  const roles = new Map();
  if (has("roles")) {
    for (const row of store.all("SELECT id, permissions_json AS list FROM roles")) {
      const permissions = strings(parse(row.list || "[]", []));
      const next = withAll(permissions, [...offerGrantsFor(new Set(permissions))]);
      roles.set(row.id, next);
      if (next.length === permissions.length) continue;
      store.run("UPDATE roles SET permissions_json = ? WHERE id = ?", JSON.stringify(next), row.id);
      changed.roles += 1;
    }
  }
  if (!has("users")) return changed;
  const columns = new Set(store.all("PRAGMA table_info(users)").map(row => row.name));
  if (!columns.has("grants_json")) return changed;
  for (const user of store.all(`SELECT id, role, ${columns.has("role_key") ? "role_key" : "NULL"} AS roleKey, grants_json AS grants FROM users`)) {
    const custom = user.roleKey ? roles.get(user.roleKey) : null;
    if (user.role === "admin" && !custom) continue; // yönetici her yetkiye sahip
    const raw = parse(user.grants || "[]", []);
    const add = strings(Array.isArray(raw) ? raw : raw.add);
    const remove = strings(Array.isArray(raw) ? [] : raw.remove);
    const role = new Set((custom || permissionsFor(user.role)).filter(known));
    const effective = new Set([...role, ...add.filter(known)]);
    for (const key of remove) if (!add.includes(key)) effective.delete(key);
    const want = offerGrantsFor(effective);
    const nextAdd = withAll(add, [...want].filter(key => !role.has(key)));
    const nextRemove = withAll(remove, Object.keys(PAIRS).filter(key => role.has(key) && !want.has(key) && !nextAdd.includes(key)));
    if (nextAdd.length === add.length && nextRemove.length === remove.length) continue;
    store.run("UPDATE users SET grants_json = ? WHERE id = ?", JSON.stringify({ add: nextAdd, remove: nextRemove }), user.id);
    changed.users += 1;
  }
  return changed;
}
