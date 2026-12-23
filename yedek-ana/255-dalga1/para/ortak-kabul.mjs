// KABUL BETİKLERİNİN ORTAK PARÇASI (tek başına koşulmaz). Program kökü process.env.KOK. Veri yalnız programın API'siyle; saat sahte.
// Bir sunucuda birden çok şirket: "ikiz" (hiç devredilmez, 31.12 Dönem Kilidi), "devirli" (programın kendi devri), gerekirse "kilitsiz". Aynı günün adımları bütün şirketlere aynı sırayla girilir.
import path from "node:path"; import { pathToFileURL } from "node:url"; import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
export const al = p => import(pathToFileURL(path.join(process.env.KOK, p)).href);
const { boot: ac } = await al("test/banka-210-ortak.mjs"); const { islemler, saat } = await al("test/fixtures/para-254-ortak.mjs"); const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs"); const { waitJob, at } = await al("test/fixtures/devir-d4b2-ortak.mjs"); const { liveOf, geriAl } = await al("test/fixtures/devir-d4c1-ortak.mjs"); const { yenileBaslat, bitir, read, oturum } = await al("test/fixtures/d4c2-yenile-ortak.mjs"); const { bootVersion, tagsAvailable } = await al("test/guvenilirlik/surumler.mjs");
export { islemler, saat, liveOf, geriAl, yenileBaslat, bitir, read, oturum, at, bootVersion };
/** 2.5.4'ün gerçek kodu: etiket varsa v2.5.4, yoksa son aday commit'i. */
export const ESKI = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "ace3aad17";
export const kr = v => Math.round((Number(v) || 0) * 100), tl = k => k / 100;
const acilan = [];
export const dizinler = () => { const kok = mkdtempSync(path.join(tmpdir(), "kabul-")); acilan.push(kok); return { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") }; };
export const boot = o => ac({ maxCompanies: 40, ...o });

// ---- adımlar: [gün, işlev(p, o)] · o: { C, ad, kart: {ad: id}, fat: {ad: fatura}, kasa: kabul edilen nakit (kuruş), ret: [], yanit: {}, dev: devredildi mi, yil: arşiv yılları }
const say = (o, t) => { o.kasa += kr(t); };
/** Mevcut Borcu Taksitlendir: işlem günü g, Kayıt Tarihi kayit. */
export const borcKarti = (ad, g, kayit, toplam, n, ilk) => [g, async (p, o) => { o.kart[ad] = await p.borcKarti(o.C, kayit, toplam, n, ilk); }];
export const kart = (ad, g, toplam, n, ilk) => [g, async (p, o) => { o.kart[ad] = await p.kart(o.C, g, toplam, n, ilk); }];
export const fat = (ad, g, tutar, vade, ek = {}) => [g, async (p, o) => { o.fat[ad] = { ...(await p.fatura(o.C, g, tutar / 50, { rest: "open" }, { fiyat: 50, vade, ...ek })), g }; }];
export const taksitliFat = (ad, g, tutar, n, ilk) => [g, async (p, o) => { const f = await p.fatura(o.C, g, tutar / 50, { rest: "installments", installments: { count: n, firstDue: ilk, everyMonths: 1 } }, { fiyat: 50 }); o.fat[ad] = { ...f, g }; o.kart[ad] = (await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId; }];
/** Faturanın bugünkü kimliği: devirden sonra devir kalemi (ikinci devirde iç içe). */
export const kimlik = (o, ad) => { const f = o.fat[ad]; return (o.yillar || []).filter(y => f.g <= `${y}-12-31`).reduce((id, y) => `devir-${y}-kalem-inv:${id}`, f.id); };
const arsivli = (o, ad) => { const f = o.fat[ad], y = (o.yillar || []).find(z => f.g <= `${z}-12-31`); return y ? { ...f, arsiv: `arsiv:${y}:${f.id}` } : f; };
export const nakit = (g, t, fatura = "") => [g, async (p, o) => { await p.kayit(o.C, "in", t, g, fatura ? { invoiceId: kimlik(o, fatura) } : {}); say(o, t); }];
export const borc = (g, t, vade = "") => [g, (p, o) => p.kayit(o.C, "debt", t, g, vade ? { dueDate: vade } : {})];
export const alacakYaz = (g, t) => [g, (p, o) => p.kayit(o.C, "credit", t, g)];
export const iade = (g, ad, t) => [g, async (p, o) => { (o.iade ||= []).push(await p.iade(o.C, arsivli(o, ad), g, t / 50)); }];
/** Karttan tahsilat; sira: taksit no (vade sırası), 0 = En Eski Açık Taksite. out = Taksit İadesi. */
export const karttan = (g, ad, sira, t, kind = "in") => [g, async (p, o) => { const d = await p.ok("kart", p.api.get(p.w(`plans/${o.kart[ad]}`))); await p.ok(`taksite ${kind}`, p.api.post(p.w(`plans/${o.kart[ad]}/entries`), { kind, amount: String(t), method: "cash", date: g, ...(sira ? { itemId: d.items[sira - 1].id } : {}), similarOk: true, cashForce: true })); say(o, kind === "in" ? t : -t); }];
export const dagit = (g, ad, n, ilk) => [g, (p, o) => p.ok("dağıt", p.api.post(p.w(`plans/${o.kart[ad]}/distribute`), { count: String(n), firstDue: ilk, everyMonths: "1" }))];
export const supheli = (g, t) => [g, (p, o) => p.supheli(o.C, t, g)];
export const supheliCikar = g => [g, async (p, o) => { const l = await p.ok("şüpheli", p.api.get(p.w(`accounts/${o.C}/doubtful`))); await p.ok("şüpheliden çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${l.records.find(z => z.status === "open").id}/release`), { date: g, reason: "other", note: "x" })); }];
/** Kartı Kapat (Borçta Kalsın): kapanan kart "açık taksitler" okumasına girmez. */
export const kapat = (g, ad) => [g, async (p, o) => { await p.ok("kartı kapat", p.api.put(p.w(`plans/${o.kart[ad]}`), { status: "closed" })); (o.kapali ||= new Set()).add(ad); }];
/** Tarihi verilen şüpheli kaydı çıkarır (birden çok kayıt varken). */
export const supheliCikarGun = (g, gun) => [g, async (p, o) => { const l = await p.ok("şüpheli", p.api.get(p.w(`accounts/${o.C}/doubtful`))), r = l.records.find(z => z.date === gun && z.status === "open"); if (!r) throw new Error(`şüpheli kayıt yok: ${gun} ${JSON.stringify(l.records.map(z => [z.date, z.status]))}`); await p.ok("şüpheliden çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${r.id}/release`), { date: g, reason: "other", note: "x" })); }];
export const cekAl = (g, t, vade) => [g, async (p, o) => { o.cek = (await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(t), issueDate: g, dueDate: vade, serialNo: `K-${o.ad}`, bank: "Ziraat" }))).id; }];
export const cekKarsiliksiz = g => [g, (p, o) => p.ok("karşılıksız", p.api.post(p.w(`cheques/${o.cek}/actions`), { action: "bounce", date: g }))];
/** Reddi beklenen adım: yanıtın kodu ve cümlesi o.yanit[ad]'a yazılır, hücreyi hatalı saymaz. */
export const dene = (ad, [g, f]) => [g, async (p, o) => { try { await f(p, o); o.yanit[ad] = "KABUL"; } catch (e) { o.yanit[ad] = `RET ${(/: (\d{3}) /.exec(e.message) || [])[1] || "?"} ${(/"error":"((?:[^"\\]|\\.)*)"/.exec(e.message) || ["", String(e.message)])[1].replace(/\\"/g, '"')}`; } }];

export const yeniO = (ad, tur) => ({ ad, tur, kart: {}, fat: {}, kasa: 0, ret: [], yanit: {}, yillar: [] });
export async function devret(api, co, K, option = "borc-alacak") {
  const on = await previewOf(api, { company: co, cutoff: K, option }); if (on.state !== "done") throw new Error(`devir ön izleme: ${JSON.stringify(on.error || on).slice(0, 500)}`);
  const u = await api.post("/api/admin/devir/uygula", { company: co, cutoff: K, option, previewId: on.id }); if (u.status !== 200) throw new Error(`devir ${K}: ${JSON.stringify(u.data).slice(0, 700)}`);
  const is = await waitJob(api, u.data.id); if (is.state !== "done") throw new Error(`devir ${K} DURDU: ${JSON.stringify(is.nedenler || is).slice(0, 700)}`); return is;
}
/** Adımları gün gün yürütür. dosyalar: { ad: {co, p, O:{hücre: o}, devir?: {gun: K}, kilit?: {gun: K}} }; gunde: { gün: async (dosyalar) => … } okuma kancaları. from/to: yalnız bu aralık. */
export async function yurut({ s, api, H, dosyalar, gunde = {}, from = "", to = "9999" }) {
  const gunler = [...new Set([...Object.values(H).flatMap(h => h.adim.map(a => a[0])), ...Object.keys(gunde), ...Object.values(dosyalar).flatMap(d => [...Object.keys(d.devir || {}), ...Object.keys(d.kilit || {})])])].filter(g => g > from && g <= to).sort();
  for (const g of gunler) {
    s.gun(g);
    for (const d of Object.values(dosyalar)) {
      if (d.kilit?.[g]) await d.p.kilit(d.kilit[g]);
      if (d.devir?.[g] && !d.durdu) { try { await devret(api, d.co, d.devir[g], d.secenek); for (const o of Object.values(d.O)) o.yillar.push(d.devir[g].slice(0, 4)); } catch (e) { d.durdu = String(e.message); } }
      for (const [no, h] of Object.entries(H)) { const o = d.O[no]; if (!o) continue; for (const [i, a] of h.adim.entries()) if (a[0] === g) try { await a[1](d.p, o); } catch (e) { o.ret.push(`${i + 1}. adım: ${String(e.message).slice(0, 260)}`); } }
    }
    if (gunde[g]) await gunde[g](dosyalar);
  }
}
/** Şirket açar, hücrelerin carilerini kurar. */
export async function dosyaAc(api, ad, H, ek = {}) { const co = (await api.post("/api/companies", { name: ad })).data.company.id, p = islemler(api, co), O = {}; for (const [no, h] of Object.entries(H)) { O[no] = yeniO(h.cariAdi || `Cari ${no}`); O[no].C = (await p.ok("cari", api.post(p.w("accounts"), { name: O[no].ad, type: h.tur || "customer", similarOk: true, force: true, duplicateOk: true }))).id; } return { co, p, O, ...ek }; }
/** Kartın açık taksitleri "kalan@gg.aa" (sıfır kalanlar yazılmaz; kart küçülmesinden bağımsız). */
export async function kartOku(p, id) { const { items } = await p.ok("kart oku", p.api.get(p.w(`plans/${id}`))); return items.filter(i => kr(i.remaining)).map(i => `${tl(kr(i.remaining))}@${i.dueDate.slice(8)}.${i.dueDate.slice(5, 7)}`).join(" ") || "0"; }
export async function cariOku(p, o) { const t = (await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).totals; const k = []; for (const [ad, id] of Object.entries(o.kart)) if (!o.kapali?.has(ad)) k.push(await kartOku(p, id)); return { gec: tl(kr(t.overdueDebt)), bakiye: tl(kr(t.balance)), supheli: tl(kr(t.doubtfulQueue)), kart: k.join(" | ") }; }
export async function mutabakat(p) { const m = await p.ok("Mutabakat Testi", p.api.get(p.w("ledger/integrity"))); if (m.checks.length < 11) return `denetim listesi kısa (${m.checks.length})`; return m.ok ? "yeşil" : `KIRMIZI: ${m.checks.filter(c => c.ok === false).map(c => c.name).join(" · ")}`; }

// ---- sonuç satırları ----
const satirlar = [];
export function hucre(no, ad, beklenen, gorulen) { const b = typeof beklenen === "string" ? beklenen : JSON.stringify(beklenen), g = typeof gorulen === "string" ? gorulen : JSON.stringify(gorulen), hata = g.startsWith("HATA: "), tuttu = !hata && b === g; satirlar.push({ no, sonuc: tuttu ? "tuttu" : hata ? "hata" : "tutmadı" }); console.log(`${no} | ${ad} | beklenen ${b} | görülen ${g} | ${tuttu ? "TUTTU" : "TUTMADI"}`); }
export async function guvenli(no, ad, beklenen, f) { let g; try { g = await f(); } catch (e) { g = `HATA: ${String(e.message).slice(0, 420)}`; } hucre(no, ad, beklenen, g); }
export function bitis(BUGUN_TUTMAZ) {
  const n = k => satirlar.filter(x => x.sonuc === k).length; const son = `hücre ${satirlar.length} · tuttu ${n("tuttu")} · tutmadı ${n("tutmadı")} · hata ${n("hata")}`; let kod = satirlar.length && n("tuttu") === satirlar.length ? 0 : 1;
  if (process.argv.includes("--bugun")) { const g = satirlar.filter(x => x.sonuc !== "tuttu").map(x => x.no), fazla = g.filter(x => !BUGUN_TUTMAZ.includes(x)), eksik = BUGUN_TUTMAZ.filter(x => !g.includes(x)); kod = satirlar.length && !fazla.length && !eksik.length ? 0 : 1; console.log(kod ? `BUGÜN FARKI: listede yok ama tutmadı [${fazla.join(", ")}] · listede var ama tuttu / koşmadı [${eksik.join(", ")}]` : "bugünkü program: BUGUN_TUTMAZ listesiyle birebir"); }
  for (const d of acilan) rmSync(d, { recursive: true, force: true });
  console.log(son); process.exit(kod);
}
