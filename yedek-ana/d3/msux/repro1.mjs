// MS/UX son aday bulguları — ana oturumun bağımsız yeniden üretimi (sunucu tarafı): ORTA-1 (şüpheli faturalar devirde Açık Faturalar'dan kayboluyor) ve
// ORTA-2 (kilitli devredilmiş yılda Devri Yenile oturumu 2026 kaydını reddediyor, iletinin önerdiği kilit değişikliği oturumda yapılamıyor).
// Kullanım: KOD=<program ağacı> HUKUK_LICENSE_URL=http://127.0.0.1:9 node repro1.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";

const KOD = process.env.KOD;
const al = p => import(pathToFileURL(path.join(KOD, p)).href);
const { boot, takas, at, K } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { yenileBaslat, oturum } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const { must } = await al("test/fixtures/devir-d4c1-ortak.mjs");

const NOW = { time: "2027-01-05T10:15:00+03:00", fixed: true };
const FATURA = (accountId, date, tutar, extra = {}) => ({ kind: "sale", accountId, issueDate: date, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: date }, force: true, ...extra });

async function acikFaturalar(api, company, account) {
  const r = await must("açık faturalar", api.get(at(`/api/workspace/report-center/acik-faturalar?account=${account}`, company)));
  const rows = r.rows || r.report?.rows || [];
  const sec = await must("seçenekler", api.get(at(`/api/workspace/invoices?pay=open&account=${account}&side=sale&limit=50`, company)));
  return {
    satirlar: rows.map(row => (Array.isArray(row) ? row.join(" | ") : JSON.stringify(row))),
    ozet: r.summary || r.report?.summary,
    kapatilacak: [...(sec.items || sec.invoices || []).map(i => `${i.number} ${i.remaining ?? i.open ?? ""}`), ...(sec.devirKalemleri || []).map(k => `${k.label} ${k.remaining}`)],
  };
}

const kapat = [];
try {
  const side = await boot({ now: NOW });
  kapat.push(side);
  const api = side.api;
  const yeni = async name => (await must("şirket", api.post("/api/companies", { name }))).company.id;

  // ---- ORTA-1
  const A = await yeni("Şüpheli Fatura Şirketi");
  const p = (l, u, b) => must(l, api.post(at(u, A), b));
  const delta = (await p("Delta", "/api/workspace/accounts", { name: "Delta Ticaret", type: "customer" })).id;
  const beta = (await p("Beta", "/api/workspace/accounts", { name: "Beta Yapı", type: "customer" })).id;
  await p("Delta f1", "/api/workspace/invoices", FATURA(delta, "2026-07-01", 3600));
  await p("Delta f2", "/api/workspace/invoices", FATURA(delta, "2026-08-01", 2400));
  await p("Beta f", "/api/workspace/invoices", FATURA(beta, "2026-12-10", 7400));
  const sup = await p("Delta şüpheli", `/api/workspace/accounts/${delta}/doubtful`, { amount: "6000", date: "2026-11-02", reason: "lawsuit", note: "Tahsil edilemiyor" });
  console.log("şüpheli kaydı:", JSON.stringify(sup.record || sup).slice(0, 300));
  const once = { delta: await acikFaturalar(api, A, delta), beta: await acikFaturalar(api, A, beta) };
  const tum = async c => (await must("rapor", api.get(at("/api/workspace/report-center/acik-faturalar", c)))).summary;
  const onceOzet = await tum(A);
  const d = await takas(api, { company: A });
  console.log("devir:", d.job.state, JSON.stringify(d.job.nedenler || []).slice(0, 300));
  const sonra = { delta: await acikFaturalar(api, A, delta), beta: await acikFaturalar(api, A, beta) };
  const sonraOzet = await tum(A);
  console.log("ORTA-1 DEVİRDEN ÖNCE Delta:", JSON.stringify(once.delta, null, 1));
  console.log("ORTA-1 DEVİRDEN SONRA Delta:", JSON.stringify(sonra.delta, null, 1));
  console.log("ORTA-1 Beta önce/sonra kapatılacak:", JSON.stringify(once.beta.kapatilacak), JSON.stringify(sonra.beta.kapatilacak));
  console.log("ORTA-1 özet önce:", JSON.stringify(onceOzet));
  console.log("ORTA-1 özet sonra:", JSON.stringify(sonraOzet));

  // ---- ORTA-2: kilit 31.12.2026 ile devir → oturumda 30.12.2026 kaydı
  for (const kilit of ["2026-12-31", "2026-11-30"]) {
    const B = await yeni(`Kilit ${kilit}`);
    const q = (l, u, b) => must(l, api.post(at(u, B), b));
    const zeta = (await q("Zeta", "/api/workspace/accounts", { name: "Zeta Kırtasiye", type: "customer" })).id;
    await q("Zeta borç", `/api/workspace/accounts/${zeta}/entries`, { kind: "debt", amount: "1100", date: "2026-12-10", note: "Aralık" });
    await must("kilit", api.put(at("/api/admin/period-lock", B), { lockedUntil: kilit }));
    const dd = await takas(api, { company: B });
    console.log(`\nORTA-2 kilit ${kilit}: devir ${dd.job.state}`, JSON.stringify(dd.job.nedenler || []).slice(0, 200));
    const job = await yenileBaslat(api, B);
    const r = await api.post(oturum(`/api/workspace/accounts/${zeta}/entries`, B, job), { kind: "debt", amount: "100", date: "2026-12-30", note: "Oturum" });
    console.log(`ORTA-2 kilit ${kilit}: 30.12.2026 kaydı →`, r.status, r.data?.code || "", (r.data?.error || "").slice(0, 400));
    const lock = await api.put(oturum("/api/admin/period-lock", B, job), { lockedUntil: "2026-12-29" });
    console.log(`ORTA-2 kilit ${kilit}: oturumda kilit 29.12 →`, lock.status, lock.data?.code || "", (lock.data?.error || "").slice(0, 300));
    const g = await api.get(oturum("/api/workspace/ledger/lock", B, job));
    console.log(`ORTA-2 oturumun kilit kartı:`, g.status, JSON.stringify(g.data).slice(0, 300));
    await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
  }
} finally {
  for (const s of kapat) await s.server.app.close().catch(() => {});
}
