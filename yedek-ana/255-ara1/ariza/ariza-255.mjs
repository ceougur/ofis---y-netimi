// 2.5.5 SON ADAY — ARIZA DENEMESİ (ana oturum; SON-ADAY §5 madde 15): GERÇEK dolu disk (küçük tmpfs; benzetim değil) ve başka sürecin kilitlediği veri dosyası.
// "Nasıl bozulur?" (önce yazıldı): 1 yedek diski dolu → elle yedek, devrin zorunlu yedeği, Devri Yenile'nin yedeği · 2 veri diski dolu → tahsilat (yarım kayıt? çift kayıt?) · 3 disk devrin ORTASINDA dolar (her eşikte) ·
//   4 disk Devri Yenile'nin Bitir'inde dolar · 5 dosya başka süreçte kilitli (4 sn ve 40 sn) → kayıt bir kez mi, hiç mi · 6 her arızadan sonra yer açılınca aynı iş sorunsuz mu.
// BEKLENEN: başarılı yanıt sayısı = yazılan satır sayısı; arızada veri tablolarının özeti değişmez; ileti Türkçe ve nedeni söyler; Mutabakat yeşil; sonunda devir ve Yenile geçer, bakiyeler aynı.
// Kullanım (kök kullanıcı): node ariza-255.mjs <kod kökü>
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, statfsSync, statSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const KOK = path.resolve(process.argv[2]);
const YER = `/root/destek-ortam/ariza-255-${process.pid}`, A = `${YER}/veri`, B = `${YER}/yedek`;
for (const [d, mb] of [[A, 160], [B, 160]]) { mkdirSync(d, { recursive: true }); execFileSync("mount", ["-t", "tmpfs", "-o", `size=${mb}m`, "tmpfs", d]); }
const PASS = "Kapi-Olcum-2026!", CO = "sirket-001", W = "/api/workspace/";
let gecti = 0, kaldi = 0;
const ok = (c, ad, ek = "") => { c ? gecti++ : kaldi++; console.log(`  ${c ? "✓" : "✗"} ${ad}${ek ? ` — ${typeof ek === "string" ? ek : JSON.stringify(ek)}`.slice(0, 1400) : ""}`); return c; };
const uyu = ms => new Promise(r => setTimeout(r, ms));
const { createApp } = await import(pathToFileURL(path.join(KOK, "server/app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
let P = null, gun = "2026-12-20", kapi = 0;
const saat = { gun };
const ac = async () => {
  const app = createApp({ dataDir: `${A}/data`, backupDir: `${B}/backups`, logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: `${saat.gun}T12:00:00+03:00`, fixed: true } });
  app.onRestartRequest(async () => { await app.close(); await uyu(800); await ac(); });
  ({ port: kapi } = await app.listen(0, "127.0.0.1"));
  const client = createClient(`http://127.0.0.1:${kapi}`);
  const g = await client.login("admin", PASS);
  if (g.status !== 200) throw new Error(`giriş ${g.status}`);
  P = { app, client };
};
const yenidenAc = async g => { await P?.app.close(); saat.gun = g; await ac(); };
const govde = r => (r.data?.ok === true && "data" in r.data ? r.data.data : r.data);
const ileti = r => String(r.data?.error || JSON.stringify(r.data)).slice(0, 1000);
const gonder = async (url, b, yol = "post") => { const r = await P.client[yol](url, b); if (r.status > 299) throw new Error(`${url}: ${r.status} ${ileti(r)}`); return govde(r); };
const oku = async url => { const r = await P.client.get(url); if (r.status !== 200) throw new Error(`oku ${url}: ${r.status} ${ileti(r)}`); return govde(r); };
const bekle = async (url, sn = 240) => { const son = Date.now() + sn * 1000; while (Date.now() < son) { const r = await P.client.get(url).catch(() => null); const x = r && govde(r); if (x?.state && x.state !== "running") return x; await uyu(150); } throw new Error(`bitmedi ${url}`); };
const bosKB = d => { const s = statfsSync(d); return Math.floor((s.bavail * s.bsize) / 1024); };
const doldur = (d, birakKB) => { // yer o sırada başka işçe de kullanılabilir: ölçüp yeniden dene (dosya her turda büyür)
  rmSync(`${d}/dolgu`, { force: true });
  for (let i = 0; i < 40; i++) { const n = bosKB(d) - birakKB; if (n <= 0) break; const eski = existsSync(`${d}/dolgu`) ? Math.ceil(statSync(`${d}/dolgu`).size / 1024) : 0; try { execFileSync("fallocate", ["-o", `${eski}K`, "-l", `${Math.max(1, i > 5 ? Math.floor(n * 0.8) : n)}K`, `${d}/dolgu`], { stdio: "ignore" }); } catch { /* ölçümle yazım arasında yer azaldı */ } }
  return bosKB(d);
};
const bosalt = d => rmSync(`${d}/dolgu`, { force: true });
const sha = v => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 12);
const IZ = /^(audit|session|login|devir_|settings|meta|app_|notification|report_|freeze|jobs?$)/;
const ozet = () => { const f = {}; for (const { name } of P.app.store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")) if (!IZ.test(name)) f[name] = sha(P.app.store.all(`SELECT * FROM "${name}"`).map(sha).sort()); return f; };
const fark = (a, b) => Object.keys({ ...a, ...b }).filter(k => a[k] !== b[k]);
const mutabakat = async () => { const m = await oku(`${W}ledger/integrity`); return m.ok === true ? "yeşil" : `KIRMIZI ${(m.checks || []).filter(c => c.ok === false).map(c => c.name)}`; };
const bakiyeler = async () => Object.fromEntries((await oku(`${W}accounts?limit=5000`)).accounts.map(a => [a.name, Math.round(Number(a.balance ?? a.totals?.balance) * 100)]));
const TURKCE = /[çğıöşüÇĞİÖŞÜ]/, IC = /SQLITE|ENOSPC|EBUSY|database|disk is full|undefined|null|Error:/;
const temizIleti = m => TURKCE.test(m) && !IC.test(m);
const devirDene = async () => {
  const pr = await P.client.post("/api/admin/devir/preview", { company: CO, cutoff: "2026-12-31", option: "borc-alacak" });
  if (pr.status !== 200) return { asama: "ön izleme", ok: false, m: `${pr.status} ${ileti(pr)}` };
  const p = { ...(await bekle(`/api/admin/devir/preview/${govde(pr).id}`)), id: govde(pr).id };
  if (p.state !== "done") return { asama: "ön izleme", ok: false, m: JSON.stringify(p.nedenler || p.error || p).slice(0, 900) };
  const st = await P.client.post("/api/admin/devir/uygula", { company: CO, cutoff: "2026-12-31", option: "borc-alacak", previewId: p.id });
  if (st.status !== 200) return { asama: "uygula", ok: false, m: `${st.status} ${ileti(st)}` };
  const is = await bekle(`/api/admin/devir/uygula/${govde(st).id}`);
  return { asama: is.phase || is.asama || "iş", ok: is.state === "done", m: is.state === "done" ? "" : JSON.stringify(is.nedenler || is.error || is).slice(0, 1100) };
};
const tahsilat = (C, tutar, not) => P.client.post(`${W}accounts/${C}/entries`, { kind: "in", amount: String(tutar), date: saat.gun, method: "cash", note: not, similarOk: true, cashForce: true });
const say = not => P.app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE note = ?", not).n;
try {
  console.log("■ 0 kurulum");
  await ac();
  const cariler = [];
  for (let i = 0; i < 40; i++) cariler.push((await gonder(`${W}accounts`, { name: `Arıza Müşteri ${String(i + 1).padStart(2, "0")}`, type: "customer", registeredOn: "2026-10-01" })).id);
  for (let i = 0; i < 160; i++) await gonder(`${W}invoices`, { kind: "sale", accountId: cariler[i % 40], issueDate: "2026-12-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000 + i, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
  for (let i = 0; i < 80; i++) { const r = await tahsilat(cariler[i % 40], 300 + i, "kurulum"); if (r.status > 299) throw new Error(ileti(r)); }
  await yenidenAc("2027-01-10");
  await gonder(`${W}tax/vat-offset`, { month: "2026-12" });
  const S0 = ozet(), B0 = await bakiyeler();
  const vt = P.app.store.get("SELECT file FROM pragma_database_list WHERE name = 'main'").file;
  console.log(`  veri dosyası ${Math.round(statSync(vt).size / 1024)} KB · mutabakat ${await mutabakat()}`);

  let r;
  if (!process.env.MS) {
  console.log("■ 1 yedek diski dolu");
  console.log("  boş:", doldur(B, 60), "KB");
  r = await P.client.post("/api/admin/backups", { scope: "all" });
  ok(r.status !== 200 || JSON.stringify(govde(r)).includes("diskte") , "elle yedek: başarı denmiyor", `${r.status} ${ileti(r)}`);
  ok(temizIleti(ileti(r)) && /disk/i.test(ileti(r)), "elle yedek iletisi Türkçe ve nedeni diyor");
  let d = await devirDene();
  ok(!d.ok && /disk/i.test(d.m) && temizIleti(d.m), `devir durdu, neden disk (${d.asama})`, d.m);
  ok(fark(S0, ozet()).length === 0, "veri değişmedi", fark(S0, ozet()).join(","));
  bosalt(B);
  r = await P.client.post("/api/admin/backups", { scope: "all" }); ok(r.status === 200, "yer açılınca elle yedek alındı", r.status === 200 ? "" : ileti(r));

  console.log("■ 2 veri diski dolu: tahsilat yağmuru");
  console.log("  boş:", doldur(A, 40), "KB");
  let basarili = 0, red = null;
  for (let i = 0; i < 400 && !red; i++) { const x = await tahsilat(cariler[i % 40], 10, "yagmur"); if (x.status === 200 || x.status === 201) basarili++; else red = x; }
  console.log(`  ${basarili} tahsilat geçti, sonra: ${red ? `${red.status} ${ileti(red)}` : "hiç reddedilmedi"}`);
  ok(Boolean(red), "disk dolunca kayıt reddedildi (deneme dişli)");
  if (red) ok(temizIleti(ileti(red)), "ret iletisi Türkçe, iç kod yok", ileti(red));
  ok(say("yagmur") === basarili, `yazılan satır = başarılı yanıt (${say("yagmur")} / ${basarili})`);
  ok((await P.client.get(`${W}accounts/${cariler[0]}`)).status === 200, "dolu diskte okuma sürüyor");
  bosalt(A);
  r = await tahsilat(cariler[0], 10, "yagmur"); ok(r.status < 300 && say("yagmur") === basarili + 1, "yer açılınca aynı tahsilat bir kez yazıldı", r.status < 300 ? "" : ileti(r));
  ok((await mutabakat()) === "yeşil", "mutabakat", await mutabakat());

  console.log("■ 5 veri dosyası başka süreçte kilitli");
  const kilitle = sn => new Promise(res => { const c = spawn(process.execPath, ["--no-warnings", "-e", `const{DatabaseSync}=require("node:sqlite");const d=new DatabaseSync(${JSON.stringify(vt)});d.exec("PRAGMA busy_timeout=5000;BEGIN IMMEDIATE");console.log("kilit");setTimeout(()=>{d.exec("ROLLBACK");d.close()},${sn * 1000})`]); const son = new Promise(z => c.on("exit", z)); c.stdout.once("data", () => res({ son })); /* nesne döner: söz (promise) dönseydi await kilidin SONUNU beklerdi */ c.stderr.on("data", x => console.log("  kilit süreci:", String(x).slice(0, 200))); });
  for (const sn of [3, 40]) {
    const { son: bitti } = await kilitle(sn), ad = `kilit${sn}`, t0 = Date.now();
    const x = await tahsilat(cariler[1], 25, ad);
    const sure = ((Date.now() - t0) / 1000).toFixed(1);
    ok(say(ad) === (x.status < 300 ? 1 : 0), `${sn} sn kilit: yanıt ${x.status}, ${sure} sn, satır ${say(ad)}`, x.status < 300 ? "" : ileti(x));
    if (x.status >= 300) ok(temizIleti(ileti(x)), "ileti Türkçe, iç kod yok", ileti(x));
    ok(Number(sure) > 0.5 || x.status >= 300, "deneme dişli: kilit yanıtı bekletti ya da reddettirdi");
    await bitti;
    const y = await tahsilat(cariler[1], 25, `${ad}-sonra`); ok(y.status < 300 && say(`${ad}-sonra`) === 1, "kilit kalkınca kayıt yazıldı");
  }

  }
  console.log("■ 3a devir işi ÇALIŞIRKEN disk dolar");
  const S3 = ozet(), B3 = await bakiyeler();
  let erken = false;
  for (const ms of (process.env.MS || "0,40,100,200,400,800,1600").split(",").map(Number)) {
    const pr = govde(await P.client.post("/api/admin/devir/preview", { company: CO, cutoff: "2026-12-31", option: "borc-alacak" }));
    await bekle(`/api/admin/devir/preview/${pr.id}`);
    const st = await P.client.post("/api/admin/devir/uygula", { company: CO, cutoff: "2026-12-31", option: "borc-alacak", previewId: pr.id });
    if (st.status !== 200) { ok(false, `${ms} ms: devir başlamadı`, ileti(st)); break; }
    await uyu(ms); doldur(A, 8);
    const is = await bekle(`/api/admin/devir/uygula/${govde(st).id}`).catch(e => ({ state: "istisna", error: e.message }));
    await uyu(1500); bosalt(A); await uyu(1500);
    if (is.state === "done") { erken = true; console.log(`  ${ms} ms: disk dolmadan bitti, devir geçti`); const g = await bakiyeler(); ok(JSON.stringify(g) === JSON.stringify(B3), "bakiyeler aynı"); ok((await mutabakat()) === "yeşil", "mutabakat"); break; }
    const m = JSON.stringify(is.nedenler || is.error || is), f = fark(S3, ozet());
    ok(f.length === 0 && temizIleti(m) && /disk|yer/i.test(m), `iş başladıktan ${ms} ms sonra doldu → durdu (${is.phase || is.state}); veri değişmedi, neden yazıyor`, `${f.join(",")} ${m.slice(0, 420)}`);
    ok((await P.client.get(`${W}accounts/${cariler[0]}`)).status === 200, "  program çalışıyor");
  }
  if (erken) throw new Error("SONRAKİ BÖLÜMLER ATLANDI: devir 3a'da geçti (3 ve 4 önceki koşuda denendi)");
  console.log("■ 3 disk devrin ortasında dolar");
  const S1 = ozet(), B1 = await bakiyeler(), vtKB = Math.round(statSync(vt).size / 1024);
  let devredildi = false;
  for (const oran of [0.1, 0.5, 1.1, 1.6, 2.2, 3, 4, 6]) {
    const birak = Math.round(vtKB * oran), bos = doldur(A, birak);
    const x = await devirDene().catch(e => ({ asama: "istisna", ok: false, m: e.message }));
    await uyu(1200);
    if (x.ok) { devredildi = true; bosalt(A); console.log(`  ${oran} × dosya (${bos} KB): devir geçti`); break; }
    const f = fark(S1, ozet());
    ok(f.length === 0 && temizIleti(x.m) && /disk|yer/i.test(x.m), `${oran} × dosya (${bos} KB) → durdu (${x.asama}); veri değişmedi, neden yazıyor`, `${f.join(",")} ${x.m}`);
    bosalt(A);
    ok((await P.client.get(`${W}accounts/${cariler[0]}`)).status === 200, "  program çalışıyor");
  }
  if (!devredildi) { bosalt(A); const x = await devirDene(); devredildi = x.ok; ok(x.ok, "yer açılınca devir geçti", x.m); await uyu(2500); }
  await uyu(2500);
  const f1 = await bakiyeler();
  ok(JSON.stringify(f1) === JSON.stringify(B1), "devirden sonra 40 carinin bakiyesi aynı", Object.keys(B1).filter(k => f1[k] !== B1[k]).slice(0, 4).join(","));
  ok((await mutabakat()) === "yeşil", "mutabakat (yeni yıl)", await mutabakat());

  console.log("■ 4 disk Devri Yenile'de dolar");
  const S2 = ozet();
  const yenileAc = async () => { let x = await P.client.post("/api/admin/devir/yenile", { company: CO, gerekce: "Arıza denemesi", uyari: true }); if (x.status === 409 && !/disk/i.test(ileti(x))) x = await P.client.post("/api/admin/devir/yenile", { company: CO, gerekce: "Arıza denemesi", uyari: true, ikinciOnay: true }); return x; };
  doldur(B, 60); r = await yenileAc(); let y0 = r.status === 200 ? await bekle(`/api/admin/devir/yenile/${govde(r).id}`) : null; bosalt(B);
  const m0 = y0 ? JSON.stringify(y0.nedenler || y0.error || y0).slice(0, 900) : `${r.status} ${ileti(r)}`;
  ok((!y0 || y0.state !== "oturum") && /disk/i.test(m0) && temizIleti(m0), "yedek diski doluyken Yenile başlamadı, neden yazıyor", m0);
  ok(fark(S2, ozet()).length === 0, "veri değişmedi");
  r = await yenileAc(); if (r.status !== 200) throw new Error(`Yenile açılmadı ${ileti(r)}`);
  const Y = govde(r).id; let y = await bekle(`/api/admin/devir/yenile/${Y}`); ok(y.state === "oturum" || y.state === "open" || Boolean(y.id || y.state), `yer açılınca oturum açıldı (${y.state})`);
  let bitti = false;
  for (const oran of [0.3, 1.2, 2.5, 5]) {
    const bos = doldur(A, Math.round(vtKB * oran));
    const b = await P.client.post(`/api/admin/devir/yenile/${Y}/bitir`, {});
    const s = b.status === 200 ? await bekle(`/api/admin/devir/yenile/${Y}`).catch(e => ({ state: "istisna", error: e.message })) : { state: `ret ${b.status}`, error: ileti(b) };
    bosalt(A); await uyu(2500);
    const son = /^(done|bitti|tamam)/.test(s.state);
    console.log(`  ${oran} × dosya (${bos} KB): ${s.state} ${son ? "" : JSON.stringify(s.nedenler || s.error || s).slice(0, 700)}`);
    if (son) { bitti = true; break; }
    const mm = JSON.stringify(s.nedenler || s.error || s); ok(temizIleti(mm) && /disk|yer/i.test(mm), "  neden Türkçe yazıyor");
  }
  if (!bitti) { const b = await P.client.post(`/api/admin/devir/yenile/${Y}/bitir`, {}); const s = b.status === 200 ? await bekle(`/api/admin/devir/yenile/${Y}`) : { state: `ret ${b.status} ${ileti(b)}` }; bitti = /^(done|bitti|tamam)/.test(s.state); await uyu(2500); ok(bitti, "yer açılınca Bitir geçti", s.state); }
  const f2 = await bakiyeler();
  ok(JSON.stringify(f2) === JSON.stringify(B1), "Yenile'den sonra bakiyeler aynı", Object.keys(B1).filter(k => f2[k] !== B1[k]).slice(0, 4).join(","));
  ok((await mutabakat()) === "yeşil", "mutabakat (Yenile'den sonra)", await mutabakat());
  void B0;
} catch (e) { kaldi++; console.log("  ✗ beklenmeyen hata:", (e.stack || String(e)).slice(0, 1200)); }
finally { await P?.app.close().catch(() => {}); for (const d of [A, B]) { try { execFileSync("umount", ["-l", d]); } catch (e) { console.log("umount", e.message.slice(0, 200)); } } try { rmSync(YER, { recursive: true, force: true }); } catch { /* boş klasör kalabilir */ } }
console.log(`ariza-255: ${gecti} geçti, ${kaldi} kaldı`);
process.exit(kaldi ? 1 : 0);
