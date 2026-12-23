import path from "node:path";
import { mkdtempSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const YENI = "/root/destek-ortam/ana-yk/d1t2-254";
export const KOKLER = { yeni: YENI, deneme: process.env.DENEME || "/root/destek-ortam/ana-yk/d1t2-dene", eski: "/root/destek-ortam/ana-yk/b7-eski", s253: "/root/destek-ortam/ana-yk/son3" };
const imp = p => import(pathToFileURL(path.join(YENI, p)).href);
export const { ADMIN_PASSWORD, createClient } = await imp("test/helpers.mjs");
export const { apiOf } = await imp("test/banka-210-ortak.mjs");
export const { islemler, saat, kurus } = await imp("test/fixtures/para-254-ortak.mjs");
export const { previewOf } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
export const { waitJob } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
export const { yenileBaslat, bitir, oturum } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
export const geciciKlasor = () => mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/tmp", "kos-"));
export const temizle = kok => { if (kok.startsWith("/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/tmp/kos-")) rmSync(kok, { recursive: true, force: true }); };
export async function ac(kod, kok, now) {
  const { createApp } = await import(pathToFileURL(path.join(KOKLER[kod], "server/app.mjs")).href);
  const app = createApp({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), logLevel: "silent", scheduleBackups: false, now, env: { HUKUK_ADMIN_PASSWORD: ADMIN_PASSWORD, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
  const a = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${a.port}`);
  const r = await client.login("admin", ADMIN_PASSWORD);
  if (r.status !== 200) throw new Error("giriş " + r.status);
  return { app, api: apiOf(client), kapat: () => app.close() };
}
export async function devret(api, company, cutoff) {
  const govde = { company, cutoff, option: "borc-alacak" };
  const on = await previewOf(api, govde);
  if (on.state !== "done") throw new Error("ön izleme " + JSON.stringify(on.error || on).slice(0, 900));
  const b = await api.post("/api/admin/devir/uygula", { ...govde, previewId: on.id });
  if (b.status !== 200) throw new Error("devir başlamadı " + JSON.stringify(b.data).slice(0, 1500));
  const is = await waitJob(api, b.data.id);
  if (is.state !== "done") throw new Error("devir " + JSON.stringify(is.nedenler || is.error || is).slice(0, 2500));
  return is;
}
export function rastgele(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { r, tam: (a, b) => a + Math.floor(r() * (b - a + 1)), sec: list => list[Math.floor(r() * list.length)], sans: p => r() < p };
}
const Y = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
export const gunYap = Y;
/** Carinin bütün ekran / rapor görünümü. O: [{ad, C, k:[]}] */
export async function gorunum(p, O, ay = [["2026-12-01", "2027-01-31"], ["2027-02-01", "2027-03-31"], ["2027-04-01", "2027-06-30"], ["2027-07-01", "2029-12-31"]]) {
  const g = async u => p.ok(u, p.api.get(p.w(u)));
  const rap = async (id, s = "") => { const r = await p.rapor(id, s); if (r.total > r.rows.length) throw new Error(`${id} kesildi ${r.total}`); return r.rows; };
  const R = { yas: await rap("alacak-yaslandirma"), kartlar: await rap("taksit-kartlari", "planStatus=all"), geciken: await rap("geciken-taksitler"), vade: [] };
  for (const [a, b] of ay) R.vade.push(...await rap("taksit-vadeleri", `from=${a}&to=${b}`));
  const liste = (await g("accounts?limit=500")).accounts;
  const takvim = (await g("dues")).items;
  const akis = await g("overview/nakit-akisi?from=2027-01-05&to=2028-01-04");
  const vt = await g("overview/vade-takip");
  const wa = (await p.ok("wa", p.api.post(p.w("whatsapp/targets"), { ids: O.map(o => o.C), kind: "statement", preset: "all" }))).recipients;
  const idler = new Map(); O.forEach(o => { idler.set(o.C, "C"); o.k.forEach((id, i) => idler.set(id, `K${i}`)); });
  const sade = v => { let s = JSON.stringify(v); for (const [a, b] of idler) s = s.split(a).join(b); return s; };
  const out = {};
  for (const o of O) {
    const hesap = await g(`accounts/${o.C}`);
    const t = hesap.totals;
    const kart = [];
    for (const id of o.k) { const k = await g(`plans/${id}`); kart.push({ t: [k.totals.total, k.totals.paid, k.totals.returned, k.totals.remaining, k.totals.overdue].map(kurus).join("/"), kalan: kurus(k.totals.remaining), tak: k.items.map(i => `${i.dueDate}:${kurus(i.amount)}:${kurus(i.remaining)}:${i.state}`) }); }
    const satir = rows => rows.filter(r => r.includes(o.ad)).map(r => r.map(String).join("|"));
    const li = liste.find(x => x.id === o.C) || {};
    const benim = x => JSON.stringify(x).includes(o.ad) || JSON.stringify(x).includes(o.C) || o.k.some(id => JSON.stringify(x).includes(id));
    const w = wa.find(x => x.id === o.C);
    out[o.ad] = {
      bakiye: kurus(t.balance), gec: kurus(t.overdueDebt), gecAdet: t.overdueDebtCount, gecGun: t.overdueSince, supheli: kurus(t.doubtfulQueue), kart: kart.map(k => k.t), kartKalan: kart.map(k => k.kalan), tak: kart.map(k => k.tak),
      acikFat: (await p.acikFaturalar(o.C)).satirlar.map(r => `${r.vade}|${r.no}|${r.kalan}`), yas: satir(R.yas), geciken: satir(R.geciken), vade: satir(R.vade), kartRap: satir(R.kartlar),
      liste: [kurus(li.balance), kurus(li.overdueDebt ?? li.overdue), li.overdueDebtCount ?? "", li.overdueSince ?? ""],
      takvim: takvim.filter(benim).map(x => `${x.date || x.dueDate}|${x.source}|${x.title || x.label || ""}|${x.amount ?? ""}`).sort(), akis: [...akis.rows, ...akis.overdue.map(x => ({ ...x, G: 1 }))].filter(benim).map(x => `${x.G ? "G " : ""}${x.date}|${x.label}|${x.amount}`).sort(),
      vt: vt.rows.filter(benim).map(x => `${x.date}|${x.state}|${x.label}|${x.amount}`).sort(),
      wa: w ? [w.balance, sade(w.next), sade(w.overdue), w.statement.replace(/\s+/g, " ").slice(-300)] : null,
    };
  }
  const ov = await g("overview"); const pl = await g("plans?count=1");
  return { cari: out, genel: { overview: sade(ov).slice(0, 4000), plans: sade(pl.totals || {}) } };
}
