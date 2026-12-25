// 2.5.0 Ç5-A tur 1 — açılış düzeni (docs/erp/C5-ACILIS-TASARIM.md §2.4, §2.8, §3.5, §11): KG-16 "Açılış Olabilir" listesi, "Açılış Karşılığı" ikinci yükleyicisi (519 / 500,
// modüllerin kendi tablolarından; journal()'dan bağımsız SQL) ve kilitsiz geçmiş yıl bilgisi (S53). Açılış Eşleştirme Fişi ve Kural Farkı Düzeltme Fişi TUR 2'de bu dosyaya eklenir
// (eşleştirme denetimi aynı `openingCounterpart` toplamını okur).
import { ACCOUNT_PLAN, LEDGER_RULE_ALIASES } from "./general-ledger.mjs";
import { leanAll } from "./lean-rows.mjs";
import { parseAmount, roundMoney } from "./money.mjs";
import { isOpeningCandidateNote } from "./migrations.mjs";
import { createMoneyLines } from "./bank/money-lines.mjs";

export { isOpeningCandidateNote };
/** KG-16 durumları (account_entries.opening_review, göç 48): '' = listede değil; candidate = onay bekliyor (S47: defterde 519); confirmed = açılış (M-02 / M-03); rejected = sıradan Borç / Alacak Yaz. */
export const OPENING_REVIEW = Object.freeze({ none: "", candidate: "candidate", confirmed: "confirmed", rejected: "rejected" });
const DECIDED = new Set([OPENING_REVIEW.candidate, OPENING_REVIEW.confirmed, OPENING_REVIEW.rejected]);
const has = (store, table) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));
const hasColumn = (store, table, column) => store.all(`PRAGMA table_info(${table})`).some(item => item.name === column);
const cents = value => Math.round((Number(value) || 0) * 100);

/**
 * Silinenler'den geri alınan cari satırının KG-16 durumu (BAŞ MİMAR B8; KULLANICI S51 = A) — routes/accounts.mjs geri alma INSERT'inin `opening_review` (ve kapının kopyası
 * `opening_review_gate`) değeri (Ç5-A tur 1e'de bağlandı; silme yükü `openingReview`'i taşır). payload: silinmeden önceki satır (2.4.x yükünde openingReview yok);
 * restoredIsOpening: geri alınan satıra yazılan is_opening (carinin başka açılışı varsa 0 — 2.4.6 kuralı).
 *   - açılış işaretiyle dönüyor → '' (Açılış Bakiyesi satırı; listeye girmez);
 *   - açılış işaretli silinmiş (yükte isOpening; 2.4.5 yükünde açıklama "Açılış bakiyesi"), carinin başka açılışı yüzünden işaretsiz dönüyor → candidate (S51 = A — 2.5.0'da
 *     silinmiş yükte de: S51 yükteki duruma ÖNCELİKLİDİR);
 *   - yükte durum varsa (2.5.0'da silinmiş) silinmeden önceki durum AYNEN (onaylı onaylı, reddedilen reddedilen, aday aday döner; '' — göçten sonra elle girilmiş "Açılış…" — ''
 *     kalır: K8-1);
 *   - 2.4.x yükü, işaretsiz, açıklaması KG-16 kuralına uyuyor → candidate (B8: göçte aday olacaktı);
 *   - öbürleri ''.
 */
export function restoredOpeningReview(payload, restoredIsOpening) {
  if (Number(restoredIsOpening) === 1) return OPENING_REVIEW.none;
  if (!["debt", "credit"].includes(String(payload?.kind || "")) || String(payload?.source || "")) return OPENING_REVIEW.none;
  if (payload?.isOpening === true || Number(payload?.isOpening) === 1) return OPENING_REVIEW.candidate;
  if (payload && Object.hasOwn(payload, "openingReview")) return DECIDED.has(String(payload.openingReview)) ? String(payload.openingReview) : OPENING_REVIEW.none;
  return isOpeningCandidateNote(payload?.note) ? OPENING_REVIEW.candidate : OPENING_REVIEW.none;
}

/**
 * "Açılış Karşılığı" ikinci yükleyicisi (§2.8; BAŞ MİMAR B2 — `expected()`'e GİRMEZ, K6 değişmez): 519 = −(Σ modül açılışları) + Σ fiş satırlarının 519'u; 500 = Σ fiş satırlarının
 * 500'ü. Kuruş, borç artı. Modül açılışları kendi tablolarından (journal() okunmaz):
 *   Kasa açılışı (is_opening; transfer değil — 2.5.4 EH-5: eksi kasayla devreden yılın çıkış yönündeki açılışı ters işaretle) · cari açılışı (is_opening ya da opening_review candidate / confirmed; silinmemiş cari) · yüklenen taksit kartı (KG-5: T − P,
 *   Mevcut Borcu Taksitlendir değil) ve öbür kartların açılış satırları (B 519) · stok açılışı (miktar × birim fiyat, tamsayı) · banka açılış / Devir Kapanışı satırları (saklı
 *   500, rol opening / closing) · cariye işlenmemiş açılış evrakı (alınan −, verilen +, carisiz karşılıksız +) · saklanan fişler (ledger_voucher_lines).
 */
