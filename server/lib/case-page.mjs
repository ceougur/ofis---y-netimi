import { personsOf, samePerson } from "./dataset-bonds.mjs";

// Not, telefon, haciz (S-258-21) ve belgenin (S-258-82) yazıldığı veri sayfası: aynı Dosya No ofisin iki sayfasında iki ayrı kişinin olabilir. Tablolarda sayfa kolonu yok; sayfa, satırın
// "eklendi" denetim kaydında durur (caseSource). Kimlik düzeltmede, silip geri yüklemede ve devirde aynı kalır. 2.5.8'den önce yazılan satırda sayfa yoktur.
const writtenOn = "json_extract(a.payload_json, '$.caseSource')";
// Numaranın bugün bulunduğu sayfalar; silinmiş kaydın sayfası sayılmaz. Dizin sayfayla başlar: önce sayfa adları (dizinde atlayarak), sonra her sayfada numara aranır; tablo taranmaz.
const pagesWith = (table, column) =>
  `WITH RECURSIVE p(page) AS (SELECT MIN(${column}) FROM ${table} UNION ALL SELECT (SELECT MIN(${column}) FROM ${table} WHERE ${column} > p.page) FROM p WHERE p.page IS NOT NULL)
   SELECT page FROM p WHERE EXISTS (SELECT 1 FROM ${table} r WHERE r.${column} = p.page AND r.case_key = ?1) AND NOT EXISTS (SELECT 1 FROM deleted_records d WHERE d.source_name = p.page AND d.case_key = ?1)`;
const PAGES = `${pagesWith("dataset_rows", "dataset_key")} UNION SELECT page FROM (${pagesWith("records", "source_name")})`;

const read = json => { try { return JSON.parse(json) || {}; } catch { return {}; } };
/**
 * Numaranın o sayfadaki satırları (borçlu ile kefil ayrı satırda olabilir), ofisin programda yaptığı hücre düzeltmeleriyle: ekranda görünen ad. sample: kişi kolonunu tanımaya
 * yarayan satırlar, tablodaki hâliyle (ofisin eklediği "Baba Adı" sütunu kişi kolonu sayılmasın): kaydın kendisi, kendi sekmesinden komşuları (başka sekmenin kolonları başka
 * olabilir) ve programda eklenmiş kayıtlar.
 */
function recordAt(store, dataset, page, key) {
  const rows = store.all("SELECT tab, position, values_json AS v FROM dataset_rows WHERE dataset_key = ? AND case_key = ? ORDER BY position LIMIT 20", page, key);
  const added = store.all("SELECT values_json AS v FROM records WHERE source_name = ? AND case_key = ?", page, key);
  const near = [...new Map(rows.map(row => [row.tab, row.position]))].flatMap(([tab, at]) => store.all("SELECT values_json AS v FROM dataset_rows WHERE dataset_key = ? AND position >= ? AND tab = ? ORDER BY position LIMIT 50", page, at - 25, tab));
  const others = added.length ? store.all("SELECT * FROM (SELECT values_json AS v FROM records WHERE source_name = ?1 LIMIT 50) UNION ALL SELECT * FROM (SELECT values_json FROM dataset_rows WHERE dataset_key = ?1 ORDER BY position LIMIT 50)", page) : [];
  const own = [...rows, ...added].map(row => ({ datasetKey: page, key, tab: row.tab, values: read(row.v) }));
  return { rows: dataset.shownValues(own), sample: [...own.map(row => row.values), ...[...near, ...others].map(row => read(row.v))] };
}
// İki sayfadaki kayıt: 2 = aynı kişi (adı aynı; telefonu, kimlik numarası çelişmiyor) · 1 = belli değil (adı ya da kimlik numarası aynı, ötekiler çelişiyor) · 0 = ayrı kişi ya da adı
// okunamıyor. Kişi kolonu iki sayfada birlikte tanınır (tek satırlık sayfada "Alacaklı" ile "Borçlu" ayırt edilemez); ortak kolonları yoksa ya da ad yalnız programda yazılmışsa her
// sayfanın kendi kolonundan okunur.
function relation(a, b) {
  const pairs = (left, right) => left.flatMap(p => right.map(q => [p, q]));
  const all = personsOf([...a.rows, ...b.rows], [...a.sample, ...b.sample]);
  let list = pairs(all.slice(0, a.rows.length), all.slice(a.rows.length));
  if (!list.some(([p, q]) => (p.name && q.name) || (p.tax && q.tax))) list = pairs(...[a, b].map(item => personsOf(item.rows, [...item.rows, ...item.sample])));
  return Math.max(0, ...list.map(([p, q]) => (samePerson(p, q) ? 2 : (p.name && p.name === q.name) || (p.tax && p.tax === q.tax) ? 1 : 0)));
}

