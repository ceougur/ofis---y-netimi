// Not, telefon ve haciz satırının yazıldığı veri sayfası (S-258-21): aynı Dosya No ofisin iki sayfasında iki ayrı kişinin olabilir. Tablolarda sayfa kolonu yok; sayfa, satırın
// "eklendi" denetim kaydında durur (caseSource). Kimlik düzeltmede, silip geri yüklemede ve devirde aynı kalır. 2.5.8'den önce yazılan satırda sayfa yoktur.
const writtenOn = "json_extract(a.payload_json, '$.caseSource')";

/**
 * Kayıt geçmişinin satırları, açık sayfanın (page) kişisine göre: başka sayfadaki kişinin satırı çıkar. Kime ait olduğu bilinmeyen satır kalır, "unsure" ile: sayfası yazılmamış ve
 * numara birden çok sayfada, ya da yazıldığı sayfa (veya o sayfadaki numara) bugün yok.
 */
export function ownCaseRows(store, { key, page, rows }) {
  if (!rows.length) return rows;
  const pages = new Set(store.all("SELECT dataset_key AS page FROM dataset_rows WHERE case_key = ? UNION SELECT source_name FROM records WHERE case_key = ?", key, key).map(row => row.page));
  const written = new Map(
    store
      .all(`SELECT a.entity_id AS id, ${writtenOn} AS page FROM json_each(?) j CROSS JOIN audit_events a ON a.entity_id = j.value WHERE a.type IN ('case.note.created', 'case.phone.created', 'case.lien.created')`, JSON.stringify(rows.map(row => row.id)))
      .map(row => [row.id, row.page || ""]),
  );
  const out = [];
  for (const row of rows) {
    const from = written.get(row.id) || "";
    if (from && from !== page && pages.has(from)) continue;
    out.push((from ? from !== page : pages.size > 1) ? { ...row, unsure: true } : row);
  }
  return out;
}