export function openingCounterpart(store) {
  const parts = { cash: 0, accounts: 0, plans: 0, stock: 0, bank: 0, unassigned: 0, cheques: 0, devirCheques: 0, vat: 0, vouchers519: 0, vouchers500: 0 };
  const sum = (sql, ...args) => Number(store.get(sql, ...args)?.n) || 0;
  if (has(store, "cash_entries") && hasColumn(store, "cash_entries", "is_opening")) {
    parts.cash = -sum("SELECT COALESCE(SUM(CASE kind WHEN 'in' THEN 1 ELSE -1 END * CAST(ROUND(amount * 100) AS INTEGER)), 0) AS n FROM cash_entries WHERE is_opening = 1 AND COALESCE(transfer_id, '') = ''");
  }
  if (has(store, "account_entries") && has(store, "accounts") && hasColumn(store, "account_entries", "is_opening")) {
    const review = hasColumn(store, "account_entries", "opening_review") ? " OR e.opening_review IN ('candidate', 'confirmed')" : "";
    // 2.5.2 D4a TUR 3 (§15.3; tasarım d4a3 §3): yıl sonu devrinin yazdığı cari satırları (devir_run dolu — göç 56) defterde HEPSİ açılış maddesidir, karşı 519 (routes/ledger.mjs —
    // Borç / Alacak Toplamı ve AÇIK KALEM satırları; açık kalem is_opening 0 yazılır, tek borç sırasında kendi vadesiyle durur). Devirsiz dosyada devir_run dolu satır yok → aynı toplam.
    const devirRows = hasColumn(store, "account_entries", "devir_run") ? " OR e.devir_run <> ''" : "";
    // Ç5-A tur 1c (hız; C5-ACILIS-TASARIM §13 H4): CROSS JOIN yalnız birleşim SIRASINI belirler (sonuç aynı iç birleşim) — satırlar önce koşulla süzülür, cari yalnız eşleşen
    // satır için aranır. Planlayıcı aksi hâlde silinmemiş her cari için bütün satırlarını dolaşıyordu (100.000 satırda ~40 ms → ~20 ms).
    parts.accounts = sum(
      `SELECT COALESCE(SUM(CASE e.kind WHEN 'debt' THEN -CAST(ROUND(e.amount * 100) AS INTEGER) ELSE CAST(ROUND(e.amount * 100) AS INTEGER) END), 0) AS n
       FROM account_entries e CROSS JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
       WHERE e.kind IN ('debt', 'credit') AND e.source NOT IN ('cheque', 'invoice', 'doubtful', 'stock') AND (e.is_opening = 1${review}${devirRows})`,
    );
  }
  if (has(store, "plans") && has(store, "plan_entries") && hasColumn(store, "plans", "import_id")) {
    // 2.5.2 D4a TUR 3 (§15.3): devirle gelen kart (plans.devir_run — göç 57) defterde Excel kartı gibi DEĞİL (routes/ledger.mjs): carili kartın K kalanı devrin cari satırında (kart ve
    // devir açılışı maddesiz → 519'a girmez); carisiz kartın K kalanı (devir_open_minor) TEK açılış maddesi B 127 / A 519. Devirsiz dosyada devir_run dolu kart yok → aynı toplam.
    const devirPlans = hasColumn(store, "plans", "devir_run");
    const notDevir = devirPlans ? " AND p.devir_run = ''" : "";
    for (const row of store.all(
      `SELECT p.total, COALESCE((SELECT SUM(e.amount) FROM plan_entries e WHERE e.plan_id = p.id AND e.kind = 'in' AND e.opening = 1), 0) AS paid
       FROM plans p WHERE p.deleted_at IS NULL AND p.import_id <> '' AND NOT p.covers_balance${notDevir}`,
    )) parts.plans -= cents(roundMoney((Number(row.total) || 0) - (Number(row.paid) || 0)));
    parts.plans += sum(
      `SELECT COALESCE(SUM(CAST(ROUND(e.amount * 100) AS INTEGER)), 0) AS n FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL
       WHERE e.kind = 'in' AND e.opening = 1 AND NOT (p.import_id <> '' AND NOT p.covers_balance)${notDevir}`,
    );
    if (devirPlans && hasColumn(store, "plans", "devir_open_minor")) parts.plans -= sum("SELECT COALESCE(SUM(p.devir_open_minor), 0) AS n FROM plans p WHERE p.deleted_at IS NULL AND p.devir_run <> '' AND COALESCE(p.account_id, '') = ''");
  }
  if (has(store, "stock_moves") && hasColumn(store, "stock_moves", "is_opening")) {
    // 2.5.2 D4a TUR 6 (S-D4A4-1 = A): devir izli açılışın değeri hareketin tutarı (general-ledger.mjs stockOpeningValue ile aynı kural); öbürleri AYNEN miktar × birim fiyat.
    const devirRun = hasColumn(store, "stock_moves", "devir_run") ? "devir_run" : "''";
    for (const row of store.all(`SELECT qty, unit_price AS price, amount, ${devirRun} AS devirRun FROM stock_moves WHERE is_opening = 1 AND kind = 'in' AND pay = 'none'`)) {
      if (row.devirRun) {
        parts.stock -= Math.round((Number(row.amount) || 0) * 100);
        continue;
      }
      const units = BigInt(Math.round((Number(row.qty) || 0) * 1000)) * BigInt(Math.round((Number(row.price) || 0) * 10000));
      parts.stock -= Number((units + 50_000n) / 100_000n);
    }
  }
  if (has(store, "bank_lines") && has(store, "fin_events")) {
    parts.bank = sum("SELECT COALESCE(SUM(CASE l.side WHEN 'D' THEN l.try_minor ELSE -l.try_minor END), 0) AS n FROM bank_lines l JOIN fin_events f ON f.id = l.event_id WHERE l.role IN ('opening', 'closing') AND l.gl = '500' AND l.try_minor > 0");
  }
  // 2.5.0 Ç7a tur 2 (K-14 / K-15, S179 = A; lib/bank/opening-cover.mjs): "açılışta sayılmış" hesabı atanmamış satırlar (Hesapsız (Açılıştan Önce), Devir Kapanışı'nın kapattığı
  // eski hareketler; Devir Kapanışı'nın para tarafı dahil — `bank`'taki kapanış satırını netler) defterde 519'dadır: giriş B 519, çıkış A 519.
  if (has(store, "bank_accounts") || has(store, "fin_events")) parts.unassigned = createMoneyLines(store).coveredTotal().cents;
  if (has(store, "cheques") && hasColumn(store, "cheques", "is_opening")) {
    const planLinked = has(store, "plan_entries") && has(store, "plans") ? "AND NOT EXISTS (SELECT 1 FROM plan_entries pe JOIN plans p ON p.id = pe.plan_id AND p.deleted_at IS NULL WHERE pe.cheque_id = c.id)" : "";
    const posted = "EXISTS (SELECT 1 FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.source = 'cheque' AND e.source_id = c.id AND e.account_id = c.account_id AND e.kind = ?)";
    // 2.5.5: devirle gelen açılış evrakının yeni yıldaki açılışı devir olayıdır (aşağıda devirCheques); işareti (is_opening) durduğu için burada ikinci kez sayılıyordu — "carilere dokunmadan"
    // yüklenmiş evrak 31 Aralık'ta portföydeyse devrin son denetimi tutmuyor, devir tamamlanmıyordu (2.5.2'den beri). Yeni yıldaki karşılıksızı AYNEN sayılır (routes/ledger.mjs free-bounce).
    const carried = has(store, "cheque_events") && hasColumn(store, "cheque_events", "devir_run") ? "WHEN EXISTS (SELECT 1 FROM cheque_events d WHERE d.cheque_id = c.id AND d.kind = 'devir' AND d.devir_run <> '') THEN 0 " : "";
    parts.cheques = sum(
      `SELECT COALESCE(SUM(CASE ${carried}WHEN c.direction = 'in' THEN -CAST(ROUND(c.amount * 100) AS INTEGER) ELSE CAST(ROUND(c.amount * 100) AS INTEGER) END
                          + CASE WHEN c.direction = 'in' AND c.status = 'bounced' AND EXISTS (SELECT 1 FROM cheque_events ev WHERE ev.cheque_id = c.id AND ev.kind = 'bounce') AND NOT ${posted}
                                 THEN CAST(ROUND(c.amount * 100) AS INTEGER) ELSE 0 END), 0) AS n
       FROM cheques c
       WHERE c.deleted_at IS NULL AND c.is_opening = 1 ${planLinked}
         AND NOT EXISTS (SELECT 1 FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
                         WHERE e.source = 'cheque' AND e.source_id = c.id AND e.account_id = c.account_id AND e.kind = CASE WHEN c.direction = 'in' THEN 'credit' ELSE 'debt' END)`,
      "debt",
    );
  }
  // 2.5.2 D4a TUR 3 (§15.3): devirle gelen evrakın TEK 'devir' olayı (cheque_events.devir_run — göç 55 / 56) — portföyde / bankada alınan evrak B 101 / 121 — A 519, ödenecek verilen evrak
  // B 519 — A 103 / 321; ciroda ve karşılıksız evrakın açılışı yok (routes/ledger.mjs ile aynı süzgeç). Vergi açılışı (vat_openings — göç 58): hesap tutarının karşısı 519.
  if (has(store, "cheque_events") && has(store, "cheques") && hasColumn(store, "cheque_events", "devir_run")) {
    parts.devirCheques = sum(
      `SELECT COALESCE(SUM(CASE WHEN c.direction = 'in' THEN -CAST(ROUND(ev.amount * 100) AS INTEGER) ELSE CAST(ROUND(ev.amount * 100) AS INTEGER) END), 0) AS n
       FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id AND c.deleted_at IS NULL
       WHERE ev.devir_run <> '' AND ev.kind = 'devir' AND ((c.direction = 'in' AND ev.to_status IN ('portfolio', 'bank')) OR (c.direction <> 'in' AND ev.to_status = 'pending'))`,
    );
  }
  // 2.5.2 D4a TUR 5 (İş 2 — 2b): devirle gelen şüpheli kaydın K'deki karşılığı devrin gününde B 519 / A 129 (lib/doubtful-gl.mjs "Karşılık Devir Açılışı"; yevmiyenin süzgeciyle aynı: silinmemiş
  // carinin iptal edilmemiş kaydı). Kaydın açık tutarı (B 128 / A kontrol) 519'a girmez — karşısı devrin cari şüpheli satırı (`accounts` parçasında, devir_run). Devirsiz dosyada 0.
  if (has(store, "doubtful_receivables") && hasColumn(store, "doubtful_receivables", "devir_provision_minor")) {
    // Alan yalnız devirli şüpheli karşılığı varken yanıta girer: devirsiz dosyada Mutabakat'ın yanıtı ÖNCEKİYLE bayt bayt aynı (devirsiz eşdeğerlik — d4a5-rapor).
    const doubtful = sum(
      `SELECT COALESCE(SUM(d.devir_provision_minor), 0) AS n FROM doubtful_receivables d JOIN accounts a ON a.id = d.account_id AND a.deleted_at IS NULL
       WHERE d.devir_run <> '' AND d.status <> 'cancelled' AND d.devir_provision_minor > 0`,
    );
    if (doubtful) parts.doubtful = doubtful;
  }
  if (has(store, "vat_openings")) parts.vat = -sum("SELECT COALESCE(SUM(minor), 0) AS n FROM vat_openings");
  // 2.5.2 D4a TUR 6 (göç 60): kayıt tahsilatı alt defterinin devir açılışı (336.90) — karşısı 519 (routes/ledger.mjs rows). Alan yalnız devirli açılış varken yanıta girer (devirsiz dosyada
  // Mutabakat yanıtı önceki koduyla bayt bayt aynı — devirsiz eşdeğerlik).
  if (has(store, "payment_openings")) {
    const opened = sum("SELECT COALESCE(SUM(minor), 0) AS n FROM payment_openings");
    if (opened) parts.payments = -opened;
  }
  if (has(store, "ledger_voucher_lines")) {
    parts.vouchers519 = sum("SELECT COALESCE(SUM(debit_minor - credit_minor), 0) AS n FROM ledger_voucher_lines WHERE account = '519'");
    parts.vouchers500 = sum("SELECT COALESCE(SUM(debit_minor - credit_minor), 0) AS n FROM ledger_voucher_lines WHERE account = '500'");
  }
  const counterpart = parts.cash + parts.accounts + parts.plans + parts.stock + parts.bank + parts.unassigned + parts.cheques + parts.devirCheques + (parts.doubtful || 0) + parts.vat + (parts.payments || 0) + parts.vouchers519;
  return { 519: counterpart, 500: parts.vouchers500, parts };
}

