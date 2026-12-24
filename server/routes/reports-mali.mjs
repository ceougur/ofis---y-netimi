// Rapor Merkezi'nin mali tabloları (2.5.5 tablo-m): Gelir Tablosu ve Bilanço — iki sütun (Önceki Dönem, Cari Dönem), Tek Düzen biçiminde. Tutarlar, satır adları, Kesin Değil nedenleri ve
// dipnotlar lib/financial-statements.mjs'in hesabıdır (routes/financial-statements.mjs columnsOf: rapor iş parçacığında; devredilmiş yılın sütunu arşivinden); burada yalnız BİÇİM. Ekran, PDF ve
// Excel aynı satırları yazar.
// ctx: { store, today, rangeOf, rangeText, openingDay, money, dayText, canUser, financialStatements } (financialStatements bir işlevdir).
import { BOOK_TYPE_UNSET, bookTypeLabel, bookTypeOf } from "../lib/book-type.mjs";
import { INCOME_ITEMS, SUBTOTALS, checkRange } from "../lib/financial-statements.mjs";
import { balanceSheetItemOf, reverseBalanceOf } from "../lib/general-ledger.mjs";
import { mainOfSub } from "../lib/cheque-gl.mjs";
import { subNamesOf } from "../lib/gl-names.mjs";
import { HttpError } from "../lib/http.mjs";
import { tl } from "../lib/report-pdf.mjs";

const HEADERS = ["Hesap", "Kalem", "Önceki Dönem", "Cari Dönem"];
const TYPES = ["", "", "money", "money"];
const NET_PROFIT = "donemNetKari";
const DETAIL_LIMIT = 5;

const pad = value => String(value).padStart(2, "0");
const monthEnd = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
/** Gelir Tablosu'nun Önceki Dönem'i: aynı gün ve ay, bir yıl önce. Bitiş ayın son günüyse orada da ayın son günü; başlangıç 29.02 ise 28.02. */
export function previousRange({ from, to }) {
  const back = (day, asEnd) => {
    const [year, month, date] = day.split("-").map(Number);
    const last = monthEnd(year - 1, month);
    return `${String(year - 1).padStart(4, "0")}-${pad(month)}-${pad(asEnd && date === monthEnd(year, month) ? last : Math.min(date, last))}`;
  };
  return { from: back(from, false), to: back(to, true) };
}
const minorText = minor => (minor === null ? "" : tl((minor || 0) / 100));
const byCode = (a, b) => a.localeCompare(b, "en", { numeric: true });

/** İki sütunun satır birleşimi: anahtar → { prev, cur }; yalnız birinde olan satır öbüründe 0 ile durur (sütun okunamadıysa boş). */
function joinRows(prev, cur, keyOf) {
  const out = new Map();
  for (const [side, list] of [["cur", cur], ["prev", prev]]) {
    for (const row of list || []) {
      const key = keyOf(row);
      if (!out.has(key)) out.set(key, { key, prev: null, cur: null });
      out.get(key)[side] = row;
    }
  }
  return [...out.values()];
}
/** Hesap satırının anahtarı: kod + "tahmini" (kesin 621 ile tahmini 621 ayrı satır) + geçmiş yıl payının yılı (590 / 591: her yıl ayrı satır); hesaplanmış satırda ad. */
const accountKey = row => (row.hesaplanmis ? `~|${row.hesap || row.ad}` : `${row.hesap}|${row.tahmini ? 1 : 0}${row.yil ? `|${row.yil}` : ""}`);
const sortedAccounts = rows => rows.sort((a, b) => (a.key.startsWith("~") === b.key.startsWith("~") ? byCode(a.key, b.key) : a.key.startsWith("~") ? 1 : -1));

