// Ana oturumun Y1 üretimi (dk-son-1'in betiğinden bağımsız yazıldı). Veri yayındaki 2.5.4'ün gerçek koduyla yazılır, sonra verilen ağaçla açılır.
// Kullanım: node y1-uret.mjs <ağaç>   · depoya girmez
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { tmpdir } from "node:os";
const kok = path.resolve(process.argv[2]);
const { bootVersion } = await import(pathToFileURL(path.join(kok, "test/guvenilirlik/surumler.mjs")).href);
const W = "/api/workspace"; const dir = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "y1-"));
let bugun = "2026-10-01"; const opt = { dataDir: path.join(dir, "v"), backupDir: path.join(dir, "y"), now: () => new Date(`${bugun}T09:00:00Z`), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
const eski = await bootVersion("v2.5.4", opt); const api = await eski.login();
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) console.log("   RED", ad, r.status, r.data?.error); return { ...r, ok: r.status === 200 }; };
const cariler = {};
const yeni = async ad => (cariler[ad] = { id: (await ok("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).data.id, f: [] });
const fatura = async (c, tutar, gun) => { bugun = gun; c.f.push((await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c.id, issueDate: gun, lines: [{ name: "Halı", qty: tutar / 100, unitPrice: 100, vatRate: 0 }], payment: { rest: "open" } }))).data.id); };
const kayit = (c, kind, tutar, gun, ek = {}) => ok(`${kind} ${gun}`, api.post(`${W}/accounts/${c.id}/entries`, { kind, amount: String(tutar), date: gun, note: "n", similarOk: true, ...(kind === "in" ? { method: "cash" } : {}), ...ek }));
const supheli = async (c, tutar, gun) => (c.r = (await ok("şüpheli", api.post(`${W}/accounts/${c.id}/doubtful`, { amount: String(tutar), date: gun, reason: "other" }))).data?.record?.id);
// 1 Ekim 600, 2 Ekim 500 fatura; 6 Ekim ikisi de şüpheli (1.100); 20 Ekim yeni satış 400 (normal borç).
const kur = async ad => { const c = await yeni(ad); await fatura(c, 600, "2026-10-01"); await fatura(c, 500, "2026-10-02"); bugun = "2026-10-06"; await supheli(c, 1100, "2026-10-06"); bugun = "2026-10-20"; await kayit(c, "debt", 400, "2026-10-20"); return c; };
const a = await kur("Geriye tarihli"); await kayit(a, "in", 800, "2026-10-10", { invoiceId: a.f[0] });   // 20 Ekim'de, makbuz tarihi 10 Ekim
const b = await kur("Aynı gün"); await kayit(b, "in", 800, "2026-10-20", { invoiceId: b.f[0] });
const d = await kur("Geriye tarihli + Değersiz"); await kayit(d, "in", 800, "2026-10-10", { invoiceId: d.f[0] }); await ok("değersiz", api.post(`${W}/accounts/${d.id}/doubtful/${d.r}/write-off`, { amount: "500", date: "2026-10-20" }));
// Geriye tarihli Şüpheliye Al (2. yol): 1 Ekim fatura 300, 13 Ekim ona bağlı 500 (başka borcu 400 varken), 21 Ekim'de 10 Ekim tarihli şüpheli.
const e = await yeni("Sonradan şüpheli"); await fatura(e, 300, "2026-10-01"); await kayit(e, "debt", 400, "2026-10-02"); await fatura(e, 600, "2026-10-12"); bugun = "2026-10-13"; await kayit(e, "in", 500, "2026-10-13", { invoiceId: e.f[0] }); bugun = "2026-10-21"; await supheli(e, 500, "2026-10-10");
const oku = async x => { const o = {}; for (const [ad, c] of Object.entries(cariler)) { const t = (await x.get(`${W}/accounts/${c.id}`)).data.totals.balance; const r = (await x.get(`${W}/accounts/${c.id}/doubtful`)).data; o[ad] = { bakiye: t, supheli: (r.records || []).map(s => (s.remainingMinor ?? 0) / 100).join("+") }; }
  const m = await x.post("/api/admin/integrity/run", {}).catch(() => null); let mt = m?.status === 200 ? m.data : (await x.get("/api/admin/integrity")).data; o.mutabakat = mt?.ok ?? mt?.clean ?? Object.keys(mt || {}).slice(0, 6).join(","); const kir = (mt?.checks || mt?.issues || []).filter(k => k.ok === false).map(k => `${k.code}: ${(k.sample || [])[0] || ""}`.slice(0, 220)); if (kir.length) o.kirmizi = kir; return o; };
bugun = "2026-10-25"; console.log("2.5.4 :", JSON.stringify(await oku(api), null, 1)); await eski.close();
const g = await bootVersion("guncel", opt); const ga = await g.login(); console.log("ağaç  :", JSON.stringify(await oku(ga), null, 1)); await g.close(); rmSync(dir, { recursive: true, force: true });
