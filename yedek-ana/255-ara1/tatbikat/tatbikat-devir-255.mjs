// 2.5.5 son aday — DEVREDİLMİŞ BÜYÜK DOSYAYLA YEDEK TATBİKATI (SON-ADAY.md §5 madde 15; kullanıcı 25.12.2026 05:58 UTC sordu, söz verildi).
// Tek akış: [Devri Geri Al] → devir → [güncelleme] → yedek al → çalış → geri yükle → bütün sayılar yedek anındakiyle aynı → aynı işi yeniden yap → sayılar ilk çalışmadakiyle aynı →
//           Devri Yenile → ikinci yıl devri. Programın kendi API'si; veri temiz-100k (1.484 cari, 108.553 hareket, 35.934 fatura, 2022–2026; iki şirket).
// Kullanım: node tatbikat-devir-255.mjs <yeni kod kökü> <devri yapan kod kökü> <taze veri klasörü> <çıktı.json> [geri-al]
// OCAK=1: devirden önce yeni yılda da çalışılır (gerçek hayatta devir Ocak sonunda yapılır; o günlerin kayıtları yeni yıla taşınır).
// Karşılaştırma iki yoldan: (1) FOTO: 60'tan çok ekran / rapor yanıtı (zaman alanları hariç) + 40 cari kartı; (2) veri tabanının BÜTÜN tabloları satır satır (sıradan bağımsız özet).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [YENI, DEVIR, dir, outFile, GERI = ""] = process.argv.slice(2);
if (!YENI || !DEVIR || !dir || !outFile) throw new Error("kullanım: node tatbikat-devir-255.mjs <yeni kod> <devir kodu> <veri> <çıktı.json> [geri-al]");
const PASS = "Kapi-Olcum-2026!"; // temiz-100k'yı üreten aracın sabit test parolası
const K = "2026-12-31", GUN = "2027-01-10", GUN2 = "2028-01-10";
const out = { yeni: YENI, devir: DEVIR, adimlar: [], bulgu: [] };
const t0 = Date.now();
const yaz = (ad, ...x) => { const s = `[${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} sn] ${ad}: ${x.map(v => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")}`; console.log(s.slice(0, 1500)); out.adimlar.push(s.slice(0, 4000)); };
const kontrol = (ad, ok, ek = "") => { yaz(ok ? "  ✓" : "  ✗", ad, ek); if (!ok) out.bulgu.push(`${ad} ${typeof ek === "string" ? ek : JSON.stringify(ek)}`.slice(0, 1500)); return ok; };
const sha = v => createHash("sha256").update(typeof v === "string" ? v : JSON.stringify(v)).digest("hex").slice(0, 16);
const govde = r => (r.data && typeof r.data === "object" && r.data.ok === true && "data" in r.data ? r.data.data : r.data);
const ZAMAN = /(^at$|At$|Ms$|^ms$|duration|elapsed|took|^an$|^now$|clientState|version$|etag)/i;
/** Yedekten dönen dosyanın Fatura sayfasındaki tek seferlik uyarısı (2.4.4 madde 30b) beklenen farktır: karşılaştırmadan çıkar, ayrıca "var" diye denetlenir. */
const BEKLENEN = new Set(["restoreNotice"]);
const soy = v => (Array.isArray(v) ? v.map(soy) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k]) => !ZAMAN.test(k) && !BEKLENEN.has(k)).map(([k, x]) => [k, soy(x)])) : v);
/** Yalnız sayılar ve sayı görünümlü hücreler (kimlik ve ad farkı olmadan iki çalışma karşılaştırılır). */
const sayilar = v => { const l = []; const gez = x => { if (Array.isArray(x)) x.forEach(gez); else if (x && typeof x === "object") Object.entries(x).forEach(([k, y]) => { if (!ZAMAN.test(k) && !/id$|Id$|ref$|key$|^no$|number|displayNo|serial/i.test(k)) gez(y); }); else if (typeof x === "number") l.push(x); else if (typeof x === "string" && /^-?[\d.]+,\d\d( TL)?$|^−?[\d.]+,\d\d TL$/.test(x)) l.push(x); }; gez(v); return l.map(String).sort(); };