/** Kesin Değil / bilgi cümleleri (kural kitabı §7.4): önce Cari Dönem'in nedenleri, sonra Önceki Dönem tek satır, sonra arşiv notu, en sonda bilgi satırları. */
function noteLines({ prev, cur, archiveNote }) {
  const detail = list => {
    if (!list?.length) return "";
    const rest = list.length - DETAIL_LIMIT;
    return ` ${list.slice(0, DETAIL_LIMIT).join("; ")}${rest > 0 ? `; ve ${rest} kayıt daha` : ""}`;
  };
  const before = (prev?.kesinDegil || []).filter(reason => reason.kod !== "bilgi-amacli").map(reason => reason.baslik);
  return [
    ...cur.kesinDegil.map(reason => `Kesin Değil — ${reason.baslik}: ${reason.aciklama}${detail(reason.ayrinti)}`),
    ...(before.length ? [`Önceki Dönem de kesin değil: ${before.join(", ")}.`] : []),
    ...(archiveNote ? [archiveNote] : []),
    ...(cur.bilgi || []).map(row => `Bilgi — ${row.baslik}: ${row.aciklama}`),
  ];
}
const statusText = cur => (cur.kesinDegil.length ? `Kesin Değil — ${cur.kesinDegil.length} Neden` : "Kesin");
const bookTypeText = kod => (kod === "balance" ? "" : `Defter Türü: ${bookTypeLabel(kod)} — Bilgi Amaçlı · `);

