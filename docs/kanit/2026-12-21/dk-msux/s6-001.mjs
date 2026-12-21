// (b): 001 şirketinde kilitli yenileme (program yeniden başlar) → arka arkaya ikinci yenileme; oturum sürerken program kapanıp açılır; önceki yılın devir tabanı.
import { ac, bitir, dataDirOf, devret, istemci, kapat, K, NOW, lockOf, liveOf, nedenler, yenileBaslat, archiveFileOf, read, restart, takas, must } from "./ort.mjs";
let s = await ac("", { root001: true }); s.company = "sirket-001"; let w = istemci(s);
const a = (await w.post("cari", "/api/workspace/accounts", { name: "Kök Cari", type: "customer" })).id;
await w.post("b", `/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: "700", date: "2026-12-10", note: "x" });
await w.kilit(K);
const yeniden = async x => { const y = await restart(x); y.company = "sirket-001"; return y; };
const acilis = () => read(liveOf(s, s.company), "SELECT ROUND(SUM(amount),2) AS n FROM account_entries WHERE account_id = ? AND devir_run <> ''", a)[0].n;
const durum = ad => console.log(`[${ad}] açılış ${acilis()} canlı kilit ${lockOf(liveOf(s, s.company))} arşiv kilidi ${lockOf(archiveFileOf(dataDirOf(s, s.company), "2026"))}`);
let d = await takas(s.api, { company: s.company }); console.log("devir", d.job.state, d.job.asama);
s = await yeniden(s); durum("devir + yeniden başlatma");
const yenile = async (tutar, kilitler) => {
  const job = await yenileBaslat(s.api, s.company); const c = istemci(s, job); console.log("iş kilidi", job.kilit);
  const red = await s.api.post(c.u(`/api/workspace/accounts/${a}/entries`), { kind: "debt", amount: tutar, date: "2026-12-30", note: `g${tutar}`, similarOk: true }); console.log("  kilitli ret", red.status, red.data.code, red.data.ileti?.nereye?.hedef);
  await c.kilit(kilitler[0]); await c.post("ek", `/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: tutar, date: "2026-12-30", note: `g${tutar}`, similarOk: true }); for (const k of kilitler.slice(1)) await c.kilit(k);
  const r = await bitir(s.api, job); console.log("  bitir", r.state, r.asama, JSON.stringify(nedenler(r)).slice(0, 600)); s = await yeniden(s); durum(`yenilendi +${tutar}`);
};
await yenile("50", ["2026-12-29", K]);
await yenile("25", ["2025-12-31", "2026-11-30", K]);
await yenile("10", ["2026-12-29"]); // geri konmadı
// oturum sürerken program kapanır
{ const job = await yenileBaslat(s.api, s.company); const c = istemci(s, job); await c.kilit("2026-12-01"); await c.post("ek", `/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: "999", date: "2026-12-30", note: "kayıp", similarOk: true }); s = await yeniden(s); durum("oturumda program kapandı"); const g = await s.api.get(c.u("/api/workspace/ledger/lock")); console.log("  eski adres", g.status, g.data.code, g.data.error); w = istemci(s); const y = await s.api.post(w.u(`/api/workspace/accounts/${a}/entries`), { kind: "debt", amount: "1", date: "2027-01-04", note: "yeni" }); console.log("  çalışma yılına yazım", y.status); }
await yenile("5", ["2026-12-29", K]);
await kapat();