async function ac(kok, gun) {
  const { createApp } = await import(pathToFileURL(path.join(kok, "server", "app.mjs")).href);
  const { createClient } = await import(pathToFileURL(path.join(kok, "test", "helpers.mjs")).href);
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: `${gun}T12:00:00+03:00`, fixed: true }, moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  const g = await client.login("admin", PASS);
  if (g.status !== 200) throw new Error(`giriş ${g.status}`);
  return { app, client, sema: app.store.get("PRAGMA user_version").user_version };
}
let P = null; // açık program
const kapat = async () => { if (P) await P.app.close(); P = null; };
const yenidenAc = async (kok, gun) => { await kapat(); P = await ac(kok, gun); return P; };
const W = "/api/workspace/";
const oku = async url => { const r = await P.client.get(url); if (r.status !== 200) throw new Error(`oku ${url}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return govde(r); };
const tik = () => P.app.config.now.advance({ minutes: 1 });
const gonder = async (ad, url, b = {}, yol = "post") => { tik(); const r = await P.client[yol](url, b); if (r.status < 200 || r.status > 299) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 700)}`); return govde(r); };
const bekle = async (url, sn = 1800) => { const son = Date.now() + sn * 1000; let x; while (Date.now() < son) { x = govde(await P.client.get(url)); if (x?.state && x.state !== "running") return x; await new Promise(r => setTimeout(r, 250)); } return { ...x, state: "zaman-asimi" }; };

