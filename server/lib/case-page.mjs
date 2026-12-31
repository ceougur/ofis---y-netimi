import { personOf, samePerson } from "./dataset-bonds.mjs";

// Not, telefon ve haciz satırının yazıldığı veri sayfası (S-258-21): aynı Dosya No ofisin iki sayfasında iki ayrı kişinin olabilir. Tablolarda sayfa kolonu yok; sayfa, satırın
// "eklendi" denetim kaydında durur (caseSource). Kimlik düzeltmede, silip geri yüklemede ve devirde aynı kalır. 2.5.8'den önce yazılan satırda sayfa yoktur.
const writtenOn = "json_extract(a.payload_json, '$.caseSource')";
// Numaranın bugün bulunduğu sayfalar; silinmiş kaydın sayfası sayılmaz. Dizin sayfayla başlar: önce sayfa adları (dizinde atlayarak), sonra her sayfada numara aranır; tablo taranmaz.
const pagesWith = (table, column) =>
  `WITH RECURSIVE p(page) AS (SELECT MIN(${column}) FROM ${table} UNION ALL SELECT (SELECT MIN(${column}) FROM ${table} WHERE ${column} > p.page) FROM p WHERE p.page IS NOT NULL)
   SELECT page FROM p WHERE EXISTS (SELECT 1 FROM ${table} r WHERE r.${column} = p.page AND r.case_key = ?1) AND NOT EXISTS (SELECT 1 FROM deleted_records d WHERE d.source_name = p.page AND d.case_key = ?1)`;
const PAGES = `${pagesWith("dataset_rows", "dataset_key")} UNION SELECT page FROM (${pagesWith("records", "source_name")})`;

const read = json => { try { return JSON.parse(json) || {}; } catch { return {}; } };
function personAt(store, page, key) {
  const [row] = store.all("SELECT tab, values_json AS v FROM dataset_rows WHERE dataset_key = ?1 AND case_key = ?2 UNION ALL SELECT NULL, values_json FROM records WHERE source_name = ?1 AND case_key = ?2 LIMIT 1", page, key);
  if (!row) return null;
  const rows = store.all("SELECT tab, values_json AS v FROM dataset_rows WHERE dataset_key = ? ORDER BY position LIMIT 50", page).filter(item => row.tab === null || item.tab === row.tab);
  const values = read(row.v);
  return personOf(values, [values, ...rows.map(item => read(item.v))]);
}

/**
 * Kayıt geçmişinin satırları, açık sayfanın (page) kişisine göre: başka sayfadaki kişinin satırı çıkar. Kime ait olduğu bilinmeyen satır kalır, "unsure" ile: sayfası yazılmamış ve
 * numara birden çok sayfada, ya da yazıldığı sayfa (veya o sayfadaki numara) bugün yok ya da oradaki kayıt silinmiş.
 */
export function ownCaseRows(store, { key, page, rows }) {
  if (!rows.length) return rows;
  const pages = new Set(store.all(PAGES, key).map(row => row.page));
  // İki sayfadaki kaydın adı aynıysa aynı kişidir (aylık listeyi yeni sayfa olarak yükleyen ofis). Adı okunamayan kayıt kendi başınadır.
  const same = new Set([page]);
  if (pages.size > 1) {
    const mine = personAt(store, page, key);
    for (const item of pages) if (item !== page && samePerson(mine, personAt(store, item, key))) same.add(item);
  }
  const others = [...pages].some(item => !same.has(item));
  const written = new Map(
    store
      .all(`SELECT a.entity_id AS id, ${writtenOn} AS page FROM json_each(?) j CROSS JOIN audit_events a ON a.entity_id = j.value WHERE a.type IN ('case.note.created', 'case.phone.created', 'case.lien.created')`, JSON.stringify(rows.map(row => row.id)))
      .map(row => [row.id, row.page || ""]),
  );
  const out = [];
  for (const row of rows) {
    const from = written.get(row.id) || "";
    if (from && !same.has(from) && pages.has(from)) continue;
    out.push((from ? !same.has(from) : others) ? { ...row, unsure: true } : row);
  }
  return out;
}