/**
 * S127 = A (KULLANICI KARARI 11.11.2026, "bir olay tek kez yazılır"; C5-ACILIS-TASARIM §12.1): KG-5'ten ÖNCEKİ kuralla (2.4.9 ve takma adı "2.5.0") donmuş dönem ile Excel /
 * tablo taksit kartının iki kuraldaki yerleşimi kilit sınırının İKİ YANINA düşüyorsa kart eski kurala bağlıdır (journal() `pinnedOld`: kart Kayıt Tarihi'nde T, açılış satırları
 * kendi günlerinde — donmuş defterdeki maddeyle aynı kimlik / tarih / cari tutarı; karma okumada ikinci kez yazılmaz, eksik de kalmaz). Dönüş: bağlı kart kimlikleri (Set).
 * Eski kurallı bölge: koşu tablosunun sırayla yeniden oynatılması — tamamlanmış freeze kesitleri (from, through], tamamlanmış thaw kırpar; bekleyen eski kurallı koşunun kesiti de
 * bölgedir (göç / onarım penceresi: ara dilim o kuralla canlı türetilir — lib/ledger-snapshots.mjs middleOf). İleri yön (eski yerleşimin bir parçası bölgede, yeni yerleşim
 * dışında): eski maddelerden biri donmuş satırlarda GERÇEKTEN varsa (tarih indeksiyle; bekleyen kesitte tarih yeter) bağlı — donmadan sonra açılan / Silinenler'den dönen kart
 * yeni kuralla kalır. Ters yön (yeni yerleşim bölgede, eski yerleşim tamamen değil): bağlı (yeni kural maddeyi donmuş döneme koyar, karma okumada görünmezdi).
 * İkisi de bölgede (C5 §3.3 örneği) ya da ikisi de dışında: bağlı DEĞİL (yeni kural; fark ruleDiff'te). Donmuş koşu yoksa (kilitsiz) boş küme — sorgu yok.
 * ids (Ç5-A tur 1d, İş F — hız, ders 47; C5-ACILIS-TASARIM §14.7): verilirse yalnız bu kartlar değerlendirilir. Karar KART BAŞINADIR (kartın kendi maddeleri + koşu tablosunun
 * bölgesi; başka kart karara girmez) → sonuç = (süzgeçsiz sonuç ∩ ids). Kapının süzgeçli türetmesi (rows(filter)) her yazımda bütün yüklenen kartları ve açılış satırlarını
 * taramasın diye (100 bin satırda süzgeçli build başına ~2,5 ms).
 * frozenInside (2.5.2 G1 — S-DKA611-1 = A, BM-G1-0; YALNIZ cari tarafının çağrıları verir: lib/account-lines.mjs ledgerPlansByAccount / ledgerPlansOf, routes/plans.mjs forAccount): 'ikisi de
 * bölgede' kartı da, eski maddelerinden biri donmuş satırlarda GERÇEKTEN varsa bağlı sayılır — cari defter donmaz (her okumada canlı türetilir), Ana Defter ise o dönemi donmuş satırlardan
 * (eski yer) okur; seçenek cari tarafını Ana Defter'in GÖSTERDİĞİ yere koyar. Ana Defter'in çağrısı (routes/ledger.mjs) seçeneği vermez: onun kararı ve Kural Değişikliği Farkı aynen.
 */
