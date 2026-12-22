import io
R = "/root/destek-ortam/ana-yk/para254-d1/"
def oku(p): return io.open(R + p, encoding="utf-8", newline="").read()
def yaz(p, s): io.open(R + p, "w", encoding="utf-8", newline="").write(s)
def ed(p, ciftler):
    s = oku(p)
    for a, b in ciftler:
        assert s.count(a) == 1, (p, s.count(a), a[:120])
        s = s.replace(a, b)
    yaz(p, s)

# ---------------------------------------------------------------- kimlik modülü: kalem ve pay ayrı iki soru
ed("server/lib/devir/doubtful-piece.mjs", [
  ("""/**
 * Şüpheliye alınmış fatura yeni yılda iki satırdadır: kalem (`devir-<yıl>-kalem-inv:<fatura>` — şüpheli olmayan kalan; tamamı şüpheliyse 0,00 TL) ve şüpheli pay. İkisinin ortak anahtarı
 * "<yıl>|<fatura>"; başka satırda "".
 */
export function invoiceShareKey(id) {
  const item = INVOICE_ITEM.exec(String(id || ""));
  if (item) return `${item[1]}|${item[2]}`;
  const piece = doubtfulPieceOf(id);
  return piece?.tag.startsWith("i.") && piece.tag !== UNKNOWN_ITEM ? `${piece.year}|${piece.tag.slice(2)}` : "";
}

/** Tamamı şüpheliye alınmış faturanın 0,00 TL'lik devir kalemi: bağ / mahsup hedefidir; hareket listelerinde (kart, ekstre, Tüm Cari Hareketleri) gösterilmez. */
export const isEmptyInvoiceItem = line => !line.debit && !line.credit && INVOICE_ITEM.test(String(line.id || ""));
""", """// Şüpheliye alınmış fatura yeni yılda iki satırdadır: KALEM (`devir-<yıl>-kalem-inv:<fatura>` — şüpheli olmayan kalan; tamamı şüpheliyse 0,00 TL) ve şüpheli PAY. İkisinin ortak anahtarı
// "<yıl>|<fatura>"; işlev kendi satırı olmayan kimlikte "" döner.
export function invoiceItemKey(id) {
  const match = INVOICE_ITEM.exec(String(id || ""));
  return match ? `${match[1]}|${match[2]}` : "";
}
export function invoiceShareKey(id) {
  const piece = doubtfulPieceOf(id);
  return piece?.tag.startsWith("i.") && piece.tag !== UNKNOWN_ITEM ? `${piece.year}|${piece.tag.slice(2)}` : "";
}

/** Tamamı şüpheliye alınmış faturanın 0,00 TL'lik kalemi: bağ / mahsup hedefidir; hareket listelerinde (cari kartı, ekstre, Tüm Cari Hareketleri) gösterilmez. */
export const isEmptyInvoiceItem = line => !line.debit && !line.credit && invoiceItemKey(line.id) !== "";
"""),
])
ed("server/lib/obligation-queue.mjs", [
  ('import { invoiceShareKey } from "./devir/doubtful-piece.mjs";', 'import { invoiceItemKey, invoiceShareKey } from "./devir/doubtful-piece.mjs";'),
  ("""const isInvoiceShare = line => cents(line.debit) > 0 && DEVIR_DOUBTFUL_LINE.test(String(line.id)) && invoiceShareKey(line.id) !== "";
""", """const isInvoiceShare = line => cents(line.debit) > 0 && invoiceShareKey(line.id) !== "";
"""),
  ("  const itemOf = new Map(lines.filter(line => DEVIR_INVOICE_ITEM.test(String(line.id))).map(line => [invoiceShareKey(line.id), line]));\n",
   "  const itemOf = new Map(lines.filter(line => invoiceItemKey(line.id)).map(line => [invoiceItemKey(line.id), line]));\n"),
])

