// Ç3'ün ön denetim nedenleri: 2026'da bankaya verilen çek devredilir, 2027'de bankadan geri alınır (ya da tahsil edilir / karşılıksız çıkar) → 31.12.2027 devrinin ön denetimi ne diyor?
import { boot, saat, dosyaAc, yurut, fat, liveOf, read } from "./ortak-kabul.mjs";
const KOK = process.env.KOK; const { previewOf } = await import(`${KOK}/test/fixtures/devir-d4b1-ortak.mjs`);
const s = saat("2026-10-01"), side = await boot({ now: s.now }), api = side.api;
const cek = (g, t, vade) => [g, async (p, o) => { o.cek = (await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(t), issueDate: g, dueDate: vade, serialNo: "C-1", bank: "Ziraat", drawer: "Keşideci" }))).id; }];
const eylem = (g, action) => [g, async (p, o) => p.ok(action, api.post(p.w(`cheques/${o.cek}/actions`), { action, date: g, ...(action === "bank-deposit" ? { bankAccountId: o.banka } : {}) }))];
const ilk = [fat("f", "2026-12-01", 800, "2027-02-10"), cek("2026-12-05", 500, "2028-02-10"), eylem("2026-12-20", "bank-deposit")];
const SON = { geri: eylem("2027-03-01", "bank-withdraw"), tahsil: eylem("2027-03-01", "collect"), karsiliksiz: eylem("2027-03-01", "bounce"), durur: null };
const ds = {}, H = {};
for (const [ad, son] of Object.entries(SON)) { H[ad] = { ad, adim: [...ilk, ...(son ? [son] : [])] }; const d = ds[ad] = await dosyaAc(api, ad, { [ad]: H[ad] }, { devir: { "2027-01-05": "2026-12-31" } }), p = d.p; await api.post(p.w("bank/setup/dismiss"), {}); await p.ok("banka", api.post(p.w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } })); d.O[ad].banka = read(liveOf(side, d.co), "SELECT id FROM bank_accounts")[0].id; }
await yurut({ s, api, H, dosyalar: ds });
s.gun("2028-01-05");
for (const ad in ds) {
  const d = ds[ad];
  console.log(`== ${ad}`, d.durdu || "");
  const on = await previewOf(api, { company: d.co, cutoff: "2027-12-31", option: "borc-alacak" });
  const N = on.result?.nedenler || on.nedenler || on.result?.preflight?.nedenler || [];
  console.log("durum", on.state, Object.keys(on.result || on).join(","));
  const yaz = x => typeof x === "object" && x ? (x.seviye ? `[${x.seviye}] ${x.kod}: ${x.neOldu} | ${x.neden}` : "") : String(x);
  const gez = (v, yol = "") => { if (Array.isArray(v)) v.forEach((x, i) => gez(x, `${yol}[${i}]`)); else if (v && typeof v === "object") { if (v.seviye && v.kod) console.log("  ", yaz(v).slice(0, 900)); else for (const k in v) gez(v[k], `${yol}.${k}`); } };
  gez(on);
}
process.exit(0);
