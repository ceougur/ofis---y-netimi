# D1 ikinci tur — taslak düzeltmeler (kod/ altındaki kopyalara). Her değişiklik tam metin eşleşmesiyle; eşleşme sayısı 1 değilse durur.
import sys, io
KOD = sys.argv[1]
def degistir(yol, eski, yeni, adet=1):
    tam = f"{KOD}/{yol}"
    metin = io.open(tam, encoding="utf-8", newline="").read()
    n = metin.count(eski)
    if n != adet:
        sys.exit(f"{yol}: beklenen {adet} eşleşme, bulunan {n}: {eski[:90]!r}")
    io.open(tam, "w", encoding="utf-8", newline="").write(metin.replace(eski, yeni))
    print("tamam", yol, eski[:60].replace("\n", " "))

# 1. Tek borç sırası: bir kalemi kapatanlar (yalnız devir planı okuyucusu; sayılmayan alan)
degistir("server/lib/obligation-queue.mjs",
'''  Object.defineProperty(result, "returnShares", { get: () => (returns ||= closureShares(net, returnIdOf)), enumerable: false });
''',
'''  Object.defineProperty(result, "returnShares", { get: () => (returns ||= closureShares(net, returnIdOf)), enumerable: false });
  // 2.5.4 D1 tur 2: aynı okuyucu için bir kalemi kapatanlar (NET geçiş, kuyruğun işlediği sırayla; ters kayıt değil).
  const closuresOf = key => (net.itemByKey.get(key)?.closures || []).filter(closure => !closure.reverse).map(({ payer, amount, mode, date }) => ({ lineId: payer?.lineId || "", kind: payer?.kind || "", date: date || "", mode, minor: amount }));
  Object.defineProperty(result, "closuresOf", { value: closuresOf, enumerable: false });
''')