/** Numaranın bu sayfalardaki kaydı hep aynı kişinin mi (satırın yazıldığı sayfa bilinmiyorsa; Kayıt Notları ve Görevler raporu, S-258-88). */
export function onePerson(store, dataset, key, pages) {
  const [first, ...rest] = pages.map(page => recordAt(store, dataset, page, key));
  return rest.every(item => relation(first, item) === 2);
}

/**
 * Kayda bağlı satırın (not, telefon, haciz) bugün hangi kaydın kartında durduğunu söyleyen işlev: { key, record }; record ({ datasetKey, key, tab, values }) yalnız kişisi belliyse. Hiçbir
 * kartta görünmeyen satır (kaydı silinmiş, sekmesi gizlenmiş, numarası bugün hiçbir sayfada yok) null. Kartın süzgecinin (ownCaseRows) kendisiyle bulunur. id boşsa satırın sayfası bilinmez.
 */
export function caseCards(store, dataset) {
  const known = new Map();
  const pagesOf = key => {
    if (!known.has(key)) {
      known.set(key, store.all(PAGES, key).map(({ page }) => {
        const loaded = store.all("SELECT tab, values_json AS v FROM dataset_rows WHERE dataset_key = ? AND case_key = ? ORDER BY position LIMIT 20", page, key);
        const added = store.all("SELECT values_json AS v FROM records WHERE source_name = ? AND case_key = ?", page, key).map(row => ({ ...row, added: true }));
        const rows = dataset.visibleRows([...loaded, ...added].map(row => ({ datasetKey: page, key, tab: row.tab || "", values: read(row.v), added: row.added })));
        const shown = dataset.shownValues(rows);
        return { rows: rows.map((row, index) => ({ ...row, values: shown[index] })), own: ownCaseRows(store, dataset, { key, page }) };
      }).filter(page => page.rows.length));
    }
    return known.get(key);
  };
  return ({ id, key }) => {
    let found = null;
    for (const page of pagesOf(key)) {
      const [row] = page.own([{ id }]);
      if (!row) continue;
      // Numara sayfanın birden çok satırındaysa (borçlu ile kefil, iki sekmede iki kişi) hangisinin olduğu bilinmez.
      if (!row.unsure && page.rows.length === 1) return { key, record: page.rows[0] };
      found = { key, record: null };
    }
    return found;
  };
}

/**
 * Kayıt geçmişinin satırlarını açık sayfanın (page) kişisine göre süzen işlev: başka sayfadaki kişinin satırı çıkar. Kime ait olduğu bilinmeyen satır kalır, "unsure" ile: sayfası
 * yazılmamış ve numara başkasının da olduğu bir sayfada, ya da yazıldığı sayfa (veya o sayfadaki numara) bugün yok ya da oradaki kayıt silinmiş, ya da oradaki kişinin aynı kişi olduğu belli değil.
 */
export function ownCaseRows(store, dataset, { key, page }) {
  // İki sayfadaki kaydın adı aynıysa aynı kişidir (aylık listeyi yeni sayfa olarak yükleyen ofis). Sayfalar bir kez okunur; numara tek sayfadaysa kişilere bakılmaz.
  let near = null;
  const load = () => {
    const pages = store.all(PAGES, key).map(row => row.page);
    const mine = pages.length > 1 ? recordAt(store, dataset, page, key) : null;
    return new Map(pages.map(item => [item, item === page ? 2 : mine ? relation(mine, recordAt(store, dataset, item, key)) : 0]));
  };
  return rows => {
    if (!rows.length) return rows;
    near ||= load();
    const others = [...near.values()].some(value => value < 2);
    const written = new Map(
      store
        .all(`SELECT a.entity_id AS id, ${writtenOn} AS page FROM json_each(?) j CROSS JOIN audit_events a ON a.entity_id = j.value WHERE a.type IN ('case.note.created', 'case.phone.created', 'case.lien.created', 'case.document.created')`, JSON.stringify(rows.map(row => row.id)))
        .map(row => [row.id, row.page || ""]),
    );
    const out = [];
    for (const row of rows) {
      const from = written.get(row.id) || "";
      const same = from === page ? 2 : near.get(from);
      if (same === 0) continue;
      out.push((from ? same !== 2 : others) ? { ...row, unsure: true } : row);
    }
    return out;
  };
}
