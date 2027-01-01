import { layoutOf, personText, samePerson, signatureOf } from "./dataset-bonds.mjs";

// Not, telefon, haciz (S-258-21) ve belgenin (S-258-82) yazıldığı veri sayfası: aynı Dosya No ofisin iki sayfasında iki ayrı kişinin olabilir. Tablolarda sayfa kolonu yok; sayfa, satırın
// "eklendi" denetim kaydında durur (caseSource). Kimlik düzeltmede, silip geri yüklemede ve devirde aynı kalır. 2.5.8'den önce yazılan satırda sayfa yoktur.
const writtenOn = "json_extract(a.payload_json, '$.caseSource')";
// Numaranın bugün bulunduğu sayfalar; silinmiş kaydın sayfası sayılmaz. Dizin sayfayla başlar: önce sayfa adları (dizinde atlayarak), sonra her sayfada numara aranır; tablo taranmaz.
const pagesWith = (table, column) =>
  `WITH RECURSIVE p(page) AS (SELECT MIN(${column}) FROM ${table} UNION ALL SELECT (SELECT MIN(${column}) FROM ${table} WHERE ${column} > p.page) FROM p WHERE p.page IS NOT NULL)
   SELECT page FROM p WHERE EXISTS (SELECT 1 FROM ${table} r WHERE r.${column} = p.page AND r.case_key = ?1) AND NOT EXISTS (SELECT 1 FROM deleted_records d WHERE d.source_name = p.page AND d.case_key = ?1)`;
const PAGES = `${pagesWith("dataset_rows", "dataset_key")} UNION SELECT page FROM (${pagesWith("records", "source_name")})`;

const read = json => { try { return JSON.parse(json) || {}; } catch { return {}; } };
// Bir kez okunup saklananlar: komşu satırlar ve kişi kolonu sayfanın sekmesi başına aynıdır (toplu raporda binlerce kayıt; ders 47).
const keeper = () => {
  const kept = new Map();
  return (id, load) => {
    if (!kept.has(id)) kept.set(id, load());
    return kept.get(id);
  };
};
/**
 * Kaydın bir sayfadaki satırları ve kişi kolonunu tanımaya yarayan örnekler. rows: [{ tab, position, added, values (tablodaki hâli), shown (programdaki hücre düzeltmeleriyle: ekranda görünen ad) }].
 * Örnekler tablodaki hâliyledir (ofisin eklediği "Baba Adı" sütunu kişi kolonu sayılmasın): kaydın kendisi, kendi sekmesinden komşuları (başka sekmenin kolonları başka olabilir) ve programda
 * eklenmiş kayıtlar. place: aynı yerdeki kayıtların ortak adı.
 */
