// (b) iki pencereden Bitir; kilitle eşzamanlı Bitir; Bitir sürerken oturum adresi; Vazgeç; arka arkaya iki yenileme; K sonrası kayıtla durma → yeniden kilit → Bitir; bakımda KDV.
import { existsSync } from "node:fs";
import path from "node:path";
import { K, ac, adim, veri, takas, raporlar, donmus, fark, at, oturum, yenileBaslat, bitir, arsivOf, liveOf, acilislar, kapat, nedenMetni, read, Y, F } from "./ortak.mjs";
const cari = async s => (await s.api.get(at("/api/workspace/accounts?limit=50", s.company))).data;
const bak = async s => ((d => (d.items || d.accounts || d.rows).map(r => `${r.name}=${r.balance}`).join(" "))(await cari(s)));
const kilitOf = f => read(f, "SELECT value FROM settings WHERE key='ledger.lockedUntil'")[0]?.value;
const mut = async (s, ek = "") => { const r = (await s.api.get(at("/api/workspace/ledger/integrity", s.company) + ek)).data; return `${r.ok} ${JSON.stringify((r.failures || []).map(f => f.name))} ${JSON.stringify((r.checks || []).filter(c => /Donmuş/.test(c.name)).map(c => [c.name, c.ok]))}`; };
async function hazir(ad) { const s = await ac(ad); const ids = await veri(s); const d = await takas(s.api, { company: s.company }); if (d.job.state !== "done") throw new Error(nedenMetni(d.job)); return { s, ids }; }
{
  console.log("== A: kilitle eşzamanlı iki Bitir + oturum adresine istek");
  const { s, ids } = await hazir("A");
  const job = await yenileBaslat(s.api, s.company);
  await adim(s, ids, job, ["kilit", "2026-12-29"]);
  await adim(s, ids, job, ["borc", 900]);
  const p = s.api.put(oturum("/api/admin/period-lock", s.company, job), { lockedUntil: K });
  const [k, b1, b2] = await Promise.all([p, s.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {}), s.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {})]);
  console.log("kilit", k.status, k.data?.lockedUntil || k.data?.error, "| bitir", b1.status, b1.data.state || b1.data.error, "|", b2.status, b2.data.state || b2.data.error);
  const ist = [];
  for (let i = 0; i < 6; i += 1) { const r = await s.api.get(oturum("/api/workspace/accounts?limit=5", s.company, job)); ist.push(r.status); const w = await s.api.post(oturum("/api/workspace/cash", s.company, job), { kind: "out", amount: "1", date: "2026-12-31", description: "x" }); ist.push(`${w.status}:${w.data.code || ""}`); }
  console.log("Bitir sürerken oturum istekleri", ist.join(" "));
  const son = await Y.yenileBekle(s.api, job.id);
  console.log("son", son.state, nedenMetni(son).slice(0, 700), await bak(s), "arşiv kilit", kilitOf(arsivOf(s)));
  if (son.state === "oturum") { const q = await bitir(s.api, son); console.log("yeniden Bitir", q.state, nedenMetni(q).slice(0, 400), await bak(s)); }
  console.log("mutabakat yeni yıl", await mut(s), "\n  arşiv", await mut(s, "&hofArchive=2026"));
}
{
  console.log("== B: kilit değişti → Vazgeç → iki yenileme arka arkaya, ikisinde de kilit");
  const { s, ids } = await hazir("B");
  const once = [F.fileSha(arsivOf(s)), kilitOf(liveOf(s))];
  let job = await yenileBaslat(s.api, s.company);
  await adim(s, ids, job, ["kilit", "2026-12-29"]); await adim(s, ids, job, ["borc", 999]); await adim(s, ids, job, ["kilit", K]);
  const v = await s.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
  console.log("vazgeç", v.data.state, "arşiv aynı", F.fileSha(arsivOf(s)) === once[0], await bak(s));
  for (const [tutar, gun] of [[900, "2026-12-29"], [950, "2026-11-30"], [975, "2026-12-29"]]) {
    job = await yenileBaslat(s.api, s.company);
    await adim(s, ids, job, ["kilit", gun]); await adim(s, ids, job, ["borc", tutar]); if (tutar === 950) await adim(s, ids, job, ["gider", 40, "2026-12-15"]);
    await adim(s, ids, job, ["kilit", K]);
    const r = await bitir(s.api, job);
    console.log("yenileme", tutar, r.state, nedenMetni(r).slice(0, 500), await bak(s), "| arşiv kilit", kilitOf(arsivOf(s)), "\n  yeni yıl", await mut(s), "\n  arşiv", await mut(s, "&hofArchive=2026"));
    const kay = donmus(path.join(path.dirname(arsivOf(s)), "devir-kaynagi.sqlite"));
    console.log("  kaynak koşu", JSON.stringify(kay.kosu.map(x => [x.no, x.kind, x.state, x.through])), "bayat", kay.bayat);
  }
  // kâhin: 975 + gider 40 devirden önce
  const kh = await ac("KahinB"); const kid = await veri(kh);
  for (const x of [["kilit", "2026-11-30"], ["borc", 975], ["gider", 40, "2026-12-15"], ["kilit", K]]) await adim(kh, kid, null, x);
  await takas(kh.api, { company: kh.company });
  console.log("kâhin farkı açılış", JSON.stringify(fark(acilislar(liveOf(kh)), acilislar(liveOf(s)))), "arşiv", JSON.stringify(fark(donmus(arsivOf(kh)).satir, donmus(arsivOf(s)).satir)).slice(0, 600));
}
{
  console.log("== C: Bitir KDV mahsubu / K sonrası kayıtla durur → dondurma bitmiş; kilit yeniden, düzelt, yeniden Bitir");
  const s = await ac("C");
  const ids = await Y.yenileVerisi(s.api, s.company);
  await adim(s, ids, null, ["kilit", K]);
  const d = await takas(s.api, { company: s.company });
  console.log("devir", d.job.state);
  const job = await yenileBaslat(s.api, s.company);
  const o = p => oturum(p, s.company, job);
  await adim(s, ids, job, ["kilit", "2026-11-30"]);
  const geri = await s.api.post(o(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`), {});
  const f = await s.api.post(o("/api/workspace/invoices"), { kind: "sale", accountId: ids.c3, issueDate: "2026-12-20", lines: [{ name: "Ek Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-20" }, force: true });
  await adim(s, ids, job, ["kilit", K]);
  console.log("mahsup geri", geri.status, "fatura", f.status);
  // bekleyen dondurmayla ekran ve işlem: hepsi yanıt veriyor mu
  for (const p of ["/api/workspace/ledger", "/api/workspace/ledger/integrity", "/api/workspace/financial-statements/balance-sheet?date=2026-12-31", "/api/workspace/report-center/acik-faturalar", "/api/workspace/tax/summary?from=2026-12-01&to=2026-12-31", "/api/workspace/ledger/lock"]) { const r = await s.api.get(o(p)); console.log("  GET", p, r.status, r.status === 200 ? "" : r.data.error); }
  const red = await s.api.post(o("/api/workspace/tax/vat-offset"), { month: "2026-12" });
  console.log("  bekleyen dondurma + kilitliyken KDV mahsubu:", red.status, red.data.code, String(red.data.error).slice(0, 500));
  let r = await bitir(s.api, job);
  console.log("Bitir 1", r.state, "\n", nedenMetni(r));
  console.log("nereye", JSON.stringify((r.nedenler || []).map(n => n.nereye)));
  const l = await s.api.get(o("/api/workspace/ledger/lock"));
  console.log("yeniden açılan oturum kilit", l.data.lockedUntil, "donmuş", l.data.frozenThrough, "bekleyen", JSON.stringify(l.data.freeze?.pending));
  await adim(s, ids, job, ["kilit", "2026-11-30"]);
  const m = await s.api.post(o("/api/workspace/tax/vat-offset"), { month: "2026-12" });
  await adim(s, ids, job, ["kilit", K]);
  r = await bitir(s.api, job);
  console.log("mahsup", m.status, "Bitir 2", r.state, nedenMetni(r).slice(0, 800), await bak(s), "\n  yeni yıl", await mut(s), "\n  arşiv", await mut(s, "&hofArchive=2026"));
  // kâhin
  const kh = await ac("KahinC"); const kid = await Y.yenileVerisi(kh.api, kh.company);
  await kh.api.post(at(`/api/workspace/tax/vat-offset/${kid.mahsup}/reverse`, kh.company), {});
  await kh.api.post(at("/api/workspace/invoices", kh.company), { kind: "sale", accountId: kid.c3, issueDate: "2026-12-20", lines: [{ name: "Ek Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-20" }, force: true });
  await kh.api.post(at("/api/workspace/tax/vat-offset", kh.company), { month: "2026-12" });
  await adim(kh, kid, null, ["kilit", K]);
  const kd = await takas(kh.api, { company: kh.company });
  console.log("kâhin", kd.job.state, "açılış farkı", JSON.stringify(fark(acilislar(liveOf(kh)), acilislar(liveOf(s)))));
}
await kapat(); process.exit(0);