export function oldRulePinnedPlans(store, { ids = null, frozenInside = false } = {}) {
  const out = new Set();
  if (Array.isArray(ids) && !ids.length) return out;
  if (!has(store, "ledger_snapshot_runs") || !has(store, "ledger_snapshots") || !has(store, "plans") || !has(store, "plan_imports") || !hasColumn(store, "plans", "import_id")) return out;
  const preKg5 = rule => (LEDGER_RULE_ALIASES[rule] || rule) === "2.4.9";
  let segments = [];
  let pending = null;
  for (const run of leanAll(store, "SELECT no, kind, state, from_date AS fromDate, through, rule_version AS rule FROM ledger_snapshot_runs WHERE state IN ('done', 'pending') ORDER BY no")) {
    if (run.state === "pending") {
      pending = run;
      continue;
    }
    if (run.kind === "thaw") {
      const upto = String(run.through || "");
      segments = segments.map(segment => ({ ...segment, through: segment.through > upto ? upto : segment.through })).filter(segment => segment.through > segment.from);
    } else if (run.kind === "freeze" && run.through) segments.push({ from: String(run.fromDate || ""), through: String(run.through), rule: run.rule, frozen: true });
  }
  const done = segments.length ? segments.at(-1).through : "";
  if (pending && pending.kind === "freeze" && pending.through > done) segments.push({ from: done, through: String(pending.through), rule: pending.rule, frozen: false });
  const old = segments.filter(segment => preKg5(segment.rule));
  if (!old.length) return out;
  const regionOf = day => old.find(segment => day > segment.from && day <= segment.through) || null;
  const frozenRules = Object.keys(LEDGER_RULE_ALIASES).filter(preKg5).concat("2.4.9");
  const marks = frozenRules.map(() => "?").join(", ");
  const present = (id, day) => {
    const segment = regionOf(day);
    if (!segment) return false;
    if (!segment.frozen) return true;
    return Boolean(store.get(`SELECT 1 AS found FROM ledger_snapshots WHERE date = ? AND entry_id = ? AND rule_version IN (${marks}) LIMIT 1`, day, id, ...frozenRules));
  };
  const scoped = Array.isArray(ids);
  const scope = scoped ? [JSON.stringify([...new Set(ids.map(String))])] : [];
  const cards = leanAll(store,
    `SELECT p.id, COALESCE(NULLIF(p.registered_on, ''), substr(p.created_at, 1, 10)) AS date, COALESCE((SELECT x.created_at FROM plan_imports x WHERE x.id = p.import_id), '') AS importedAt
     FROM plans p WHERE p.deleted_at IS NULL AND p.import_id <> '' AND NOT p.covers_balance${scoped ? " AND p.id IN (SELECT value FROM json_each(?))" : ""}`,
    ...scope,
  );
  if (!cards.length) return out;
  const openings = new Map();
  for (const row of leanAll(store,
    `SELECT e.id, e.plan_id AS planId, e.date FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL
     WHERE e.kind = 'in' AND e.opening = 1 AND p.import_id <> '' AND NOT p.covers_balance${scoped ? " AND e.plan_id IN (SELECT value FROM json_each(?))" : ""}`,
    ...scope,
  )) {
    if (!openings.has(row.planId)) openings.set(row.planId, []);
    openings.get(row.planId).push(row);
  }
  for (const card of cards) {
    // Eski kuralın maddeleri: kart (Kayıt Tarihi) + her açılış satırı (kendi günü). Yeni kuralın tek maddesi: kartın Kayıt Tarihi (journal() ile aynı kural — 2.5.1 D3 tur 3 S-KD-3 = B;
    // önceden yüklemenin yerel günü).
    const legacy = [{ id: `plan:${card.id}`, date: String(card.date) }, ...(openings.get(card.id) || []).map(row => ({ id: `plan-entry:${row.id}`, date: String(row.date) }))];
    const fresh = String(card.date);
    const inside = legacy.filter(item => regionOf(item.date));
    const freshInside = Boolean(regionOf(fresh));
    // 2.5.2 G1 (S-DKA611-1 = A'nın 'ikisi de içeride' alt sınıfı; KTA-2 (c) önerisi): frozenInside (YALNIZ cari tarafı) — iki yerleşim de eski kurallı bölgedeyse (eski maddelerin HEPSİ;
    // biri dışarıdaysa ters yön zaten bağlı) ve eski maddelerden biri donmuş satırlarda GERÇEKTEN varsa kart cari tarafta da eski yerinde (donmuş Ana Defter'deki yer; 2.5.1 gibi). Donmuş
    // defterde maddesi olmayan kart (donmadan sonra Silinenler'den dönen) yeni kuralla kalır. Ana Defter bu seçeneği VERMEZ (kararı ve ruleDiff DEĞİŞMEZ).
    if (frozenInside && freshInside && inside.length === legacy.length) {
      if (legacy.some(item => present(item.id, item.date))) out.add(card.id);
      continue;
    }
    if (freshInside ? inside.length === legacy.length : inside.length === 0) continue;
    if (freshInside || inside.some(item => present(item.id, item.date))) out.add(card.id);
  }
  return out;
}

/** Yevmiyede hesabın bakiyesi (kuruş, borç artı). */
export function ledgerBalanceOf(entries, account) {
  let out = 0;
  for (const entry of entries) for (const line of entry.lines) if (line.account === account) out += line.debit - line.credit;
  return out;
}

/**
 * S53 = A (kilitsiz geçmiş yıl): dönem kilidinin ötesindeki GEÇMİŞ yıllarda (kilit < yıl sonu < bu yılın 1 Ocak'ı) Ç5-A kuralının değiştirdiği madde (açılış karşı hesabı 519,
 * formdan carisiz evrak 649.90 / 770.90) varsa yıllar. Defter Mutabakatı / Mutabakat Testi bilgi (uyarı) satırı ve "yılı kilitleyin" önerisi bundan.
 */
export function unlockedPastYears(entries, { lock = "", today = "" } = {}) {
  const yearStart = `${String(today).slice(0, 4)}-01-01`;
  if (!/^\d{4}-01-01$/.test(yearStart)) return [];
  const years = new Set();
  for (const entry of entries) {
    if (entry.date >= yearStart || (lock && entry.date <= lock)) continue;
    if (entry.lines.some(line => line.account === "519" || line.sub === "649.90" || line.sub === "770.90")) years.add(entry.date.slice(0, 4));
  }
  return [...years].sort();
}

/**
 * Ç5-A tur 1e (dar kontrol G-1; C5-ACILIS-TASARIM §15.2 (2)): KG-16 durumunun kapı dışı değişikliği — durumu (opening_review) kapının yazdığı kopyasından (opening_review_gate, göç 50)
 * farklı satırlar. lib/integrity.mjs tam taramasının "opening:review" denetimi (COMMIT'te değil). Sütun yoksa (eski şema) null.
 */
export function openingReviewDrift(store) {
  if (!has(store, "account_entries") || !hasColumn(store, "account_entries", "opening_review_gate")) return null;
  const count = Number(store.get("SELECT COUNT(*) AS n FROM account_entries WHERE opening_review <> opening_review_gate")?.n) || 0;
  if (!count) return { count: 0, sample: [] };
  const text = value => ({ "": "listede değil", candidate: "onay bekliyor", confirmed: "açılış", rejected: "açılış değil" })[String(value)] ?? String(value);
  const sample = store
    .all("SELECT id, date, opening_review AS review, opening_review_gate AS gate FROM account_entries WHERE opening_review <> opening_review_gate ORDER BY date, rowid LIMIT 5")
    .map(row => `${row.id} (${row.date}): ${text(row.gate)} → ${text(row.review)}`);
  return { count, sample };
}

