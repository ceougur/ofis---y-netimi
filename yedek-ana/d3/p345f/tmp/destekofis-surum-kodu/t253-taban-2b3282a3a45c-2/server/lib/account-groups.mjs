// 2.5.2 Mİ-2 (d) — carinin GRUBU: TEK KURAL (Cari ekranının Liste / Grup Özeti süzgeci ve Rapor Merkezi'nin Grup / Alt Grup süzgeci).
// Gruplar `plan_groups`'ta (taksit kartlarıyla ortak; parent_id boş = grup, dolu = alt grup); carinin grubu `accounts.group_id` / `subgroup_id`.
// Grup silinince carinin bağı temizlenmez → carinin GÖRÜNEN grubu (adı) yoksa cari "Grupsuz" sayılır (listede de "Grupsuz" yazar); alt grup için aynısı.
// Carinin eski tahsilatı / geciken taksiti BUGÜNKÜ grubunda sayılır (BAŞ MİMAR KARARI 27.11 — grup geçmişi tutulmuyor).
import { HttpError } from "./http.mjs";

// "Grupsuz" / "Alt Grupsuz" seçeneğinin değeri (Grup Özeti satırından Liste'ye ve Rapor Merkezi süzgecine).
export const NO_GROUP = "__none";

/**
 * Carinin satırı süzgece uyuyor mu. row: { groupId, groupName, subgroupId, subgroupName } (ad boşsa görünen grup yok).
 * @param {{ groupId?: string|null, groupName?: string, subgroupId?: string|null, subgroupName?: string }} row
 * @param {{ group?: string, subgroup?: string }} choice
 */
export function matchesGroup(row, { group = "", subgroup = "" } = {}) {
  if (group === NO_GROUP ? Boolean(row.groupName) : group && row.groupId !== group) return false;
  if (subgroup === NO_GROUP ? Boolean(row.subgroupName) : subgroup && row.subgroupId !== subgroup) return false;
  return true;
}

/** Grup ağacı (sıra: konum, ad — Cari ekranıyla aynı): [{ id, name, subgroups: [{ id, name }] }]. */
export function groupTreeOf(store) {
  const rows = store.all("SELECT id, parent_id AS parentId, name FROM plan_groups ORDER BY position, name COLLATE NOCASE");
  const tops = rows.filter(row => !row.parentId).map(row => ({ id: row.id, name: row.name, subgroups: [] }));
  const byId = new Map(tops.map(row => [row.id, row]));
  for (const row of rows) if (row.parentId && byId.has(row.parentId)) byId.get(row.parentId).subgroups.push({ id: row.id, name: row.name });
  return tops;
}

/**
 * Bütün carilerin (silinmişler dahil; deleted işaretli) grup bilgisi TEK sorguda (ders 47: cari başına okuma yok).
 * @returns {Map<string, { type: string, deleted: boolean, groupId: string, groupName: string, subgroupId: string, subgroupName: string }>}
 */
export function accountGroupIndex(store) {
  const out = new Map();
  for (const row of store.all(
    `SELECT a.id, a.type, CASE WHEN a.deleted_at IS NULL THEN 0 ELSE 1 END AS deleted, COALESCE(a.group_id, '') AS groupId, COALESCE(a.subgroup_id, '') AS subgroupId,
            COALESCE(g.name, '') AS groupName, COALESCE(s.name, '') AS subgroupName
       FROM accounts a LEFT JOIN plan_groups g ON g.id = a.group_id LEFT JOIN plan_groups s ON s.id = a.subgroup_id`,
  ))
    out.set(row.id, { type: row.type, deleted: Number(row.deleted) === 1, groupId: row.groupId, groupName: row.groupName, subgroupId: row.subgroupId, subgroupName: row.subgroupName });
  return out;
}

/**
 * Rapor süzgecinin (group, subgroup) doğrulanmış hâli + okunur adı. Boş seçim → null (süzgeç yok).
 * Alt grup seçilip grup boşsa grup alt grubun üstünden alınır; alt grup başka grubun alt grubuysa 400; bilinmeyen kimlik 404 (silinmiş / başka şirketin grubu).
 * @returns {null | { group: string, subgroup: string, text: string }}
 */
export function groupChoice(tree, { group = "", subgroup = "" } = {}) {
  group = String(group || "");
  subgroup = String(subgroup || "");
  if (!group && !subgroup) return null;
  if (group === NO_GROUP) return { group, subgroup: "", text: "Grupsuz" };
  let top = group ? tree.find(item => item.id === group) : null;
  if (group && !top) throw new HttpError(404, "Seçilen grup bulunamadı. Silinmiş ya da başka şirkete ait olabilir; süzgeci Tüm Gruplar yapın.", { code: "group-missing", field: "group" });
  if (!subgroup) return { group, subgroup: "", text: top.name };
  if (subgroup === NO_GROUP) {
    if (!top) throw new HttpError(400, "Alt Grupsuz seçmek için önce grubu seçin.", { code: "group-required", field: "group" });
    return { group, subgroup, text: `${top.name} › Alt Grupsuz` };
  }
  const owner = tree.find(item => item.subgroups.some(sub => sub.id === subgroup));
  if (!owner) throw new HttpError(404, "Seçilen alt grup bulunamadı. Silinmiş ya da başka şirkete ait olabilir; süzgeci Tüm Gruplar yapın.", { code: "subgroup-missing", field: "subgroup" });
  if (top && owner.id !== top.id) throw new HttpError(400, `Seçilen alt grup ${top.name} grubunun alt grubu değil.`, { code: "subgroup-mismatch", field: "subgroup" });
  top = owner;
  return { group: top.id, subgroup, text: `${top.name} › ${top.subgroups.find(sub => sub.id === subgroup).name}` };
}
