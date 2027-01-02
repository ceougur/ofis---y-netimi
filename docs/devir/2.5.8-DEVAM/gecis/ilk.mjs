// ilk.mjs <ağaç> <klasör> <cari> : geçen dosya açılır, aynı carinin Açık Faturalar'ı art arda ve ufak bir yazımdan sonra okunur
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
const [, , agac, K, no] = process.argv; process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { startTestServer, loginAdmin } = await import(`${agac}/test/helpers.mjs`); const { apiOf } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const d = JSON.parse(readFileSync(`${K}/durum.json`)); const s = saat("2026-12-28"); const kop = `${K}/data9`; if (existsSync(kop)) rmSync(kop, { recursive: true }); cpSync(`${K}/data`, kop, { recursive: true });
const srv = await startTestServer({ dataDir: kop, now: s.now }); const api = apiOf(await loginAdmin(srv)), p = islemler(api, d.company); const o = d.O[no];
const oku = async ad => { const f = await p.acikFaturalar(o.C); const inv = []; for (const x of o.f) { const v = (await api.get(p.w(`invoices/${x.id}`))).data; inv.push(`${v.total ?? v.grandTotal}: açık ${v.open} ${v.payState}`); } const c = (await api.get(p.w(`accounts/${o.C}`))).data; console.log(ad, "| rapor", f.satirlar.map(r => r.kalan / 100), "| fatura", inv.join(" ; "), "| gec", c.totals.overdueDebt, "| kart", (c.plans || []).map(k => k.totals?.remaining ?? k.remaining).join("/")); };
await oku("ilk"); await oku("ikinci"); await p.cari("Başka"); await oku("yazımdan sonra"); for (const g of ["2026-12-29", "2026-12-28", "2027-01-01", "2026-12-28"]) { s.gun(g); await oku(g); }
await srv.close(); rmSync(kop, { recursive: true }); process.exit(0);