function caseAt(store, page, rows, once) {
  const parsed = (sql, ...args) => store.all(sql, ...args).map(row => read(row.v));
  const tabs = new Map(rows.filter(row => !row.added).map(row => [row.tab, row.position]));
  const near = [...tabs].flatMap(([tab, at]) => once(JSON.stringify(["near", page, tab]), () => parsed("SELECT values_json AS v FROM dataset_rows WHERE dataset_key = ? AND position >= ? AND tab = ? ORDER BY position LIMIT 50", page, at - 25, tab)));
  const added = rows.some(row => row.added);
  const others = added ? once(JSON.stringify(["others", page]), () => parsed("SELECT * FROM (SELECT values_json AS v FROM records WHERE source_name = ?1 LIMIT 50) UNION ALL SELECT * FROM (SELECT values_json FROM dataset_rows WHERE dataset_key = ?1 ORDER BY position LIMIT 50)", page)) : [];
  return { rows: rows.map(row => row.shown), sample: [...rows.map(row => row.values), ...near, ...others], place: [page, ...tabs.keys(), added] };
}
// Numaranın o sayfadaki satırları (borçlu ile kefil ayrı satırda olabilir).
function recordAt(store, dataset, page, key, once) {
  const rows = [
    ...store.all("SELECT tab, position, values_json AS v FROM dataset_rows WHERE dataset_key = ? AND case_key = ? ORDER BY position LIMIT 20", page, key),
    ...store.all("SELECT values_json AS v FROM records WHERE source_name = ? AND case_key = ?", page, key).map(row => ({ ...row, added: true })),
  ].map(row => ({ datasetKey: page, key, tab: row.tab, position: row.position, added: row.added, values: read(row.v) }));
  const shown = dataset.shownValues(rows);
  return caseAt(store, page, rows.map((row, at) => ({ ...row, shown: shown[at] })), once);
}
// Kaydın kendi kişi kolonu: ad yalnız programda yazılmış olabilir, kendi satırı da örnektir.
const ownLayout = (item, once) => once(JSON.stringify(["own", item.place, [...new Set(item.rows.flatMap(values => Object.keys(values)))]]), () => layoutOf([...item.rows, ...item.sample]));
// İki sayfadaki kayıt: 2 = aynı kişi (adı aynı; telefonu, kimlik numarası çelişmiyor) · 1 = belli değil (adı ya da kimlik numarası aynı, ötekiler çelişiyor) · 0 = ayrı kişi ya da adı
// okunamıyor. Kişi kolonu iki sayfada birlikte tanınır (tek satırlık sayfada "Alacaklı" ile "Borçlu" ayırt edilemez); ortak kolonları yoksa ya da ad yalnız programda yazılmışsa her
// sayfanın kendi kolonundan okunur.
function relation(a, b, once) {
  const pairs = (p, q) => a.rows.flatMap(left => b.rows.map(right => [signatureOf(left, p), signatureOf(right, q)]));
  const both = once(JSON.stringify(["both", a.place, b.place]), () => layoutOf([...a.sample, ...b.sample]));
  let list = pairs(both, both);
  if (!list.some(([p, q]) => (p.name && q.name) || (p.tax && q.tax))) list = pairs(ownLayout(a, once), ownLayout(b, once));
  return Math.max(0, ...list.map(([p, q]) => (samePerson(p, q) ? 2 : (p.name && p.name === q.name) || (p.tax && p.tax === q.tax) ? 1 : 0)));
}

/** Toplu okuma (Raporlar): çağıranın elindeki satırlarla, kayıt başına yeni sorgu yok. rows: caseAt'inki. */
export function peopleOf(store) {
  const once = keeper();
  return {
    /** Satırın kişisi, ekranda yazdığı gibi; kişi kolonu (Adı ile Soyadı ayrıysa ikisi de) columns'ta, satırın gösterilecek hücrelerinde zaten varsa ya da hiç yoksa "". */
    nameBeyond(page, row, columns) {
      const item = caseAt(store, page, [row], once);
      const table = once(JSON.stringify(["table", item.place]), () => layoutOf(item.sample)); // ofisin eklediği sütun (Baba Adı) tablonun kişi kolonunun yerine geçmez
      const layout = table.parts || table.person ? table : ownLayout(item, once);
      return (layout.parts || [layout.person].filter(Boolean)).every(column => columns.includes(column)) ? "" : personText(row.shown, layout);
    },
    /** Numaranın bu sayfalardaki kaydı hep aynı kişinin mi (satırın yazıldığı sayfa bilinmiyorsa; Kayıt Notları ve Görevler raporu, S-258-88). places: [[sayfa, satırlar]]. */
    isOne(places) {
      const [first, ...rest] = places.map(([page, rows]) => caseAt(store, page, rows.slice(0, 20), once));
      return rest.every(item => relation(first, item, once) === 2);
    },
  };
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
  const once = keeper();
  const load = () => {
    const pages = store.all(PAGES, key).map(row => row.page);
    const mine = pages.length > 1 ? recordAt(store, dataset, page, key, once) : null;
    return new Map(pages.map(item => [item, item === page ? 2 : mine ? relation(mine, recordAt(store, dataset, item, key, once), once) : 0]));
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
