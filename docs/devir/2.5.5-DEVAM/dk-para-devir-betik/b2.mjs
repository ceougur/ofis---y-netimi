// B2: zengin dosya; boş yenile, düzeltmeli yenile, iki kez, geri al, yeniden devret, ikinci yıl, sıfırla. Kullanım: b2.mjs <ağaç> <yeni|254>
import * as x from "./ortak.mjs";
const { kes, sorgu, dokum, fark, liveOf, islemler } = x;
const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, kart, taksite, tahsilat, faturaya, iade, cek, karsiliksiz, supheli, dagit, once, elle, alis, borcYaz } = ik;
const surum = process.argv[3] || "yeni";
const H = {
  Z1: [taksitliFatura("01.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0]))],
  Z2: [taksitliFatura("01.11", 600, 3, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300), dagit("15.01", 0, 2, "01.03")],
  Z2B: [taksitliFatura("01.11", 600, 3, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300)],
  Z3: [fatura("01.12", 300, "15.01"), cek("20.12", 300, "11.01"), karsiliksiz("12.01", 0)],
  Z4: [parcaliFatura("01.12", 1000, "15.01"), supheli("10.12", 600), once(iade("03.01", 0, 200)), faturaya("07.01", 0, 300), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0]))],
  Z5: [alis("01.12", 500), fatura("05.12", 300, "20.01"), tahsilat("20.12", 100)],
  Z6: [kart("01.12", 1, 300, "10.01"), fatura("05.12", 200, "15.01"), tahsilat("20.12", 300), dagit("06.01", 0, 1, "01.03")],
  Z7: [parcaliFatura("02.12", 400, "20.01"), once(iade("03.01", 0, 100)), iade("09.01", 0, 50)],
  Z8: [borcYaz("01.12", 250, "20.01"), kart("02.12", 3, 100, "05.01"), taksite("20.12", 0, 3, 100), taksite("07.01", 0, 1, 100)],
};
const s = x.saat("2026-09-01");
const O = Object.fromEntries(Object.keys(H).map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
const dizin = (d => ({ dataDir: `${d}/data`, backupDir: `${d}/backups` }))(x.tmp("b2"));
const adimlar = async (p, gun, tek) => { for (const [no, adim] of Object.entries(H)) for (const [g, f, ek] of adim) if (g === gun && Boolean(ek?.once) === tek) try { await f(p, O[no]); } catch (e) { console.log(`  !! ${no} ${gun}: ${e.message.slice(0, 300)}`); } };
const gunler = [...new Set(Object.values(H).flatMap(h => h.map(([g]) => g)))].sort();
const kur = async (api, company, kadar) => {
  const p = islemler(api, company);
  for (const o of Object.values(O)) o.C ||= await p.cari(o.ad);
  for (const gun of gunler.filter(kadar)) { s.gun(gun); await adimlar(p, gun, gun < "2027-01-05"); await adimlar(p, gun, gun < "2027-01-05" ? false : true); }
  return p;
};
let side, api, company, dosya, kapat;
const ac = async () => { side = await x.boot({ log: x.log, ...dizin, now: s.now }); api = side.api; dosya = liveOf(side, company); kapat = () => side.server.app.close(); };
const devir1 = async () => { s.gun("2027-01-05"); const is = await x.devret(api, company); console.log("devir 2026:", is.state, is.state === "done" ? "" : kes(is.nedenler || is, 900)); for (const o of Object.values(O)) for (const f of o.f) f.arsiv = `arsiv:2026:${f.id}`; };
if (surum === "254") {
  const eski = await x.bootVersion("v2.5.4", { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  api = await eski.login(); company = (await api.post("/api/companies", { name: "Dene" })).data.company.id;
  await kur(api, company, g => g < "2027-01-05"); await devir1(); await kur(api, company, g => g >= "2027-01-05");
  await eski.close(); s.gun("2027-02-20"); await ac();
} else {
  side = await x.boot({ log: x.log, ...dizin, now: s.now }); api = side.api; kapat = () => side.server.app.close();
  company = (await api.post("/api/companies", { name: "Dene" })).data.company.id; dosya = liveOf(side, company);
  await kur(api, company, g => g < "2027-01-05"); await devir1(); await kur(api, company, g => g >= "2027-01-05");
}
const p = islemler(api, company);
s.gun("2027-02-20");
const oz = async () => { const g = await ik.gorunum(p, O, { raporlu: false }); return Object.fromEntries(Object.entries(g).map(([no, r]) => [no, `${r.bakiye / 100} | ${ik.ozet(r)} | sup ${r.supheli / 100}/${r.kuyrukSupheli / 100} | AF ${r.acikFaturalar.map(a => `${a.no.slice(-4)}:${a.kalan / 100}`).join(",")}`])); };
const farkli = (a, b) => Object.keys(a).filter(k => a[k] !== b[k]).map(k => `${k}: ${a[k]}  →  ${b[k]}`);
const gecmis = () => { try { const r = sorgu(dosya, "SELECT account_id a, year y, run_id r, substr(data,1,1) i FROM devir_history"); return `${r.length} satır, ${new Set(r.map(q => q.a)).size} cari, yıllar ${[...new Set(r.map(q => q.y))]}, çalışma ${new Set(r.map(q => q.r)).size}, + ${r.filter(q => q.i === "+").length}`; } catch (e) { return `tablo yok (${e.message})`; } };
const held = () => sorgu(dosya, "SELECT account_id a, payment_json j FROM invoices WHERE payment_json LIKE '%heldCutItems%'").map(r => `${Object.values(O).find(o => o.C === r.a)?.ad}: ${kes(Object.values(JSON.parse(r.j).heldCutItems)[0].map(q => [q.id.slice(-4), q.dueDate, q.take]))}`);
const yenile = async (ad, isler = null) => {
  const once = [await oz(), dokum(dosya), held()];
  let job; try { job = await x.yenileBaslat(api, company); } catch (e) { console.log(`${ad}: AÇILMADI ${e.message.slice(0, 500)} | günlük ${x.uyarilar.at(-1)}`); return; }
  const o = islemler(api, company, url => x.oturum(url, company, job));
  if (ad.startsWith("boş 1")) for (const no of ["Z1", "Z4"]) { const f = await o.ok("oturumda iade", api.get(o.w(`invoices/${O[no].i[0].id ?? O[no].i[0]}`))); console.log(`  oturumda ${no} iadesi: ${f.status}`); }
  if (isler) { await o.ok("kilit", api.put(x.oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-10-31", force: true })); await isler(o); }
  const son = await x.bitir(api, job);
  console.log(`\n== ${ad}: ${son.state} ${son.state === "done" ? "" : (son.nedenler || []).map(n => n.metin || n.neOldu).join("\n    ").slice(0, 3000)}`);
  if (son.state !== "done") { console.log("  günlük", x.uyarilar.at(-1)); await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); }
  const sonra = [await oz(), dokum(dosya), held()];
  console.log("  görünüm farkı:", farkli(once[0], sonra[0]).join("\n    ") || "yok");
  console.log("  satır farkı:", fark(once[1], sonra[1]).join("\n    ").slice(0, 5000) || "yok");
  if (kes(once[2]) !== kes(sonra[2])) console.log("  heldCut:", once[2], "→", sonra[2]);
  console.log("  geçmiş:", gecmis());
  const m = await p.ok("mutabakat", api.get(p.w("ledger/integrity"))); console.log("  mutabakat:", m.ok, m.ok ? "" : kes(m.checks.filter(c => c.ok === false), 900));
};
console.log("başlangıç", await oz(), gecmis(), held());
await yenile("boş 1");
await yenile("Z1 ve Z4 faturası iptal + Z5'e 50 tahsilat", async o => { await o.iptal(O.Z1.f[0].id); await o.kayit(O.Z5.C, "in", 50, "2026-12-22"); });
await yenile("boş 2");
// geri al
const bilgi = await api.get(`/api/admin/devir/geri-al/on-bilgi?company=${company}`);
const code = (await api.get("/api/companies")).data.companies?.find(c => c.id === company)?.code;
const ga = await api.post("/api/admin/devir/geri-al", { company, confirm: code, onay: "GERİ AL", password: process.env.HUKUK_ADMIN_PASSWORD || (await x.al("test/helpers.mjs")).ADMIN_PASSWORD, gerekce: "deneme", kayitSayisi: bilgi.data?.sonrakiKayit?.toplam ?? bilgi.data?.sonrakiKayit ?? 0 });
console.log("\n== geri al:", ga.status, kes(ga.data, 500), "bilgi", kes(bilgi.data, 400));
if (ga.status === 200) {
  let j; for (let i = 0; i < 400; i += 1) { j = (await api.get(`/api/admin/devir/geri-al/${ga.data.id}`)).data; if (j.state !== "running") break; await new Promise(r => setTimeout(r, 50)); }
  console.log("  ", j.state, kes(j.nedenler, 500), "geçmiş:", gecmis());
  console.log("  ", await oz());
  await devir1(); s.gun("2027-02-20"); console.log("  yeniden devir geçmişi:", gecmis(), await oz());
  await yenile("geri al + yeniden devirden sonra boş");
}
// ikinci yıl
s.gun("2028-01-05");
const once2 = await oz();
const is2 = await x.devret(api, company, 2027);
console.log("\n== devir 2027:", is2.state, is2.state === "done" ? "" : kes(is2.nedenler || is2, 1500));
if (is2.state === "done") { console.log("  görünüm farkı:", farkli(once2, await oz()).join("\n    ") || "yok", "| geçmiş:", gecmis()); await yenile("ikinci yıl boş yenile"); }
await kapat();
process.exit(0);
