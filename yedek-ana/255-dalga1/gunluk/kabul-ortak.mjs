// fatura kabul betiklerinin ortak satırları (2.5.5). Program kökü process.env.KOK; tutarlar TL; hesap bakiyesi işareti: borç +, alacak −.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
if (!process.env.KOK) throw new Error("KOK (program kökü) verilmedi");
export const KOK = path.resolve(process.env.KOK);
export const imp = rel => import(pathToFileURL(path.join(KOK, rel)).href);
const { boot, takas, restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const W = "/api/workspace", INV = `${W}/invoices`, ACC = `${W}/accounts`, TAX = `${W}/tax`;
const say = v => { const m = String(v ?? "").replace(/−/g, "-").match(/-?[\d.]+(,\d+)?/); return m ? Number(m[0].replace(/\./g, "").replace(",", ".")) : 0; };
export const j = v => (typeof v === "string" ? v : JSON.stringify(v));

/** Hücre defteri: her hücre bir satır; hata fırlatan hücre öbürlerini durdurmaz. */
// cikti: sürümden ÇIKAN davranışın hücreleri (S-255-30 = A: alış silinince ürün fiyatı geri dönmez) — beklenen, 2.5.4'ün gerçek koduyla ölçülen sayı (cikti-254.json, 24.12.2026 18:50).
export function defter(BUGUN_TUTMAZ, cikti = {}) {
  const sonuc = new Map();
  const ekle = (no, durum) => { if (sonuc.has(no)) throw new Error(`hücre no iki kez: ${no}`); sonuc.set(no, durum); };
  const api = {
    async hucre(no, ad, beklenen, is) {
      if (cikti[no] !== undefined) { beklenen = cikti[no]; ad = `2.5.4'teki gibi (S-255-30 = A) · eski beklenti: ${ad}`; }
      let gorulen;
      try { gorulen = await is(); } catch (e) {
        ekle(no, "hata"); console.log(`${no} | ${ad} | beklenen ${j(beklenen)} | HATA: ${String(e?.message || e).split("\n")[0].slice(0, 300)}`); return;
      }
      const tuttu = JSON.stringify(gorulen) === JSON.stringify(beklenen);
      ekle(no, tuttu ? "tuttu" : "tutmadı");
      console.log(`${no} | ${ad} | beklenen ${j(beklenen)} | görülen ${j(gorulen)?.slice(0, 600)} | ${tuttu ? "TUTTU" : "TUTMADI"}`);
    },
    async bolum(ad, fn) {
      let s = null;
      try { await fn(x => (s = x)); } catch (e) { ekle(`KURULUM-${ad}`, "hata"); console.log(`KURULUM-${ad} | bölüm yarıda kaldı | HATA: ${String(e?.stack || e).split("\n").slice(0, 3).join(" ").slice(0, 600)}`); }
      await s?.kapat?.().catch(() => {});
    },
    bitir() {
      const kac = d => [...sonuc.values()].filter(x => x === d).length;
      console.log(`hücre ${sonuc.size} · tuttu ${kac("tuttu")} · tutmadı ${kac("tutmadı")} · hata ${kac("hata")}`);
      if (!process.argv.includes("--bugun")) return sonuc.size && kac("tuttu") === sonuc.size ? 0 : 1;
      const kirmizi = [...sonuc].filter(([, d]) => d === "tutmadı").map(([no]) => no), hata = [...sonuc].filter(([, d]) => d === "hata").map(([no]) => no);
      const fazla = kirmizi.filter(no => !BUGUN_TUTMAZ.includes(no)), eksik = BUGUN_TUTMAZ.filter(no => !kirmizi.includes(no));
      const ayni = !fazla.length && !eksik.length && !hata.length;
      console.log(ayni ? `--bugun: listeyle birebir (${kirmizi.length} kırmızı)` : `--bugun FARKLI: beklenmeyen kırmızı [${fazla}] · beklenen ama yeşil [${eksik}] · hata [${hata}]`);
      return ayni ? 0 : 1;
    },
  };
  return api;
}

/** Sahte saatli bir program örneği ve onun kısa yolları (yalnız programın kendi API'si). */
export async function ac(gun) { return sar(await boot({ now: { time: `${gun}T10:00:00+03:00`, fixed: true } })); }
export const kalem = (tutar, ek = {}) => ({ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 20, ...ek });
export function sar(s, { url = u => u } = {}) {
  const ok = async (ad, istek) => { const r = await istek; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify([r.code, r.error, r.data]).slice(0, 400)}`); return r.data || {}; };
  const { api } = s;
  const x = {
    s, api, ok, url,
    store: s.store || s.app.store,
    kapat: () => s.server.close(),
    git: gun => s.server.clock.set(`${gun}T10:00:00+03:00`),
    cari: async (name, type = "customer") => (await ok(`cari ${name}`, api.post(url(ACC), { name, type, registeredOn: "2026-01-01", similarOk: true, force: true }))).id,
    urun: async (ad, fiyat) => { const u = await ok(`ürün ${ad}`, api.post(url(`${W}/stock`), { name: ad, unit: "Adet", kind: "product", code: ad, unitPrice: String(fiyat), vatRate: "20" })); return u.id || u.item?.id; },
    faturaHam: (kind, accountId, issueDate, lines, ek = {}) => api.post(url(INV), { kind, accountId, issueDate, lines, payment: { rest: "open" }, force: true, stockForce: true, cashForce: true, ...ek }),
    fatura: async (kind, accountId, issueDate, lines, ek = {}) => ok(`fatura ${kind} ${issueDate}`, x.faturaHam(kind, accountId, issueDate, lines, { ...(kind === "purchase" ? { number: `A-${issueDate}-${++sira}` } : {}), ...ek })),
    faturaOku: id => ok("fatura oku", api.get(url(`${INV}/${id}`))),
    iptal: id => api.post(url(`${INV}/${id}/cancel`), { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true }),
    sil: id => api.del(url(`${INV}/${id}`)),
    durum: id => x.store.get("SELECT status FROM invoices WHERE id = ?", id)?.status || "yok",
    kilit: gun => ok("Dönem Kilidi", api.put(url("/api/admin/period-lock"), { lockedUntil: gun, force: true })),
    mahsupHam: ay => api.post(url(`${TAX}/vat-offset`), { month: ay }),
    mahsup: async ay => (await ok(`mahsup ${ay}`, x.mahsupHam(ay))).offset,
    mahsupOku: async ay => (await ok("mahsup oku", api.get(url(`${TAX}/vat-offset?month=${ay}`)))),
    /** Etkin mahsup fişi: [H, İ, ödenecek, devreden, güncel değil mi]. */
    fis: async ay => { const f = (await x.mahsupOku(ay)).offsets.find(o => o.month === ay && o.status === "active"); return f ? [f.outMinor / 100, f.inMinor / 100, f.payableMinor / 100, f.carryOutMinor / 100, Boolean(f.stale)] : null; },
    mahsupGeri: id => ok("mahsup geri al", api.post(url(`${TAX}/vat-offset/${id}/reverse`), {})),
    /** Hesap Planı Mizanı, dönem sonu bakiyeleri: { 120: 6000, 600: -5000, … } — istenen hesaplar, yoksa 0. */
    mizan: async (to, hesaplar) => { const d = await ok("mizan", api.get(url(`${W}/ledger${to ? `?to=${to}` : ""}`))); return Object.fromEntries(hesaplar.map(h => [h, Math.round((d.trial.accounts.find(a => String(a.code) === String(h))?.balance || 0) * 100) / 100])); },
    denk: async () => { const d = await ok("mizan", api.get(url(`${W}/ledger`))), t = await ok("Mutabakat Testi", api.get(url(`${W}/ledger/integrity`))); return [d.reconciliation.ok, t.ok]; },
    rapor: (id, from, to, ek = "") => ok(`rapor ${id}`, api.get(url(`${W}/report-center/${id}?from=${from}&to=${to}${ek}`))),
    /** Yevmiye satırları: ["gg.aa.yyyy", İşlem, Hesap, borç, alacak]. */
    yevmiye: async (from, to) => (await x.rapor("yevmiye", from, to)).rows.map(r => [r[0], r[1], String(r[3]), say(r[4]), say(r[5])]),
    /** Yalnız iptalin (adında "İptal" geçen) maddeleri: [gün, hesap, borç, alacak], hesaba göre sıralı. */
    ters: async (from, to) => (await x.yevmiye(from, to)).filter(r => r[1].includes("İptal")).map(r => [r[0], r[2].slice(0, 3), r[3], r[4]]).sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1)),
    bakiye: async C => { const c = await ok("cari oku", api.get(url(`${ACC}/${C}`))); return Math.round((Number(c.totals.balance) || 0) * 100) / 100; },
    /** Ekstre / kart hareketleri: [gün, borç, alacak]. */
    ekstre: async C => (await ok("cari oku", api.get(url(`${ACC}/${C}`)))).ledger.map(l => [l.date, Number(l.debit) || 0, Number(l.credit) || 0]),
    kayit: (C, kind, amount, date, ek = {}) => ok(`${kind} ${date}`, api.post(url(`${ACC}/${C}/entries`), { kind, amount: String(amount), date, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek })),
    gelir: async (from, to) => ok("Gelir Tablosu", api.get(url(`${W}/financial-statements/income-statement?from=${from}&to=${to}`))),
    supheli: async (C, amount, date) => { await ok("şüpheli", api.post(url(`${ACC}/${C}/doubtful`), { amount: String(amount), date, reason: "lawsuit" })); return x.store.get("SELECT id FROM doubtful_receivables WHERE account_id = ? ORDER BY rowid DESC", C).id; },
    karsilik: (C, did, amount, date) => ok("karşılık", api.post(url(`${ACC}/${C}/doubtful/${did}/provision`), { amount: String(amount), date })),
    degersizHam: (C, did, amount, date, kutu) => api.post(url(`${ACC}/${C}/doubtful/${did}/write-off`), { amount: String(amount), date, ...(kutu === undefined ? {} : { vatShare: kutu }) }),
    degersiz: (C, did, amount, date, kutu) => ok("değersiz", x.degersizHam(C, did, amount, date, kutu)),
    /** Verilen günde hesapların borç − alacak hareketi ("Değersiz" maddesi gibi tek günlük işlem). */
    gunluk: async (gun, hesaplar) => { const rows = await x.yevmiye(gun, gun); return Object.fromEntries(hesaplar.map(h => [h, Math.round(rows.filter(r => r[2] === h || r[2].startsWith(`${h}.`) || r[2].startsWith(`${h} `)).reduce((t, r) => t + r[3] - r[4], 0) * 100) / 100])); },
    ozet: async (from, to) => { const r = await x.rapor("kdv-ozeti", from, to); const o = ad => say((r.summary.find(([k]) => k === ad) || [])[1]); return { satir: r.rows.map(row => [row[1], say(row[5]), say(row[6])]), odenecek: o("Ödenecek KDV"), devreden: o("Sonraki Döneme Devreden KDV"), ham: r }; },
    devret: async gun => { const d = await takas(api, {}); if (d.job.state !== "done") throw new Error(`devir: ${d.job.state} ${JSON.stringify(d.job.nedenler).slice(0, 400)}`); const n = await restart(s, { now: { time: `${gun}T10:00:00+03:00`, fixed: true } }); return sar(n); },
    tl: say,
  };
  return x;
}
let sira = 0;
/** Yanıtın kodu + cümlede aranan sözler (küçük harfe çevrilmeden): [409, true, …]. */
export const ret = (r, ...sozler) => [r.status, ...sozler.map(s => (s instanceof RegExp ? s : new RegExp(s)).test(String(r.error || "")))];