/** KG-16 listesi ve kararı (uçlar: routes/opening-review.mjs). */
export function createOpeningReview({ store }) {
  const ready = () => has(store, "account_entries") && hasColumn(store, "account_entries", "opening_review");
  // Ç5-A tur 2c İş 3 (C5-ACILIS-TASARIM §17.10; tur 1e DÜŞÜK-3): sayfalama (limit / offset; verilmezse bütün liste — tur 1'in çıktısı AYNEN) ve toplam (`total`, yalnız sayfalı);
  // locked (kilit tarihi) verilirse her satıra `locked` (kilitli dönemde mi — ekran; B16) ve sayılara kilitli dönemde onay bekleyen sayı (`lockedCandidate`).
  function list({ all = false, limit = 0, offset = 0, locked = "" } = {}) {
    if (!ready()) return { items: [], counts: { candidate: 0, confirmed: 0, rejected: 0 } };
    const where = `e.opening_review ${all ? "IN ('candidate', 'confirmed', 'rejected')" : "= 'candidate'"}`;
    const paged = Number.isInteger(limit) && limit > 0;
    const items = store
      .all(
        // Sayfalı listede (ekran) aynı adlı iki cariyi ayırmak için cari no ve telefon da.
        `SELECT e.id, e.account_id AS accountId, a.name AS accountName, a.type AS accountType, e.kind, e.amount, e.date, e.note, e.opening_review AS review${paged ? ", COALESCE(a.ref_no, '') AS accountRef, COALESCE(a.phone, '') AS accountPhone" : ""}
         FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
         WHERE ${where} ORDER BY e.date, e.rowid${paged ? " LIMIT ? OFFSET ?" : ""}`,
        ...(paged ? [limit, Math.max(0, Math.trunc(Number(offset) || 0))] : []),
      )
      .map(row => ({ ...row, amount: roundMoney(Number(row.amount) || 0), ...(locked ? { locked: row.date <= locked } : {}) }));
    const out = { items, counts: counts({ locked }) };
    if (paged) out.total = Number(store.get(`SELECT COUNT(*) AS n FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE ${where}`)?.n) || 0;
    return out;
  }
  /** Durum sayıları (zil: tek GROUP BY); locked verilirse kilitli dönemde onay bekleyen sayı da (`lockedCandidate`; B16 — Kural Farkı fişi bunlar bitmeden yazılmaz). */
  function counts({ locked = "" } = {}) {
    const out = { candidate: 0, confirmed: 0, rejected: 0 };
    if (!ready()) return out;
    for (const row of store.all("SELECT e.opening_review AS review, COUNT(*) AS n FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.opening_review <> '' GROUP BY e.opening_review")) {
      if (Object.hasOwn(out, row.review)) out[row.review] = Number(row.n) || 0;
    }
    if (locked) {
      out.lockedCandidate = out.candidate
        ? Number(store.get("SELECT COUNT(*) AS n FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.opening_review = 'candidate' AND e.date <= ?", locked)?.n) || 0
        : 0;
    }
    return out;
  }
  /**
   * Karar: onay (confirmed) ya da ret (rejected). Satırın tutarı / tarihi / yönü / açılış işareti (is_opening) DEĞİŞMEZ; yalnız durum. Aynı karar tekrarı değişiklik yazmaz.
   * Ç5-A tur 1e (§15.2 (2)): kapının yazdığı durum (opening_review_gate, göç 50) AYNI işlemde yazılır; iki sütundan biri kararlıysa satır karar alır (kapı dışı değişiklikle
   * listeden düşmüş ya da durumu değişmiş satır yeniden kararla düzelir).
   */
  function decide(id, decision) {
    if (!ready()) return { status: 503 };
    const gated = hasColumn(store, "account_entries", "opening_review_gate");
    const row = store.get(`SELECT e.id, e.opening_review AS review, ${gated ? "e.opening_review_gate" : "e.opening_review"} AS gate, e.account_id AS accountId FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.id = ?`, id);
    if (!row || !(DECIDED.has(String(row.review)) || DECIDED.has(String(row.gate)))) return { status: 404 };
    // Ç5-A tur 2c İş 3: "undo" — kararı geri al: satır yeniden onay bekler (S47: defterde 519). Yalnız listedeki (kararlı) satır; para alanına dokunmaz.
    const next = decision === "confirm" ? OPENING_REVIEW.confirmed : decision === "undo" ? OPENING_REVIEW.candidate : OPENING_REVIEW.rejected;
    const { gate, ...head } = row;
    if (row.review === next && gate === next) return { status: 200, row: { ...head, review: next }, changed: false };
    // Para alanı değil (tutar, yön, tarih, yol, bakiye, Kasa değişmez; yalnız Ana Defter'in karşı hesabı 519 ↔ 602 / 770): para koruması (bank.post) dışında, gerekçeli ham yazım
    // (göç 35 / 48 gibi). Kapı (mutabakat) işlemin sonunda yine koşar.
    store.raw("ledger.opening-review", () => {
      store.run("UPDATE account_entries SET opening_review = ? WHERE id = ?", next, id);
      if (gated) store.run("UPDATE account_entries SET opening_review_gate = ? WHERE id = ?", next, id);
    });
    return { status: 200, row: { ...head, review: next, previous: row.review }, changed: true };
  }
  /**
   * Ç5-A tur 2c İş 3 — toplu karar. Çağıran AYNI işlemde çağırır (routes/opening-review.mjs store.tx): listede olmayan kimlik varsa { status: 404, missing } döner ve çağıran işlemi
   * geri alır — yarım toplu karar yazılmaz. Dönüş: { status: 200, rows: [{ id, accountId, review, previous?, changed }] }.
   */
  function decideMany(ids, decision) {
    if (!ready()) return { status: 503 };
    const rows = [];
    for (const id of [...new Set(ids.map(String))]) {
      const result = decide(id, decision);
      if (result.status !== 200) return { status: result.status, missing: id };
      rows.push({ ...result.row, changed: result.changed });
    }
    return { status: 200, rows };
  }
  return { list, counts, decide, decideMany };
}