# 2. Devir planı okuyucusu: tamamı şüpheli faturaya sığmayan yeni yıl tahsilatı + önceki devrin faturasız şüpheli payının hareket günü
degistir("server/lib/devir/plan-reader.mjs",
'''import { dayAfter } from "./plan.mjs";
''',
'''import { doubtfulPieceOf, movementDayOf } from "./doubtful-piece.mjs";
import { dayAfter } from "./plan.mjs";
''')
degistir("server/lib/devir/plan-reader.mjs",
'''  if (!later.length && !returns.length) return { lines: own, reserved: new Map(), docs, rows: [] };
  const full = queue(input.withExtras(input.batchSettleInput(party, lines, tables, today), extras, party));
''',
'''  if (!later.length && !returns.length) return { lines: own, reserved: new Map(), docs, rows: [] };
  const full = queue(liveInput({ party, lines, tables, extras, input, today }));
''')
degistir("server/lib/devir/plan-reader.mjs",
'''/** Bir carinin K sonrası mahsuplarının ve iadelerinin ≤K belgelere ayırımı.''',
'''/** Carinin devirsiz tek borç sırasının girdisi (bütün satırları; programın bugünkü kuyruğu). */
const liveInput = ({ party, lines, tables, extras, input, today }) => input.withExtras(input.batchSettleInput(party, lines, tables, today), extras, party);

/** Bir carinin K sonrası mahsuplarının ve iadelerinin ≤K belgelere ayırımı.''')
degistir("server/lib/devir/plan-reader.mjs",
'''/** Ön denetimin olguları (preflight.mjs; plan §5 + G4 + S-2 / S-3) — yalnız sayım ve küçük örnek listeleri. */''',
'''// ---------- 2.5.4 D1 tur 2 — TAMAMI şüpheli faturaya devirden ÖNCE bağlanmış yeni yıl tahsilatı ----------
// Bağlı tahsilat faturayı her şeyden önce kapatır: devirsiz dosyada o faturayı önceden kapatmış bağsız para yerini ona bırakıp başka borca kayar. Devirli dosyada eski yılın kapanışları
// donmuştur; faturaya K'deki açığından fazlası bağlıysa fazlası başka borca akar, şüpheli ayırıcısı (lib/doubtful-gl.mjs) ise 128'den yalnız faturanın payını düşer → 128 / 120 devirsizden
// ayrılır, devir (ve Devri Yenile) hesap tutarsızlığı diye dururdu. Faturanın TAMAMI şüpheliyken kayıt faturadan taşar: devirsizde tahsilatın faturayı kapatan kısmının tamamı 128'den düşer —
// bağsız tahsilatla (en eski kayıt önce) aynı sonuç. Bu yüzden faturanın devreden açığına SIĞMAYAN bağ arşiv başvurusuna döner (31.12'de kapanmış faturaya bağlı tahsilat gibi). Açığa sığan bağ
// ve faturayı gerçekten aşan ödeme (başka parayı yerinden etmez) kaleme bağlı kalır; bir kısmı şüpheli olan faturada kayıt faturanın içinde biter, pay iki dosyada aynıdır → dokunulmaz.
const fullyDoubtful = item => item.side === "receivable" && item.key.startsWith("inv:") && !item.planId && minor(item.doubtful) > 0 && minor(item.doubtful) >= minor(item.remaining);
/** Bir carinin böyle bağlarının tahsilat satırları. targets: ≤K faturalar içinde K sonrası bağı olanlar; live: () → devirsiz tek borç sırası (yalnız gerekince kurulur — ders 47). */
export function looseReceiptsOf({ items, targets, K, live }) {
  const out = [];
  for (const item of items) {
    if (!fullyDoubtful(item) || !targets.has(item.key.slice(4))) continue;
    const receipts = new Map();
    let room = minor(item.remaining);
    for (const { lineId, kind, date, mode, minor: taken } of live().closuresOf(item.key)) {
      if (date <= K) continue;
      if (mode === "linked" && kind === "payment") receipts.set(lineId, (receipts.get(lineId) || 0) + taken);
      else if (mode === "linked" || mode === "offset") room -= taken; // iade ve mahsup kendi payını devreden açıktan alır (offsetReservations)
    }
    for (const [lineId, taken] of receipts) {
      if (taken > room) out.push(lineId);
      else room -= taken;
    }
  }
  return out;
}
/** Tahsilat satırlarının fatura bağını taşıyan kayıtlar (cari satırı, banka işlemi, çek / senet olayı ve evrakı) — `tablo|kimlik|alan`. */
function linkRowsOf(store, lineIds) {
  if (!lineIds.length) return new Set();
  const rows = store.all("SELECT * FROM account_entries WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(lineIds));
  const out = new Set();
  for (const row of rows) {
    out.add(`account_entries|${row.id}|invoice_id`);
    if (row.event_id) out.add(`fin_events|${row.event_id}|invoice_id`);
    if (row.source !== "cheque" || !row.source_id) continue;
    out.add(`cheques|${row.source_id}|invoice_id`);
    for (const event of store.all("SELECT id FROM cheque_events WHERE cheque_id = ?", row.source_id)) out.add(`cheque_events|${event.id}|invoice_id`);
  }
  return out;
}

/** Ön denetimin olguları (preflight.mjs; plan §5 + G4 + S-2 / S-3) — yalnız sayım ve küçük örnek listeleri. */''')
degistir("server/lib/devir/plan-reader.mjs",
'''  const offsetRows = [];
  for (const [id, lines] of ledgers) {
''',
'''  const offsetRows = [];
  const linkTargets = new Set(links.map(link => link.invoiceId).filter(Boolean));
  const looseReceipts = [];
  for (const [id, lines] of ledgers) {
''')
degistir("server/lib/devir/plan-reader.mjs",
'''    const items = withReserved(result.items, reservation, queued);
    obligations.set(id, items);
''',
'''    const items = withMovementDays(withReserved(result.items, reservation, queued), own);
    obligations.set(id, items);
    let live = null;
    looseReceipts.push(...looseReceiptsOf({ items, targets: linkTargets, K, live: () => (live ||= buildObligations(liveInput({ party: id, lines, tables, extras, input, today }))) }));
''')
degistir("server/lib/devir/plan-reader.mjs",
'''/**
 * Devir planının olguları. ledger: routes/ledger.mjs servis nesnesi''',
'''/** 2.5.4 D1 tur 2: önceki devrin faturasız şüpheli payının asıl hareket günü (satırın açıklamasında; Vade Tarihi borcun kendi vadesidir) — ikinci devirde de Alacak Yaşlandırma günü. */
function withMovementDays(items, lines) {
  const wanted = new Set(items.filter(item => item.doubtful > 0 && doubtfulPieceOf(item.lineId)).map(item => item.lineId));
  if (!wanted.size) return items;
  const days = new Map(lines.filter(line => wanted.has(line.id)).map(line => [line.id, movementDayOf(line.note)]));
  return items.map(item => (days.get(item.lineId) ? { ...item, movementDay: days.get(item.lineId) } : item));
}

/**
 * Devir planının olguları. ledger: routes/ledger.mjs servis nesnesi''')
