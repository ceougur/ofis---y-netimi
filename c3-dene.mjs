// Ç3'ün nedeni: bankada tahsildeki çek devredilir, yeni yılda bankadan geri alınır → Mutabakat ne diyor, ikinci devrin ön denetimi neden durduruyor?
import { boot, saat, dosyaAc, yurut, fat, liveOf, read } from "./ortak-kabul.mjs";
const s = saat("2026-10-01"), side = await boot({ now: s.now }), api = side.api;
const cek = (g, t, vade) => [g, async (p, o) => { o.cek = (await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(t), issueDate: g, dueDate: vade, serialNo: "C-1", bank: "Ziraat", drawer: "Keşideci" }))).id; }];
const eylem = (g, action) => [g, async (p, o) => p.ok(action, api.post(p.w(`cheques/${o.cek}/actions`), { action, date: g, ...(action === "bank-deposit" ? { bankAccountId: o.banka } : {}) }))];
const ilk = [fat("f", "2026-12-01", 800, "2027-02-10"), cek("2026-12-05", 500, "2028-02-10"), eylem("2026-12-20", "bank-deposit")];
const SON = { geri: eylem("2027-03-01", "bank-withdraw"), tahsil: eylem("2027-03-01", "collect"), karsiliksiz: eylem("2027-03-01", "bounce"), durur: null };
for (const [ad, son] of Object.entries(SON)) for (const mod of ["ikiz", "devirli"]) {
  const H = { A: { ad, adim: [...ilk, ...(son ? [son] : [])] } };
  s.gun("2026-10-01");
}
const ds = {}, H = {};
for (const [ad, son] of Object.entries(SON)) { H[ad] = { ad, adim: [...ilk, ...(son ? [son] : [])] }; const d = ds[ad] = await dosyaAc(api, ad, { [ad]: H[ad] }, { devir: { "2027-01-05": "2026-12-31" } }), p = d.p; await api.post(p.w("bank/setup/dismiss"), {}); await p.ok("banka", api.post(p.w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } })); d.O[ad].banka = read(liveOf(side, d.co), "SELECT id FROM bank_accounts")[0].id; }
await yurut({ s, api, H, dosyalar: ds });
s.gun("2027-03-05");
for (const ad in ds) {
  const d = ds[ad], p = d.p, o = d.O[ad];
  console.log(`== ${ad}`, d.durdu || "", o.ret.join(" // "));
  const m = await p.ok("Mutabakat", api.get(p.w("ledger/integrity"))); console.log("Mutabakat:", m.ok ? "YEŞİL" : m.checks.filter(c => c.ok === false).map(c => `${c.name}: ${JSON.stringify(c.detail || c.details || c.message || c.rows || "").slice(0, 400)}`).join(" · "));
  console.log("olay:", JSON.stringify(read(liveOf(side, d.co), "SELECT kind, date, from_status AS f, to_status AS t FROM cheque_events ORDER BY rowid")), "durum:", JSON.stringify(read(liveOf(side, d.co), "SELECT status FROM cheques")), "tahsil:", JSON.stringify(read(liveOf(side, d.co), "SELECT status, given_date, closed_date FROM cheque_collections")));
}
process.exit(0);
