// Ana oturum, 22.12.2026 — P1'in kullanıcıya etkisi: iki kart + kilit varken iki iade; üç hâlde (kilitli, kilit kalkmış, yeniden kilitli) kart, Mutabakat, devir ön izlemesi; çıkış yolu (kartı sil, yeni Mevcut Borç kartı). node iki-kart-sonuc.mjs <kök>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const W = "/api/workspace", OPEN = { cash: [], cheques: [], endorse: [], rest: "open" };
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "ks-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login();
const uyku = ms => new Promise(x => setTimeout(x, ms));
const ham = async pr => { const r = await pr; await uyku(8); return r; };
const ok = async (n, pr) => { const r = await ham(pr); if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
const fatura = async (C, g) => { const f = await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: g, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: OPEN, force: true, cashForce: true })); return ok("f", api.get(`${W}/invoices/${f.id}`)); };
const kart = async (C, g, v, total = "900") => { const k = await ok("kart", api.post(`${W}/plans`, { name: "K", registeredOn: g, total, accountId: C, mode: "auto", count: "3", firstDue: v, coversBalance: true })); return k.id ?? k.plan?.id; };
const iade = (C, f) => ok("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2027-01-25", lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }));
const kilit = d => ham(api.put("/api/admin/period-lock", { lockedUntil: d, force: true }));
const devir = async () => {
  const b = await ham(api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" })); if (b.status > 299) return `başlamadı ${b.status} ${JSON.stringify(b.data).slice(0, 200)}`;
  for (let i = 0; i < 400; i += 1) { const j = (await ham(api.get(`/api/admin/devir/preview/${b.data.id}`))).data; if (j.state !== "running") { const od = j.result?.onDenetim || {}; const kis = l => (l || []).map(x => String(x.baslik ?? x.title ?? x.kod ?? x.code ?? JSON.stringify(x)).slice(0, 90)).join(" | "); return `${j.state}${j.error ? ` ${JSON.stringify(j.error).slice(0, 200)}` : ""} · durduran ${od.durdurur?.length ?? "?"} [${kis(od.durdurur)}] · uyaran ${od.uyarir?.length ?? "?"} [${kis(od.uyarir)}]`; } await uyku(50); }
  return "süre doldu";
};
const yaz = async (ad, o, { d = true } = {}) => {
  const k = []; for (const [i, id] of o.K.entries()) { const p = await ok("p", api.get(`${W}/plans/${id}`)); const t = p.totals; k.push(`K${i + 1} Toplam ${t.total} Kalan ${t.queueRemaining ?? t.remaining} sınır ${t.collectLeft ?? t.ownRemaining} durum ${p.status ?? p.plan?.status} taksit [${(p.items || p.installments || []).map(x => `${x.amount}/${x.remaining ?? x.left ?? ""}`).join(" ")}]`); }
  const c = (await ok("c", api.get(`${W}/accounts/${o.C}`))).totals; const m = await ham(api.get(`${W}/ledger/integrity`)); const md = m.data?.data ?? m.data;
  console.log(`${ad}\n   ${k.join("\n   ")}\n   bakiye ${c.balance} · gecikmiş ${c.overdueDebt}\n   Mutabakat ${m.status}: ${JSON.stringify(md?.summary ?? md?.counts ?? { ok: md?.ok, hata: md?.errors?.length ?? md?.issues?.length }).slice(0, 260)}${d ? `\n   devir ön izleme: ${await devir()}` : ""}`);
};
try {
  const kur = async ad => { const o = { C: (await ok("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id, K: [] }; o.f1 = await fatura(o.C, "2026-12-03"); o.K.push(await kart(o.C, "2026-12-03", "2027-02-01")); return o; };
  const Y = await kur("Kilitli"), N = await kur("Kilitsiz"); for (const o of [Y, N]) { o.f2 = await fatura(o.C, "2026-12-03"); o.K.push(await kart(o.C, "2026-12-04", "2027-05-01")); }
  await iade(N.C, N.f1); await iade(N.C, N.f2);
  await kilit("2026-12-31"); await iade(Y.C, Y.f1); await iade(Y.C, Y.f2);
  await yaz("KİLİTLİ (iki iadeden sonra)", Y); await kilit(""); await yaz("KİLİT KALKTI", Y); await yaz("HİÇ KİLİTSİZ (doğru sayı)", N, { d: false });
  const t = await ham(api.post(`${W}/plans/${Y.K[0]}/entries`, { kind: "in", amount: "200", method: "cash", date: "2027-02-10", cashForce: true, similarOk: true })); console.log(`K1'den 200 tahsilat: ${t.status} ${JSON.stringify(t.data?.error ?? t.data?.code ?? "").slice(0, 260)}`);
  await kilit("2026-12-31"); await yaz("YENİDEN KİLİTLİ", Y);
  await kilit(""); const s = await ham(api.delete ? api.delete(`${W}/plans/${Y.K[0]}`) : api.del(`${W}/plans/${Y.K[0]}`)); console.log(`K1 sil: ${s.status} ${JSON.stringify(s.data?.error ?? "").slice(0, 200)}`);
  if (s.status < 300) { const y = await ham(api.post(`${W}/plans`, { name: "Yeni", registeredOn: "2027-02-15", total: "600", accountId: Y.C, mode: "auto", count: "3", firstDue: "2027-03-01", coversBalance: true })); console.log(`yeni Mevcut Borç kartı 600: ${y.status} ${JSON.stringify(y.data?.error ?? "").slice(0, 240)}`); const id = y.data?.id ?? y.data?.data?.id ?? y.data?.plan?.id; if (id) { Y.K = [id, Y.K[1]]; await yaz("ÇIKIŞ YOLU SONRASI", Y); } }
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
