// N carili ofis: canlı liste isteği (süre, boyut) + bulut özeti (satır, ayrıntı, boyut) + ince satır denemesi. node olcum.mjs <ağaç> <N...>
import { gzipSync } from "node:zlib";
const [agac, ...Ns] = process.argv.slice(2);
const { kurulum } = await import(`${agac}/test/mobil-gg247-ortak.mjs`);
const ctx = await kurulum({ licenseId: "LIS-PLAN258" });
const tel = await ctx.yeniTelefon();
const kb = n => (n / 1024).toFixed(0) + " KB";
let i = 0;
for (const N of Ns.map(Number)) {
  let t = performance.now();
  { // programın kendi Excel yüklemesi (Açılış Bakiyesi ile)
    const rows = []; for (; i < N; i++) rows.push([`Örnek Müşteri Ltd. ${String(i + 1).padStart(5, "0")}`, `0500 1${String(i).padStart(6, "0").replace(/(\d\d)(\d\d)(\d\d)/, "$1 $2 $3")}`, `Atatürk Caddesi No ${i % 200}`, String(1000 + (i * 37) % 9000)]);
    const r = await ctx.admin.post("/api/workspace/accounts/import", { matrix: [["Ad Soyad / Unvan", "Telefon", "Adres", "Bakiye"], ...rows], headerAt: 0, roles: { 0: "name", 1: "phone", 2: "address", 3: "balance" }, type: "customer", mode: "skip" });
    if (r.status !== 200 || r.data.data.created !== rows.length) throw Error(JSON.stringify(r.data).slice(0, 400));
  }
  const uretim = performance.now() - t;
  const ol = async u => { const s = []; let r; for (let k = 0; k < 5; k++) { const a = performance.now(); r = await ctx.admin.get(u); s.push(performance.now() - a); } s.sort((a, b) => a - b); return { ms: Math.round(s[2]), bayt: Buffer.byteLength(JSON.stringify(r.data)), d: r.data.data }; };
  const ilk = await ol("/api/mobil/accounts?limit=50"), son = await ol(`/api/mobil/accounts?limit=50&offset=${N - 50}`), ara = await ol("/api/mobil/accounts?limit=50&q=" + encodeURIComponent("müşteri ltd. 000"));
  t = performance.now(); const y = await ctx.sync.uploadNow("elle"); const yms = performance.now() - t;
  const oku = await tel.phone.readSummary({ now: ctx.gercek.ms() }); const v = oku.veri; const s = Object.values(v.sirketler)[0];
  const ham = JSON.stringify(v).length;
  // İnce satır denemesi: bütün cariler, ekranın okuduğu alanlar
  let hepsi = []; const a0 = performance.now(); for (let o = 0; o < N; o += 5000) hepsi = hepsi.concat((await ctx.admin.get(`/api/workspace/accounts?limit=5000&offset=${o}`)).data.data.accounts); const hams = performance.now() - a0;
  const ince = hepsi.map(({ id, refNo, name, balance, phone }) => ({ id, refNo, name, balance, phone })); const agir = JSON.stringify(hepsi).length;
  const v2 = structuredClone(v); Object.values(v2.sirketler)[0]["/accounts"].accounts = ince; const v2ham = JSON.stringify(v2).length, v2gz = gzipSync(JSON.stringify(v2)).length;
  const v3 = structuredClone(v); Object.values(v3.sirketler)[0]["/accounts"].accounts = hepsi; const v3ham = JSON.stringify(v3).length, v3gz = gzipSync(JSON.stringify(v3)).length;
  console.log(`N=${N} (veri ${Math.round(uretim / 1000)} sn) CANLI ilk 50: ${ilk.d.accounts.length}/${ilk.d.total} ${ilk.ms} ms ${kb(ilk.bayt)} | son 50: ${son.ms} ms | arama: ${ara.d.accounts.length}/${ara.d.total} ${ara.ms} ms`);
  console.log(`   ÖZET ok=${y.ok} ${Math.round(yms)} ms zarf ${kb(y.data?.bayt || 0)} ham ${kb(ham)} | liste ${s["/accounts"].accounts.length}/${s["/accounts"].total} hasMore ${s["/accounts"].hasMore} | ayrıntı ${Object.keys(s).filter(k => /^\/accounts\/./.test(k)).length} kırpıldı ${Boolean(v.kirpildi)}`);
  console.log(`   DENEME ince satırla ${N} cari: ham ${kb(v2ham)} gzip ${kb(v2gz)} (zarf ~${kb(v2gz * 1.34)}) | tam satırla: ham ${kb(v3ham)} gzip ${kb(v3gz)} (kırpma eşiği 3072 KB ham) | satır ${Math.round(agir / N)} -> ${Math.round(JSON.stringify(ince).length / N)} bayt | bütün liste ${Math.round(hams)} ms`);
}
await ctx.close(); process.exit(0);