// ---------- FOTO ----------
let kartlar = null;
async function foto(ad, yil) {
  const s0 = Date.now(), f = { uc: {}, tablo: {}, ham: {} };
  const raporlar = await oku(`${W}report-center`);
  const liste = (raporlar.reports || raporlar.items || raporlar.list || raporlar).map(r => r.id);
  const uclar = [
    ["cariler", `${W}accounts?limit=5000`], ["defter", `${W}ledger`], ["mutabakat", `${W}ledger/integrity`], ["kasa", `${W}cash`], ["çek", `${W}cheques`], ["taksit", `${W}plans`], ["fatura", `${W}invoices`],
    ["stok", `${W}stock`], ["vergi", `${W}tax`], ["mahsup", `${W}tax/vat-offset`], ["takvim", `${W}dues`], ["anlık", `${W}overview`], ["mizan", `${W}overview/mizan?preset=all`],
    ["mizanGecikmiş", `${W}overview/mizan?preset=all&side=overdue`], ["nakitAkışı", `${W}overview/nakit-akisi?preset=next30&overdue=1`], ["vadeTakip", `${W}overview/vade-takip?preset=open`],
    ["banka", `${W}bank/accounts`], ["altMizan", `${W}bank/sub-trial`], ["gelirTablosu", `${W}financial-statements/income-statement?from=${yil}-01-01&to=${yil}-12-31`],
    ["bilanço", `${W}financial-statements/balance-sheet?date=${yil}-01-10`], ["birleşik", "/api/companies/report"],
    ...liste.map(id => [`rapor:${id}`, `${W}report-center/${id}?preset=all&from=${yil}-01-01&to=${yil}-12-31`]),
  ];
  for (const [k, url] of uclar) {
    const r = await P.client.get(url), g = soy(govde(r));
    if (k === "nakitAkışı" && Array.isArray(g.overdue)) g.overdue.sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1)); // aynı günlü gecikmiş satırların sırası program yeniden açılınca değişebilir (yalnız görünüm)
    f.uc[k] = { d: r.status, h: sha(g), s: sha(sayilar(g)), n: sayilar(g).length };
    f.ham[k] = gzipSync(JSON.stringify(g), { level: 1 });
  }
  const { accounts } = await oku(`${W}accounts?limit=5000`);
  f.bakiye = Object.fromEntries(accounts.map(a => [/^Tatbikat/.test(a.name) ? a.name : `${a.name} ⟨${a.id}⟩`, Math.round(Number(a.balance ?? a.totals?.balance ?? 0) * 100)]));
  kartlar ||= accounts.filter((_, i) => i % Math.ceil(accounts.length / 40) === 0).map(a => a.id);
  for (const id of kartlar) { const r = await P.client.get(`${W}accounts/${id}`), g = soy(govde(r)); f.uc[`kart:${id}`] = { d: r.status, h: sha(g), s: sha(sayilar(g)), n: 0 }; }
  f.kasa = (await oku(`${W}cash`)).totals?.balance;
  f.mizan = Object.fromEntries(((await oku(`${W}ledger`)).trial?.accounts || []).map(a => [a.code, Math.round(Number(a.balance) * 100)]));
  const m = await oku(`${W}ledger/integrity`); f.mutabakat = { ok: m.ok, kirmizi: (m.checks || []).filter(c => c.ok === false).map(c => c.name) };
  for (const { name } of P.app.store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")) {
    let n = 0, t = 0n;
    for (const satir of P.app.store.all(`SELECT * FROM "${name}"`)) { n += 1; t = (t + BigInt(`0x${sha(satir)}`)) & 0xffffffffffffffffn; }
    f.tablo[name] = `${n}:${t.toString(16)}`;
  }
  f.izGeri = P.app.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type = 'system.backup_restored'").n;
  const kotu = Object.entries(f.uc).filter(([, v]) => v.d !== 200).map(([k, v]) => `${k}=${v.d}`);
  yaz(`FOTO ${ad}`, `${Object.keys(f.uc).length} yanıt, ${Object.keys(f.tablo).length} tablo, ${accounts.length} cari · Kasa ${f.kasa} · mutabakat ${f.mutabakat.ok ? "yeşil" : `KIRMIZI ${f.mutabakat.kirmizi}`} · 200 dışı ${kotu.join(" ") || "yok"} · ${Math.round((Date.now() - s0) / 1000)} sn`);
  return f;
}
/** İki yanıt arasındaki ilk farklı yerler: "yol: eski → yeni". */
function yerler(a, b, yol = "", l = []) {
  if (l.length >= 4 || JSON.stringify(a) === JSON.stringify(b)) return l;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) yerler(a[k], b[k], `${yol}.${k}`, l); return l; }
  l.push(`${yol}: ${String(JSON.stringify(a)).slice(0, 90)} → ${String(JSON.stringify(b)).slice(0, 90)}`);
  return l;
}
/** İşlem Geçmişi raporu izin kendisidir: geri yükleme, giriş ve devir orada yeni satır bırakır (tablolardaki audit_events gibi); karşılaştırma dışı, satırları ayrıca denetlenir. */
const IZ_UCU = new Set(["rapor:islem-gecmisi"]);
const farkUc = (a, b, alan = "h") => Object.keys({ ...a.uc, ...b.uc }).filter(k => !IZ_UCU.has(k) && (a.uc[k] || {})[alan] !== (b.uc[k] || {})[alan]);
const nerede = (a, b, alan = "h") => farkUc(a, b, alan).slice(0, 12).map(k => (a.ham[k] && b.ham[k] ? `${k} ⟨${yerler(JSON.parse(gunzipSync(a.ham[k])), JSON.parse(gunzipSync(b.ham[k]))).join(" ¦ ")}⟩` : k));
const farkTablo = (a, b) => Object.keys({ ...a.tablo, ...b.tablo }).filter(k => a.tablo[k] !== b.tablo[k]).map(k => `${k} ${(a.tablo[k] || "yok").split(":")[0]}→${(b.tablo[k] || "yok").split(":")[0]}`);
const farkBakiye = (a, b) => Object.keys({ ...a.bakiye, ...b.bakiye }).filter(k => (a.bakiye[k] || 0) !== (b.bakiye[k] || 0));