// ---- 2.5.0 Ç5-A tur 2b İş 2 — Kural Farkı Düzeltme Fişi (C5-ACILIS-TASARIM §3.3, §17.8; KG-15 A; EK-1 M7; BAŞ MİMAR B14 (a), B16; KULLANICI S76 = A) ----
/** Ertesi gün (YYYY-AA-GG; takvim günü, saat dilimi yok). */
export const nextDayOf = iso => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return "";
  const at = new Date(`${iso}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + 1);
  return at.toISOString().slice(0, 10);
};
const RESULT_CLASSES = new Set(["6", "7"]);
/** Önceki yılın sonuç hesabı farkının fişteki hesabı: borç yönlü (gider artışı / gelir azalışı) 681, alacak yönlü 671 (§3.3). */
export const PRIOR_YEAR_ACCOUNTS = Object.freeze({ debit: "681", credit: "671" });
const PRIOR_YEAR_SET = new Set(Object.values(PRIOR_YEAR_ACCOUNTS));

/**
 * 2.5.0 Ç5-A tur 2e (S174 = A; C5-ACILIS-TASARIM §17.13) — Kural Farkı Düzeltme Fişi'nin 671 / 681 EŞLEME YILI: TEK tanım. Ön izleme (routes/ledger.mjs correctionView) ile Yönetim
 * satırı / Mutabakat Testi (lib/ledger-snapshots.mjs checks()) ikisi de bunu okur. Yıl = ilk açık günün (kilit + 1) yılı; kilit yoksa donmuş dönemin ertesi günü; o da yoksa bugünün yılı.
 * Yazılmış fişler bu yılla DEĞİL kendi yıllarıyla düşülür (ruleDiffCorrectionPlan postedByYear).
 */
export const ruleDiffCorrectionYear = ({ lock = "", cover = "", today = "" } = {}) => Number((nextDayOf(lock || cover) || String(today || "")).slice(0, 4)) || 0;

/**
 * Kural Farkı Düzeltme Fişi'nin planı (saf; veri tabanı yok). diff: snapshots.ruleDiff({ detail: true }) — { through, count, entries: [{ id, date, source, text, deltas: [{ year,
 * account, sub, party, minor }] }] } (minor = güncel − donmuş, borç artı). subledger: alt defter hesapları (routes/ledger.mjs subledgerAccounts — K6; fişe yazılmaz). year: fişin
 * yılı (ruleDiffCorrectionYear). postedByYear: yazılmış düzeltmelerin fişin KENDİ yılına göre net toplamı (postedRuleDiffCorrections().byYear; yıl → "hesap|alt hesap" → kuruş;
 * S174 = A). posted (eski biçim, yıl ayrımsız toplam) verilirse hepsi `year`ın fişi sayılır.
 *   - 1–5 sınıfı: kilit günü sonundaki BİRİKİMLİ fark (yıllar toplanır) hesap + alt hesap başına;
 *   - 6 / 7 sınıfı: farkın yılı = fişin yılı → aynı hesap; önceki yıl → (yıl, hesap, alt hesap) farkı borç yönlüyse 681, alacak yönlüyse 671;
 *   - ALT DEFTER (B14 (a); S76 = A): birikimli farkı sıfır olmayan alt defter hesabına katkı veren maddelerin BÜTÜN farkı fişin dışında kalır (fiş her zaman dengeli; dışarıda kalan
 *     fark `excluded`'da nedeniyle). Dışlama kararlı noktaya kadar yinelenir (bir maddenin dışlanması başka bir alt defter hesabının birikimini sıfırdan çıkarabilir).
 * Yazılmış fişin düşülmesi (S174 = A — fiş KENDİ yılında düzeltilmiş sayılır): fişin yılı < `year` ise fişin 6 / 7 sınıfı (671 / 681 dışı) satırı o yılın HAM farkından (yıl, hesap, alt
 * hesap) düşülür ve kalan ham fark `year`a göre eşlenir; fişin öbür satırları (1–5 sınıfı, 671 / 681) ve yılı ≥ `year` olan fişin bütün satırları eşlenmiş toplamdan düşülür. Bütün fişler
 * `year`ın fişiyse sonuç `expected − posted` (eski hesap AYNEN). Yılı `year`dan SONRA olan fiş (kilit fişin yılından geriye alındı; S185 = A) kendi yılının eşlemesiyle düşülür; farkı
 * aşıyorsa `ownYearOver`a girer ve hiç satır önerilmez (fiş kendi yılında ters kaydedilir).
 * Dönüş: { expected: Map, lines (düzeltilmemiş kalan; fiş satırları, kuruş), excluded: [{ account, sub, party, minor }], excludedEntries: Set, sources: [...],
 *   ownYearOver: [{ year, minor }] (yılı `year`dan sonra olan ve farkı aşan fişlerin yılı ve fazlası — borç tarafı, kuruş) }.
 */
export function ruleDiffCorrectionPlan({ diff, subledger = new Set(), year, posted = new Map(), postedByYear = null }) {
  const entries = (diff?.entries || []).filter(entry => entry.deltas?.length);
  const owned = account => subledger.has(account);
  const out = new Set();
  const subledgerTotals = () => {
    const totals = new Map();
    for (const entry of entries) {
      if (out.has(entry.id)) continue;
      for (const delta of entry.deltas) {
        if (!owned(delta.account)) continue;
        const key = `${delta.account}|${delta.sub}|${delta.party}`;
        totals.set(key, (totals.get(key) || 0) + delta.minor);
      }
    }
    return totals;
  };
  for (let changed = true; changed; ) {
    changed = false;
    const bad = new Set([...subledgerTotals()].filter(([, minor]) => minor !== 0).map(([key]) => key));
    if (!bad.size) break;
    for (const entry of entries) {
      if (out.has(entry.id)) continue;
      if (entry.deltas.some(delta => owned(delta.account) && bad.has(`${delta.account}|${delta.sub}|${delta.party}`))) {
        out.add(entry.id);
        changed = true;
      }
    }
  }
  const excludedTotals = new Map();
  const result = new Map();
  const expected = new Map();
  const add = (map, key, minor) => map.set(key, (map.get(key) || 0) + minor);
  for (const entry of entries) {
    for (const delta of entry.deltas) {
      if (out.has(entry.id)) {
        add(excludedTotals, `${delta.account}|${delta.sub}|${delta.party}`, delta.minor);
        continue;
      }
      if (RESULT_CLASSES.has(delta.account[0]) && delta.year !== year) add(result, `${delta.year}|${delta.account}|${delta.sub}`, delta.minor);
      // Fiş satırı cari taşımaz: cari hesapları (120, 320 …) alt defter hesabıdır, fişe yazılmaz (yukarıda dışlandı).
      else add(expected, `${delta.account}|${delta.sub}`, delta.minor);
    }
  }
  const priorOf = minor => `${minor > 0 ? PRIOR_YEAR_ACCOUNTS.debit : PRIOR_YEAR_ACCOUNTS.credit}|`;
  const same = new Map(expected); // eşleme yılının (ve 1–5 sınıfının) farkı; önceki yılların ham farkı `result`ta
  for (const [key, minor] of result) {
    if (!minor) continue;
    add(expected, priorOf(minor), minor);
  }
  // Yazılmış fişler (S174 = A): önceki yılın fişinin sonuç satırı o yılın ham farkından; öbürleri eşlenmiş toplamdan. Yılı eşleme yılından SONRA olan fiş (kilit fişin yılından
  // geriye alındı — S185 = A) burada değil, aşağıda KENDİ yılının eşlemesiyle düşülür.
  const byYear = postedByYear || new Map([[year, posted]]);
  const later = [...byYear].filter(([postYear]) => Number(postYear) > year).sort((a, b) => Number(a[0]) - Number(b[0]));
  const prior = new Map(result);
  const deducted = new Map();
  for (const [postYear, map] of byYear) {
    if (Number(postYear) > year) continue;
    for (const [key, minor] of map) {
      if (!minor) continue;
      const account = key.split("|")[0];
      if (Number(postYear) < year && RESULT_CLASSES.has(account[0]) && !PRIOR_YEAR_SET.has(account)) add(prior, `${postYear}|${key}`, -minor);
      else add(deducted, key, minor);
    }
  }
  const due = new Map(same);
  for (const [, minor] of prior) if (minor) add(due, priorOf(minor), minor);
  const rest = new Map();
  for (const key of new Set([...due.keys(), ...deducted.keys()])) {
    const minor = (due.get(key) || 0) - (deducted.get(key) || 0);
    if (minor) rest.set(key, minor);
  }
  // S185 = A (C5-ACILIS-TASARIM §17.15): yılı eşleme yılından SONRA olan fiş de KENDİ yılında düzeltilmiş sayılır. Kalan fark fişin yılının eşlemesine çevrilir (1–5 sınıfı ve
  // 671 / 681 aynı hesap; eşleme yılının 6 / 7 sınıfı farkı fişin yılında önceki yıl → kalanın yönüyle 671 / 681), fişin satırı kendi kovasındaki farkı (aynı yönde, en çok farkın kendisi
  // kadar) kapatır. Fişin satırı kovasındaki farkı AŞIYORSA fiş FAZLADIR (ownYearOver): eşleme yılına fiş ÖNERİLMEZ (hiç satır yok) — fazlası fişin kendi yılındadır, fiş kendi yılında
  // ters kaydedilir; ters kayıttan sonra kalan fark eşleme yılında önerilir. Kısmen kapanan kovada kalanı birden çok hesaba bölmek gerekirse (karar bunu söylemiyor) o fiş bugünkü
  // kuralla (eşlenmiş toplamdan) düşülür.
  const ownYearOver = [];
  for (const [postYear, map] of later) {
    const ownKey = (key, minor) => (RESULT_CLASSES.has(key[0]) && !PRIOR_YEAR_SET.has(key.split("|")[0]) ? priorOf(minor) : key);
    const buckets = new Map();
    for (const [key, minor] of rest) {
      const bucket = ownKey(key, minor);
      const item = buckets.get(bucket) || { minor: 0, keys: [] };
      item.minor += minor;
      item.keys.push(key);
      buckets.set(bucket, item);
    }
    const apply = [];
    const over = { debit: 0, credit: 0 };
    let split = false;
    for (const [key, minor] of map) {
      if (!minor) continue;
      const item = buckets.get(key) || { minor: 0, keys: [] };
      const covered = Math.sign(item.minor) === Math.sign(minor) ? Math.sign(minor) * Math.min(Math.abs(minor), Math.abs(item.minor)) : 0;
      if (minor - covered > 0) over.debit += minor - covered;
      else over.credit += covered - minor;
      if (!covered) continue;
      if (covered === item.minor) for (const own of item.keys) apply.push([own, rest.get(own)]);
      else if (item.keys.length === 1) apply.push([item.keys[0], covered]);
      else split = true;
    }
    if (over.debit || over.credit) {
      ownYearOver.push({ year: Number(postYear), minor: Math.max(over.debit, over.credit) });
      continue;
    }
    if (split) {
      for (const [key, minor] of map) if (minor) add(rest, key, -minor);
      continue;
    }
    for (const [key, minor] of apply) add(rest, key, -minor);
  }
  const lines = [];
  for (const [key, minor] of rest) {
    if (!minor || ownYearOver.length) continue;
    const [account, sub] = key.split("|");
    lines.push({ account, sub, party: "", debit: minor > 0 ? minor : 0, credit: minor < 0 ? -minor : 0 });
  }
  lines.sort((a, b) => a.account.localeCompare(b.account) || a.sub.localeCompare(b.sub) || b.debit - a.debit);
  const excluded = [...excludedTotals]
    .filter(([, minor]) => minor !== 0)
    .map(([key, minor]) => {
      const [account, sub, party] = key.split("|");
      return { account, sub, party, minor, subledger: owned(account) };
    })
    .sort((a, b) => a.account.localeCompare(b.account) || a.sub.localeCompare(b.sub) || a.party.localeCompare(b.party));
  const sources = entries.map(entry => ({ id: entry.id, date: entry.date, source: entry.source || "", text: entry.text || "", inFrozen: entry.inFrozen !== false, inLive: entry.inLive !== false, excluded: out.has(entry.id), deltas: entry.deltas }));
  return { expected, lines, excluded, excludedEntries: out, sources, ownYearOver };
}

/**
 * Yazılmış Kural Farkı Düzeltme Fişleri: net toplam (hesap|alt hesap → kuruş, borç artı; ters kayıtları dahil — ters kaydedilen fiş düşer), fişin KENDİ yılına göre net toplam (byYear: yıl →
 * hesap|alt hesap → kuruş; ters kaydın satırları ASIL fişin yılına sayılır — S174 = A, tur 2e), etkin (ters kaydı olmayan) fişler ve herhangi bir düzeltme fişi (ters kaydedilmiş dahil) var
 * mı. Tablo yoksa boş.
 */
export function postedRuleDiffCorrections(store) {
  const empty = { any: false, net: new Map(), byYear: new Map(), active: [] };
  if (!has(store, "ledger_vouchers") || !has(store, "ledger_voucher_lines")) return empty;
  if (!store.get("SELECT 1 AS found FROM ledger_vouchers WHERE type = 'rule-diff-correction' LIMIT 1")) return empty;
  const net = new Map();
  for (const row of store.all(
    `SELECT l.account, l.sub, SUM(l.debit_minor - l.credit_minor) AS net FROM ledger_vouchers v CROSS JOIN ledger_voucher_lines l ON l.voucher_id = v.id
     WHERE v.type = 'rule-diff-correction' OR (v.type = 'reversal' AND v.reversal_of IN (SELECT id FROM ledger_vouchers WHERE type = 'rule-diff-correction'))
     GROUP BY l.account, l.sub`,
  )) if (Number(row.net)) net.set(`${row.account}|${row.sub || ""}`, Number(row.net));
  const byYear = new Map();
  for (const row of store.all(
    `SELECT CAST(substr(COALESCE(o.date, v.date), 1, 4) AS INTEGER) AS year, l.account, l.sub, SUM(l.debit_minor - l.credit_minor) AS net
     FROM ledger_vouchers v CROSS JOIN ledger_voucher_lines l ON l.voucher_id = v.id LEFT JOIN ledger_vouchers o ON v.type = 'reversal' AND o.id = v.reversal_of
     WHERE v.type = 'rule-diff-correction' OR (v.type = 'reversal' AND o.type = 'rule-diff-correction')
     GROUP BY 1, l.account, l.sub`,
  )) {
    if (!Number(row.net)) continue;
    const year = Number(row.year);
    if (!byYear.has(year)) byYear.set(year, new Map());
    byYear.get(year).set(`${row.account}|${row.sub || ""}`, Number(row.net));
  }
  const active = store
    .all("SELECT v.id, v.year, v.no, v.date FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' AND NOT EXISTS (SELECT 1 FROM ledger_vouchers r WHERE r.reversal_of = v.id) ORDER BY v.date, v.rowid")
    .map(row => ({ id: row.id, year: Number(row.year), no: Number(row.no), date: row.date }));
  return { any: true, net, byYear, active };
}

// ---- 2.5.0 Ç5-A tur 2c İş 1 — Açılış Eşleştirme Fişi (C5-ACILIS-TASARIM §2.7, §17.10; kural kitabı M-11; BAŞ MİMAR B10; kâhin red kodları ESLESTIRME_HESAP / ESLESTIRME_TERS) ----
/** Açılış karşı hesabı (Eşleştirilecek Açılış Bakiyeleri; §2.2). */
export const OPENING_MATCH_ACCOUNT = "519";
const MATCH_MAX_LINES = 50;
/** Madde kimliğinin öneki → açılış türü (519 dökümü; karma defterin maddeleri). Sıra önemlidir (uzun önek önce). */
// Cariye işlenmemiş evrakın maddesi cari satırı biçimindedir ("account:free-in:<evrak>" / "account:free-out:<evrak>" — routes/ledger.mjs rows()); açılış evrakı sayılır.
const MATCH_SOURCES = [["plan-entry:", "plans"], ["plan:", "plans"], ["stock-open:", "stock"], ["stock:", "stock"], ["cash:", "cash"], ["account:free-", "cheques"], ["account:", "accounts"], ["bank:", "bank"], ["cheque", "cheques"], ["voucher", "vouchers"]];
const sourceKind = id => MATCH_SOURCES.find(([prefix]) => String(id).startsWith(prefix))?.[1] || "other";

/**
 * 519'un `date` günü SONUNDAKİ bakiyesi (kuruş, borç artı) ve açılış türlerine göre dökümü. entries: karma defter (Yevmiye / Mizan'ın okuduğu — routes/ledger.mjs book()); tarihi
 * `date`'ten sonra olan maddeler sayılmaz, AYNI günün maddeleri (açılışlar, önceki eşleştirme ve kural farkı fişleri) sayılır. Dökümün toplamı = bakiye.
 */
export function openingMatchBalance(entries, date) {
  const parts = { cash: 0, accounts: 0, plans: 0, stock: 0, bank: 0, unassigned: 0, cheques: 0, vouchers: 0, other: 0 };
  let balance = 0;
  for (const entry of entries) {
    if (entry.date > date) continue;
    for (const line of entry.lines) {
      if (line.account !== OPENING_MATCH_ACCOUNT) continue;
      const minor = line.debit - line.credit;
      balance += minor;
      // 2.5.0 Ç7a tur 2 (K-14 / K-15): hesabı atanmamış açılış öncesi hareketin 519 satırı (general-ledger journal `cover`) ayrı tür.
      parts[line.cover ? "unassigned" : sourceKind(entry.id)] += minor;
    }
  }
  return { balance, parts };
}

/**
 * K6 kümesinde (subledgerAccounts — mutabakatın beklenen bakiyeleri) olmayan ama bakiyesi modülden ya da bilanço sunumundan gelen hesaplar — eşleştirme fişi bunlara da yazmaz:
 * 153 Ticari Mallar (stok modülünün değeri; "eşleştirme fişi stok değerini DEĞİŞTİRMEZ"), 136 / 159 / 198 / 340 (ters bakiyeli cari / kart / vergi satırlarının bilançoda brüt
 * gösterim karşılıkları — Ç6'nın hesapladığı satırlar; §3.3 "hesaplanmış satırlar"). BAŞ MİMAR değerlendirmesine (raporda).
 */
export const OPENING_MATCH_EXCLUDED = Object.freeze(new Set(["136", "153", "159", "198", "340"]));
/** İzinli hedef hesaplar (M-11; §2.7): bilanço hesabı (1–5 sınıfı, hesap planında), 519 değil, alt defter hesabı değil (K6 + OPENING_MATCH_EXCLUDED). [{ code, name }]. */
export function openingMatchTargets(subledger = new Set()) {
  return Object.keys(ACCOUNT_PLAN)
    .filter(code => /^[1-5]\d\d$/.test(code) && code !== OPENING_MATCH_ACCOUNT && !subledger.has(code) && !OPENING_MATCH_EXCLUDED.has(code))
    .sort()
    .map(code => ({ code, name: ACCOUNT_PLAN[code]?.ad || code }));
}

/**
 * Açılış Eşleştirme Fişi'nin planı (saf). lines: [{ account, sub?, side: "debit" | "credit", amount }] (amount TL — metin ya da sayı) ya da kuruşla [{ account, sub?, debit, credit }];
 * balance: 519'un fiş tarihi gün sonu bakiyesi (openingMatchBalance). Dönüş: { lines (hedefler + kendiliğinden 519 satırı; kuruş), net, after } ya da { error: { status, code, message } }.
 *   - hedef izinli hesap (openingMatchTargets) değilse 400 opening-match-account (ESLESTIRME_HESAP);
 *   - 519 satırı = −(hedeflerin net borcu); net 0 → 400 opening-match-zero;
 *   - b = 519 bakiyesi, b' = b − net: b = 0 → 409 opening-match-nothing; b' ters işarete geçerse 409 opening-match-inverse (ESLESTIRME_TERS — aynı günün açılışları dahil);
 *     |b'| > |b| (519'u büyütür — M-11 "bakiyesi ya da bir kısmı" değil) → 409 opening-match-direction.
 */
export function openingMatchPlan({ lines, balance, subledger = new Set() }) {
  const fail = (status, code, message, extra = {}) => ({ error: { status, code, message, ...extra } });
  const allowed = new Set(openingMatchTargets(subledger).map(item => item.code));
  if (!Array.isArray(lines) || !lines.length) return fail(400, "opening-match-line", "Eşleştirilecek hedef hesap satırı girin.");
  if (lines.length > MATCH_MAX_LINES) return fail(400, "opening-match-line", `En çok ${MATCH_MAX_LINES} hedef satırı girilebilir.`);
  const targets = [];
  for (const [index, line] of lines.entries()) {
    const at = `${index + 1}. satır`;
    const account = String(line?.account ?? "").trim();
    if (!allowed.has(account)) {
      const why = account === OPENING_MATCH_ACCOUNT ? "519'un karşılığı kendiliğinden yazılır" : subledger.has(account) || OPENING_MATCH_EXCLUDED.has(account) ? "bakiyesi kendi modülünün kayıtlarından ya da bilanço gösteriminden gelir" : "eşleştirmede kullanılmaz (bilanço hesabı değil ya da hesap planında yok)";
      return fail(400, "opening-match-account", `${at}: ${account || "boş"} hesabı Açılış Eşleştirme'de hedef olamaz; ${why}.`, { line: index + 1, account });
    }
    const sub = String(line?.sub ?? "").trim();
    if (sub && !new RegExp(`^${account}\\.\\d{2,4}$`).test(sub)) return fail(400, "opening-match-account", `${at}: ${sub} alt hesabı ${account} hesabına ait değil.`, { line: index + 1, account });
    let debit;
    let credit;
    if (line?.side !== undefined) {
      const value = parseAmount(line?.amount);
      const minor = Math.round(value * 100);
      const exact = Number.isFinite(value) && Math.abs(value * 100 - minor) < 1e-6;
      if (!["debit", "credit"].includes(line.side) || !exact || !Number.isSafeInteger(minor) || minor <= 0) return fail(400, "opening-match-line", `${at}: tutarı sıfırdan büyük, en çok iki ondalıkla girin; borç ya da alacak seçin.`, { line: index + 1 });
      [debit, credit] = line.side === "debit" ? [minor, 0] : [0, minor];
    } else {
      [debit, credit] = [line?.debit ?? 0, line?.credit ?? 0];
      if (!Number.isSafeInteger(debit) || !Number.isSafeInteger(credit) || debit < 0 || credit < 0 || (debit > 0) === (credit > 0)) return fail(400, "opening-match-line", `${at}: satır ya borç ya alacak taşır (kuruş, sıfırdan büyük).`, { line: index + 1 });
    }
    targets.push({ account, sub, debit, credit });
  }
  const net = targets.reduce((sum, line) => sum + line.debit - line.credit, 0);
  if (!Number.isSafeInteger(net)) return fail(400, "opening-match-line", "Fiş toplamı çok büyük.");
  if (!net) return fail(400, "opening-match-zero", "Hedef satırların borcu alacağına eşit; 519'u değiştirmeyen fiş yazılmaz.");
  if (!balance) return fail(409, "opening-match-nothing", "Fiş tarihinde eşleştirilecek açılış bakiyesi (519) yok.", { balanceMinor: 0 });
  const after = balance - net;
  const side = minor => (minor > 0 ? "borç" : "alacak");
  const money = minor => (Math.abs(minor) / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (after && Math.sign(after) !== Math.sign(balance)) {
    return fail(409, "opening-match-inverse", `Fiş 519'u ters bakiyeye geçirir: fiş tarihinde 519 bakiyesi ${money(balance)} ${side(balance)}; en çok ${money(balance)} eşleştirilebilir (fişten sonra ${money(after)} ${side(after)} olurdu).`, { balanceMinor: balance, afterMinor: after });
  }
  if (Math.abs(after) > Math.abs(balance)) {
    return fail(409, "opening-match-direction", `Fiş 519 bakiyesini azaltmıyor, büyütüyor: fiş tarihinde 519 bakiyesi ${money(balance)} ${side(balance)}; hedef satırlar ${balance < 0 ? "alacak" : "borç"} tarafında olmalı.`, { balanceMinor: balance, afterMinor: after });
  }
  const counter = net > 0 ? { account: OPENING_MATCH_ACCOUNT, sub: "", debit: 0, credit: net } : { account: OPENING_MATCH_ACCOUNT, sub: "", debit: -net, credit: 0 };
  return { lines: [...targets, counter], net, after };
}

