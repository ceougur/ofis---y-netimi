// (2)(3): kimlik (adressiz / başka şirket / eski adres / Muhasebe) ve dondurma sürerken Bitir / Vazgeç / kapanış; kilit değişmeyen oturum.
import { ac, bitir, dataDirOf, devret, fark, hal, istemci, kapat, K, L, PAY, lockOf, liveOf, nedenler, yenileBaslat, yenileBekle, archiveFileOf, read, at, must, imp } from "./ort.mjs";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
const hook = { fn: null };
const uyu = ms => new Promise(r => setTimeout(r, ms));
const s = await ac("Oturum", { __testFreezeHook: hook, freezeBatchLines: 5 });
const w = istemci(s);
const a = (await w.post("cari", "/api/workspace/accounts", { name: "Cari", type: "customer" })).id;
for (let i = 1; i <= 28; i += 1) await w.post(`b${i}`, `/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: String(100 + i), date: `2026-12-${String(i).padStart(2, "0")}`, note: `n${i}`, similarOk: true });
await w.kilit(K);
await must("001 kilit", s.api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30" }));
await devret(s);
const live = liveOf(s, s.company), ar = archiveFileOf(dataDirOf(s, s.company), "2026"), kok = liveOf(s, "sirket-001");
const kilitler = () => ({ canli: lockOf(live), arsiv: lockOf(ar), "001": lockOf(kok) });
const yaz = (ad, r) => console.log(`[${ad}] ${r.status} ${r.data?.code || ""} ${String(r.data?.error || "").slice(0, 300)} ${r.status === 200 ? JSON.stringify(r.data).slice(0, 260) : ""}`);
console.log("önce", kilitler());
let job = await yenileBaslat(s.api, s.company); let c = istemci(s, job);
const oturumDosya = () => path.join(dataDirOf(s, s.company), "arsiv") && (() => { const bul = d => { for (const n of readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) { const x = bul(p); if (x) return x; } else if (n.name === "yenile-kaynak.sqlite") return p; } return ""; }; return bul(dataDirOf(s, s.company)); })();
const kosular = f => read(f, "SELECT no, kind, from_date AS f, through AS t, state FROM ledger_snapshot_runs ORDER BY no").map(r => `${r.no}:${r.kind}:${r.f}→${r.t}:${r.state}`).join(" ");
console.log("adressiz PUT (002, bakımda):"); yaz("adressiz 002", await s.api.put(at("/api/admin/period-lock", s.company), { lockedUntil: "2027-01-02" }));
yaz("001 PUT", await s.api.put("/api/admin/period-lock", { lockedUntil: "2026-10-31" })); 
yaz("arşiv (yenile yok) PUT", await s.api.put(`${at("/api/admin/period-lock", s.company)}&hofArchive=2026`, { lockedUntil: "2026-10-31" }));
yaz("oturumda kaldır (boş)", await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: "" }));
yaz("oturumda kilit K", await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: K }));
yaz("oturumda bozuk", await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: "31.12.2026" }));
yaz("oturumda POST alt yol", await s.api.post(c.u("/api/admin/period-lock/x"), {}));
console.log("sonra", kilitler());
// Muhasebe rolü
await s.api.post("/api/admin/users", { username: "muh", displayName: "Muh", password: "Muhasebe-2026!", role: "accounting" }).then(r => yaz("kullanıcı", r));
// Kilit hiç değişmeyen oturum davranışı: koşular
await s.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}).then(r => yaz("vazgeç", r));
yaz("eski adres GET kilit", await s.api.get(c.u("/api/workspace/ledger/lock"))); yaz("eski adres PUT kilit", await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: "2026-12-01" }));
console.log("vazgeçten sonra", kilitler());
job = await yenileBaslat(s.api, s.company); c = istemci(s, job); await c.get("aç", "/api/workspace/ledger/lock"); await uyu(500);
console.log("kilit değişmemiş oturumun koşuları", kosular(oturumDosya()));
// Dondurma uzun sürerken Bitir
hook.fn = async phase => { if (phase === "batch" || phase === "before-done") await uyu(3000); };
await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: "2026-12-15" }).then(r => yaz("kilit 15.12", r));
let t = Date.now(); await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: K }).then(r => yaz(`kilit K (dondurma uzun) ${Date.now() - t} ms`, r));
t = Date.now(); let r = await bitir(s.api, job); console.log(`dondurma sürerken BİTİR ${Date.now() - t} ms`, r.state, JSON.stringify(nedenler(r), null, 1));
console.log("koşular", existsSync(oturumDosya() || "x") ? kosular(oturumDosya()) : "-");
if (r.state === "oturum") {
  for (let i = 0; i < 3; i += 1) { const v = await c.get("kilit", "/api/workspace/ledger/lock"); console.log("yeniden açılan oturumda freeze", v.lockedUntil, JSON.stringify(v.freeze).slice(0, 300)); await uyu(2500); }
  hook.fn = null;
  r = await bitir(s.api, job); console.log("adım aynen (yalnız bekle + yeniden Bitir):", r.state, nedenler(r).map(n => n.kod + " | " + n.neYapmali.join(" / ") + " | " + n.nereye?.ekran));
  if (r.state === "oturum") { await c.kilit(K); r = await bitir(s.api, job); console.log("kilidi yeniden kaydedip Bitir:", r.state, nedenler(r).map(n => n.kod)); }
}
console.log(kilitler());
// Dondurma sürerken Vazgeç
job = await yenileBaslat(s.api, s.company); c = istemci(s, job);
hook.fn = async phase => { if (phase === "batch" || phase === "before-done") await uyu(2500); };
await c.kilit("2026-12-15"); await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: K });
t = Date.now(); const v = await s.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); console.log(`dondurma sürerken VAZGEÇ ${Date.now() - t} ms`, v.status, v.data?.state, "canlı aynı", v.data?.canli?.ayni, "kopya kaldı mı:", oturumDosya() || "hayır");
hook.fn = null; console.log(kilitler());
yaz("çalışma yılı yazımı", await s.api.post(w.u(`/api/workspace/accounts/${a}/entries`), { kind: "debt", amount: "5", date: "2027-01-04", note: "z" }));
await kapat();
