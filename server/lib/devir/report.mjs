// 2.5.1 D3 — DEVİR RAPORU (docs/devir/D3-D4-TASARIM.md §3.4; kitap §6). Satırlar devir planından (plan.mjs) gelir; ekran (D5), PDF ve Excel AYNI satırlardır (tek tablo —
// lib/report-files.mjs TEK ÜRETİCİ; kalıcı ürün kararı: her bölümün alt TOPLAM satırı ekranda / PDF'te / Excel'de aynı). D4 aynı işlevi iki dosyanın ÖLÇÜLMÜŞ bakiyeleriyle çağırır
// (measured): rapor = plan ↔ ölçüm; verilmezse (ön izleme) yeni yıl sütunu planın yazacağıdır.
import { CHART, OPENING_GL, PLAN_SUBS, UNASSIGNED_SUBS } from "../general-ledger.mjs";
import { BOOK_TYPES } from "../book-type.mjs";
import { DOCUMENT_SUB_NAMES } from "../cheque-gl.mjs";
import { reportPdf, reportXlsx } from "../report-files.mjs";

const money = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tl = minor => `${money.format((Number(minor) || 0) / 100)} TL`;
const count = value => new Intl.NumberFormat("tr-TR").format(Number(value) || 0);
const dayText = iso => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
const subName = sub => PLAN_SUBS[sub] || UNASSIGNED_SUBS[sub] || DOCUMENT_SUB_NAMES[sub] || "";
const accountName = code => CHART[code] || code;
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const monthText = ym => (ym ? `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}` : "");
const STATES = Object.freeze({ portfolio: "Portföyde", bank: "Tahsilde", endorsed: "Ciro Edildi", bounced: "Karşılıksız", pending: "Ödenmedi" });
const TABLE_CLASS = Object.freeze({ B: "Budanır", A: "Açık Olan Kalır", D: "Dokunulmaz" });
/**
 * 2.5.3 P3a (B 211 (2)): Devir Raporu'nun 'Hareketler' bölümünde (ve 'Listeler'in bağ satırlarında) programın iç tablo adı yerine Türkçe ad (yazım düzeni). Sayılar ve satır sırası
 * AYNEN (sıra planın tablo sırası). Bilinmeyen tablo iç adıyla değil "Diğer Kayıtlar" diye yazılır; devirde budanan / taşınan her tablonun adı burada olmalı (test/devir-p3a-rapor-253).
 */
export const TABLE_NAMES = Object.freeze({
  payments: "Kayıt Tahsilatları",
  cash_entries: "Kasa Hareketleri",
  account_entries: "Cari Hareketleri",
  stock_moves: "Stok Hareketleri",
  plan_entries: "Taksit Ödemeleri",
  plan_imports: "Taksit Yüklemeleri",
  fin_events: "Banka Hareketleri",
  bank_lines: "Banka Hareketi Satırları",
  vat_offsets: "KDV Mahsupları",
  invoice_offsets: "Fatura Mahsupları",
  invoices: "Faturalar",
  invoice_lines: "Fatura Satırları",
  ledger_vouchers: "Muhasebe Fişleri",
  ledger_voucher_lines: "Muhasebe Fişi Satırları",
  vat_openings: "KDV Açılışları",
  payment_openings: "Kayıt Tahsilatı Açılışları",
  vat_invoice_openings: "KDV Özeti Açılışları",
  devir_history: "Devir Geçmişi",
  ledger_snapshots: "Dönem Kilidi Defter Satırları",
  ledger_snapshot_runs: "Dönem Kilidi Kayıtları",
  ledger_valuation_cards: "Dönem Kilidi Stok Değerlemeleri",
  pos_sales: "POS Tahsilatları",
  pos_items: "POS Valör Kalemleri",
  bank_plans: "Planlı Banka İşlemleri",
  bank_jobs: "Banka İş Listesi",
  trash: "Silinenler",
  cheques: "Çek / Senetler",
  cheque_events: "Çek / Senet Hareketleri",
  cheque_collections: "Çek / Senet Tahsil Kayıtları",
  doubtful_receivables: "Şüpheli Alacaklar",
  doubtful_provisions: "Şüpheli Alacak Karşılıkları",
  plans: "Taksit Kartları",
  plan_items: "Taksitler",
  users: "Kullanıcılar",
  roles: "Roller",
  sessions: "Oturumlar",
  mobile_access: "Mobil Erişim",
  mobile_codes: "Mobil Bağlantı Kodları",
  mobile_devices: "Mobil Cihazlar",
  mobile_sessions: "Mobil Oturumlar",
});
export const tableName = table => TABLE_NAMES[table] || "Diğer Kayıtlar";
/**
 * 2.5.3 DZ1 (M4 — DKB DÜŞÜK-3; BAŞ MİMAR KARARI K2): 'Modüller'in stok satırının Kod hücresi. Stok Kodu olan ürün 'Stok · <kod>' (değişmez); Stok Kodu olmayan üründe programın iç
 * kimliği ('stock-…') HİÇBİR yerde görünmez — öbür stok raporlarındaki gösterim (Stok Durumu, Stok Listesi, Dönem Stok Değeri: kodsuz ürünün Stok Kodu hücresi BOŞ, ad yan sütunda)
 * gibi Kod 'Stok' kalır, ürün adı zaten Ad sütununda.
 */
