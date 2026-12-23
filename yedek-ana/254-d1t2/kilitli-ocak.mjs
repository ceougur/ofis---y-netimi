// kilitli-ocak.mjs <yeni ağaç> — 2.5.3 ile devredilmiş, Ocak'ı 2.5.3 ile KİLİTLENMİŞ dosya yeni kodla açılınca: Mutabakat, kilitli ayın mizanı, kilidin kalkıp yeniden konması.
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path";
const K = process.argv[2];
const { boot } = await import(`${K}/test/banka-210-ortak.mjs`);
const { bootVersion } = await import(`/root/destek-ortam/ana-yk/birlesik6-254/test/guvenilirlik/surumler.mjs`);
const { islemler, saat } = await import(`${K}/test/fixtures/para-254-ortak.mjs`);
const F = await import(`${K}/test/fixtures/supheli-devir-254-ortak.mjs`);
const kok = mkdtempSync(path.join(process.env.TMPDIR, "kilitli-")); const dz = { dataDir: path.join(kok, "d"), backupDir: path.join(kok, "y") };
const s = saat("2026-01-02");
const h = { D3: [F.fatura("X", 900, "2026-08-11", "2026-12-28"), F.supheli(400, "2027-01-08"), F.tahsilat(300, "2027-01-12", "X")],
  D1: [F.fatura("X", 900, "2026-08-11", "2026-12-28"), F.supheli(900, "2027-01-08"), F.tahsilat(300, "2027-01-12", "X")],
  N: [F.fatura("X", 900, "2026-08-11", "2026-12-28"), F.tahsilat(300, "2027-01-12", "X")] };
const ev = await bootVersion("v2.5.3", { ...dz, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
let api = await ev.login(); const company = (await api.post("/api/companies", { name: "Kilitli" })).data.company.id;
let p = islemler(api, company); const hata = {}; const O = await F.cariler(p, h, true); const isler = F.siraliAdimlar(h);
const mizan = async (to = "") => (await p.ok("mizan", api.get(p.w(`ledger?from=2027-01-01${to ? `&to=${to}` : ""}`)))).trial.accounts.filter(a => /^(120|128)/.test(a.code)).map(a => `${a.code} ${a.balance}`).join(" · ");
const kontrol = async () => { const c = await p.ok("Mutabakat", api.get(p.w("ledger/integrity"))); return c.ok ? "YEŞİL" : "KIRMIZI " + c.checks.filter(z => z.ok === false).map(z => `${z.name || z.title}: ${JSON.stringify(z.problems?.slice?.(0, 3) || z.detail || "").slice(0, 400)}`).join(" || "); };
const durum = async ad => { const o = []; for (const c of Object.keys(h)) { const r = await p.oku(O[c].C); o.push(`${c}: bakiye ${r.bakiye / 100} şüpheli ${r.supheli / 100}`); } console.log(ad, "| Ocak mizanı", await mizan("2027-01-31"), "| bugün", await mizan(), "|", o.join(" ; "), "| Mutabakat", await kontrol()); };
await F.yuru(p, s, isler.filter(i => i.gun < F.DEVIR), O, hata); s.gun(F.DEVIR); await F.devret(api, company, "2026-12-31");
await F.yuru(p, s, isler.filter(i => i.gun >= F.DEVIR), O, hata); console.log("2.5.3 redleri", JSON.stringify(hata).slice(0, 400));
s.gun("2027-02-05"); await durum("2.5.3 kilitsiz");
await p.kilit("2027-01-31"); await durum("2.5.3 kilitli"); await ev.close();
const side = await boot({ ...dz, now: s.now }); api = side.api; p = islemler(api, company);
try { await durum("YENİ kod, kilitli"); s.gun("2027-02-06");
  try { await p.kilit("2026-12-31"); await durum("YENİ kod, kilit 31.12'ye çekildi"); } catch (e) { console.log("kilit kaldırma", e.message.slice(0, 500)); }
  try { await p.kilit("2027-01-31"); await durum("YENİ kod, yeniden kilitli"); } catch (e) { console.log("kilit koyma", e.message.slice(0, 500)); }
  const g = {}; await F.yuru(p, s, F.siraliAdimlar({ D3: [F.tahsilat(100, "2027-02-08", "X")], D1: [F.tahsilat(100, "2027-02-08", "X")] }), O, g); console.log("yeni tahsilat redleri", JSON.stringify(g).slice(0, 300)); await durum("YENİ kod, Şubat tahsilatı");
} catch (e) { console.log("HATA", e.stack.slice(0, 900)); } finally { await side.server.close(); rmSync(kok, { recursive: true, force: true }); }
process.exit(0);
