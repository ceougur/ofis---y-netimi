// node g.mjs <yeni|eski|s253|deneme> <devirli|ikiz> <çıktı> <tohum:adet> — öbür serilerde OLMAYAN işlemler: taksite BAĞLI tahsilat, Taksit İadesi, kartın çeki + karşılıksız, satış iadesi;
// şüpheli kayıtla / kayıtsız, taksit değişiklikleriyle karışık. Her adımın yanıtı yazılır (ders 3); iki dosyanın yanıtları ayrıca karşılaştırılır (g-kiyas.py).
import { writeFileSync } from "node:fs";
import { ac, devret, geciciKlasor, gorunum, islemler, saat, temizle, rastgele, gunYap } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, tur, cikti, ras] = process.argv.slice(2);
const [T, N] = ras.split(":").map(Number);
function uret(seed, no) {
  const z = rastgele(seed * 100003 + no * 7919); const A = []; const n = z.sans(0.35) ? 2 : 1; const KG = [5, 10, 15, 20, 25];
  const gunler = []; while (gunler.length < 11) { const g = z.tam(1, 27); if (!gunler.includes(g)) gunler.push(g); } gunler.sort((a, b) => a - b); let gi = 0; const g = () => gunYap(2026, 12, gunler[Math.min(gi++, 10)]);
  let top = 0; const digeri = () => { const t = z.tam(1, 8) * 50; top += t; A.push(z.sans(0.75) ? { gun: g(), op: "fatura", fiyat: t, vade: gunYap(2027, z.tam(1, 8), z.sec([7, 12, 17, 22, 27])) } : { gun: g(), op: "borc", tutar: t }); };
  const kartOp = (i, y) => z.sec([{ op: "bagli", sira: z.tam(0, 3), tutar: z.tam(1, 6) * 50 }, { op: "karttan", tutar: z.tam(1, 5) * 50 }, { op: "kiade", tutar: z.tam(1, 4) * 50 }, { op: "cek", sira: z.sans(0.5) ? z.tam(0, 3) : -1, tutar: z.tam(1, 4) * 50 }].slice(0, y ? 4 : 2).map(x => ({ i, ...x })));
  if (z.sans(0.35)) digeri();
  for (let i = 0; i < n; i += 1) {
    const count = z.tam(2, 4); const t = count * z.sec([100, 150, 200]); top += t; const kt = z.sec(["elle", "fatura", "fatura"]);
    A.push({ gun: g(), op: "kart", i, t: kt, count, ilk: gunYap(2027, z.tam(1, 8), z.sec(KG)), toplam: t, fiyat: kt === "fatura" ? t / count : 0, ay: z.sec([1, 1, 2]) });
    if (z.sans(0.45)) { const o = kartOp(i, 0); if (o.tutar < t - 50) { A.push({ gun: g(), ...o }); top -= o.tutar; } }
  }
  if (z.sans(0.25)) { const t = z.tam(1, 4) * 50; if (t < top - 100) { A.push({ gun: g(), op: "in", tutar: t }); top -= t; } }
  if (z.sans(0.7)) A.push({ gun: g(), op: "supheli", tutar: Math.max(50, Math.min(top - 50, z.tam(1, 10) * 50)) });
  if (z.sans(0.2)) digeri();
  const S = []; const nOp = z.tam(2, 5);
  for (let j = 0; j < nOp; j += 1) {
    const i = z.tam(0, n - 1);
    if (z.sans(0.55)) { const o = kartOp(i, 1); S.push(o); if (o.op === "cek" && z.sans(0.6)) S.push({ op: "don" }); if (o.op === "bagli" && z.sans(0.35)) S.push({ op: "kiade", i, tutar: z.tam(1, 4) * 50 }); }
    else S.push(z.sec([{ op: "siade", i }, { op: "in", tutar: z.tam(1, 6) * 50 }, { op: z.sec(["dagit", "dagit", "vade", "sil", "ekle", "tutar"]), i, count: z.tam(1, 5), ilk: gunYap(2027, z.tam(1, 10), z.sec(KG)), sira: z.tam(0, 3), tutar: z.tam(1, 6) * 50, ay: z.sec([1, 1, 2]) }]));
  }
  const gn = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]; S.forEach((s, j) => A.push({ gun: gunYap(2027, 1, gn[Math.min(j, 13)]), ...s }));
  if (z.sans(0.3)) A.push({ gun: z.sec(["2027-01-25", "2027-03-01"]), op: "coz" });
  return A;
}
const s = saat("2026-01-02"); const kok = geciciKlasor();
const ELLE = process.env.ELLE ? JSON.parse(process.env.ELLE) : null; // elle: [[adım, …], …] — tohum yalnız ad
const O = Array.from({ length: ELLE ? ELLE.length : N }, (_, i) => ({ ad: `Cari ${T}-${String(i).padStart(3, "0")}x`, no: i, adim: ELLE ? ELLE[i] : uret(T, i), k: [], f: [], od: [], yeniOd: 1 }));
const side = await ac(kod, kok, s.now); const son = { adim: {}, oku: {}, mutabakat: {}, meta: {} };
const kisa = r => (r.status >= 200 && r.status < 300 ? "ok" : `${r.status} ${r.data?.code || ""}`);
try {
  const company = (await side.api.post("/api/companies", { name: "G" })).data.company.id; const p = islemler(side.api, company); const api = side.api; const w = p.w;
  async function adim(o, a, gun) {
    const kartId = o.k[a.i];
    if (a.op === "coz") { const l = await p.ok("ş", api.get(w(`accounts/${o.C}/doubtful`))); const x = (l.records || []).find(y => y.status === "open"); return x ? kisa(await api.post(w(`accounts/${o.C}/doubtful/${x.id}/release`), { date: gun, reason: "other", note: "x" })) : "yok"; }
    if (a.op === "don") { if (!o.cek) return "yok"; const r = await api.post(w(`cheques/${o.cek}/actions`), { action: "bounce", date: gun }); o.cek = ""; return kisa(r); }
    if (a.op === "siade") {
      const f = o.f[a.i]; if (!f) return "yok";
      return kisa(await api.post(w("invoices"), { kind: "sale_return", accountId: o.C, originalId: tur === "devirli" && gun > "2026-12-31" ? `arsiv:2026:${f.id}` : f.id, issueDate: gun, lines: [{ originLineId: f.line, name: "Hizmet", qty: 1, unitPrice: f.fiyat, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
    }
    if (a.op === "bagli" || a.op === "cek") {
      const { items } = await p.ok("kart", api.get(w(`plans/${kartId}`))); const it = a.sira < 0 || !items.length ? null : items[a.sira % items.length];
      if (a.op === "bagli") return it ? kisa(await api.post(w(`plans/${kartId}/entries`), { kind: "in", amount: String(a.tutar), method: "cash", date: gun, itemId: it.id, overpay: true, similarOk: true, cashForce: true })) : "taksit yok";
      const r = await api.post(w("cheques"), { direction: "in", instrument: "cheque", amount: String(a.tutar), issueDate: gun, dueDate: "2027-02-01", drawer: "Keşideci", serialNo: `G${o.no}-${gun}`, bank: "Ziraat", planId: kartId, ...(it ? { itemId: it.id } : {}), overpay: true });
      if (r.status < 300) o.cek = r.data.id || r.data.cheque?.id; return kisa(r);
    }
    if (a.op === "kiade") return kisa(await api.post(w(`plans/${kartId}/entries`), { kind: "out", amount: String(a.tutar), method: "cash", date: gun, similarOk: true, cashForce: true }));
    return uygula(p, o, { ...a, gun });
  }
  s.gun("2026-12-01"); for (const o of O) { o.C = await p.cari(o.ad); await p.ok("telefon", api.put(w(`accounts/${o.C}`), { name: o.ad, type: "customer", phone: "05321234567" })); }
  const OKU = ["2027-01-05", "2027-01-20", "2027-02-20", "2027-03-20", "2027-04-21", "2027-06-21"];
  for (const gun of [...new Set([...O.flatMap(o => o.adim.map(a => a.gun)), ...OKU, ...(process.env.KILITGUN ? [process.env.KILITGUN] : [])])].sort()) {
    s.gun(gun); if (gun === "2027-01-05" && tur === "devirli") await devret(api, company, "2026-12-31");
    if (process.env.KILITGUN && gun === process.env.KILITGUN) await p.kilit(new Date(Date.parse(`${gun}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)); // Dönem Kilidi: önceki güne kadar
    for (const o of O) for (const a of o.adim) if (a.gun === gun) (son.adim[o.ad] ||= []).push(`${gun} ${a.op}${a.i === undefined ? "" : a.i}${a.sira === undefined ? "" : `#${a.sira}`} ${a.tutar ?? ""} ${await adim(o, a, gun)}`);
    if (OKU.includes(gun)) { son.oku[gun] = await gorunum(p, O); const m = await p.ok("m", api.get(w("ledger/integrity"))); son.mutabakat[gun] = m.ok ? "ok" : `BOZUK ${JSON.stringify(m.checks.filter(c => c.ok === false)).slice(0, 400)}`; }
  }
  for (const o of O) son.meta[o.ad] = { adim: o.adim };
  writeFileSync(cikti, JSON.stringify(son)); console.log("TAMAM", kod, tur, ras, JSON.stringify(son.mutabakat).slice(0, 700));
} catch (e) { console.log("HATA", kod, tur, e.stack.slice(0, 1500)); process.exitCode = 1; } finally { await side.kapat().catch(() => {}); temizle(kok); }
