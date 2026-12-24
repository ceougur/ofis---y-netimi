// KABUL — İKİNCİ YIL DEVRİ, BANKADA TAHSİLDEKİ ÇEK (dk-tablo-hesap K-1; `para-2`). İkiz: 31.12.2026 ve 31.12.2027 kilitlenir. Devirli: aynı günlerde programın kendi devri. Beklenen ELLE.
// Ç1: 01.12.2026 fatura 800 (vade 10.02.2027); 05.12'de 500'lük çek (vade 10.02.2028); 20.12'de bankaya tahsile verilir. İki devirden sonra çek hâlâ bankada: cari 800 − 500 = 300; 07.02.2028'de tahsil edilir → banka 500, cari 300.
// Ç2: aynı çek bankaya 2027'de verilir (ilk devirde portföyde). Ç3: 2027'de bankadan geri alınır → ikinci devirde portföyde.
import { boot, saat, dosyaAc, yurut, fat, bitis, guvenli, mutabakat, cariOku, liveOf, read } from "./ortak-kabul.mjs";
const s = saat("2026-10-01"), side = await boot({ now: s.now }), api = side.api;
const cek = (g, t, vade) => [g, async (p, o) => { o.cek = (await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(t), issueDate: g, dueDate: vade, serialNo: "C-1", bank: "Ziraat", drawer: "Keşideci" }))).id; }];
const eylem = (g, action, ek = {}) => [g, async (p, o) => p.ok(action, api.post(p.w(`cheques/${o.cek}/actions`), { action, date: g, ...(action === "bank-deposit" ? { bankAccountId: o.banka } : {}), ...ek }))];
const ilk = [fat("f", "2026-12-01", 800, "2027-02-10"), cek("2026-12-05", 500, "2028-02-10")];
const HUCRE = {
  Ç1: { ad: "2026'da bankaya verilmiş", adim: [...ilk, eylem("2026-12-20", "bank-deposit")], durum: "bankada" },
  Ç2: { ad: "2027'de bankaya verilmiş", adim: [...ilk, eylem("2027-03-01", "bank-deposit")], durum: "bankada" },
  Ç3: { ad: "2026'da verilmiş, 2027'de geri alınmış", adim: [...ilk, eylem("2026-12-20", "bank-deposit"), eylem("2027-03-01", "bank-withdraw")], durum: "portföyde" },
};
const BUGUN_TUTMAZ = ["Ç1-devirli", "Ç1-tahsil-devirli", "Ç1-mutabakat-devirli", "Ç3-devirli", "Ç3-mutabakat-devirli"];
const ds = {};
for (const no in HUCRE) for (const [dosya, ek] of [["ikiz", { kilit: { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31" } }], ["devirli", { devir: { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31" } }]]) {
  const d = ds[`${no}-${dosya}`] = await dosyaAc(api, `${no} ${dosya}`, { [no]: HUCRE[no] }, ek), p = d.p; await api.post(p.w("bank/setup/dismiss"), {});
  await p.ok("banka hesabı", api.post(p.w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }));
  d.O[no].banka = read(liveOf(side, d.co), "SELECT id FROM bank_accounts")[0].id;
}
const gor = {};
const oku = async (d, no) => { const o = d.O[no], p = d.p, c = await cariOku(p, o), [e] = read(liveOf(side, d.co), "SELECT c.status AS durum, (SELECT COUNT(*) FROM cheque_collections k WHERE k.cheque_id = c.id AND k.status = 'pending') AS bankada FROM cheques c"); return `cari ${c.bakiye} · çek ${e.durum === "portfolio" ? (e.bankada ? "bankada" : "portföyde") : e.durum}`; };
await yurut({ s, api, H: HUCRE, dosyalar: ds, gunde: { "2028-01-20": async () => { for (const ad in ds) { const no = ad.slice(0, 2), d = ds[ad]; try { gor[ad] = d.durdu ? `HATA: ${d.durdu}` : d.O[no].ret.length ? `HATA: ${d.O[no].ret.join(" // ")}` : await oku(d, no); } catch (e) { gor[ad] = `HATA: ${e.message}`; } } } } });
s.gun("2028-02-10");
for (const ad in ds) { const no = ad.slice(0, 2); await guvenli(ad, HUCRE[no].ad, `cari 300 · çek ${HUCRE[no].durum}`, () => { if (gor[ad].startsWith("HATA")) throw new Error(gor[ad].slice(6)); return gor[ad]; }); }
for (const dosya of ["ikiz", "devirli"]) {
  const d = ds[`Ç1-${dosya}`], o = d.O.Ç1, p = d.p;
  await guvenli(`Ç1-tahsil-${dosya}`, "iki devirden sonra tahsil edilir: banka · cari", "500 · 300", async () => { if (d.durdu) throw new Error(d.durdu); await p.ok("tahsil", api.post(p.w(`cheques/${o.cek}/actions`), { action: "collect", date: "2028-02-10" })); const b = await p.ok("banka", api.get(p.w("bank/accounts"))); const hesap = (Array.isArray(b) ? b : Object.values(b).find(Array.isArray) || []).find(a => a.id === o.banka) || {}; return `${Number.isFinite(hesap.balanceMinor) ? hesap.balanceMinor / 100 : JSON.stringify(hesap).slice(0, 200)} · ${(await cariOku(p, o)).bakiye}`; });
}
for (const ad in ds) if (/^Ç[13]/.test(ad)) await guvenli(`${ad.slice(0, 2)}-mutabakat${ad.slice(2)}`, "Mutabakat Testi", "yeşil", () => { if (ds[ad].durdu) throw new Error(ds[ad].durdu); return mutabakat(ds[ad].p); });
bitis(BUGUN_TUTMAZ);