// ---------- Günlük iş (aynı adımlar iki kez koşulur; tutarlar sabit) ----------
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
async function calis(ek = "") {
  const cari = async (name, type) => (await gonder("cari", `${W}accounts`, { name, type, registeredOn: GUN })).id;
  const kayit = (C, kind, amount, ek = {}) => gonder(`${kind} ${amount}`, `${W}accounts/${C}/entries`, { kind, amount: String(amount), date: GUN, method: "cash", note: `tatbikat ${kind}`, similarOk: true, cashForce: true, ...ek });
  const fatura = (kind, C, net, ek = {}) => gonder(`${kind} ${net}`, `${W}invoices`, { kind, accountId: C, issueDate: GUN, lines: [{ name: "Tatbikat Hizmeti", qty: 1, unitPrice: net, discountRate: 0, vatRate: 20, ...(kind === "purchase" ? { expenseCode: "other" } : {}) }], payment: bos, force: true, cashForce: true, ...ek });
  const M = await cari(`Tatbikat Müşteri${ek}`, "customer"), T = await cari(`Tatbikat Tedarikçi${ek}`, "supplier"), E = await cari(`Tatbikat Ev Sahibi${ek}`, "other");
  const f1 = await fatura("sale", M, 10_000);                                                     // +12.000
  await kayit(M, "in", 5_000, { invoiceId: f1.id });                                              // Kasa +5.000
  const kart = await gonder("taksit kartı", `${W}plans`, { name: `Tatbikat Kartı${ek}`, registeredOn: GUN, total: "6000", accountId: M, mode: "auto", count: "3", firstDue: "2027-02-10", coversBalance: true });
  await gonder("karttan tahsilat", `${W}plans/${kart.id ?? kart.plan.id}/entries`, { kind: "in", amount: "2000", method: "cash", date: GUN, similarOk: true, cashForce: true }); // Kasa +2.000
  await fatura("purchase", T, 4_000, { number: `TATB-1${ek}` });
  await kayit(T, "out", 4_800);                                                                   // Kasa −4.800
  await kayit(E, "out", 15_000, { expense: true, expenseCode: "rent" });                          // Kasa −15.000, 770
  const f2 = await fatura("sale", M, 1_000);
  await gonder("fatura düzenle", `${W}invoices/${f2.id}/edit`, { kind: "sale", accountId: M, issueDate: GUN, lines: [{ name: "Tatbikat Hizmeti", qty: 1, unitPrice: 1_500, discountRate: 0, vatRate: 20 }], payment: bos, force: true, cashForce: true });
  const f3 = await fatura("sale", M, 2_000);
  await gonder("fatura iptal", `${W}invoices/${f3.id}/cancel`, { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true });
  const urun = await gonder("ürün", `${W}stock`, { name: `Tatbikat Ürünü${ek}`, unit: "Adet" });
  await gonder("stok girişi", `${W}stock/${urun.id}/moves`, { pay: "none", kind: "in", qty: "10", unitPrice: "100", date: GUN, note: "tatbikat" });
  await gonder("stok çıkışı", `${W}stock/${urun.id}/moves`, { pay: "none", kind: "out", qty: "3", date: GUN, note: "tatbikat" });
  const cek = await gonder("çek al", `${W}cheques`, { direction: "in", instrument: "cheque", serialNo: `TATB-C1${ek}`, bank: "Akbank", amount: "3000", issueDate: GUN, dueDate: "2027-03-01", accountId: M });
  await gonder("çek ciro", `${W}cheques/${cek.id ?? cek.cheque?.id}/actions`, { action: "endorse", date: GUN, accountId: T });
  const silinen = await kayit(M, "in", 100);
  await gonder("tahsilat sil", `${W}accounts/${M}/entries/${silinen.entry?.id || silinen.entryId || silinen.id}?cashForce=1`, undefined, "del");
  await gonder("Kasa çıkışı", `${W}cash`, { kind: "out", amount: "50", date: GUN, category: "Diğer", description: "tatbikat çay", force: true, cashForce: true }); // Kasa −50
  // Devreden cariler: geçen yıldan borçlu ilk üç müşteriden 100'er; devreden açık taksit kartından 50.
  const { accounts } = await oku(`${W}accounts?limit=5000`);
  const borclu = accounts.filter(a => Number(a.balance) > 1_000 && a.type === "customer" && !/^Tatbikat/.test(a.name)).sort((a, b) => (a.name < b.name ? -1 : 1)).slice(0, 3);
  for (const a of borclu) await kayit(a.id, "in", 100);                                           // Kasa +300
  const { plans } = await oku(`${W}plans`);
  const devreden = plans.filter(p => Number(p.remaining ?? p.totals?.remaining) > 500 && !/Tatbikat/.test(p.name || "")).sort((a, b) => (`${a.name}${a.id}` < `${b.name}${b.id}` ? -1 : 1))[0];
  if (devreden) await gonder("devreden karttan tahsilat", `${W}plans/${devreden.id}/entries`, { kind: "in", amount: "50", method: "cash", date: GUN, similarOk: true, cashForce: true }); // Kasa +50
  return { borclu: borclu.map(a => a.id), devreden: devreden?.id || null };
}
const KASA_FARKI = 5_000 + 2_000 - 4_800 - 15_000 - 50 + 300 + 50; // elle: −12.500

