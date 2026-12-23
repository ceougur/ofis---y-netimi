# YALNIZ betiklerin denetimi: kopya/ ağacına iş emrindeki sunucu davranışının kısa bir taklidini yazar (ürün kodu değildir; ekran, PDF / Excel girintisi, iş parçacığı YOK).
import re
K='/root/destek-ortam/255-dalga1/tablo/kopya/'
open(K+'server/lib/gl-names.mjs','w',encoding='utf8').write('''
import { CHART, PLAN_SUBS, UNASSIGNED_SUBS } from "./general-ledger.mjs";
import { DOCUMENT_SUB_NAMES } from "./cheque-gl.mjs";
import { GT_SUB_NAMES } from "./financial-statements.mjs";
export function subNamesOf(store) { const o = { ...PLAN_SUBS, ...GT_SUB_NAMES, ...UNASSIGNED_SUBS, ...DOCUMENT_SUB_NAMES }; for (const r of store.all("SELECT gl_sub AS s, bank_name AS b, name AS n FROM bank_accounts")) o[r.s] = `${r.b} · ${r.n}`; for (const r of store.all("SELECT gl_sub AS s, name AS n FROM pos_terminals")) o[r.s] = r.n; return o; }
export function glChoices(store) { const s = subNamesOf(store); return Object.keys(CHART).flatMap(k => [[k, `${k} ${CHART[k]}`], ...Object.keys(s).filter(a => a.startsWith(`${k}.`)).sort().map(a => [a, `${a} ${s[a]}`])]); }
''')
open(K+'server/routes/reports-defter.mjs','w',encoding='utf8').write('''
import { HttpError } from "../lib/http.mjs";
import { CHART } from "../lib/general-ledger.mjs";
import { subNamesOf } from "../lib/gl-names.mjs";
const ana = h => String(h).split(".")[0];
export function hesapDenetle(h) { if (!CHART[ana(h)] || !/^\\d{3}(\\.\\d+)?$/.test(h)) throw new HttpError(400, "Hesap bulunamadı; listeden bir hesap seçin.", { code: "hesap-yok" }); }
const uyar = (l, h) => (h.includes(".") ? l.sub === h : String(l.account) === h);
export function yevmiyeSuz(entries, h) { if (!h) return entries; hesapDenetle(h); return entries.filter(e => e.lines.some(l => uyar(l, h))); }
export const defterReports = ctx => [{ id: "buyuk-defter", group: "Ana Defter", title: "Büyük Defter", description: "Bir hesap.", params: ["range", "glAccount", "account"], preset: "thisYear", agir: true,
  build(query, user) {
    const { store, money } = ctx, h = query.glAccount || "100", c = query.account || "", { from, to } = ctx.rangeOf(query, "thisYear"); hesapDenetle(h);
    if (c && !["120", "127", "128", "320", "336"].includes(ana(h))) throw new HttpError(400, "Cari süzgeci yalnız cari hesaplarında (120, 127, 128, 320, 336) kullanılır.", { code: "buyuk-defter-cari" });
    if (c && !store.get("SELECT id FROM accounts WHERE id = ?", c)) throw new HttpError(404, "Cari bulunamadı.");
    let bas = 0, bakiye = 0, b = 0, a = 0; const sat = [], links = [], m = x => (x ? money(x / 100) : ""), yon = x => (x > 0 ? "Borç" : x < 0 ? "Alacak" : "");
    const ad = p => { const r = store.get("SELECT name, ref_no AS code FROM accounts WHERE id = ?", p); return r ? `${r.name} · ${r.code}` : ""; };
    const hedef = id => { const i = id.indexOf(":"), o = id.slice(0, i), k = id.slice(i + 1), g = (s, t) => { const r = store.get(s, k); return r ? { tur: t, id: r.i } : null; };
      if (o === "invoice") return g("SELECT id AS i FROM invoices WHERE id = ?", "fatura"); if (o === "plan") return g("SELECT id AS i FROM plans WHERE id = ?", "taksit"); if (o === "plan-entry") return g("SELECT plan_id AS i FROM plan_entries WHERE id = ?", "taksit");
      if (o === "account") return g("SELECT account_id AS i FROM account_entries WHERE id = ?", "cari"); if (o === "cash" || o === "transfer") return { tur: "kasa" }; if (o === "bank") return g("SELECT id AS i FROM fin_events WHERE id = ?", "banka"); if (o === "cheque") return g("SELECT cheque_id AS i FROM cheque_events WHERE id = ?", "cek"); return null; };
    for (const e of ctx.ledger().book({ to })) for (const l of e.lines) { if ((to && e.date > to) || !uyar(l, h) || (c && l.party !== c)) continue; const n = l.debit - l.credit;
      if (from && e.date < from) { bas += n; continue; } if (!sat.length) bakiye = bas; bakiye += n; b += l.debit; a += l.credit; sat.push([ctx.dayText(e.date), e.source, e.text || "", l.sub || l.account, l.party ? ad(l.party) : "", m(l.debit), m(l.credit), money(Math.abs(bakiye) / 100), yon(bakiye)]); links.push(e.id); }
    const son = bas + b - a, harf = x => `${money(Math.abs(x) / 100)}${x > 0 ? " B" : x < 0 ? " A" : ""}`, bos = !sat.length && !bas;
    return { subtitle: `${h} ${CHART[ana(h)]} · ${ctx.rangeText({ from, to })}`, headers: ["Tarih", "İşlem", "Açıklama", "Hesap", "Cari", "Borç", "Alacak", "Bakiye", "Yön"], types: ["", "", "", "", "", "money", "money", "money", ""],
      rows: bos ? [] : [[ctx.openingDay(from), "Devreden", "", "", "", "", "", money(Math.abs(bas) / 100), yon(bas)], ...sat], rowMarks: bos ? [] : ["ara", ...sat.map(() => "")], rowLinks: n => [null, ...links.slice(0, n - 1).map(hedef)],
      footers: [["Dönem Toplamı", "", "", "", "", money(b / 100), money(a / 100), "", ""], ["Dönem Sonu Bakiyesi", "", "", "", "", "", "", money(Math.abs(son) / 100), yon(son)]], summary: [["Devreden", harf(bas)], ["Dönem Borç", money(b / 100)], ["Dönem Alacak", money(a / 100)], ["Dönem Sonu Bakiyesi", harf(son)]] };
  } }];
''')
open(K+'server/routes/reports-mali.mjs','w',encoding='utf8').write('''
import { HttpError } from "../lib/http.mjs";
import { INCOME_ITEMS, SUBTOTALS, balanceSheetOf, incomeStatementOf, checkRange } from "../lib/financial-statements.mjs";
import { kdvMahsupsuzAylar } from "../lib/devir/plan-reader.mjs"; import { kdvMahsupSonrasiAylar } from "../lib/devir/preflight.mjs";
import { DEVIR_YEARS_KEY } from "../lib/devir/kurallar.mjs"; import { devirYearsOfSetting } from "../lib/devir/archives.mjs";
import { subNamesOf } from "../lib/gl-names.mjs"; import { BOOK_TYPE_KEY, bookTypeOf } from "../lib/book-type.mjs";
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], ayAd = m => `${AY[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const sonGun = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(), g2 = n => String(n).padStart(2, "0");
const birYilOnce = (d, bitis) => { const [y, m, g] = d.split("-").map(Number); const s = sonGun(y - 1, m); return `${y - 1}-${g2(m)}-${g2(bitis && g === sonGun(y, m) ? s : Math.min(g, s))}`; };
const TL = m => `${Math.floor(m / 100).toLocaleString("tr-TR")},${g2(Math.abs(m) % 100)} TL`;
export function maliReports(ctx) {
  const { store, money: para, dayText } = ctx, money = m => (m === null ? "" : para(m / 100));
  async function sutun(kind, c) { const son = c.to; const y = devirYearsOfSetting(store.setting(DEVIR_YEARS_KEY, "")).filter(x => x.cutoff >= son).sort((a, b) => a.year - b.year)[0];
    let s = store, l = ctx.ledger(); if (y) { try { const k = await ctx.openArchive(y.year); s = k.store; l = k.context.ledger; } catch (e) { return { hata: `${y.year} arşivi açılamadı (${e.message})`, yil: y.year }; } }
    return { yil: y?.year, out: kind === "gt" ? incomeStatementOf({ store: s, ledger: l, ...c }) : balanceSheetOf({ store: s, ledger: l, date: c.to }), s, l }; }
  async function iki(kind, ad, c, o) { const [cari, once] = await Promise.all([sutun(kind, c), sutun(kind, o)]); if (cari.hata) throw new HttpError(503, `${ad} gösterilemedi: ${cari.hata}.`, { code: "mali-tablo-arsiv" }); return [cari, once]; }
  const tur = user => { const kod = bookTypeOf(store), adlar = { unset: "Seçilmedi", balance: "Bilanço Esası", operating: "İşletme Hesabı Esası", professional: "Serbest Meslek Kazanç Defteri" }; return { kod, ad: adlar[kod], sor: kod === "unset" && ctx.canUser(user, "invoices.settings") }; };
  const notlar = (ek, cari, once, bilgi = []) => [...[...cari.out.kesinDegil, ...ek].map(r => `Kesin Değil — ${r.baslik}: ${r.aciklama}${r.ayrinti ? ` ${r.ayrinti.join("; ")}` : ""}`), ...(once.out?.kesinDegil.length ? [`Önceki Dönem de kesin değil: ${once.out.kesinDegil.map(r => r.baslik).join(", ")}.`] : []), ...(once.hata ? [`Önceki Dönem gösterilemedi: ${once.hata}. Cari Dönem etkilenmez.`] : []), ...bilgi];
  const durum = n => (n ? `Kesin Değil — ${n} Neden` : "Kesin"), ars = s => (s.yil ? ` (${s.yil} Arşivi)` : ""), bas = t => (t.kod === "balance" ? "" : `Defter Türü: ${t.ad} — Bilgi Amaçlı · `);
  const birlesik = (c, o, anahtar) => { const m = new Map(); for (const [x, i] of [[c || [], 0], [o || [], 1]]) for (const r of x) { const k = anahtar(r); if (!m.has(k)) m.set(k, [null, null]); m.get(k)[i] = r; } return [...m.values()]; };
  const HEAD = { headers: ["Hesap", "Kalem", "Önceki Dönem", "Cari Dönem"], types: ["", "", "money", "money"] };
  const kur = once => { const rows = [], rowMarks = [], links = []; return { rows, rowMarks, links, ekle: (h, k, o, c, t, l = null) => { rows.push([h, k, once.hata ? "" : o === null ? "" : money(o), c === null ? "" : money(c)]); rowMarks.push(t); links.push(l); } }; };
  return [{ id: "gelir-tablosu", group: "Mali Tablolar", title: "Gelir Tablosu", description: "x", params: ["range"], preset: "thisYear", presets: "fiscal", agir: true, async build(query, user) {
    const { from, to } = ctx.rangeOf(query, "thisYear"); try { checkRange(from, to); } catch (e) { throw new HttpError(e.status, e.message, { code: e.code }); } const o = { from: birYilOnce(from, false), to: birYilOnce(to, true) }, [c, p] = await iki("gt", "Gelir Tablosu", { from, to }, o), t = tur(user), K = kur(p);
    const link = h => (c.yil ? null : { tur: "buyuk-defter", hesap: h, from, to });
    for (const it of INCOME_ITEMS) { const ci = c.out.items.find(x => x.kod === it.kod), oi = p.out?.items.find(x => x.kod === it.kod); K.ekle("", it.ad, oi?.tutarMinor ?? 0, ci.tutarMinor, "kalem");
      for (const [a, b] of birlesik(ci.hesaplar, oi?.hesaplar, r => r.hesap + Boolean(r.tahmini)).sort((x, y) => (x[0] || x[1]).hesap.localeCompare((y[0] || y[1]).hesap))) { const r = a || b, alt = birlesik(a?.altlar, b?.altlar, x => x.hesap).sort((x, y) => (x[0] || x[1]).hesap.localeCompare((y[0] || y[1]).hesap)); const ana = new Set(alt.map(x => (x[0] || x[1]).hesap.split(".")[0]));
        K.ekle(r.hesap, r.ad, b?.tutarMinor ?? 0, a?.tutarMinor ?? 0, "hesap", r.tahmini || ana.size !== 1 ? null : link([...ana][0])); if (alt.length === 1 && (alt[0][0] || alt[0][1]).ad === r.ad) continue;
        for (const [x, y] of alt) K.ekle((x || y).hesap, (x || y).ad, y?.tutarMinor ?? 0, x?.tutarMinor ?? 0, "alt", link((x || y).hesap)); }
      for (const s of SUBTOTALS) if (s.sonra === it.kod && s.kod !== "donemNetKari") K.ekle("", s.ad, p.out?.subtotals[s.kod] ?? 0, c.out.subtotals[s.kod], "ara"); }
    const bos = !c.out.entryCount && !(p.out?.entryCount || p.hata), net = c.out.subtotals.donemNetKari;
    return { ...HEAD, subtitle: `${bas(t)}Cari Dönem ${dayText(from)} – ${dayText(to)}${ars(c)} · Önceki Dönem ${dayText(o.from)} – ${dayText(o.to)}${ars(p)}`, rows: bos ? [] : K.rows, rowMarks: bos ? [] : K.rowMarks, rowLinks: n => (bos ? [] : K.links.slice(0, n)), notes: notlar([], c, p), defterTuru: t,
      dipnotlar: [...c.out.footnotes.map(f => (f.kod === "kasa-banka-gider" ? `Sınıflandırılmamış giderler (${/\\(([^)]*)\\)/.exec(f.metin)[1]}: Kasa ve Banka 'Diğer Gider' çıkışları, …` : f.metin)), c.out.items.at(-1).aciklama],
      footers: [["", "Dönem Net Kârı (Zararı)", p.hata ? "" : money(p.out.subtotals.donemNetKari), money(net)]], summary: [["Net Satışlar", money(c.out.subtotals.netSatislar)], ["Dönem Net Kârı (Zararı)", money(net)], ["Durum", durum(c.out.kesinDegil.length)]] };
  } }, { id: "bilanco", group: "Mali Tablolar", title: "Bilanço", description: "x", params: ["range"], preset: "today", presets: "asOf", agir: true, async build(query, user) {
    const d = query.to || ctx.today(), o = `${Number(d.slice(0, 4)) - 1}-12-31`, [c, p] = await iki("bs", "Bilanço", { to: d }, { to: o }), t = tur(user), K = kur(p), adlar = subNamesOf(store), yb = `${d.slice(0, 4)}-01-01`, link = h => (c.yil ? null : { tur: "buyuk-defter", hesap: h, from: yb, to: d });
    const altlar = r => (r ? [...r.altlar.map(a => ({ h: a.hesap, ad: a.ad || adlar[a.hesap] || "", m: a.tutarMinor, l: a.hesap })), ...(r.kaynaklar || []).map(k => ({ h: k.hesap, ad: `${k.ad} — ${k.adet} Cari Alacak Bakiyeli`, m: k.tutarMinor, l: k.hesap }))] : []);
    for (const y of ["aktif", "pasif"]) { K.ekle("", y === "aktif" ? "Aktif (Varlıklar)" : "Pasif (Kaynaklar)", null, null, "ara"); for (const [gi, g] of c.out[y].gruplar.entries()) { const pg = p.out?.[y].gruplar[gi]; if (!g.tutarMinor && !pg?.tutarMinor && !g.kalemler.some(k => k.hesaplar.length)) continue; K.ekle("", g.ad, pg?.tutarMinor ?? 0, g.tutarMinor, "ara");
      for (const [ki, k] of g.kalemler.entries()) { const pk = pg?.kalemler[ki], hs = birlesik(k.hesaplar, pk?.hesaplar, r => `${r.hesap}|${Boolean(r.tahmini)}|${Boolean(r.hesaplanmis)}`).filter(([a, b]) => a?.tutarMinor || b?.tutarMinor); if (!k.tutarMinor && !pk?.tutarMinor && !hs.length) continue; K.ekle("", k.ad, pk?.tutarMinor ?? 0, k.tutarMinor, "kalem");
        for (const [a, b] of hs) { const r = a || b; if (r.ad === k.ad) continue; K.ekle(r.hesaplanmis ? "" : r.hesap, r.ad, b?.tutarMinor ?? 0, a?.tutarMinor ?? 0, "hesap", r.hesaplanmis || r.tahmini ? null : link(r.kaynaklar?.[0]?.hesap || r.hesap)); for (const [x, z] of birlesik(altlar(a), altlar(b), q => q.h)) K.ekle((x || z).h, (x || z).ad, z?.m ?? 0, x?.m ?? 0, "alt", link((x || z).l)); } } } }
    const live = c.l.build(), dun = new Date(Date.parse(`${ctx.today()}T00:00:00Z`) - 864e5).toISOString().slice(0, 10), tablo = {}, eks = kdvMahsupsuzAylar({ store: c.s, live, K: d < dun ? d : dun, tablo }), yil = d.slice(0, 4), ek = [], bilgi = [];
    const onceki = eks.filter(x => x.ay.slice(0, 4) < yil), kendi = eks.filter(x => x.ay.slice(0, 4) === yil), eski = kdvMahsupSonrasiAylar({ ...tablo, K: d < dun ? d : dun }).filter(x => x.hesaplananMinor !== x.eskiHesaplananMinor || x.indirilecekMinor > x.eskiIndirilecekMinor), m33 = -(live.filter(e => e.date <= d).flatMap(e => e.lines).filter(l => l.sub === "336.90").reduce((s, l) => s + l.debit - l.credit, 0));
    if (m33) ek.push({ baslik: "Sınıflandırılmamış Tahsilat", aciklama: "…", ayrinti: [`336.90: ${TL(m33)}`] }); if (onceki.length) ek.push({ baslik: "Önceki Yıl KDV Mahsubu Yapılmamış", aciklama: "…", ayrinti: onceki.map(x => ayAd(x.ay)) }); if (eski.length) ek.push({ baslik: "KDV Mahsubu Güncel Değil", aciklama: "…", ayrinti: eski.map(x => `${ayAd(x.ay)}: Hesaplanan KDV ${TL(x.eskiHesaplananMinor)} iken ${TL(x.hesaplananMinor)}`) }); if (kendi.length) bilgi.push(`Bilgi — Biten Ay Mahsupsuz: KDV mahsubu yapılmamış ay: ${kendi.map(x => ayAd(x.ay)).join(", ")}.`);
    const A = c.out.toplamlar, B = p.out?.toplamlar, bos = !c.out.entryCount && !(p.out?.entryCount || p.hata), f = (ad, k) => ["", ad, B ? money(B[k]) : "", money(A[k])];
    return { ...HEAD, subtitle: `${bas(t)}${dayText(d)}${ars(c)} Tarihli · Önceki Dönem ${dayText(o)}${ars(p)}`, rows: bos ? [] : K.rows, rowMarks: bos ? [] : K.rowMarks, rowLinks: n => (bos ? [] : K.links.slice(0, n)), notes: notlar(ek, c, p, bilgi), defterTuru: t, dipnotlar: c.out.footnotes.map(x => x.metin),
      ...(A.farkMinor ? { uyari: `Aktif ile Pasif eşit değil: Aktif Toplamı ${TL(A.aktifMinor)}, Pasif Toplamı ${TL(A.pasifMinor)}, fark ${TL(A.farkMinor)}. Tabloyu kullanmadan önce Yönetim › Sistem › Mutabakat Testi'ni çalıştırın.` } : {}),
      footers: [f("Aktif Toplamı", "aktifMinor"), f("Pasif Toplamı", "pasifMinor"), ...(A.farkMinor || B?.farkMinor ? [f("Aktif ile Pasif Arasındaki Fark", "farkMinor")] : [])], summary: [["Aktif Toplamı", money(A.aktifMinor)], ["Pasif Toplamı", money(A.pasifMinor)], ["Durum", durum(c.out.kesinDegil.length + ek.length)]] };
  } }];
}
''')
p=K+'server/routes/report-center.mjs'; s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert a in s,a[:80]
    s=s.replace(a,b,n)