export function maliReports(ctx) {
  /** İki sütunu hesaplatır. Cari Dönem'in arşivi açılamazsa rapor 503; Önceki Dönem'inki açılamazsa sütun boş kalır, not yazılır. */
  async function columns(kind, title, previous, current) {
    const service = ctx.financialStatements();
    if (!service?.columnsOf) throw new HttpError(503, `${title} şu anda hazırlanamıyor; biraz sonra yeniden deneyin.`, { code: "mali-tablo-hazir-degil" });
    const [prev, cur] = await service.columnsOf(kind, [previous, current]);
    if (cur.neden) throw new HttpError(503, `${title} gösterilemedi: ${cur.arsiv} arşivi açılamadı (${cur.neden}).`, { code: "mali-tablo-arsiv" });
    return {
      prev: prev.data,
      cur: cur.data,
      own: !cur.arsiv,
      archiveNote: prev.neden ? `Önceki Dönem gösterilemedi: ${prev.arsiv} arşivi açılamadı (${prev.neden}). Cari Dönem etkilenmez.` : "",
      suffix: { prev: prev.arsiv && !prev.neden ? ` (${prev.arsiv} Arşivi)` : "", cur: cur.arsiv ? ` (${cur.arsiv} Arşivi)` : "" },
    };
  }
  /** Satır toplayıcı: hücreler, satır türü ve satırın kaynağı birlikte. */
  function sheetOf({ prev, own, from, to }) {
    const rows = [];
    const rowMarks = [];
    const links = [];
    return {
      rows,
      rowMarks,
      links: count => links.slice(0, count),
      add(mark, hesap, ad, before, now, ledger = "") {
        rows.push([hesap, ad, prev ? minorText(before) : "", minorText(now)]);
        rowMarks.push(mark);
        links.push(ledger && own ? { tur: "buyuk-defter", hesap: ledger, from, to } : null);
      },
      /** Tutarsız başlık satırı ("Aktif (Varlıklar)"). */
      title(ad) {
        rows.push(["", ad, "", ""]);
        rowMarks.push("ara");
        links.push(null);
      },
    };
  }
  const amounts = pair => [pair.prev?.tutarMinor || 0, pair.cur?.tutarMinor || 0];
  // Banka hesabı / POS adı yalnız Banka Raporları yetkisiyle (2.4.3 C14); yetkisizde alt hesap yalnız koduyla.
  const namesFor = user => subNamesOf(ctx.store, { banka: ctx.canUser(user, "bank.reports") });
  const bookType = user => {
    const kod = bookTypeOf(ctx.store);
    return { kod, ad: bookTypeLabel(kod), sor: kod === BOOK_TYPE_UNSET && ctx.canUser(user, "invoices.settings") };
  };
  const common = ({ prev, cur, archiveNote }) => ({ notes: noteLines({ prev, cur, archiveNote }), dipnotlar: cur.footnotes.map(row => row.metin) });

  return [
    {
      id: "gelir-tablosu",
      group: "Mali Tablolar",
      title: "Gelir Tablosu",
      description: "Seçilen dönemin gelir ve giderleri, Tek Düzen biçiminde; yanında önceki yılın aynı dönemi.",
      params: ["range"],
      preset: "thisYear",
      presets: "fiscal",
      agir: true,
      async build(query, user) {
        const range = ctx.rangeOf(query, "thisYear");
        try {
          checkRange(range.from, range.to);
        } catch (error) {
          throw new HttpError(error.status || 500, error.message, { code: error.code });
        }
        const before = previousRange(range);
        const table = await columns("income", "Gelir Tablosu", before, range);
        const { prev, cur, own, suffix } = table;
        const base = {
          subtitle: `${bookTypeText(cur.bookType)}Cari Dönem ${ctx.dayText(range.from)} – ${ctx.dayText(range.to)}${suffix.cur} · Önceki Dönem ${ctx.dayText(before.from)} – ${ctx.dayText(before.to)}${suffix.prev}`,
          headers: HEADERS,
          types: TYPES,
          defterTuru: bookType(user),
        };
        if (!cur.entryCount && !prev?.entryCount) return { ...base, rows: [], footers: [], notes: table.archiveNote ? [table.archiveNote] : [] };
        const names = namesFor(user);
        const sheet = sheetOf({ prev, own, ...range });
        for (const item of INCOME_ITEMS) {
          const pair = { prev: prev?.items.find(row => row.kod === item.kod), cur: cur.items.find(row => row.kod === item.kod) };
          sheet.add("kalem", "", item.ad, ...amounts(pair));
          for (const row of sortedAccounts(joinRows(pair.prev?.hesaplar, pair.cur.hesaplar, accountKey))) {
            const shown = row.cur || row.prev;
            const parts = joinRows(row.prev?.altlar, row.cur?.altlar, part => part.hesap).sort((a, b) => byCode(a.key, b.key));
            // Hedef DEFTERDEKİ hesaptır (7/A: 632 satırının kaynağı 770); kaynağı birden çok ana hesapsa ya da satır tahminiyse düğme yok.
            const mains = [...new Set(parts.map(part => mainOfSub(part.key)))];
            sheet.add("hesap", shown.hesap, shown.ad, ...amounts(row), !shown.tahmini && mains.length === 1 ? mains[0] : "");
            const partName = part => names[part.key] || (part.key.includes(".") ? part.key : (part.cur || part.prev).ad);
            if (parts.length === 1 && partName(parts[0]) === shown.ad) continue;
            // Kodu ana hesap olan alt satırda düğme yok (ana hesabın defteri alt satırdan başka sayı gösterir); düğmesi üst satırda.
            for (const part of parts) sheet.add("alt", part.key, partName(part), ...amounts(part), part.key.includes(".") ? part.key : "");
          }
          const total = SUBTOTALS.find(row => row.sonra === item.kod);
          if (total && total.kod !== NET_PROFIT) sheet.add("ara", "", total.ad, prev?.subtotals[total.kod], cur.subtotals[total.kod]);
        }
        const profit = SUBTOTALS.find(row => row.kod === NET_PROFIT);
        const taxNote = cur.items.find(item => item.kod === "K")?.aciklama;
        const shared = common(table);
        return {
          ...base,
          rows: sheet.rows,
          rowMarks: sheet.rowMarks,
          rowLinks: sheet.links,
          footers: [["", profit.ad, prev ? minorText(prev.subtotals[NET_PROFIT]) : "", minorText(cur.subtotals[NET_PROFIT])]],
          summary: [["Net Satışlar", minorText(cur.subtotals.netSatislar)], [profit.ad, minorText(cur.subtotals[NET_PROFIT])], ["Durum", statusText(cur)]],
          notes: shared.notes,
          dipnotlar: [...shared.dipnotlar, ...(taxNote ? [taxNote] : [])],
        };
      },
    },
    {
      id: "bilanco",
      group: "Mali Tablolar",
      title: "Bilanço",
      description: "Seçilen günün sonundaki varlıklar ve kaynaklar, Tek Düzen biçiminde; yanında önceki yılın 31 Aralık'ı.",
      params: ["range"],
      preset: "today",
      presets: "asOf",
      agir: true,
      async build(query, user) {
        // Tek tarihli rapor: yalnız "to" okunur; boşsa bugün.
        const day = ctx.rangeOf({ from: query.to || ctx.today(), to: query.to || ctx.today() }, "").to;
        const year = Number(day.slice(0, 4));
        const before = `${String(year - 1).padStart(4, "0")}-12-31`;
        const table = await columns("balance", "Bilanço", { date: before }, { date: day });
        const { prev, cur, own, suffix } = table;
        const base = {
          subtitle: `${bookTypeText(cur.bookType)}${ctx.dayText(day)} Tarihli${suffix.cur} · Önceki Dönem ${ctx.dayText(before)}${suffix.prev}`,
          headers: HEADERS,
          types: TYPES,
          defterTuru: bookType(user),
        };
        if (!cur.entryCount && !prev?.entryCount) return { ...base, rows: [], footers: [], notes: table.archiveNote ? [table.archiveNote] : [] };
        const names = namesFor(user);
        const sheet = sheetOf({ prev, own, from: `${day.slice(0, 4)}-01-01`, to: day });
        const ledgerMinor = new Map(cur.accounts.map(row => [row.hesap, row.defterMinor]));
        for (const [key, title] of [["aktif", "Aktif (Varlıklar)"], ["pasif", "Pasif (Kaynaklar)"]]) {
          sheet.title(title);
          for (const line of sideLines(prev?.[key], cur[key], names, ledgerMinor)) sheet.add(line.mark, line.hesap, line.ad, line.before, line.now, line.ledger);
        }
        const { aktifMinor, pasifMinor, farkMinor } = cur.toplamlar;
        const old = prev?.toplamlar || null;
        const footer = (ad, field) => ["", ad, old ? minorText(old[field]) : "", minorText(cur.toplamlar[field])];
        const warning = (totals, prefix) => `${prefix}Aktif ile Pasif eşit değil: Aktif Toplamı ${minorText(totals.aktifMinor)}, Pasif Toplamı ${minorText(totals.pasifMinor)}, fark ${minorText(totals.farkMinor)}. Tabloyu kullanmadan önce Yönetim › Sistem › Mutabakat Testi'ni çalıştırın.`;
        const shared = common(table);
        return {
          ...base,
          rows: sheet.rows,
          rowMarks: sheet.rowMarks,
          rowLinks: sheet.links,
          footers: [footer("Aktif Toplamı", "aktifMinor"), footer("Pasif Toplamı", "pasifMinor"), ...(farkMinor || old?.farkMinor ? [footer("Aktif ile Pasif Arasındaki Fark", "farkMinor")] : [])],
          summary: [["Aktif Toplamı", minorText(aktifMinor)], ["Pasif Toplamı", minorText(pasifMinor)], ["Durum", statusText(cur)]],
          notes: shared.notes,
          dipnotlar: shared.dipnotlar,
          ...(farkMinor ? { uyari: warning(cur.toplamlar, "") } : old?.farkMinor ? { uyari: warning(old, "Önceki Dönem'de ") } : {}),
        };
      },
    },
  ];
}