# ---------------------------------------------------------------- ayrılan pay ile şüpheli
ed("server/lib/devir/plan-reader.mjs", [
  ("""/** Ayrılan payı K kuyruğunun kalemlerine geri ekler (belgenin açık kalemi; yoksa belgenin kendi verisinden kurulur — vade: faturanın vadesi / satırın Vade Tarihi, yoksa belge günü). */
""", """/** Ayrılan payı K kuyruğunun kalemlerine geri ekler (belgenin açık kalemi; yoksa belgenin kendi verisinden kurulur — vade: faturanın vadesi / satırın Vade Tarihi, yoksa belge günü);
 *  şüpheli kayıtların ayrılan paya düşen kısmı da kalemindedir (doubtfulOnReserved). */
"""),
  ("""      promise: queued.promises?.get(line.id) || "",
      due: true,
      doubtful: 0,
    });
  }
  return out;
}
""", """      promise: queued.promises?.get(line.id) || "",
      due: true,
      doubtful: 0,
    });
  }
  return doubtfulOnReserved(out, reserved, queued.doubtfulRecords || []);
}
// 2.5.4 D1: K kuyruğu ayrılan payı görmediğinden şüpheli kaydın o faturaya düşen kısmı yersiz kalır, devir onu "faturasız" yazardı. Devirsizde kayıt o faturanın açığını tutar → artan, ayrılan
// payın kaleminde (alacak yönü; pay ve kalemin şüpheli olmayan kalanı kadar). Kuyruğun kendi dağıttığı şüpheli DEĞİŞMEZ.
function doubtfulOnReserved(items, reserved, records) {
  const minorOf = value => Math.round((Number(value) || 0) * 100);
  let rest = records.reduce((sum, row) => sum + Math.max(0, Number(row.remainingMinor) || 0), 0) - items.reduce((sum, item) => sum + minorOf(item.doubtful), 0);
  if (!(rest > 0)) return items;
  return items.map(item => {
    const take = item.side === "receivable" && reserved.has(item.key) ? Math.min(rest, reserved.get(item.key), minorOf(item.remaining) - minorOf(item.doubtful)) : 0;
    if (!(take > 0)) return item;
    rest -= take;
    return { ...item, doubtful: (minorOf(item.doubtful) + take) / 100 };
  });
}
"""),
])

# ---------------------------------------------------------------- Devri Yenile
ed("server/lib/devir/renew.mjs", [
  ('import { ARCHIVE_TRASH_DIR } from "./swap.mjs";\n', 'import { ARCHIVE_TRASH_DIR } from "./swap.mjs";\nimport { invoiceItemKey, invoiceShareKey } from "./doubtful-piece.mjs";\n'),
  ("""/** Planın açık kalemleri: Map(kalem → { cari, minor }). */
export function planItemsOf(plan) {
""", """// 2.5.4 D1: şüpheliye alınmış faturada bağın kapatabileceği tutar, kalem + aynı faturanın şüpheli payıdır (tek borç sırası ikisini tek fatura sayar). Yalnız kaleme bakılsa, düzeltme payı
// faturadan faturaya kaydırınca (ör. vade değişti) kapatılabilir tutar düşmediği hâlde yenileme çakışma diye dururdu. shares: [şüpheli satırın kimliği, kuruş].
function addInvoiceShares(items, shares) {
  const byInvoice = new Map([...items].filter(([id]) => invoiceItemKey(id)).map(([id, item]) => [invoiceItemKey(id), item]));
  for (const [id, minor] of shares) {
    const item = byInvoice.get(invoiceShareKey(id));
    if (item) item.minor += minor;
  }
  return items;
}

/** Planın açık kalemleri: Map(kalem → { cari, minor }); fatura kaleminde şüpheli payı da içindedir. */
export function planItemsOf(plan) {
"""),
  ("""ad: account.ad || "", belgeNo: line.belge?.no || "" });
  return out;
}
""", """ad: account.ad || "", belgeNo: line.belge?.no || "" });
  return addInvoiceShares(out, (plan?.newYear?.supheli || []).flatMap(row => (row.parcalar || []).map(piece => [piece.kimlik, piece.minor])));
}
"""),
  ("""  const oldItems = new Map(store.all("SELECT id, account_id AS cari, amount FROM main.account_entries WHERE devir_run = ? AND id LIKE ?", oldRunId, KALEM).map(row => [row.id, { cari: row.cari, minor: Math.abs(minorOf(row.amount)) }]));
""", """  const carried = like => store.all("SELECT id, account_id AS cari, amount FROM main.account_entries WHERE devir_run = ? AND id LIKE ?", oldRunId, like).map(row => ({ ...row, minor: Math.abs(minorOf(row.amount)) }));
  const oldItems = addInvoiceShares(new Map(carried(KALEM).map(row => [row.id, { cari: row.cari, minor: row.minor }])), carried("devir-____-supheli-%").map(row => [row.id, row.minor]));
"""),
])