const stockCode = code => (code ? `Stok · ${code}` : "Stok");
const INTERNAL_NAME = /^[a-z]+(?:_[a-z]+)*$/;
const INTERNAL_STOCK_CODE = /^Stok · stock-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** 2.5.4 (3.3): 'Kapanış' satırının adı üç sayı sütununu da adlandırır; eski ad (≤ 2.5.3) yalnız saklı raporu okurken tanınır. */
const CLOSING_NAME = "Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı";
const OLD_CLOSING_NAME = "Kapanış Öncesi / Sonrası";
/** 2.5.7 (plan §4 D9): bağ satırında satırın iç kimliği ("plan-…", "aentry-…") yazılmaz; saklı eski raporda okurken atılır. */
const LINK_ID = / [a-z]+-\S+ \((\d{2}\.\d{2}\.\d{4}|)\) → /;
const CARRIED_ITEM = "Devreden Açık Kalem";
/** Aynı karar: 2.5.6 ve öncesinin özetindeki iç kimlik kutusu saklı raporda okurken atılır. */
const DATA_VERSION = "Veri Sürümü";
const LINK_LABELS = new Set(["Bağı Arşiv Başvurusuna Çevrilen Ödeme", "Bağı Açık Kaleme Yönelen Ödeme"]);
/**
 * 2.5.3 DZ1 (M2 / M4 — DKB DÜŞÜK-1 / -3; BAŞ MİMAR KARARI K1): SAKLI Devir Raporu (arsiv/<yıl>/devir-raporu.json) OKUNURKEN — 2.5.2 ve önceki sürümlerin yazdığı raporda
 * 'Hareketler'in Kod sütunu ve 'Listeler'in bağ satırları programın iç tablo adını, kodsuz ürünün stok satırı iç kimliği taşır. Okuma anında, yeni raporların kullandığı AYNI eşleme
 * (TABLE_NAMES / tableName, stockCode) ile çevrilir; saklı dosya DEĞİŞMEZ. Satır sayısı, sırası ve tutar hücreleri AYNEN; yeni sürümün yazdığı (zaten Türkçe) rapor aynen döner.
 * Ekran (/rapor), PDF ve Excel aynı çıktıyı kullanır. Dönüş YENİ nesne (girdi değişmez).
 */
export function readableStoredReport(rapor) {
  if (!rapor || !Array.isArray(rapor.rows)) return rapor;
  const rows = rapor.rows.map(row => {
    if (!Array.isArray(row)) return row;
    const [section, code, name] = row;
    if (section === "Hareketler" && typeof code === "string" && INTERNAL_NAME.test(code)) return [section, tableName(code), ...row.slice(2)];
    if (section === "Kapanış" && typeof name === "string" && name.endsWith(` — ${OLD_CLOSING_NAME}`)) return [section, code, `${name.slice(0, -OLD_CLOSING_NAME.length)}${CLOSING_NAME}`, ...row.slice(3)];
    if (section === "Modüller" && typeof code === "string" && INTERNAL_STOCK_CODE.test(code)) return [section, stockCode(""), ...row.slice(2)];
    if (section === "Listeler" && LINK_LABELS.has(code) && typeof name === "string") {
      const m = /^([a-z]+(?:_[a-z]+)*) /.exec(name);
      return [section, code, (m ? `${tableName(m[1])}${name.slice(m[1].length)}` : name).replace(LINK_ID, " ($1) → ").replace(/ → devir-\d{4}-kalem-\S+$/, ` → ${CARRIED_ITEM}`), ...row.slice(3)];
    }
    return row;
  });
  return { ...rapor, rows, ...(Array.isArray(rapor.summary) ? { summary: rapor.summary.filter(box => box?.[0] !== DATA_VERSION) } : {}) };
}

/** Rapor tablosunun kolonları (ekran = PDF = Excel). */
export const REPORT_HEADERS = Object.freeze(["Bölüm", "Kod", "Ad", "Arşiv (Kesim Günü)", "Yeni Yıl (Açılış Günü)", "Fark"]);
export const REPORT_TYPES = Object.freeze(["", "", "", "money", "money", "money"]);
/** 2.5.2 D4b tur 2: ÖLÇÜMLÜ raporun (devir uygulanırken — iki dosyanın ölçülmüş bakiyeleri) ek kolonları: "Yeni Yıl" kolonu ölçümdür, planın yazacağı ve farkı sona eklenir. */
export const MEASURED_EXTRA_HEADERS = Object.freeze(["Yeni Yıl Planı", "Plan ↔ Ölçüm Farkı"]);

