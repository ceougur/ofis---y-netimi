// En küçük örnekler; SURUM=v2.5.4 ise o etiketin GERÇEK koduyla. Devirli dosya 13.01'de düzeltmesiz yenilenir (YENILESIZ=1: yenilenmez).
import { A, yurut, yenile, fark, al, iste, Ret, g } from "./surucu.mjs";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs"; import path from "node:path";
const { bootVersion } = await al("test/guvenilirlik/surumler.mjs");
const bootEski = async o => { const kok = mkdtempSync("/root/destek-ortam/dk-para-3/tmp/v-"); const d = { dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") }; Object.values(d).forEach(x => mkdirSync(x, { recursive: true })); const v = await bootVersion(process.env.SURUM, { ...d, now: o.now }); return { api: await v.login(), app: v.app, server: { app: v.app, close: () => v.close() } }; };
const ozetMahsup = (gun, tutar) => [gun, `mahsupOzet(${tutar})`, async (p, o) => { const f = o.f.at(-1); const l = await iste(p, "get", `invoices/${f.id}/offsets`); const e = l.entries.find(x => /Toplamı/.test(x.note)); if (!e) throw new Ret(0, "aday-yok", ""); await iste(p, "post", `invoices/${f.id}/offsets`, { counterType: "entry", counterId: e.id, amount: String(tutar), date: g(gun) }); }];
const tf = (gun, tutar, n, ilk) => A.fatura(gun, tutar, "", { taksit: n, ilk });
const H = {
  // iki yeni yıl iadesi, ilki iptal; ikincisinin kapattığı taksit
  M1: [tf("10.11", 600, 3, "10.01"), A.iade("08.01", 0, 200), A.iade("09.01", 0, 50), A.iadeIptal("12.01", 0)],
  // iki iade iptalsiz; araya tahsilat / tahsilat silinmesi
  M2: [tf("10.11", 600, 3, "10.01"), A.karttan("07.01", 0, 1, 200), A.iade("09.01", 0, 50), A.kpSil("12.01", 0)],
  M3: [tf("10.11", 600, 3, "10.01"), A.iade("09.01", 0, 50), A.karttan("12.01", 0, 1, 170)],
  M4: [tf("10.11", 600, 3, "10.01"), A.cek("12.12", 200, "15.01", { plan: 0, no: 1 }), A.iade("08.01", 0, 50), A.cekIs("12.01", 0, "bounce")],
  M5: [A.kart("10.11", 3, 200, "10.01"), A.cek("12.12", 200, "15.01", { plan: 0, no: 1 }), A.cekIs("12.01", 0, "bounce")],
  M6: [tf("10.11", 600, 3, "10.01"), A.karttan("07.01", 0, 0, 200), A.iade("09.01", 0, 50), A.kpDuzenle("12.01", 0, 100, "07.01")],
  M7: [A.fatura("10.11", 500, "10.12"), A.kayit("20.12", "in", 200), A.fatura("08.01", 150, "20.01", { tur: "purchase" }), ozetMahsup("09.01", 150)],
};
const okumalar = ["11.01", "12.01", "13.01", "15.02"];
const bootIle = process.env.SURUM ? bootEski : undefined; const S = {}; // atla
const ek = bootIle ? { bootIle } : {};
const yn = process.env.YENILESIZ ? {} : { "13.01": ({ side, company }) => yenile(side, company) };
const i = await yurut({ devirli: false, hucreler: H, okumalar, ...ek }); const d = await yurut({ devirli: true, hucreler: H, okumalar, yenileler: yn, ...ek });
writeFileSync(`/root/destek-ortam/dk-para-3/${process.env.CIKTI || "kucuk"}.json`, JSON.stringify({ i, d }, null, 1));
console.log(JSON.stringify(d.yenile).slice(0, 1200), JSON.stringify(i.mutabakat), JSON.stringify(d.mutabakat));
for (const no in H) i.yanit[no].forEach((x, n) => { if (x !== d.yanit[no][n] || !/tamam/.test(x)) console.log(`YANIT ${no}: ikiz ${x} | devirli ${d.yanit[no][n]}`); });