# ---------------------------------------------------------------- Kapatılacak Fatura / Mahsup Et
ed("server/routes/invoices.mjs", [
  ("""  const DEVIR_ITEM_NOTE = /^Devir: (.+) \\((\\d{2})\\.(\\d{2})\\.(\\d{4})\\)$/;
  function devirItemsOf(accountId, side) {
""", """  const DEVIR_ITEM_NOTE = /^Devir: (.+) \\((\\d{2})\\.(\\d{2})\\.(\\d{4})\\)$/;
  // Carinin devir kalemleri tek borç sırasında: Map(satır → { remaining: kendi açığı, covered: Mevcut Borç kartının aldığı kısım }); kalemi yoksa ya da kuyruk okunmuyorsa (yalnız test kipi) null.
  const devirStatesOf = accountId => (legacyClosing ? null : devirSideOf(obligationsOf(accountId, () => ledgerFor(accountId))));
  function devirItemsOf(accountId, side) {
"""),
  ("    const kuyruk = rows.length && !legacyClosing ? devirSideOf(obligationsOf(accountId, () => ledgerFor(accountId))) : null;\n", "    const kuyruk = rows.length ? devirStatesOf(accountId) : null;\n"),
  ("""        year: row.id.slice(6, 10), total: totalMinor / 100, remaining: remainingMinor / 100, label:""", """        // 2.5.4 D1: şüpheliye alınmış faturanın kalemi yalnız şüpheli olmayan kısmı taşır; toplam, kalandan küçük görünmez.
        year: row.id.slice(6, 10), total: Math.max(totalMinor, remainingMinor) / 100, remaining: remainingMinor / 100, label:"""),
  ("""    const entryKind = side === "sale" ? "credit" : "debt";
    const entries = store
      .all("SELECT id, kind, amount, date, note FROM account_entries WHERE account_id = ? AND source = '' AND kind = ? ORDER BY date, created_at", row.accountId, entryKind)
      .map(entry => ({ ...entry, label: entry.kind === "credit" ? "Alacak Yaz" : "Borç Yaz", left: roundMoney(Number(entry.amount) - (used.get(entry.id) || 0)) }))
      .filter(entry => entry.left > 0.004);
""", """    const entryKind = side === "sale" ? "credit" : "debt";
    // 2.5.4 D1 (S-KD3-3 = a: devirli = devirsiz): devrin fatura kaleminde kalan, karşı faturadaki gibi kalemin kendi açığıdır (tek borç sırasından; şüpheli payı içinde, tahsilatı düşülmüş).
    // Şüpheli payın kendi satırı aday değildir: tutarı kalemin açığındadır, ikinci kez mahsup edilirdi.
    const rowsOfKind = store
      .all("SELECT id, kind, amount, date, note FROM account_entries WHERE account_id = ? AND source = '' AND kind = ? ORDER BY date, created_at", row.accountId, entryKind)
      .filter(entry => !invoiceShareKey(entry.id));
    const devirStates = rowsOfKind.some(entry => invoiceItemKey(entry.id)) ? devirStatesOf(row.accountId) : null;
    const leftOf = entry => (devirStates && invoiceItemKey(entry.id) ? devirStates.get(entry.id)?.remaining || 0 : roundMoney(Number(entry.amount) - (used.get(entry.id) || 0)));
    const entries = rowsOfKind.map(entry => ({ ...entry, label: entry.kind === "credit" ? "Alacak Yaz" : "Borç Yaz", left: leftOf(entry) })).filter(entry => entry.left > 0.004);
"""),
])
s = oku("server/routes/invoices.mjs")
a = 'import { CLOSER_MODES, bondLockOf, buildObligations, devirSideOf, lockChainOf } from "../lib/obligation-queue.mjs";\n'
assert s.count(a) == 1
yaz("server/routes/invoices.mjs", s.replace(a, a + 'import { invoiceItemKey, invoiceShareKey } from "../lib/devir/doubtful-piece.mjs";\n'))

