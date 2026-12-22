// Dar kontrol sürücüsü. KOD=<ağaç>. Veri eski sürümün gerçek koduyla; sonra KOD ile açılır.
import { mkdtempSync, cpSync, rmSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
export const D = "/root/destek-ortam/dk-d1b2";
export const YENI = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a384c8cde2f6d0c2e";
export const KOD = process.env.KOD || YENI;
const im = f => import(pathToFileURL(path.join(KOD, f)).href);
export const { boot } = await im("test/banka-210-ortak.mjs");
export const { bitir, read, yenileBaslat, oturum } = await im("test/fixtures/d4c2-yenile-ortak.mjs");
export const { takas } = await im("test/fixtures/devir-d4b2-ortak.mjs");
export const { liveOf, geriAl } = await im("test/fixtures/devir-d4c1-ortak.mjs");
export const { acik, hucreKurus, islemler, saat, taksit, kurus } = await im("test/fixtures/para-254-ortak.mjs");
export const { bootVersion } = await im("test/guvenilirlik/surumler.mjs");
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { f, i: (a2, b) => a2 + Math.floor(f() * (b - a2 + 1)), p: x => f() < x, sec: l => l[Math.floor(f() * l.length)] }; }
export const yeniDizin = ad => { mkdirSync(path.join(D, "veri"), { recursive: true }); return mkdtempSync(path.join(D, "veri", `${ad}-`)); };
export const dizinOf = kok => ({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") });
export const kopya = (kok, ad) => { const y = yeniDizin(ad); cpSync(kok, y, { recursive: true }); return y; };
export const sil = kok => { if (kok.startsWith(path.join(D, "veri") + "/")) rmSync(kok, { recursive: true, force: true }); };

// ---- rastgele cari tarifi ----
export function tarif(seed, n) {
  const r = rng(seed); const out = [];
  for (let k = 0; k < n; k++) {
    const alis = r.p(0.25);
    const q1 = r.i(2, 4), pay = alis ? "acik" : r.sec(["acik", "taksit", "taksit", "pesin"]);
    const s = { no: `C${k}`, alis, q1, pay, q2: r.i(1, 4), D: r.p(0.35) ? r.sec([400, 1000]) : 0, ode: r.p(0.8) ? r.i(1, q1 + 1) * r.sec([200, 300]) : 0, odeGun: r.sec(["2026-12-10", "2026-12-15", "2026-12-28"]),
      aralik: r.p(0.2) ? 1 : 0, ocak: r.p(0.8) ? r.i(1, q1 - 1) : 0, jan4: r.p(0.3) ? { hedef: r.sec(["f1", "f2"]), t: r.i(1, 4) * 100 } : null, kilit: false,
      post: [] };
    const m = r.i(0, 2);
    for (let j = 0; j < m; j++) s.post.push({ t: r.sec(["tah", "tah", "cek", "mahsup", "iade", "serbest", ...(s.D ? ["mahsupD"] : [])]), hedef: r.sec(["f2", "f2", "f1"]), tut: r.sec([100, 300, 500, 900, 1200]), ...(process.env.ZORLA ? { zorla: true } : {}) });
    out.push(s);
  }
  return out;
}
const kindOf = s => (s.alis ? { kind: "purchase" } : {});
const odeKind = s => (s.alis ? "out" : "in");
export async function once(p, saatci, T, O, kilitGun = "") {
  const her = async (g, f) => { saatci.gun(g); for (const s of T) await f(s, (O[s.no] ??= {})); };
  await her("2026-12-01", async (s, o) => {
    o.C = await p.cari(`Cari ${s.no}`, s.alis ? "supplier" : "customer");
    o.f1 = await p.fatura(o.C, "2026-12-01", s.q1, s.pay === "acik" ? acik : s.pay === "taksit" ? taksit(s.q1) : taksit(Math.max(1, s.q1 - 1), [{ amount: 300, method: "cash" }]), kindOf(s));
  });
  await her("2026-12-10", async (s, o) => { if (s.ode && s.odeGun === "2026-12-10") await p.kayit(o.C, odeKind(s), s.ode, s.odeGun); });
  await her("2026-12-11", async (s, o) => {
    if (!s.f2yok) o.f2 = await p.fatura(o.C, "2026-12-11", s.q2, acik, { fiyat: 250, vade: "2027-01-20", ...kindOf(s) });
    if (s.D) { const d = await p.kayit(o.C, s.alis ? "credit" : "debt", s.D, "2026-12-11"); o.D = d.entry?.id || d.entryId || d.id; }
  });
  await her("2026-12-15", async (s, o) => { if (s.ode && s.odeGun === "2026-12-15") await p.kayit(o.C, odeKind(s), s.ode, s.odeGun); });
  await her("2026-12-18", async (s, o) => { if (s.aralik) await p.iade(o.C, o.f1, "2026-12-18", 1); });
  await her("2026-12-28", async (s, o) => { if (s.ode && s.odeGun === "2026-12-28") await p.kayit(o.C, odeKind(s), s.ode, s.odeGun); });
  await her("2026-12-26", async (s, o) => { if (s.karttan) await p.api.post(p.w(`plans/${(await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).plans[0].id}/entries`), { kind: "in", amount: String(s.karttan), method: "cash", date: "2026-12-26", similarOk: true, cashForce: true }); });
  if (kilitGun) { saatci.gun("2027-01-02"); await p.kilit(kilitGun); }
  await her("2027-01-03", async (s, o) => { if (s.ocak && !(s.aralik && s.ocak >= s.q1)) await p.iade(o.C, o.f1, "2027-01-03", Math.min(s.ocak, s.q1 - s.aralik)); });
  await her("2027-01-04", async (s, o) => { if (s.jan4 && o[s.jan4.hedef]) { const r = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: odeKind(s), amount: String(s.jan4.t), date: "2027-01-04", note: "Ocak bağlı", method: "cash", similarOk: true, cashForce: true, invoiceId: o[s.jan4.hedef].id }); o.jan4 = r.status; } });
}
/** Devirden sonraki kayıtlar. mode "devirli": bağ devir kalemine; "devirsiz": canlı belgeye. done: uygulanan listesi (verilirse yalnız onlar, aynı tutarla). */
export async function sonra(p, side, company, T, O, { devirli, done = null }) {
  const oku = (sql, ...a) => read(liveOf(side, company), sql, ...a);
  const yapilan = {}; const red = [];
  for (const s of T) {
    const o = O[s.no]; yapilan[s.no] = [];
    const kalemOf = id => (devirli ? (oku("SELECT id FROM account_entries WHERE id = ?", `devir-2026-kalem-inv:${id}`)[0]?.id || null) : id);
    let i = -1;
    for (const op of done ? done[s.no] : s.post) {
      i++;
      const f = o[op.hedef]; let tut = op.tut; let res; const taksitli = op.hedef === "f1" && s.pay !== "acik";
      if (!done && !op.zorla && ["tah", "cek", "mahsup"].includes(op.t)) {
        if (taksitli) continue;
        const sec = (await p.secici(o.C, s.alis ? "purchase" : "sale")).find(x => x.id === kalemOf(f.id));
        if (!sec || !(sec.kalan > 0)) continue;
        tut = Math.min(tut, sec.kalan / 100);
      }
      const hedefId = kalemOf(f.id);
      const ek = { date: "2027-01-06", similarOk: true, cashForce: true };
      if (op.t === "tah") { if (!hedefId) { red.push([s.no, op.t, "kalem yok"]); continue; } res = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: odeKind(s), amount: String(tut), method: "cash", note: "sonradan bağlı", invoiceId: hedefId, ...ek }); }
      else if (op.t === "cek") { if (!hedefId) { red.push([s.no, op.t, "kalem yok"]); continue; } res = await p.api.post(p.w("cheques"), { direction: s.alis ? "out" : "in", instrument: "cheque", serialNo: `CK-${s.no}-${i}`, bank: "İş Bankası", drawer: "Keşideci", accountId: o.C, amount: String(tut), issueDate: "2027-01-06", dueDate: "2027-03-15", invoiceId: hedefId, allowDuplicate: true }); }
      else if (op.t === "mahsup" || op.t === "mahsupD") {
        const karsi = await p.fatura(o.C, "2027-01-06", 1, acik, { fiyat: op.karsiTut || tut + 100, kind: s.alis ? "sale" : "purchase", vade: `2027-02-${10 + i}` }).catch(e => ({ hata: String(e.message).slice(0, 200) }));
        if (karsi.hata) { red.push([s.no, op.t, karsi.hata]); continue; }
        if (op.t === "mahsup") { if (!hedefId) { red.push([s.no, op.t, "kalem yok"]); continue; } res = await p.api.post(p.w(`invoices/${karsi.id}/offsets`), { counterType: devirli ? "entry" : "invoice", counterId: hedefId, amount: String(tut), date: "2027-01-06" }); }
        else { tut = Math.min(op.tut, s.D); const dk = devirli ? `devir-2026-kalem-line:${o.D}` : o.D; res = await p.api.post(p.w(`invoices/${karsi.id}/offsets`), { counterType: "entry", counterId: dk, amount: String(tut), date: "2027-01-06" }); }
        op.karsiTut = op.karsiTut || (op.t === "mahsup" ? tut + 100 : op.tut + 100);
      } else if (op.t === "iade") res = await p.api.post(p.w("invoices"), { kind: s.alis ? "purchase_return" : "sale_return", accountId: o.C, originalId: devirli ? `arsiv:2026:${f.id}` : f.id, issueDate: "2027-01-06", ...(s.alis ? { number: `IA${s.no}-${i}` } : {}), lines: [{ originLineId: f.line, name: "Hizmet", qty: 1, unitPrice: f.fiyat, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
      else res = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: odeKind(s), amount: String(tut), method: "cash", note: "serbest", ...ek });
      if (res.status >= 200 && res.status < 300) yapilan[s.no].push({ ...op, tut });
      else red.push([s.no, op.t, tut, res.status, String(res.data?.error || JSON.stringify(res.data)).slice(0, 160)]);
    }
  }
  return { yapilan, red };
}
export async function okuHepsi(p, T, O) {
  const out = {};
  for (const s of T) {
    const o = O[s.no]; const x = await p.oku(o.C);
    const r = await p.rapor("acik-faturalar", `account=${o.C}`); const ix = a => r.headers.indexOf(a);
    x.acik = r.rows.map(row => `${row[ix("Taraf")]}|${row[ix("Vade")]}|${hucreKurus(row[ix("Kalan")])}`).sort().join(" ; ");
    x.secici = (await p.secici(o.C, s.alis ? "purchase" : "sale")).map(q => `${q.no}:${q.kalan}`).sort().join(" ");
    out[s.no] = x;
  }
  return out;
}
export async function mut(p) { const r = await p.ok("Mutabakat", p.api.get(p.w("ledger/integrity"))); return { ok: r.ok, n: r.checks.length, kirmizi: r.checks.filter(c => c.ok === false) }; }
export async function eskiKur(surum, seed, n, { kilitGun = "" } = {}) {
  const T = tarif(seed, n); const kok = yeniDizin(`baz-${surum}-${seed}`); const O = {}; const s = saat("2026-01-02");
  const eski = await bootVersion(surum, { ...dizinOf(kok), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  let company;
  try {
    const api = await eski.login(); company = (await api.post("/api/companies", { name: "Eski Devir" })).data.company.id;
    const p = islemler(api, company); await once(p, s, T, O, kilitGun);
    s.gun("2027-01-05"); const { job } = await takas(api, { company });
    if (job.state !== "done") throw new Error(`eski devir: ${JSON.stringify(job.nedenler || job).slice(0, 900)}`);
  } finally { await eski.close(); }
  return { T, O, kok, company };
}
export async function yenile(side, company, duzelt = null, body = {}) {
  const is = await yenileBaslat(side.api, company, body);
  if (duzelt) await duzelt(islemler(side.api, company, u => oturum(u, company, is)), is);
  return bitir(side.api, is);
}
export const iptal = (p, id) => p.ok("fatura iptal", p.api.post(p.w(`invoices/${id}/cancel`), { reason: "Yanlış kesilmiş", force: true, cashForce: true }));