degistir("server/lib/devir/plan-reader.mjs",
'''    links,
    offsetReservations: offsetRows,
''',
'''    links,
    looseLinks: linkRowsOf(store, looseReceipts),
    offsetReservations: offsetRows,
''')

# 3. Şüpheli satırın kimlik modülü: açıklamadaki asıl hareket günü (yazan apply.mjs, okuyan ikinci devir ve Alacak Yaşlandırma)
degistir("server/lib/devir/doubtful-piece.mjs",
'''/** Fatura / taksit kaleminin payı mı''',
'''// Faturasız payın (f) günleri ikidir (2.5.4 D1 tur 2): Vade Tarihi borcun kendi vadesidir (yeni yılda tek borç sırası onunla dizer), asıl hareket günü açıklamadadır ("… · Kalem gg.aa.yyyy)" —
// Alacak Yaşlandırma faturasız borcu hareket gününden yaşlandırır). İki gün aynıysa ve tek parçaysa açıklamada gün yoktur. Önceki sürümlerin satırında Vade Tarihi de hareket günüdür.
export const MOVEMENT_DAY_GLOB = "* · Kalem [0-3][0-9].[01][0-9].[12][0-9][0-9][0-9])";
/** Açıklamadaki asıl hareket günü (yyyy-aa-gg); yoksa "". */
export function movementDayOf(note) {
  const match = / · Kalem (\\d{2})\\.(\\d{2})\\.(\\d{4})\\)$/.exec(String(note || ""));
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
}

/** Fatura / taksit kaleminin payı mı''')

# 4. Plan: faturasız payın iki günü; sığmayan bağ arşiv başvurusu
degistir("server/lib/devir/plan.mjs",
''' * Bir carinin borç sırasındaki şüpheli payları (item.doubtful > 0), kalem sırasıyla: [{ gun, minor, tag }]. gun: kalemin devirsiz yaşlandırmadaki günü — faturada vadesi; taksit kartında
 * taksitin vadesi; önceki devrin şüpheli parçasında ve fatura kaleminde (Vade Tarihi asıl gündür) vadesi; öbür faturasız harekette hareket günü (2.5.2 BM-KTB-R (a) kuralı AYNEN).
 */''',
''' * Bir carinin borç sırasındaki şüpheli payları (item.doubtful > 0), kalem sırasıyla: [{ gun, vade, minor, tag }]. gun: kalemin devirsiz yaşlandırmadaki günü — faturada vadesi; taksit
 * kartında taksitin vadesi; önceki devrin şüpheli parçasında açıklamasındaki hareket günü, yoksa vadesi; öbür faturasız harekette hareket günü (2.5.2 BM-KTB-R (a) kuralı AYNEN).
 * vade: kalemin KENDİ vadesi — yeni yılda tek borç sırası payı onunla dizer. 2.5.4 D1 tur 2: faturasız payda önceden hareket günü yazılıyordu; ileri vadeli Borç Yaz yeni yılda vadesi önce
 * gelen faturanın önüne geçiyor, tahsilat yanlış kalemi kapatıyordu (bakiye ve hesaplar doğru; Açık Faturalar / Kapatılacak Fatura / Yaşlandırma devirsizden farklı).
 */''')