/** Boş dosyada (hızlı ön deneme) 2026'ya üç borçlu müşteri, bir taksit kartı ve bir tedarikçi yazar; büyük dosyada çalışmaz. */
async function tohum() {
  const cari = async (name, type) => (await gonder("cari", `${W}accounts`, { name, type, registeredOn: "2026-02-01" })).id;
  const borc = (C, kind, amount, date) => gonder(`tohum ${kind}`, `${W}accounts/${C}/entries`, { kind, amount: String(amount), date, method: "cash", note: "tohum", similarOk: true, cashForce: true });
  for (const [i, ad] of ["Ada Ltd", "Bora Ltd", "Ceren Ltd"].entries()) { const c = await cari(ad, "customer"); await borc(c, "debt", 5_000 + i * 1_000, "2026-05-10"); await borc(c, "in", 700 + i, "2026-06-10"); if (!i) await gonder("tohum kart", `${W}plans`, { name: "Ada Kartı", registeredOn: "2026-06-15", total: "3000", accountId: c, mode: "auto", count: "3", firstDue: "2026-11-15", coversBalance: true }); }
  const s = await cari("Satıcı AŞ", "supplier"); await borc(s, "credit", 9_000, "2026-07-01"); await borc(s, "out", 2_500, "2026-08-01");
  yaz("TOHUM", "boş dosyaya örnek kayıt yazıldı");
}

// ---------- Devir ----------
async function onIzle(cutoff) {
  const st = await gonder("ön izleme", "/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" });
  const p = { ...(await bekle(`/api/admin/devir/preview/${st.id}`)), id: st.id };
  return { p, durdurur: (p.result?.onDenetim?.durdurur || []).map(x => `${x.kod}: ${x.neOldu || x.baslik || ""}`) };
}
async function devret(cutoff, aylar) {
  const taslak = P.app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", cutoff);
  for (const { id } of taslak) await P.client.del(`${W}invoices/${id}`);
  let mahsup = 0;
  for (const month of aylar) if ((await P.client.post(`${W}tax/vat-offset`, { month })).status === 200) mahsup += 1;
  const { p, durdurur } = await onIzle(cutoff);
  if (p.state !== "done" || durdurur.length) { yaz("ÖN İZLEME DURDU", p.state, durdurur); throw new Error(`ön izleme ${p.state} ${durdurur.join(" | ").slice(0, 900)}`); }
  const st = await gonder("devir", "/api/admin/devir/uygula", { company: "sirket-001", cutoff, option: "borc-alacak", previewId: p.id });
  const is = await bekle(`/api/admin/devir/uygula/${st.id}`);
  yaz(`devir ${cutoff}`, `${is.state} · taslak ${taslak.length} · mahsup ${mahsup} ay`, (is.nedenler || []).map(n => n.neOldu));
  // Bilinen sınır (2.5.6'nın işi, BM-255-IKINCI-BAG): önceki devrin fatura kalemine bağlı açık çek ya da yeni yıl tahsilatı ikinci devri durdurur.
  const nedenler = (is.nedenler || []).map(n => String(n.neOldu));
  if (is.state === "stopped" && nedenler.length && nedenler.every(n => /“Fatura ↔ çek\/senet bağı”|“Fatura kapama bağı ve mahsup fişleri”/.test(n))) return "bilinen";
  if (is.state !== "done") throw new Error(`devir ${is.state}`);
  return "done";
}
const AYLAR = (ilk, son) => { const l = []; for (let y = ilk; y <= son; y += 1) for (let a = 1; a <= 12; a += 1) l.push(`${y}-${String(a).padStart(2, "0")}`); return l; };
const yedekAl = async () => { const r = await gonder("yedek al", "/api/admin/backups", { scope: "all" }); const y = r.backups.find(b => b.companyId === "sirket-001"); return y; };
const geriYukle = async name => { tik(); const r = await P.client.post("/api/admin/backups/restore", { name, company: "sirket-001", target: "sirket-001", confirm: "001", password: PASS }); return { status: r.status, veri: govde(r), ileti: r.data?.error || "" }; };

