// 2.5.5 sorularındaki örneklerin BUGÜNKÜ programda doğrulanması (ana oturum). Kullanım: node dene.mjs <kök>
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const kok = process.argv[2], al = p => import(pathToFileURL(path.join(kok, p)).href);
const { boot } = await al("test/banka-210-ortak.mjs"); const { islemler, saat } = await al("test/fixtures/para-254-ortak.mjs");
const s = saat("2026-02-10"), side = await boot({ now: s.now }), api = side.api;
const co = (await api.post("/api/companies", { name: "Soru" })).data.company.id, p = islemler(api, co), A = { rest: "open" };
const yaz = (ad, v) => console.log(ad, "=>", typeof v === "string" ? v : JSON.stringify(v));
const dene = async (ad, f) => { try { yaz(ad, await f()); } catch (e) { yaz(ad, "RED " + String(e.message).slice(0, 420)); } };
const kdvli = async (C, gun, matrah, payment = A) => (await p.ok("fatura", api.post(p.w("invoices"), { kind: "sale", accountId: C, issueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: matrah, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], ...payment }, force: true, cashForce: true }))).id;
const mizan = async (to, kodlar) => { const t = (await p.ok("mizan", api.get(p.w(`ledger?from=2026-01-01&to=${to}`)))).trial.accounts; return Object.fromEntries(kodlar.map(k => [k, (t.find(r => String(r.code) === k) || {}).balance ?? 0])); };
// 2) Şubat faturası, Mart'ta iptal: ekstrede görünür mü?
{ const C = await p.cari("Ekstre"); const f = await kdvli(C, "2026-02-10", 5000); s.gun("2026-03-05"); yaz("2 iptalden önce ekstre", await p.hareketler(C)); yaz("2 iptalden önce 28.02", await mizan("2026-02-28", ["120", "391", "600"]));
  await p.iptal(f); yaz("2 iptalden sonra ekstre", await p.hareketler(C)); yaz("2 iptalden sonra 28.02", await mizan("2026-02-28", ["120", "391", "600"]));
  await dene("3 iptal edilmiş faturayı Sil", async () => { const r = await api.del(p.w(`invoices/${f}`)); return { kod: r.status, yanit: JSON.stringify(r.data).slice(0, 200) }; }); }
// 2b) formda peşin alınmış fatura
{ s.gun("2026-03-05"); const C = await p.cari("Peşin"); const f = await kdvli(C, "2026-02-10", 5000, { cash: [{ method: "cash", amount: "6000", date: "2026-02-10" }], rest: "open" }).catch(e => (yaz("2b peşin biçimi", String(e.message).slice(0, 200)), null));
  if (f) { yaz("2b önce kasa 28.02", await mizan("2026-02-28", ["100", "120"])); await p.iptal(f); yaz("2b sonra kasa 28.02", await mizan("2026-02-28", ["100", "120"])); } }
// 3b) KDV'si mahsup edilmiş ayın faturası doğrudan Sil
{ s.gun("2026-03-06"); const C = await p.cari("Mahsuplu"); const f = await kdvli(C, "2026-02-10", 5000); await dene("3b Şubat mahsubu", async () => (await p.ok("mahsup", api.post(p.w("tax/vat-offset"), { month: "2026-02" }))) && "tamam"); yaz("3b önce 28.02", await mizan("2026-02-28", ["391", "360"]));
  await dene("3b doğrudan Sil", async () => { const r = await api.del(p.w(`invoices/${f}`)); return { kod: r.status, yanit: JSON.stringify(r.data).slice(0, 260) }; }); yaz("3b sonra 28.02", await mizan("2026-02-28", ["391", "360"])); }
// 9) kart 900 + aynı kişiden 100'lük alış
{ s.gun("2026-09-10"); const C = await p.cari("Kart Alış"); const k = await p.kart(C, "2026-09-10", 900, 3, "2026-11-01"); s.gun("2026-09-11"); await p.fatura(C, "2026-09-11", 1, A, { fiyat: 100, kind: "purchase" }); yaz("9 kart + alış", { cari: await p.oku(C), kart: await p.taksitler(k) });
  const D = await p.cari("Kart Alacak"); s.gun("2026-09-12"); const m = await p.kart(D, "2026-09-12", 900, 3, "2026-11-01"); await p.kayit(D, "credit", 100, "2026-09-12"); yaz("9 kart + Alacak Yaz", { cari: await p.oku(D), kart: await p.taksitler(m) }); }
// 7) şüpheli müşteri: 1.000 + 500, 400 iade, hepsi şüpheli, 1.000'lik faturaya bağlı 800
{ s.gun("2026-10-01"); const C = await p.cari("Şüpheli"); const f = await p.fatura(C, "2026-10-01", 10, A, { fiyat: 100 }); s.gun("2026-10-02"); await p.fatura(C, "2026-10-02", 5, A, { fiyat: 100 }); s.gun("2026-10-05"); await p.iade(C, f, "2026-10-05", 4); s.gun("2026-10-06"); await p.supheli(C, 1100, "2026-10-06");
  s.gun("2027-01-05"); await p.kayit(C, "in", 800, "2027-01-05", { invoiceId: f.id });
  const oku = async () => ({ cari: await p.oku(C), mut: (await p.ok("m", api.get(p.w("ledger/integrity")))).checks.filter(c => !c.ok).map(c => c.name) });
  yaz("7 kilitsiz", await oku()); await p.kilit("2026-12-31"); yaz("7 kilitli", await oku()); await p.kilit(""); }
// 1) Aralık faturası Ocak'ta iptal
{ s.gun("2027-01-03"); const C = await p.cari("Yıl Sınırı"); const once = await mizan("2026-12-31", ["600", "391", "120"]); const f = await kdvli(C, "2026-12-28", 5000); const ara = await mizan("2026-12-31", ["600", "391", "120"]); await p.iptal(f); const son = await mizan("2026-12-31", ["600", "391", "120"]); yaz("1 (31.12.2026 mizanı) faturadan önce / fatura varken / Ocak'ta iptalden sonra", [once, ara, son]); }
await side.server.close(); process.exit(0);
