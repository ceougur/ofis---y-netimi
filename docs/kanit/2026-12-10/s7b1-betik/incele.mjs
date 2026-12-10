// S7-B1 incelemesi (10.12.2026): kilit günündeki her carinin Ana Defter (karma yevmiye — donmuş dönem) bakiyesi ↔ cari ekstresi (allLedgers satırları ≤ kilit) ↔ ekranda Cari Mizanı ↔
// Hesap Mizanı 120; denetimin kendi SQL yolu; Mutabakat Testi'nin başarısız denetimleri; integrity_log (taban / tarama). Programın okuyucularını KULLANIR, hiçbir şey yazmaz
// (yalnız Mutabakat Testi isteği — programın kendi düğmesi — tarama günlüğü yazar). Ürün kodu değil; kanıt betiği.
import { writeFileSync, mkdirSync, cpSync } from "node:fs";
import path from "node:path";

const toCents = value => Math.round((Number(value) || 0) * 100);
const unwrap = res => {
  const d = res?.data;
  return d && typeof d === "object" && "ok" in d && "data" in d ? d.data : d;
};
const partyBalances = entries => {
  const out = new Map();
  for (const entry of entries) for (const line of entry.lines || []) if (line.party) out.set(line.party, (out.get(line.party) || 0) + line.debit - line.credit);
  return out;
};

export async function incele({ app, api, lockDay = "", etiket = "", disari = "", tarama = true }) {
  const ctx = app.context;
  const store = app.store || ctx.store;
  const lock = lockDay || ctx.period?.lockedUntil?.() || "";
  const out = { etiket, tz: process.env.TZ || "", lock, at: new Date().toISOString() };
  if (tarama) {
    const res = await api.get("/api/workspace/ledger/integrity");
    const d = unwrap(res);
    out.mutabakat = { status: res.status, ok: d?.ok, failures: (d?.failures || []).map(item => ({ code: item.code, name: item.name, count: item.count, gateCount: item.gateCount, severity: item.severity, notice: item.notice, difference: item.difference, sample: (item.sample || []).slice(0, 3), hint: item.hint })) };
  }
  if (!lock) return out;
  const ledgers = ctx.accounts.allLedgers();
  const live = ctx.ledger.build();
  const book = ctx.ledger.book({ to: lock, live }).filter(entry => String(entry.date || "") <= lock);
  const gl = partyBalances(book);
  let sql = null;
  try {
    const cover = ctx.ledger.snapshots?.state?.()?.coverage || "";
    out.coverage = cover;
    if (cover && lock <= cover) sql = new Map(store.all("SELECT party, SUM(debit_minor - credit_minor) AS net FROM ledger_snapshots WHERE date <= ? AND party <> '' GROUP BY party", lock).map(row => [row.party, Number(row.net)]));
  } catch (error) {
    out.sqlHata = error.message;
  }
  const year = lock.slice(0, 4);
  const q = `from=${year}-01-01&to=${lock}`;
  const mizanRes = unwrap(await api.get(`/api/workspace/report-center/mizan?${q}`));
  const hesapRes = unwrap(await api.get(`/api/workspace/report-center/hesap-mizani?${q}`));
  out.cariMizaniBaslik = mizanRes?.columns || mizanRes?.headers || mizanRes?.head || null;
  out.hesapMizaniBaslik = hesapRes?.columns || hesapRes?.headers || hesapRes?.head || null;
  out.hesap120 = (hesapRes?.rows || []).find(row => row[0] === "120") || null;
  out.cariMizaniToplam = (mizanRes?.rows || []).find(row => /toplam/i.test(String(row[0])) || /toplam/i.test(String(row[1]))) || mizanRes?.total || null;
  const farkli = [];
  let cariToplam = 0;
  let glToplam = 0;
  for (const account of ledgers.accounts) {
    let cari = 0;
    const lines = ledgers.lines.get(account.id) || [];
    for (const line of lines) if (String(line.date || "") <= lock) cari += toCents(line.debit) - toCents(line.credit);
    cariToplam += cari;
    const defter = gl.get(account.id) || 0;
    glToplam += defter;
    const defterSql = sql ? sql.get(account.id) || 0 : null;
    if (cari === defter && (defterSql === null || defterSql === cari)) continue;
    const row = { id: account.id, ref: account.refNo, ad: account.name, tur: account.type, anaDefter: defter / 100, anaDefterSql: defterSql === null ? null : defterSql / 100, cariEkstresi: cari / 100, fark: (defter - cari) / 100 };
    row.cariMizani = (mizanRes?.rows || []).find(r => r[1] === account.name) || null;
    const ekstre = unwrap(await api.get(`/api/workspace/report-center/cari-ekstre?${q}&account=${account.id}`));
    row.ekstreSatirlari = (ekstre?.rows || []).slice(-40);
    row.ekstreBaslik = ekstre?.columns || ekstre?.headers || null;
    // Satır karşılaştırması: defterin bu cariye düşen satırları (karma ≤ kilit; canlı türetme bütün zaman) ↔ cari satırları (bütün zaman).
    row.defterSatirlari = [];
    for (const entry of book) for (const line of entry.lines || []) if (line.party === account.id) row.defterSatirlari.push({ entry: entry.id, date: entry.date, source: entry.source, account: line.account, net: (line.debit - line.credit) / 100 });
    row.canliSatirlar = [];
    for (const entry of live) for (const line of entry.lines || []) if (line.party === account.id) row.canliSatirlar.push({ entry: entry.id, date: entry.date, source: entry.source, account: line.account, net: (line.debit - line.credit) / 100 });
    row.cariSatirlari = lines.map(line => ({ date: line.date, kind: line.kind, id: line.id || line.entryId || line.planId || "", desc: String(line.description || line.note || line.label || "").slice(0, 80), debit: line.debit, credit: line.credit }));
    farkli.push(row);
  }
  for (const [party, value] of gl) if (!String(party).startsWith("plan:") && !ledgers.accounts.some(a => a.id === party) && value) farkli.push({ id: party, not: "listede yok", anaDefter: value / 100 });
  out.cariSayisi = ledgers.accounts.length;
  out.cariToplamKilit = cariToplam / 100;
  out.anaDefterCariToplamKilit = glToplam / 100;
  out.farkliSayisi = farkli.length;
  out.farkli = farkli;
  try {
    out.integrityLog = store.all("SELECT at, action, summary, detail_json AS detail FROM integrity_log ORDER BY at").map(row => {
      let codes = [];
      try {
        codes = JSON.parse(row.detail || "[]").map(item => `${item.code}|${item.difference ?? ""}|${item.gateCount ?? item.count ?? ""}`);
      } catch {
        codes = ["(ayrıştırılamadı)"];
      }
      return { at: row.at, action: row.action, codes };
    });
  } catch (error) {
    out.integrityLogHata = error.message;
  }
  if (disari) {
    mkdirSync(path.dirname(disari), { recursive: true });
    writeFileSync(disari, JSON.stringify(out, null, 1));
  }
  return out;
}

/** Çalışan veri klasörünün kopyası (WAL boşaltılıp). */
export function kopyala(app, dataDir, hedef) {
  try {
    app.store.exec?.("PRAGMA wal_checkpoint(TRUNCATE)");
  } catch {
    try {
      app.db?.exec?.("PRAGMA wal_checkpoint(TRUNCATE)");
    } catch {}
  }
  mkdirSync(path.dirname(hedef), { recursive: true });
  cpSync(dataDir, hedef, { recursive: true });
}
