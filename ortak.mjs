// Kabul betiklerinin ortak yardımcıları. Uydurma veri; KOK = program kökü (zorunlu). Her istekte yanıt kodu okunur (ders 3).
import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const KOK = process.env.KOK; if (!KOK) { console.log("KOK verilmedi"); process.exit(1); }
export const al = y => import(pathToFileURL(path.join(KOK, y)).href);
export const { startTestServer, loginAdmin, ADMIN_PASSWORD } = await al("test/helpers.mjs");
const { apiOf } = await al("test/banka-210-ortak.mjs"); const { takas, waitJob } = await al("test/fixtures/devir-d4b2-ortak.mjs"); const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs");
export const chromium = () => createRequire(path.join(KOK, "package.json"))("playwright").chromium;
const W = u => (u.startsWith("/") ? u : `/api/workspace/${u}`), bos = { cash: [], cheques: [], endorse: [] };
export const say = v => Math.round((Number(v) || 0) * 100) / 100;
const BUGUN = process.argv.includes("--bugun");
/** Hücre defteri: hucre(no, ad, async () => [beklenen, görülen]); bitir(BUGUN_TUTMAZ). */
export function defter() {
  const s = [];
  return {
    async hucre(no, ad, f) {
      try { const [b, g] = await f(); const B = typeof b === "string" ? b : JSON.stringify(b), G = typeof g === "string" ? g : JSON.stringify(g), t = B === G; s.push([no, t ? "T" : "B"]); console.log(`${no} | ${ad} | beklenen ${B} | görülen ${G} | ${t ? "TUTTU" : "TUTMADI"}`); }
      catch (e) { s.push([no, "H"]); console.log(`${no} | ${ad} | HATA: ${String(e?.message || e).replace(/\s+/g, " ").slice(0, 420)}`); }
    },
    bitir(tutmaz) {
      const n = k => s.filter(x => x[1] === k).length; let kod = n("T") === s.length && s.length ? 0 : 1;
      if (BUGUN) { const g = s.filter(x => x[1] !== "T").map(x => x[0]), f = [...g.filter(x => !tutmaz.includes(x)).map(x => `${x} bugün tutmuyor ama listede yok`), ...tutmaz.filter(x => !g.includes(x)).map(x => `${x} listede ama bugün tutuyor`)]; for (const x of f) console.log(`BUGÜN FARKI: ${x}`); if (n("H")) console.log(`BUGÜN FARKI: ${n("H")} hücre HATA verdi`); kod = f.length || n("H") ? 1 : 0; }
      console.log(`hücre ${s.length} · tuttu ${n("T")} · tutmadı ${n("B")} · hata ${n("H")}`); return kod;
    },
  };
}
async function devirK(api, company, cutoff) {
  const p = await previewOf(api, { company, cutoff }); if (p.state !== "done") throw new Error(`ön izleme ${JSON.stringify(p.error).slice(0, 300)}`);
  const u = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: p.id }); if (u.status !== 200) throw new Error(`devir: ${u.status} ${JSON.stringify(p.result?.onDenetim?.durdurur || u.data).slice(0, 500)}`);
  return { job: await waitJob(api, u.data.id) };
}
/** Programı AKAN sahte saatle açar; d.gun(g) günü değiştirir. */
export async function ac(gun0 = "2026-01-02", { yardimci = { startTestServer, loginAdmin }, dizin = {}, sirket = "" } = {}) {
  let gun = gun0, t0 = Date.now();
  const s = await yardimci.startTestServer({ now: () => new Date(Date.parse(`${gun}T10:00:00+03:00`) + (Date.now() - t0)), ...dizin });
  const client = await yardimci.loginAdmin(s), api = apiOf(client); let co = sirket;
  const at = u => (co ? `${u}${u.includes("?") ? "&" : "?"}hofCompany=${co}` : u);
  const ham = async (m, u, b) => { const r = await api[m](at(W(u)), b); await new Promise(x => setTimeout(x, 3)); return r; };
  const ok = async (ad, m, u, b) => { const r = await ham(m, u, b); if (r.status > 299) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 260)} ${r.error || ""}`); return r.data?.data ?? r.data; };
  const d = {
    s, api, client, ham, ok, gun: g => { gun = g; t0 = Date.now(); }, kapat: () => s.close(), sirket: async ad => (co = (await ok("şirket", "post", "/api/companies", { name: ad })).company.id), co: () => co, ana: () => (co = ""),
    cari: async (name, ek = {}) => (await ok("cari", "post", "accounts", { name, type: "customer", ...ek })).id,
    fatura: async (C, g, adet, fiyat = 300, { kind = "sale", vade, rest = "open", ...ek } = {}) => { const f = await ok("fatura", "post", "invoices", { kind, accountId: C, issueDate: g, ...(kind === "purchase" ? { number: `AL-${C.slice(-5)}-${g}` } : {}), lines: [{ name: "Hizmet", qty: adet, unitPrice: fiyat, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest, ...(vade ? { dueDate: vade } : {}), ...(ek.installments ? { installments: ek.installments } : {}) }, force: true, cashForce: true }); const o = await ok("fatura oku", "get", `invoices/${f.id}`); return { id: f.id, no: o.number, line: o.lines[0].id, C, fiyat, kart: o.planId || o.plan?.id || "" }; },
    iade: async (f, g, adet) => ok("iade", "post", "invoices", { kind: "sale_return", accountId: f.C, originalId: f.arsiv || f.id, issueDate: g, lines: [{ originLineId: f.line, name: "Hizmet", qty: adet, unitPrice: f.fiyat, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }),
    kayit: (C, kind, amount, date, ek = {}) => ok(`cari ${kind}`, "post", `accounts/${C}/entries`, { kind, amount: String(amount), date, note: `${kind} ${amount}`, similarOk: true, cashForce: true, method: "cash", ...ek }),
    kart: async (C, g, total, count, firstDue, ek = {}) => { const k = await ok("kart", "post", "plans", { name: "Kart", registeredOn: g, total: String(total), accountId: C, mode: "auto", count: String(count), firstDue, coversBalance: true, ...ek }); return k.id ?? k.plan?.id; },
    karttan: (K, amount, date, ek = {}) => ham("post", `plans/${K}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true, similarOk: true, ...ek }),
    kilit: lockedUntil => ok("kilit", "put", "/api/admin/period-lock", { lockedUntil, force: true }),
    supheli: (C, amount, date) => ok("şüpheli", "post", `accounts/${C}/doubtful`, { amount: String(amount), date, reason: "other" }),
    devir: async (ek = {}) => { const r = ek.cutoff ? await devirK(api, co, ek.cutoff) : await takas(api, { company: co, ...ek }); if (r.job.state !== "done") throw new Error(`devir ${r.job.state} ${JSON.stringify(r.job.nedenler || r.job.error).slice(0, 400)}`); return r; },
    // Orta tabloya uydurma kayıtlar (Excel yüklemesi); dosya numarası kaydın anahtarı olur.
    tablo: async satir => { const st = await ok("tablo", "post", "dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: [{ name: "Kayıtlar", matrix: [["Dosya No", "Ad Soyad", "Telefon"], ...satir] }] }); return ok("tablo kaydet", "post", "dataset/commit", { stageId: st.stageId, mode: "replace", confirm: true }); },
    kartOku: K => ok("kart oku", "get", `plans/${K}`), cariOku: async C => ok("cari oku", "get", `accounts/${C}`),
    acikFaturalar: async (C = "") => { const r = await ok("Açık Faturalar", "get", `report-center/acik-faturalar${C ? `?account=${C}` : ""}`); return { satir: (r.rows || []).map(x => ({ vade: x[0], no: x[1], taraf: x[2], gun: x[4], tutar: say(String(x[5]).replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "")), kalan: say(String(x[6]).replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "")) })), ozet: r.summary, ham: r }; },
    secici: async (C, side = "sale") => { const L = await ok("Kapatılacak Fatura", "get", `invoices?tab=all&status=issued&pay=open&side=${side}&account=${C}&limit=200`); return [...(L.invoices || []).map(i => ({ id: i.id, no: i.number, kalan: say(i.remaining ?? i.open) })), ...(L.devirKalemleri || []).map(i => ({ id: i.id, no: i.number, kalan: say(i.remaining), devir: true }))]; },
    hesap: async (gl, to = "") => { const r = await ok("defter", "get", `ledger${to ? `?to=${to}` : ""}`); return say(((r.trial?.accounts || []).find(t => String(t.code) === gl) || {}).balance); },
    mutabakat: async () => { const m = await ok("mutabakat", "get", "ledger/integrity"); return m.ok === true && m.checks.length > 10 ? "temiz" : `kırmızı ${JSON.stringify(m.checks.filter(c => c.ok === false).map(c => c.code)).slice(0, 200)}`; },
  };
  return d;
}