/** Planın yazacağı açılış bakiyeleri (hesap|alt|cari → kuruş): modül açılışları + N-13 fişi (rapor = plan; D4 ölçümü verince ölçüm). */
export function plannedOpenings(plan) {
  const out = new Map();
  const add = (account, sub, party, minor) => {
    if (!minor) return;
    const key = `${account}|${sub || ""}|${party || ""}`;
    out.set(key, (out.get(key) || 0) + minor);
  };
  const ny = plan.newYear;
  add("100", "", "", ny.kasa.minor);
  for (const row of ny.banka) add(row.hesap, row.alt, "", row.minor);
  for (const row of ny.cariler) add(row.hesap, "", row.cari, row.satirlar.reduce((sum, line) => sum + (line.yon === "debt" ? line.tutarMinor : -line.tutarMinor), 0));
  for (const row of ny.supheli) {
    add("128", "", row.cari, row.kalanMinor);
    add("129", "", row.cari, -row.karsilikMinor);
  }
  for (const row of ny.kartlar) if (!row.cari) add("127", "", `plan:${row.kart}`, row.durum === "acik" ? row.kalanMinor : 0);
  for (const row of ny.evraklar) if (row.hesap) add(row.hesap, row.alt, "", row.yon === "in" ? row.minor : -row.minor);
  add("153", "", "", ny.stok.reduce((sum, row) => sum + row.degerMinor, 0));
  for (const row of ny.vergi) add(row.hesap, "", "", row.minor);
  for (const row of ny.digerAltDefter || []) add(row.hesap, row.alt, "", row.minor);
  let opening = 0;
  for (const [key, minor] of out) if (!key.startsWith(`${OPENING_GL}|`)) opening -= minor;
  for (const line of ny.acilisFisi?.lines || []) {
    if (line.account === OPENING_GL) opening += line.debit - line.credit;
    else add(line.account, line.sub, line.party, line.debit - line.credit);
  }
  add(OPENING_GL, "", "", opening);
  return out;
}

/** Bir nedenin / uyarının rapor satırları ([Kod, Ad]) — dört alan ayrı satırlarda (Ne Oldu, Neden, Ne Yapmalı, Nereye) + varsa tam liste. Ön denetimin ve (2.5.3 P3a) devri sonradan
 *  durduran nedenin AYNI biçimi (iletiler.mjs cümleleri aynen; iç kod yazılmaz). */
function reasonLines(item) {
  const lines = [
    [item.baslik, `Ne Oldu: ${item.neOldu}`],
    [item.baslik, `${item.seviye === "uyarir" ? "Neden Önemli" : "Neden Duruyor"}: ${item.neden}${item.guvence ? ` ${item.guvence}` : ""}`],
    [item.baslik, `Ne Yapmalı: ${(item.neYapmali || []).map((step, index) => `(${index + 1}) ${step}`).join(" ")}`],
    [item.baslik, `Nereye: ${item.nereye?.ekran || "Yıl Sonu Devri"}`],
  ];
  // 2.5.2 D4a TUR 9 (BM-D4A8-3 (3)): kısaltılmış listenin tamamı (ör. KDV mahsubu yapılmamış 49 ay) — ekranda madde kısa, raporda eksiksiz.
  if (item.tamListe) lines.push([item.baslik, `Ayrıntı: ${item.tamListe}`]);
  // Dört alanı olmayan ileti (eski / beklenmeyen hata): birleşik cümlesi tek satırda (boş "Ne Oldu: undefined" yazılmaz).
  if (!item.neOldu && !item.neden && !(item.neYapmali || []).length) return [[item.baslik || "Devri Durduran Neden", item.metin || item.message || "Devir durdu."]];
  return lines;
}

const STOP_SECTION = "Devri Durduran Nedenler";
const stopSummaryText = n => (n ? `${count(n)} neden (${STOP_SECTION} bölümünde)` : "Yok");

/**
 * 2.5.3 P3a (B 211 (1); DEVİR NEDEN DURDU — kullanıcı 27.11.2026 11:39): ön denetimden geçip SONRADAN duran devir (Denetle ya da Devri Başlat — son denetim 'Devir Denetimi Tutmadı', disk,
 * yedek …) için ön izlemenin Devir Raporu: durduran nedenler 'Devri Durduran Nedenler' bölümüne ön denetiminkiyle AYNI satır biçiminde eklenir; Özet'in ve başlık kutusunun 'Devri Durduran
 * Neden' alanı bunları da sayar ('Yok' kalmaz); alt başlığa 'Devir Durdu'. Tutar satırları (Hesaplar, Kapanış, Modüller, Bekleyen POS, Hareketler, Listeler) DOKUNULMADAN aynen kalır.
 * rapor: devirReport() çıktısı (metne çevrilip geri okunmuş); nedenler: dört alanlı iletiler. Dönüş YENİ nesne (girdi değişmez). Neden yoksa girdi aynen döner.
 */