/**
 * Bilanço'nun bir yanının satırları: grup (ara) → kalem → hesap → alt hesap / kaynak. İki sütunda da 0 olan ve altında satırı kalmayan grup, kalem, hesap yazılmaz.
 * ledgerMinor: hesap → Cari Dönem'in defter bakiyesi (borç − alacak). Dönüş: [{ mark, hesap, ad, before, now, ledger }].
 */
function sideLines(prev, cur, names, ledgerMinor) {
  const line = (mark, hesap, ad, pair, ledger = "") => ({ mark, hesap, ad, before: pair.prev?.tutarMinor || 0, now: pair.cur?.tutarMinor || 0, ledger });
  const kept = (head, children) => (head.before || head.now || children.length ? [head, ...children] : []);
  // 590 / 591'in tutarı yıllara bölünür: satır hesabın bütün bakiyesi değilse düğme yok (hesabın defteri satırdan başka sayı gösterir).
  const partial = pair => ["590", "591"].includes((pair.cur || pair.prev).hesap) && (pair.cur?.tutarMinor || 0) !== -(ledgerMinor.get((pair.cur || pair.prev).hesap) || 0);
  const accountLines = pair => {
    const shown = pair.cur || pair.prev;
    // Hesaplanmış satır (Dönem Net Kârı, kapanmamış geçmiş yıllar): kodu yok.
    if (shown.hesaplanmis) return kept(line("hesap", "", shown.ad, pair), []);
    const sources = joinRows(pair.prev?.kaynaklar, pair.cur?.kaynaklar, row => row.hesap).sort((a, b) => byCode(a.key, b.key));
    const sourceCodes = new Set(sources.map(row => row.key));
    // Ters bakiyeden gelen tutar kaynağıyla bir kez yazılır (alt hesabı ayrıca yinelenmez).
    const subs = joinRows(pair.prev?.altlar, pair.cur?.altlar, row => row.hesap).filter(row => !sourceCodes.has(mainOfSub(row.key))).sort((a, b) => byCode(a.key, b.key));
    const subName = row => names[row.key] || row.key;
    const single = subs.length === 1 && !sources.length && subName(subs[0]) === shown.ad;
    const children = [
      ...(single ? [] : subs.flatMap(row => kept(line("alt", row.key, subName(row), row, row.key), []))),
      ...sources.flatMap(row => kept(line("alt", row.key, sourceName(row.cur || row.prev), row, row.key), [])),
    ];
    // Tahmini satırda ve ters bakiye taşıyan satırda düğme yok (hesabın defteri satırdan başka sayı gösterir); düğme kaynağın satırında.
    return kept(line("hesap", shown.hesap, shown.ad, pair, shown.tahmini || sources.length || partial(pair) ? "" : shown.hesap), children);
  };
  return joinRows(prev?.gruplar, cur.gruplar, row => row.grup).flatMap(group => {
    const items = joinRows(group.prev?.kalemler, group.cur?.kalemler, row => row.kod).flatMap(item => {
      const name = (item.cur || item.prev).ad;
      const pairs = sortedAccounts(joinRows(item.prev?.hesaplar, item.cur?.hesaplar, accountKey));
      // Kalemle aynı adlı hesaplanmış satır yalnız kalemdeyken yinelenmez; yanında hesap satırı varsa kendi adıyla yazılır (satırlar kaleme toplanır).
      const sameName = pair => Boolean((pair.cur || pair.prev).hesaplanmis) && (pair.cur || pair.prev).ad === name;
      const accounts = pairs.filter(pair => !sameName(pair)).flatMap(accountLines);
      if (accounts.length) for (const pair of pairs.filter(sameName)) accounts.push(...kept(line("hesap", "", "Gelir Tablosu Sonucu", pair), []));
      return kept(line("kalem", "", name, item), accounts);
    });
    return kept(line("ara", "", (group.cur || group.prev).ad, group), items);
  });
}
/** Ters bakiyenin kaynağı: "Alıcılar (Müşteri Carileri) — 3 Cari Alacak Bakiyeli"; pasif hesapta "Borç Bakiyeli"; boyutu alt hesap olanda "2 Hesap …"; hesabın tamamı ters dönüyorsa sayı yok. */
function sourceName(source) {
  const item = balanceSheetItemOf(source.hesap);
  const debitSide = (item?.taraf === "aktif") !== Boolean(item?.duzenleyici);
  const dimension = reverseBalanceOf(source.hesap)?.boyut || "cari";
  const count = dimension === "cari" ? `${source.adet} Cari ` : dimension === "altHesap" ? `${source.adet} Hesap ` : "";
  return `${source.ad} — ${count}${debitSide ? "Alacak" : "Borç"} Bakiyeli`;
}