degistir("server/lib/devir/plan.mjs",
'''    const gun = kalemli || piece ? item.vade || item.date : item.date;
''',
'''    const vade = item.vade || item.date;
    const gun = item.movementDay || (kalemli || piece ? vade : item.date);
''')
degistir("server/lib/devir/plan.mjs",
'''    out.push({ gun: gun || "", minor, tag: kept || own });
''',
'''    out.push({ gun: gun || "", vade: vade || "", minor, tag: kept || own });
''')
degistir("server/lib/devir/plan.mjs",
'''  const push = (gun, minor, tag) => {
    const last = pieces[pieces.length - 1];
    if (last && last.vade === gun && last.tag === tag) last.minor += minor;
    else pieces.push({ vade: gun, minor, tag });
  };
''',
'''  const push = (gun, vade, minor, tag) => {
    const last = pieces[pieces.length - 1];
    if (last && last.gun === gun && last.vade === vade && last.tag === tag) last.minor += minor;
    else pieces.push({ gun, vade, minor, tag });
  };
''')
degistir("server/lib/devir/plan.mjs",
'''    push(head.gun, take, head.tag);
''',
'''    push(head.gun, head.vade, take, head.tag);
''')
degistir("server/lib/devir/plan.mjs",
'''  if (rest > 0) push(oldest, rest, "f");
  return pieces.map((piece, index) => ({ kimlik: `${kimlik}:${index + 1}${piece.tag}`, vade: piece.vade, minor: piece.minor, kalem: isItemPiece(piece) }));
''',
'''  if (rest > 0) push(oldest, oldest, rest, "f");
  return pieces.map((piece, index) => ({ kimlik: `${kimlik}:${index + 1}${piece.tag}`, vade: piece.vade, minor: piece.minor, kalem: isItemPiece(piece), ...(piece.gun === piece.vade ? {} : { gun: piece.gun }) }));
''')
degistir("server/lib/devir/plan.mjs",
'''      return openKeys.has(key) && link.table !== "plans"
        ? { tablo: link.table, satir: link.rowId, alan: link.field, tarih: link.date, eskiHedef: target, yeniHedef: `devir-${year}-kalem-${key}`, tur: "acik-kalem", ...archiveOf, ...offset }
        : { tablo: link.table, satir: link.rowId, alan: link.field, tarih: link.date, eskiHedef: target, yeniHedef: "", tur: "arsiv-basvurusu", arsiv, ...offset };
''',
'''      // 2.5.4 D1 tur 2: TAMAMI şüpheli faturanın devreden açığına sığmayan tahsilat bağı da arşiv başvurusudur (plan-reader.mjs looseReceiptsOf). `bagsiz`: faturanın kalemi dosyada olduğu
      // hâlde bağın boşaltıldığını Devri Yenile'ye söyler (renew.mjs 5 — kullanıcının değişikliği sanılmasın).
      const bagsiz = Boolean(facts.looseLinks?.has(`${link.table}|${link.rowId}|${link.field}`));
      return openKeys.has(key) && link.table !== "plans" && !bagsiz
        ? { tablo: link.table, satir: link.rowId, alan: link.field, tarih: link.date, eskiHedef: target, yeniHedef: `devir-${year}-kalem-${key}`, tur: "acik-kalem", ...archiveOf, ...offset }
        : { tablo: link.table, satir: link.rowId, alan: link.field, tarih: link.date, eskiHedef: target, yeniHedef: "", tur: "arsiv-basvurusu", arsiv, ...offset, ...(bagsiz ? { bagsiz } : {}) };
''')

# 5. Uygulayıcı: Vade Tarihi borcun vadesi; hareket günü açıklamada
degistir("server/lib/devir/apply.mjs",
'''        const text = pieces.length > 1 && piece.vade ? `${note.slice(0, -1)} · Kalem ${piece.vade.split("-").reverse().join(".")})` : note;
''',
'''        // 2.5.4 D1 tur 2: faturasız payda vade ile hareket günü ayrıysa (piece.gun) açıklama hareket gününü taşır — tek parçada da (doubtful-piece.mjs movementDayOf).
        const day = piece.gun || (pieces.length > 1 ? piece.vade : "");
        const text = day ? `${note.slice(0, -1)} · Kalem ${day.split("-").reverse().join(".")})` : note;
''')

# 6. Devir Raporu: gösterilen gün AYNEN (kalemin asıl günü)
degistir("server/lib/devir/report.mjs",
'''`${tl(piece.minor)}${piece.vade ? ` (${dayText(piece.vade)})` : ""}`''',
'''`${tl(piece.minor)}${piece.vade ? ` (${dayText(piece.gun || piece.vade)})` : ""}`''')