export function withStopReasons(rapor, nedenler = []) {
  const list = (Array.isArray(nedenler) ? nedenler : []).filter(item => item && typeof item === "object");
  if (!rapor || !Array.isArray(rapor.rows) || !list.length) return rapor;
  const width = (rapor.headers || REPORT_HEADERS).length;
  const pad = cells => [...cells, ...Array(Math.max(0, width - cells.length)).fill("")];
  const isStop = row => row[0] === STOP_SECTION;
  const existing = rapor.rows.filter(row => isStop(row) && String(row[2] ?? "").startsWith("Ne Oldu: ")).length;
  const added = list.flatMap(reasonLines).map(([kod, ad]) => pad([STOP_SECTION, kod, ad]));
  const total = existing + list.length;
  // 'Yok' satırı nedenlerle değişir; yoksa nedenler bölümün son satırından sonra (bölüm yoksa — beklenmez — sona) girer.
  const lastStop = rapor.rows.reduce((last, row, index) => (isStop(row) ? index : last), -1);
  const rows = [];
  rapor.rows.forEach((row, index) => {
    if (isStop(row) && row[1] === "Yok") rows.push(...added);
    else rows.push(row[0] === "Özet" && row[1] === "Devri Durduran Neden" ? [row[0], row[1], stopSummaryText(total), ...row.slice(3)] : row);
    if (index === lastStop && !(isStop(row) && row[1] === "Yok")) rows.push(...added);
  });
  if (lastStop < 0) rows.push(...added);
  const removedYok = rapor.rows.some(row => isStop(row) && row[1] === "Yok") ? 1 : 0;
  const sections = (rapor.sections || []).map(section => (section.kod === "durduranlar" ? { ...section, satirSayisi: section.satirSayisi - removedYok + added.length } : section));
  const summary = (rapor.summary || []).map(([label, value]) => (label === "Devri Durduran Neden" ? [label, count(total)] : [label, value]));
  const subtitle = rapor.subtitle && !rapor.subtitle.endsWith(" · Devir Durdu") ? `${rapor.subtitle} · Devir Durdu` : rapor.subtitle;
  return { ...rapor, subtitle, rows, sections, summary };
}

/**
 * Devir Raporu. plan: buildDevirPlan(); preflight: devirPreflight() (UYARIR listesi rapora yazılır); options: { companyLabel, partyName: (kimlik) → ad, measured: Map(hesap|alt|cari → kuruş) — D4 }.
 * Dönüş: { title, subtitle, headers, types, rows (metin), footers, summary, sections: [{ kod, ad, satirSayisi }] } — lib/report-files.mjs reportPdf / reportXlsx biçimi.
 */