try {
  // 0. Devir öncesi: yedek + foto
  await yenidenAc(DEVIR, GUN);
  yaz("AÇILDI", `devir kodu, şema ${P.sema}`);
  if (!(await oku(`${W}accounts?limit=5`)).accounts.length) await tohum();
  for (const month of AYLAR(2021, 2026)) await P.client.post(`${W}tax/vat-offset`, { month });
  for (const { id } of P.app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K)) await P.client.del(`${W}invoices/${id}`);
  if (process.env.OCAK === "1") P.app.config.now.advance({ minutes: 180 }); // sonraki çalışmayla aynı dakikaya düşen kayıt olmasın (aynı dakikanın sırası kimliğe kalır)
  if (process.env.OCAK === "1") yaz("OCAK", "devirden ÖNCE yeni yılda çalışıldı (alış, satış, tahsilat, taksit, çek, stok, iptal)", await calis("-O"));
  const S0 = await foto("S0 devir öncesi", 2026);
  const y0 = await yedekAl();
  yaz("devir öncesi yedek", y0.name, `${Math.round(y0.size / 1048576)} MB`);
  // 1. Devir
  await devret(K, []);
  await yenidenAc(DEVIR, GUN);
  if (GERI === "geri-al") {
    const S1a = await foto("devredildi (geri alınacak)", 2027);
    kontrol("devirden sonra Kasa = devirden önceki Kasa", S1a.kasa === S0.kasa, `${S0.kasa} → ${S1a.kasa}`);
    const bilgi = await oku("/api/admin/devir/geri-al/on-bilgi?company=sirket-001&year=2026");
    const st = await gonder("Devri Geri Al", "/api/admin/devir/geri-al", { company: "sirket-001", year: "2026", confirm: "001", onay: bilgi.onay.sozcuk, gerekce: "Tatbikat", password: PASS, kayitSayisi: bilgi.sonrakiKayit?.toplam || 0 });
    const is = await bekle(`/api/admin/devir/geri-al/${st.id}`);
    yaz("Devri Geri Al", is.state, (is.nedenler || []).map(n => n.neOldu || n.kod));
    await yenidenAc(DEVIR, GUN);
    const S0b = await foto("Devri Geri Al'dan sonra", 2026);
    kontrol("Devri Geri Al: bütün ekran ve raporlar devir öncesiyle aynı", farkUc(S0, S0b).length === 0, nerede(S0, S0b));
    kontrol("Devri Geri Al: Fatura sayfası 'Yedek geri yüklendi' uyarısını gösterir", Boolean((await oku(`${W}invoices`)).restoreNotice?.at));
    kontrol("Devri Geri Al: değişen tablolar yalnız iz / ayar", farkTablo(S0, S0b).every(t => /^(audit_events|settings|sessions|request_keys|integrity_log|ledger_|users|meta|edoc_usage|client_state)/.test(t)), farkTablo(S0, S0b));
    await devret(K, []);
    await yenidenAc(DEVIR, GUN);
  }
  if (DEVIR !== YENI) { await yenidenAc(YENI, GUN); yaz("GÜNCELLEME", `yeni kod açıldı, şema ${P.sema}`); }
  const S1 = await foto("S1 devredilmiş dosya", 2027);
  kontrol("devirli bakiyeler = devir öncesi bakiyeler", farkBakiye(S0, S1).length === 0, farkBakiye(S0, S1).slice(0, 10));
  kontrol("devirli Kasa = devir öncesi Kasa", S0.kasa === S1.kasa, `${S0.kasa} → ${S1.kasa}`);
  kontrol("mutabakat yeşil", S1.mutabakat.ok, S1.mutabakat.kirmizi);
  // 2. Devir öncesi yedek devredilmiş dosyaya yüklenmez (nedeni okunur)
  const red = await geriYukle(y0.name);
  kontrol("devir öncesi yedek reddedilir, nedeni yazar", red.status === 409 && red.ileti.length > 40, `${red.status} ${red.ileti}`);
  // 3. Yedek al → çalış
  const y1 = await yedekAl();
  yaz("devirden sonra yedek", y1.name, `${Math.round(y1.size / 1048576)} MB`);
  const is1 = await calis();
  const S2 = await foto("S2 çalışıldı", 2027);
  kontrol(`çalışma işledi: Kasa farkı elle hesap ${KASA_FARKI}`, Math.round((S2.kasa - S1.kasa) * 100) === KASA_FARKI * 100, `${S1.kasa} → ${S2.kasa}`);
  kontrol("çalışmadan sonra mutabakat yeşil", S2.mutabakat.ok, S2.mutabakat.kirmizi);
  yaz("çalışılan devreden cariler", is1);
  // 4. Geri yükle
  const g = await geriYukle(y1.name);
  yaz("geri yükleme", g.status, g.veri?.staged ? "hazırlandı (001: program yeniden açılınca uygulanır)" : g.ileti || g.veri);
  await yenidenAc(YENI, GUN);
  const S3 = await foto("S3 geri yüklendi", 2027);
  kontrol("geri yüklemeden sonra bütün ekran ve raporlar yedek anındakiyle AYNI", farkUc(S1, S3).length === 0, nerede(S1, S3));
  kontrol("geri yüklemeden sonra Fatura sayfası 'Yedek geri yüklendi' uyarısını gösterir", Boolean((await oku(`${W}invoices`)).restoreNotice?.at));
  kontrol("geri yüklemeden sonra bakiyeler AYNI", farkBakiye(S1, S3).length === 0, farkBakiye(S1, S3).slice(0, 10));
  kontrol("geri yükleme İşlem Geçmişi'nde bir satırla görünür", S3.izGeri === S1.izGeri + 1, `${S1.izGeri} → ${S3.izGeri}`);
  out.geriYuklemeTablo = farkTablo(S1, S3);
  kontrol("veri tabanı: değişen tablolar yalnız iz / ayar / oturum", farkTablo(S1, S3).every(t => /^(audit_events|settings|sessions|request_keys|integrity_log|ledger_snap|users|edoc_usage)/.test(t)), farkTablo(S1, S3));
  // 5. Aynı işi yeniden yap
  const is2 = await calis();
  const S4 = await foto("S4 yeniden çalışıldı", 2027);
  kontrol("aynı devreden cariler seçildi", JSON.stringify(is1) === JSON.stringify(is2), is2);
  kontrol("ikinci çalışmanın sayıları ilkiyle AYNI (kimliksiz)", farkUc(S2, S4, "s").length === 0, nerede(S2, S4, "s"));
  kontrol("ikinci çalışmada bakiyeler ilkiyle AYNI", farkBakiye(S2, S4).length === 0, farkBakiye(S2, S4).slice(0, 10));
  kontrol("Mizan ilkiyle AYNI", JSON.stringify(S2.mizan) === JSON.stringify(S4.mizan));
  // 6. Devri Yenile (2.5.5 devrinde bir düzeltmeyle, 2.5.4 devrinde belgenin söylediği gibi düzeltmesiz)
  const duzeltmeli = DEVIR === YENI;
  let r = await P.client.post("/api/admin/devir/yenile", { company: "sirket-001", gerekce: "Tatbikat", uyari: true });
  if (r.status === 409) { yaz("Devri Yenile ikinci onay", r.data?.error || r.data); r = await P.client.post("/api/admin/devir/yenile", { company: "sirket-001", gerekce: "Tatbikat", uyari: true, ikinciOnay: true }); }
  if (r.status !== 200) throw new Error(`Devri Yenile başlamadı ${r.status} ${JSON.stringify(r.data).slice(0, 700)}`);
  let y = await bekle(`/api/admin/devir/yenile/${govde(r).id}`);
  const O = u => `${u}${u.includes("?") ? "&" : "?"}hofCompany=sirket-001&hofArchive=2026&yenile=${y.id}`;
  let duzeltilen = "";
  if (duzeltmeli) {
    const { accounts } = await oku(`${W}accounts?limit=5000`);
    const c = accounts.find(a => a.id === is2.borclu[2]);
    duzeltilen = `${c.name} ⟨${c.id}⟩`;
    await gonder("Aralık'a unutulan Borç Yaz 10", O(`${W}accounts/${c.id}/entries`), { kind: "debt", amount: "10", date: "2026-12-20", note: "Unutulan", similarOk: true });
  }
  const b = await P.client.post(`/api/admin/devir/yenile/${y.id}/bitir`, {});
  y = b.status === 200 ? await bekle(`/api/admin/devir/yenile/${y.id}`) : { state: `ret ${b.status}`, nedenler: [{ neOldu: JSON.stringify(b.data).slice(0, 500) }] };
  yaz("Devri Yenile", y.state, (y.nedenler || []).map(n => n.neOldu));
  kontrol("Devri Yenile tamamlandı", y.state === "done");
  await yenidenAc(YENI, GUN);
  const S5 = await foto("S5 Devri Yenile'den sonra", 2027);
  const db = farkBakiye(S4, S5);
  kontrol(duzeltmeli ? "yalnız düzeltilen carinin bakiyesi 10 arttı" : "bakiyeler değişmedi", duzeltmeli ? db.length === 1 && db[0] === duzeltilen && S5.bakiye[duzeltilen] - S4.bakiye[duzeltilen] === 1000 : db.length === 0, db.slice(0, 10));
  kontrol("Devri Yenile'den sonra Kasa AYNI (yeni yılın işleri yerinde)", S4.kasa === S5.kasa, `${S4.kasa} → ${S5.kasa}`);
  kontrol("Devri Yenile'den sonra mutabakat yeşil", S5.mutabakat.ok, S5.mutabakat.kirmizi);
  yaz("Devri Yenile'nin değiştirdiği yanıtlar (bilgi)", farkUc(S4, S5, "s"));
  // 7. İkinci yıl devri
  await yenidenAc(YENI, GUN2);
  const S6 = await foto("S6 2028'de, ikinci devirden önce", 2027);
  const ikinci = await devret("2027-12-31", AYLAR(2027, 2027));
  await yenidenAc(YENI, GUN2);
  if (ikinci === "bilinen") {
    yaz("İKİNCİ DEVİR BİLİNEN SINIRDA DURDU (2.5.6): sonraki adımlar koşulmadı");
    const D = await foto("S6b ikinci devir durduktan sonra", 2027);
    kontrol("duran devir dosyayı değiştirmedi: bakiyeler", farkBakiye(S6, D).length === 0, farkBakiye(S6, D).slice(0, 10));
    kontrol("duran devir dosyayı değiştirmedi: Kasa", S6.kasa === D.kasa, `${S6.kasa} → ${D.kasa}`);
    kontrol("duran devirden sonra mutabakat yeşil", D.mutabakat.ok, D.mutabakat.kirmizi);
    throw Object.assign(new Error("bilinen sınır"), { bilinen: true });
  }
  const S7 = await foto("S7 ikinci devirden sonra", 2028);
  kontrol("ikinci devir: bakiyeler AYNI", farkBakiye(S6, S7).length === 0, farkBakiye(S6, S7).slice(0, 10));
  kontrol("ikinci devir: Kasa AYNI", S6.kasa === S7.kasa, `${S6.kasa} → ${S7.kasa}`);
  kontrol("ikinci devir: mutabakat yeşil", S7.mutabakat.ok, S7.mutabakat.kirmizi);
  // 8. İkinci devirden sonra bir yedek + geri yükleme daha
  const y2 = await yedekAl();
  const g2 = await geriYukle(y2.name);
  await yenidenAc(YENI, GUN2);
  const S8 = await foto("S8 ikinci devirden sonra geri yüklendi", 2028);
  kontrol("ikinci devirli dosyada da geri yükleme AYNI", g2.status === 200 && farkUc(S7, S8).length === 0, nerede(S7, S8));
  const esk = await geriYukle(y1.name);
  kontrol("birinci devir sonrası (ikinci devirden önceki) yedek reddedilir, nedeni yazar", esk.status === 409 && esk.ileti.length > 40, `${esk.status} ${esk.ileti}`);
} catch (error) {
  if (!error.bilinen) out.bulgu.push(`KOŞU HATASI: ${error.stack || error.message}`);
  if (!error.bilinen) yaz("KOŞU HATASI", String(error.stack || error.message).slice(0, 1400));
}
await kapat().catch(() => null);
out.sureSn = Math.round((Date.now() - t0) / 1000);
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`${out.bulgu.length ? `BULGU ${out.bulgu.length}` : "TEMİZ"} · ${out.adimlar.filter(s => s.includes("  ✓")).length} denetim geçti, ${out.adimlar.filter(s => s.includes("  ✗")).length} kaldı · ${out.sureSn} sn`);
void existsSync; void readFileSync;
process.exit(out.bulgu.length ? 1 : 0);