# 7. Alacak Yaşlandırma: faturasız payın günü açıklamadaki hareket günü
degistir("server/lib/receivable-aging.mjs",
'''import { doubtfulPieceOf, isItemPiece } from "./devir/doubtful-piece.mjs";
''',
'''import { MOVEMENT_DAY_GLOB, doubtfulPieceOf, isItemPiece } from "./devir/doubtful-piece.mjs";
''')
degistir("server/lib/receivable-aging.mjs",
'''    const devir = hasDevirRows
      ? "CASE WHEN devir_run <> '' AND id LIKE 'devir-____-kalem-line:%' AND note GLOB '*([0-3][0-9].[01][0-9].[12][0-9][0-9][0-9])' THEN substr(note, -5, 4) || '-' || substr(note, -8, 2) || '-' || substr(note, -11, 2) WHEN devir_run <> '' AND due_date <> '' THEN due_date ELSE date END"
      : "date";
''',
'''    // 2.5.4 D1 tur 2: şüpheliye alınmış faturasız borcun payı da (`…-supheli-…f`) aynı kuralla — Vade Tarihi borcun kendi vadesidir, asıl hareket günü açıklamadadır (doubtful-piece.mjs). Açıklamasında
    // gün yoksa (tek parça, vadesiz borç; önceki sürümlerin satırı) Vade Tarihi hareket günüdür.
    const devir = hasDevirRows
      ? `CASE WHEN devir_run <> '' AND ((id LIKE 'devir-____-kalem-line:%' AND note GLOB '*([0-3][0-9].[01][0-9].[12][0-9][0-9][0-9])') OR (id LIKE 'devir-____-supheli-%f' AND note GLOB '${MOVEMENT_DAY_GLOB}')) THEN substr(note, -5, 4) || '-' || substr(note, -8, 2) || '-' || substr(note, -11, 2) WHEN devir_run <> '' AND due_date <> '' THEN due_date ELSE date END`
      : "date";
''')

# 8. Devri Yenile: önceki devrin boşalttığı bağ (kalemi dosyada olsa da) kullanıcının değişikliği sayılmaz
degistir("server/lib/devir/renew.mjs",
'''  del("bank_lines", "DELETE FROM main.bank_lines WHERE event_id IN (SELECT id FROM main.fin_events WHERE devir_run = ?)", oldRunId);
''',
'''  // 2.5.4 D1 tur 2: önceki devrin arşiv başvurusuna çevirdiği bağlar (5. adım; başvurular aşağıda silinmeden okunur).
  const emptied = new Set(has(store, "archive_refs") ? store.all("SELECT src_table AS tablo, src_id AS satir, field AS alan FROM main.archive_refs WHERE devir_run = ?", oldRunId).map(bondKeyOf) : []);
  del("bank_lines", "DELETE FROM main.bank_lines WHERE event_id IN (SELECT id FROM main.fin_events WHERE devir_run = ?)", oldRunId);
''')
degistir("server/lib/devir/renew.mjs",
'''  const writtenBy = link => (link.tablo === "plans" ? "" : ["inv", "line"]''',
'''  // 2.5.4 D1 tur 2: `bagsiz` bağın faturasının kalemi dosyadadır ama devir bağı boşaltmıştı (plan.mjs) — başvurusu varsa yazdığı değer ''.
  const writtenBy = link => (link.tablo === "plans" || (link.bagsiz && emptied.has(bondKeyOf(link))) ? "" : ["inv", "line"]''')

# 9. Ödeme Hatırlatma / Ekstre önizlemesi: "N kişiye bu dönem daha önce gönderildi" sayısı
degistir("server/lib/whatsapp/queue.mjs",
'''      // Gönder" / "Bunları Çıkar", varsayılan Bunları Çıkar). Bilgi makine defterinden (geri yükleme silmez).
      const last = sent.get(account.id);
      if (last && !["Zaten Kuyrukta", "Sonucu Belirsiz"].includes(person.skip)) person.sentBefore = last;
''',
'''      // Gönder" / "Bunları Çıkar", varsayılan Bunları Çıkar). Bilgi makine defterinden (geri yükleme silmez).
      // 2.5.4 oh (onaylı ilke 2.5 — C5C-ILKE-TASLAK): sorunun sayısına başka nedenle elenen kişi girmez; ona cevap ne olursa olsun ileti gitmez. Tek istisna numarası sonradan silinen kişidir
      // (BAŞ MİMAR KARARI 06.11.2026 12:33 — kâhin Y20-14 / Y20-16).
      const last = sent.get(account.id);
      if (last && ["", SKIP_NO_PHONE].includes(person.skip)) person.sentBefore = last;
''')
degistir("server/lib/whatsapp/queue.mjs",
'''const SKIP_UNREADABLE = "Gecikmiş Borç Okunamadı";
''',
'''const SKIP_UNREADABLE = "Gecikmiş Borç Okunamadı";
const SKIP_NO_PHONE = "Telefon yok"; // alici.mjs'in nedeni
''')