# ---------------------------------------------------------------- Açık Faturalar satırı + eski sürüm notu
O = "server/lib/devir/open-items.mjs"
ed(O, [
  ('import { withArchiveDb } from "./archive-invoices.mjs";\n', 'import { withArchiveDb } from "./archive-invoices.mjs";\nimport { doubtfulPieceOf } from "./doubtful-piece.mjs";\n'),
  ("""    const payableMinor = cents(Math.abs(Number(row.amount) || 0));
    out.push({
      id: row.id,
      number: note ? note[1] : "",
""", """    // 2.5.4 D1: şüpheliye alınmış faturanın açığı kalemin tutarını aşar (kalem yalnız şüpheli olmayan kısmı taşır; tamamı şüpheliyse 0,00 TL) → tutar en az açığı kadar.
    const payableMinor = Math.max(openMinor, cents(Math.abs(Number(row.amount) || 0)));
    out.push({
      id: row.id,
      number: note ? note[1] : "",
"""),
])
s = oku(O)
a = "// 2.5.3 P4b — B 214 (S-BITIS-1 (2); BİLİNEN SINIR 2.5.2:"
assert s.count(a) == 1
yaz(O, s.replace(a, """// 2.5.4 D1 — S-254-D1 = A (kullanıcı 22.12.2026, AYNEN: "Hepsinde öneri"): önceki sürümün yazdığı devirde şüpheli payın hangi faturaya ait olduğu dosyada yoktur (ek `k` ya da eksiz tek satır) →
// o faturalar Açık Faturalar'da görünmez; rapor bunu söyler, Devri Yenile düzeltir. Faturasız pay (`f`) sayılmaz: onun faturası yoktur.
/** Önceki sürümün devrettiği, faturası yazılmamış şüpheli alacak: [{ year, amount }] (yıl sırasıyla). accountId verilirse o carinin. Silinmiş cari sayılmaz (raporun satırları gibi). */
export function unlistedDoubtful(store, accountId = "") {
  if (!hasDevirColumn(store)) return [];
  const rows = store.all(
    `SELECT e.id, e.amount FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
     WHERE e.id >= 'devir-' AND e.id < 'devir.' AND e.id LIKE 'devir-____-supheli-%' AND e.kind = 'debt' AND e.devir_run <> ''${accountId ? " AND e.account_id = ?" : ""}`,
    ...(accountId ? [accountId] : []),
  );
  const minorOf = new Map();
  for (const row of rows) {
    const piece = doubtfulPieceOf(row.id);
    if (piece && (piece.tag === "" || piece.tag === "k")) minorOf.set(piece.year, (minorOf.get(piece.year) || 0) + cents(row.amount));
  }
  return [...minorOf].sort(([a], [b]) => (a < b ? -1 : 1)).map(([year, minor]) => ({ year, amount: minor / 100 }));
}

""" + a))

# ---------------------------------------------------------------- hareket listeleri (gösterim)
ed("server/lib/plan-item-no.mjs", [
  ("""// Kart listesinden (forAccount öğeleri; her biri items taşır) taksit numaraları — cari kartında ek sorgu yok.
""", """/**
 * Cari defterinin GÖSTERİLEN satırları (aynı gösterim yolları): numaralı metin, devrin 0,00 TL'lik fatura kalemi hariç (2.5.4 D1 — tutarı ayrı satırdaki şüpheli alacakta; satır yalnız bağ
 * hedefidir, okuyana bir şey söylemez). Kuyruğun girdisi ham satırlardır.
 */
export function shownLines(lines, numbers) {
  return numberedLines(Array.isArray(lines) && lines.some(isEmptyInvoiceItem) ? lines.filter(line => !isEmptyInvoiceItem(line)) : lines, numbers);
}

// Kart listesinden (forAccount öğeleri; her biri items taşır) taksit numaraları — cari kartında ek sorgu yok.
"""),
])
s = oku("server/lib/plan-item-no.mjs")
print(s[:1600])
