// 2.5.7 ile kurulmuş ve 2.5.7 ile devredilmiş dosya → ağaçta açılır, günler okunur; sonra Devri Yenile (oturumda bir şey değişmez) → yine okunur. argüman: ESKI|ONCEKI|YENI
import { AGAC } from "./ortak.mjs";
const ad0 = process.argv[2], kod = AGAC[ad0 === "ESKI" ? "YENI" : ad0], S257 = "v2.5.7";
const f = n => import(`${kod}/test/fixtures/${n}`);
const { at } = await f("devir-d4b2-ortak.mjs"); const { dosyaAc, islemler, klasor } = await f("fatura-255-ortak.mjs");
const { bitir, oturum, yenileBaslat } = await f("d4c2-yenile-ortak.mjs"); const { devret } = await f("ikiz-255-ortak.mjs");
const { CURRENT } = await import(`${kod}/test/guvenilirlik/surumler.mjs`);
const { A } = await import("./ortak.mjs");
const surum = ad0 === "ESKI" ? S257 : CURRENT;
const uc = [["2026-12-11", 400], ["2027-01-11", 400], ["2027-02-11", 400]];
const tek = [["2026-09-01", A.fatura(300, "2026-10-02")], ["2026-09-10", A.fatura(1200, "2027-01-20")], ["2026-09-11", A.kart(uc)]];
const iki = [["2026-09-01", A.fatura(600, "2026-10-02")], ["2026-09-10", A.fatura(900, "2027-01-15")], ["2026-09-11", A.kart([["2026-12-05", 300], ["2027-01-15", 300], ["2027-02-05", 300]])], ["2026-09-12", A.fatura(300, "2027-01-25")], ["2026-09-14", A.kart([["2027-01-11", 150], ["2027-02-11", 150]])]];
const S = { "tek düz": tek, "tek iade 300": [...tek, ["2026-10-20", A.iade(1, 300)]], "tek düşürme": [...tek, ["2026-10-20", A.tutar(1, 900)]], "iki düz": iki, "iki iade iş2 80": [...iki, ["2026-10-20", A.iade(2, 80)]], "iki iade iş1 300": [...iki, ["2026-10-20", A.iade(1, 300)]], "iki düşürme iş2 220": [...iki, ["2026-10-20", A.tutar(2, 220)]] };
const yer = klasor(); let D = await dosyaAc("2026-08-31", { yer, surum: S257 });
const sirket = (await D.ok("şirket", D.api.post("/api/companies", { name: "Örnek", select: false }))).company.id;
let p = islemler(D.srv.app, D.api, { adres: u => at(u, sirket) }); const H = {}, ol = []; let n = 0;
for (const [ad, adim] of Object.entries(S)) { H[ad] = { C: await p.cari(ad), f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of adim) ol.push({ gun, is, ad, n: n += 1 }); }
ol.sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : a.n - b.n));
for (const x of ol) { D.gun(x.gun); await x.is(p, H[x.ad], x.gun); }
D.gun("2027-01-05"); await devret(D.api, sirket);
const ac = async gun => { await D.close(); D = await dosyaAc(gun, { yer, surum }); p = islemler(D.srv.app, D.api, { adres: u => at(u, sirket) }); };
const oku = async ad2 => { for (const [ad, o] of Object.entries(H)) { const r = []; let b; for (const g of ["2027-01-10", "2027-01-16", "2027-01-27", "2027-02-20"]) { D.gun(g); const t = (await p.oku(`accounts/${o.C}`)).totals; r.push(t.overdueDebt); b = t.balance; } console.log(`${ad0} ${ad2} | ${ad} | bakiye ${b} gecikmiş ${r.join(" ")}`); } };
await ac("2027-01-10"); await oku("devirli");
D.gun("2027-01-10");
const job = await yenileBaslat(D.api, sirket);
{ const q = islemler(D.srv.app, D.api, { adres: u => oturum(u, sirket, job) }); await D.ok("kilit", D.api.put(oturum("/api/admin/period-lock", sirket, job), { lockedUntil: "", force: true })); const C = await q.cari("Oturumda Eklenen"); await q.fatura(C, "2026-12-20", { net: 50 }); console.log("oturumda yeni cari + 50 fatura yazıldı"); }
await bitir(D.api, job);
await oku("Devri Yenile sonrası");
await D.close();