export function devirReport(plan, preflight = null, { companyLabel = "", measured = null, preparedBy = "", preparedAt = "" } = {}) {
  const rows = [];
  const sections = [];
  const names = new Map(plan.newYear.cariler.map(row => [row.cari, row.ad]));
  const partyLabel = party => (party.startsWith("plan:") ? "Taksit Kartı" : names.get(party) || "Cari");
  let current = null;
  const open = (kod, ad) => {
    current = { kod, ad, satirSayisi: 0 };
    sections.push(current);
  };
  // 2.5.2 D4b tur 2 (görev maddesi 4 (h)): ölçümlü raporda her satır iki kolon daha taşır — planın yazacağı ve plan ↔ ölçüm farkı (yalnız Hesaplar bölümünde dolu; öbür satırlarda boş).
  const withMeasure = Boolean(measured);
  const row = (kod, ad, arsiv, yeni, fark, money3 = true, planned = null) => {
    const cells = [current.ad, kod, ad, money3 ? tl(arsiv) : count(arsiv), money3 ? tl(yeni) : count(yeni), money3 ? tl(fark) : count(fark)];
    if (withMeasure) cells.push(planned === null ? "" : tl(planned), planned === null ? "" : tl(planned - yeni));
    rows.push(cells);
    current.satirSayisi += 1;
  };
  const total = (ad, arsiv, yeni, money3 = true, planned = null) => row("TOPLAM", ad, arsiv, yeni, arsiv - yeni, money3, planned);
  const textRow = (kod, ad) => {
    rows.push(withMeasure ? [current.ad, kod, ad, "", "", "", "", ""] : [current.ad, kod, ad, "", "", ""]);
    current.satirSayisi += 1;
  };
  // 0. D3 tur 3 (DEVİR NEDEN DURDU — kullanıcı 27.11 11:39): "Devri Durduran Nedenler" ve "Uyarılar" İKİ AYRI başlık, ön denetimin AYNI cümleleriyle (iletiler.mjs — dört alan
  // ayrı satırlarda: Ne Oldu, Neden, Ne Yapmalı, Nereye). Ekran = PDF = Excel (aynı satırlar). Neden yoksa "Yok" satırı (okuyan boş sanmasın).
  const reasons = (kod, ad, list, none) => {
    open(kod, ad);
    if (!list.length) return textRow("Yok", none);
    for (const item of list) for (const [label, text] of reasonLines(item)) textRow(label, text);
  };
  // D3 tur 4 — uzman görüşü (6) → BAŞ MİMAR KARARI 27.11: raporun BAŞINDA ön izlemeyi hazırlayan, aktarılan kalem sayıları ve uyarılar / istisnalar. Ekran = PDF = Excel: "Özet" bölümünün
  // satırları (PDF'te hücre sarılır, kesilmez — özet kutularında uzun değer kesilirdi); kısa olanlar ayrıca başlık kutularında (summary).
  const n = plan.sayilar || {};
  const stopCount = (preflight?.durdurur || []).length;
  const warnCount = (preflight?.uyarir || []).length;
  const chequeCount = Object.values(n.evrak || {}).reduce((sum, item) => sum + (item.adet || 0), 0);
  const archived = (plan.newYear.baglar || []).filter(link => link.tur === "arsiv-basvurusu").length;
  const reserved = (plan.newYear.mahsupAyirmalari || []).filter(item => item.tur === "yeni-yila-ayrildi").length;
  const negative = n.stok?.eksi || 0;
  const exceptions = [negative ? `${count(negative)} ürün eksi stokla devreder` : "", archived ? `${count(archived)} ödemenin bağı arşiv başvurusuna çevrilir` : "", reserved ? `${count(reserved)} mahsup için eski yılın belgesi ayrılır` : ""].filter(Boolean);
  const madeAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(preparedAt) ? (() => {
    const at = new Date(preparedAt);
    const local = new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString();
    return `${dayText(local.slice(0, 10))} saat ${local.slice(11, 16)}`; // "saat": Excel üreticisi tarih-saat metnini tarih hücresine çevirmesin (ekran = PDF = Excel aynı metin)
  })() : "";
  const stopText = stopSummaryText(stopCount);
  const warnText = warnCount ? `${count(warnCount)} uyarı (Uyarılar bölümünde)` : "Yok";
  const head = [
    ["Ön İzlemeyi Hazırlayan", preparedBy || "Bilinmiyor"],
    ...(madeAt ? [["Ön İzlemenin Hazırlandığı An", madeAt]] : []),
    ["Aktarılan Cari", `${count(n.cariAcilis)} cari (${count(n.cariKarti)} cari kartı yeni yıla geçer)`],
    ["Açık Fatura", `${count(n.acikFatura?.satis)} satış (${tl(n.acikFatura?.satisMinor)}) · ${count(n.acikFatura?.alis)} alış (${tl(n.acikFatura?.alisMinor)})`],
    ["Fatura Dışı Açık Kalem", `${count((n.acikKalem?.borc || 0) + (n.acikKalem?.alacak || 0))} kalem`],
    ["Taksit Kartı", `${count(n.taksitKarti?.acik)} açık (${tl(n.taksitKarti?.kalanMinor)}) · ${count(n.taksitKarti?.kapali)} kapalı`],
    ["Çek / Senet", `${count(chequeCount)} evrak`],
    ["Banka Hesabı", `${count(n.banka?.hesap)} hesap`],
    ["Stok Kalemi", `${count(n.stok?.urun)} ürün (${tl(n.stok?.degerMinor)})`],
    ["Şüpheli Alacak", `${count(n.supheli?.kayit)} kayıt`],
    ["Taşınan Hareket", `${count(n.hareket?.tasinacak)} hareket yeni yılda kalır · ${count(n.hareket?.budanacak)} hareket arşivde kalır`],
    ["Devri Durduran Neden", stopText],
    ["Uyarı", warnText],
    ["İstisnalar", exceptions.length ? exceptions.join("; ") : "Yok"],
  ];
  open("ozet", "Özet");
  for (const [label, value] of head) textRow(label, value);
  reasons("durduranlar", STOP_SECTION, preflight?.durdurur || [], "Devri durduran neden yok.");
  reasons("uyarilar", "Uyarılar", preflight?.uyarir || [], "Uyarı yok.");
  const planned = plannedOpenings(plan);
  const opening = measured || planned;
  // 1. Hesap hesap (kuruşu kuruşuna): arşiv K kapanışı ↔ yeni yıl K+1 açılışı; fark ≠ 0 → devir durur (değişmez kitap §6.2).
  open("hesaplar", "Hesaplar");
  const keys = new Set([...plan.archive.kapanisBakiyeleri.map(item => `${item.hesap}|${item.alt}|${item.cari}`), ...[...opening.entries()].filter(([, minor]) => minor !== 0).map(([key]) => key), ...(withMeasure ? [...planned.entries()].filter(([, minor]) => minor !== 0).map(([key]) => key) : [])]);
  const closingOf = new Map(plan.archive.kapanisBakiyeleri.map(item => [`${item.hesap}|${item.alt}|${item.cari}`, item.minor]));
  let debitA = 0;
  let creditA = 0;
  let debitN = 0;
  let creditN = 0;
  let debitP = 0;
  let creditP = 0;
  for (const key of [...keys].sort()) {
    const [account, sub, party] = key.split("|");
    const a = closingOf.get(key) || 0;
    const n = opening.get(key) || 0;
    const p = planned.get(key) || 0;
    if (a > 0) debitA += a;
    else creditA -= a;
    if (n > 0) debitN += n;
    else creditN -= n;
    if (p > 0) debitP += p;
    else creditP -= p;
    row(`${account}${sub ? ` · ${sub}` : ""}`, `${accountName(account)}${sub && subName(sub) ? ` (${subName(sub)})` : ""}${party ? ` · ${partyLabel(party)}` : ""}`, a, n, a - n, true, withMeasure ? p : null);
  }
  total("Borç Bakiyeli Hesaplar", debitA, debitN, true, withMeasure ? debitP : null);
  total("Alacak Bakiyeli Hesaplar", creditA, creditN, true, withMeasure ? creditP : null);
  total(`${OPENING_GL} ${accountName(OPENING_GL)}`, closingOf.get(`${OPENING_GL}||`) || 0, opening.get(`${OPENING_GL}||`) || 0, true, withMeasure ? planned.get(`${OPENING_GL}||`) || 0 : null);
  // 2. Kapanış: fişlerin dokunduğu hesaplar (kapanış öncesi ↔ sonrası); 590 / 591 = Ç6 Dönem Net Kârı; önceki yıl sonuçları.
  open("kapanis", "Kapanış");
  for (const item of plan.archive.kapanisEtkisi) row(`${item.hesap}${item.alt ? ` · ${item.alt}` : ""}`, `${accountName(item.hesap)} — ${CLOSING_NAME}`, item.onceMinor, item.sonraMinor, item.onceMinor - item.sonraMinor);
  for (const item of plan.archive.aktarimlar || []) row(`Önceki Yıl ${item.yil}`, `Önceki Yıl Sonucu Fişi (${item.yil}) — ${item.hesap} ${accountName(item.hesap)}`, item.tutarMinor, item.tutarMinor, 0);
  for (const item of plan.archive.oncekiYillar) row(`Önceki Yıl ${item.yil}`, `Önceki Yıl Sonucu Fişi (${item.yil}) — ${item.tutarMinor >= 0 ? "570 Geçmiş Yıllar Kârları" : "580 Geçmiş Yıllar Zararları"}`, item.tutarMinor, item.tutarMinor, 0);
  const result = plan.archive.donemSonucuMinor ?? 0;
  const expected = plan.degismezler.find(item => item.kod === "donem-sonucu")?.beklenenMinor ?? result;
  total(`Dönem Net Kârı (Zararı) ${plan.meta.yil} — Vergi Öncesi`, expected, result);
  // 3. Modül modül (K'de iki dosyada eşit — kitap §6.4).
  open("moduller", "Modüller");
  const moduleRow = (kod, ad, minor) => row(kod, ad, minor, minor, 0);
  moduleRow("Kasa", "Kasa (Nakit)", plan.newYear.kasa.minor);
  for (const item of plan.newYear.banka) moduleRow(`${item.hesap} · ${item.alt}`, item.ad, item.minor);
  for (const item of plan.newYear.cariler) {
    if (!item.satirlar.length && !item.supheliMinor) continue;
    moduleRow(`Cari · ${item.hesap}`, `${item.ad || "Cari"} — ${count(item.acikKalemSayisi)} Açık Kalem (${tl(item.acikBorcMinor - item.acikAlacakMinor)})${item.supheliMinor ? ` · Şüpheli ${tl(item.supheliMinor)}` : ""}`, item.kBakiyeMinor);
  }
  for (const item of plan.newYear.kartlar) if (item.durum === "acik" && item.kalanMinor) moduleRow("Taksit Kartı", `Kalan ${count(item.taksitler.filter(inst => inst.kalanMinor > 0).length)} Taksit`, item.kalanMinor);
  const byState = new Map();
  for (const item of plan.newYear.evraklar) {
    const key = `${item.tur === "senet" ? "Senet" : "Çek"} · ${item.yon === "in" ? "Alınan" : "Verilen"} · ${STATES[item.durum] || item.durum}`;
    const acc = byState.get(key) || { adet: 0, minor: 0 };
    acc.adet += 1;
    acc.minor += item.minor;
    byState.set(key, acc);
  }
  for (const [key, acc] of [...byState.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) moduleRow("Çek / Senet", `${key} (${count(acc.adet)} Adet)`, acc.minor);
  for (const item of plan.newYear.stok) moduleRow(stockCode(item.kod), `${item.ad} — ${String(item.miktar).replace(".", ",")} ${item.birim}${item.eksi ? " (Eksi Stok)" : ""}`, item.degerMinor);
  for (const item of plan.newYear.vergi) moduleRow(item.hesap, `${accountName(item.hesap)}${item.donem ? ` — ${monthText(item.donem)}` : ""}`, item.minor);
  // 2.5.3 P4a (S-BRLD-2 = A): şüpheli devir satırı kalemlere bölündüyse kırılım adda ("Kalemler: <tutar> (<gün>), …" — yeni yılda yazılan parçalarla aynı); tutar sütunları ve toplam AYNEN.
  const piecesText = item => ((item.parcalar || []).length > 1 ? ` — Kalemler: ${item.parcalar.map(piece => `${tl(piece.minor)}${piece.vade ? ` (${dayText(piece.gun || piece.vade)})` : ""}`).join(", ")}` : "");
  for (const item of plan.newYear.supheli) moduleRow("Şüpheli Alacak", `${partyLabel(item.cari)} — Karşılık ${tl(item.karsilikMinor)}${piecesText(item)}`, item.kalanMinor);
  for (const item of plan.newYear.digerAltDefter || []) moduleRow(`${item.hesap}${item.alt ? ` · ${item.alt}` : ""}`, item.neden === "kayit-tahsilati" ? "Kayıt Tahsilatları (Carisiz)" : `${accountName(item.hesap)} (Carisiz)`, item.minor);
  // 3a. KTA-POS (S-KTAX-1 = A): "Bekleyen POS" bölümü — K'de bankaya geçmemiş, yeni yıla taşınan POS tahsilatları — POS başına brüt, K'ye kadar yazılan komisyon (yeni yılda ters satırla açılır; ödeme
  // kuruluşunda 0) ve bankaya geçecek net; valör aralığı adda. Alt TOPLAM üç satır. Ekran = PDF = Excel aynı satırlar. Taşınan kayıt yoksa bölüm YOK (öbür raporlar aynen).
  const posSales = plan.newYear.pos?.satislar || [];
  if (posSales.length) {
    open("bekleyen-pos", "Bekleyen POS");
    const posName = new Map((plan.newYear.banka || []).filter(item => item.posTerminali).map(item => [item.posTerminali, item.ad]));
    const byPos = new Map();
    for (const sale of posSales) {
      const acc = byPos.get(sale.pos) || { ad: posName.get(sale.pos) || "POS", adet: 0, brut: 0, komisyon: 0, ilk: "", son: "" };
      acc.adet += 1;
      acc.brut += sale.brutMinor || 0;
      acc.komisyon += sale.komisyonMinor || 0;
      if (sale.valorIlk && (!acc.ilk || sale.valorIlk < acc.ilk)) acc.ilk = sale.valorIlk;
      if (sale.valorSon && sale.valorSon > acc.son) acc.son = sale.valorSon;
      byPos.set(sale.pos, acc);
    }
    let brut = 0;
    let komisyon = 0;
    for (const acc of [...byPos.values()].sort((a, b) => a.ad.localeCompare(b.ad, "tr"))) {
      const valor = acc.ilk ? `Valör ${dayText(acc.ilk)}${acc.son && acc.son !== acc.ilk ? `–${dayText(acc.son)}` : ""}` : "";
      row(acc.ad, `Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (${count(acc.adet)} Tahsilat${valor ? ` · ${valor}` : ""})`, acc.brut, acc.brut, 0);
      row(acc.ad, "Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır)", acc.komisyon, acc.komisyon, 0);
      row(acc.ad, "Net — Bankaya Geçecek", acc.brut - acc.komisyon, acc.brut - acc.komisyon, 0);
      brut += acc.brut;
      komisyon += acc.komisyon;
    }
    total("Bekleyen POS Brüt", brut, brut);
    total("Bekleyen POS Komisyon", komisyon, komisyon);
    total("Bekleyen POS Net", brut - komisyon, brut - komisyon);
  }
  // 4. Hareket sayıları: devir öncesi = arşiv ≤K + yeni yıl >K (kitap §6.6).
  open("hareketler", "Hareketler");
  let le = 0;
  let gt = 0;
  for (const item of plan.newYear.budama) {
    if (item.sinif === "D") continue;
    row(tableName(item.table), `${TABLE_CLASS[item.sinif] || item.sinif} — Devir Öncesi ${count(item.toplam)}`, item.kOncesi, item.kSonrasi, item.toplam - item.kOncesi - item.kSonrasi, false);
    le += item.kOncesi;
    gt += item.kSonrasi;
  }
  row("TOPLAM", "Kesim Günü ve Öncesi / Sonrası", le, gt, 0, false);
  // 5. Listeler: arşiv başvurusuna çevrilen bağlar, taşınan şablonlar, eksi stoklu ürünler (ön denetimin maddeleri D3 tur 3'ten beri en başta, kendi iki başlığında).
  open("listeler", "Listeler");
  const itemTexts = new Map(plan.newYear.cariler.flatMap(row => (row.satirlar || []).map(line => [line.kimlik, line.aciklama])));
  for (const link of plan.newYear.baglar) textRow(link.tur === "arsiv-basvurusu" ? "Bağı Arşiv Başvurusuna Çevrilen Ödeme" : "Bağı Açık Kaleme Yönelen Ödeme", `${tableName(link.tablo)} (${dayText(link.tarih)}) → ${link.tur === "arsiv-basvurusu" ? `${link.arsiv.yil} Arşivi ${link.arsiv.no || "Numarasız Belge"} (${dayText(link.arsiv.tarih)})` : itemTexts.get(link.yeniHedef) || CARRIED_ITEM}`);
  for (const item of plan.newYear.sablonlar) textRow("Yeni Yılda Süren Tekrarlayan Fatura", `${item.sablonNo || "Numarasız Fatura"} — sonraki ${dayText(item.sonrakiTarih)}`);
  const { teklif = 0, siparis = 0 } = plan.newYear.teklifSiparis || {};
  if (teklif || siparis) textRow("Yeni Yıla Geçen Teklif ve Sipariş", `${[teklif && `${count(teklif)} teklif`, siparis && `${count(siparis)} sipariş`].filter(Boolean).join(", ")} — kendi numarasıyla arşivde de yeni yılda da durur`);
  for (const item of plan.newYear.stok.filter(stock => stock.eksi)) textRow("Eksi Stokla Devreden Ürün", `${item.ad}: ${String(item.miktar).replace(".", ",")} ${item.birim} (değer 0)`);
  textRow("Bilgi", "590 Dönem Net Kârı / 591 Dönem Net Zararı vergi öncesi dönem sonucudur; vergi karşılığı ve kâr dağıtımı mali müşavirin işidir.");
  const meta = plan.meta;
  const title = "Devir Raporu";
  const subtitle = `${dayText(meta.K)} Kesim · ${dayText(meta.acilisGunu)} Açılış · ${meta.secenekAd}${measured ? "" : " · Ön İzleme"}`;
  const summary = [
    ["Şirket", companyLabel || meta.sirket?.label || ""],
    ["Ön İzlemeyi Hazırlayan", preparedBy || "Bilinmiyor"],
    ["Devir İçin Son İşlem Tarihi", dayText(meta.K)],
    ["Yeni Yılın Açılış Günü", dayText(meta.acilisGunu)],
    ["Cari Bakiye Tipi", meta.secenekAd],
    ["Defter Türü (Arşivin)", BOOK_TYPES[meta.defterTuru] || meta.defterTuru],
    ["Devir Çalışma Kimliği", meta.calismaKimligi],
    ["Devri Durduran Neden", stopCount ? count(stopCount) : "Yok"],
    ["Uyarı", warnCount ? count(warnCount) : "Yok"],
    ["Dönem Net Kârı (Zararı)", tl(result)],
    ["Not", "Kâr / zarar vergi öncesidir."],
  ];
  // pdfCellLines (D3 tur 3): devri durduran nedenlerin cümleleri PDF'te kesilmez (varsayılan 4 satırdan sonra "…" olurdu) — ekran = PDF = Excel aynı cümle.
  const headers = withMeasure ? [...REPORT_HEADERS.slice(0, 4), "Yeni Yıl Ölçümü (Açılış Günü)", "Fark", ...MEASURED_EXTRA_HEADERS] : [...REPORT_HEADERS];
  const types = withMeasure ? [...REPORT_TYPES, "money", "money"] : [...REPORT_TYPES];
  return { title, subtitle, headers, types, rows, footers: null, summary, sections, pdfCellLines: 40 };
}

/** PDF ve Excel (ekran = PDF = Excel: aynı satırlar). ctx: lib/report-files.mjs reportPdf / reportXlsx bağlamı ({ now, companyLabel, userName, header }). */
export const devirReportPdf = (data, ctx) => reportPdf(data, ctx);
export const devirReportXlsx = (data, ctx) => reportXlsx(data, ctx);