/**
 * Eşleştirme fişlerinin durumu (Mutabakat bilgi satırı; Ç6 "Kesin Değil — Ters Bakiye 519"): matched = etkin eşleştirme fişlerinin 519 net borcu (ters kayıtlar düşer); total = defterin
 * 519 bakiyesi (entries: tam taramanın maddeleri). Fişten sonra açılış silinir / değişir de 519 fişlerin yönünün tersine geçerse `inverse` (ENGELLENMEZ — §2.7). Fiş yoksa null (tek
 * `LIMIT 1` sorgusu).
 */
export function openingMatchState(store, entries) {
  if (!has(store, "ledger_vouchers") || !has(store, "ledger_voucher_lines")) return null;
  if (!store.get("SELECT 1 AS found FROM ledger_vouchers WHERE type = 'opening-match' LIMIT 1")) return null;
  const matched = Number(store.get(
    `SELECT COALESCE(SUM(l.debit_minor - l.credit_minor), 0) AS n FROM ledger_vouchers v CROSS JOIN ledger_voucher_lines l ON l.voucher_id = v.id
     WHERE l.account = '519' AND (v.type = 'opening-match' OR (v.type = 'reversal' AND v.reversal_of IN (SELECT id FROM ledger_vouchers WHERE type = 'opening-match')))`,
  )?.n) || 0;
  if (!matched) return null;
  const total = ledgerBalanceOf(entries, OPENING_MATCH_ACCOUNT);
  return { matched, total, inverse: (matched > 0 && total > 0) || (matched < 0 && total < 0) };
}