r('const GROUP_ORDER = Object.freeze(["Cari", "Kasa", "Stok", "Fatura", "Çek / Senet", "Taksit", "Banka", "Ana Defter"','const GROUP_ORDER = Object.freeze(["Cari", "Kasa", "Stok", "Fatura", "Çek / Senet", "Taksit", "Banka", "Mali Tablolar", "Ana Defter"')
s='import { maliReports } from "./reports-mali.mjs";\nimport { defterReports, yevmiyeSuz } from "./reports-defter.mjs";\nimport { glChoices } from "../lib/gl-names.mjs";\n'+s
r('export function registerReportCenter(router, { ','export function registerReportCenter(router, { openArchive = null, ')
r('  const REPORTS = [\n','  const pctx = { store, get today() { return today; }, rangeOf, rangeText, openingDay, money, dayText, canUser, ledger, openArchive };\n  const REPORTS = [\n')
r('    {\n      id: "hesap-mizani",','    ...maliReports(pctx),\n    {\n      id: "hesap-mizani",')
r('    {\n      id: "yevmiye",','    ...defterReports(pctx),\n    {\n      id: "yevmiye",')
i=s.index('id: "yevmiye",'); j=s.index('params: ["range"],',i); s=s[:j]+'params: ["range", "glAccount"],'+s[j+len('params: ["range"],'):]
r('for (const entry of ledger().book({ from: range.from, to: range.to })) {','for (const entry of yevmiyeSuz(ledger().book({ from: range.from, to: range.to }), query.glAccount)) {')
r('for (const key of ["preset", "from",','for (const key of ["glAccount", "preset", "from",')
r('tabs: result.tabs || null, query,','tabs: result.tabs || null, query, ...(result.dipnotlar ? { dipnotlar: result.dipnotlar } : {}), ...(result.uyari ? { uyari: result.uyari } : {}), ...(result.defterTuru ? { defterTuru: result.defterTuru } : {}), ...(result.rowLinks ? { rowLinks: result.rowLinks } : {}),')
r('ok(res, { ...data, rows: data.rows.slice(0, PREVIEW_ROWS),','ok(res, { ...data, ...(data.rowLinks ? { rowLinks: data.rowLinks(200) } : {}), rows: data.rows.slice(0, PREVIEW_ROWS),')
r('emptyHint, actions }) => {','emptyHint, actions, agir }) => {')
r('return { id, group, title, description, params,','return { ...(agir ? { agir } : {}), id, group, title, description, params,')
r('...(choices ? { choices } : {}),','choices: { ...(choices || {}), glAccount: glChoices(store) },')
open(p,'w',encoding='utf8').write(s)
p=K+'server/app.mjs'; s=open(p,encoding='utf8').read()
r('context.reportCenter = registerReportCenter(router, { ...context,','context.reportCenter = registerReportCenter(router, { ...context, openArchive: year => openArchive(selfCompany(), year),')
open(p,'w',encoding='utf8').write(s)
