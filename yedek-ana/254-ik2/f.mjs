// node f.mjs <yeni|eski|s253|deneme> <devirli|ikiz> <çıktı> [tohum:adet] — şüpheli pay ile KARIŞIK borç (kart + fatura / Borç Yaz): kart devirden sonra değişince Gecikmiş ve satırlar
import { writeFileSync } from "node:fs";
import { ac, devret, geciciKlasor, gorunum, islemler, saat, temizle, rastgele, gunYap } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, tur, cikti, ras = ""] = process.argv.slice(2);
const kart = (i, gun, count, ilk, toplam, t = "elle") => ({ gun, op: "kart", i, t, count, ilk, toplam, fiyat: t === "fatura" ? toplam / count : 0, ay: 1 });
const sup = (gun, tutar) => ({ gun, op: "supheli", tutar }); const inn = (gun, tutar) => ({ gun, op: "in", tutar }); const coz = gun => ({ gun, op: "coz" });
const fat = (gun, fiyat, vade) => ({ gun, op: "fatura", fiyat, vade }); const borc = (gun, tutar) => ({ gun, op: "borc", tutar });
const dagit = (gun, i, count, ilk) => ({ gun, op: "dagit", i, count, ilk, ay: 1 }); const vade = (gun, i, sira, ilk) => ({ gun, op: "vade", i, sira, ilk });
const K3 = kart(0, "2026-12-04", 3, "2027-05-05", 300);
const ELLE = {
  F0: [K3, fat("2026-12-05", 200, "2027-04-12"), sup("2026-12-10", 150), vade("2027-01-11", 0, 2, "2027-02-05")], // şüpheli faturada, taksit onun önüne gelir
  F1: [K3, fat("2026-12-05", 200, "2027-04-12"), sup("2026-12-10", 150), dagit("2027-01-11", 0, 3, "2027-02-05")],
  F2: [K3, fat("2026-12-05", 200, "2027-05-20"), sup("2026-12-10", 150), vade("2027-01-11", 0, 2, "2027-02-05")], // şüpheli kart + faturada
  F3: [K3, fat("2026-12-05", 200, "2027-05-20"), sup("2026-12-10", 250), dagit("2027-01-11", 0, 3, "2027-08-05")], // taksitler faturanın arkasına
  F4: [K3, fat("2026-12-05", 200, "2027-02-12"), sup("2026-12-10", 100), dagit("2027-01-11", 0, 3, "2027-01-25")],
  F5: [K3, borc("2026-12-05", 200), sup("2026-12-10", 150), dagit("2027-01-11", 0, 3, "2027-02-05")], // faturasız borç (vadesi günü)
  F6: [borc("2026-12-02", 200), K3, sup("2026-12-10", 250), { gun: "2027-01-11", op: "sil", i: 0, sira: 1 }],
  F7: [K3, sup("2026-12-10", 150), fat("2026-12-15", 200, "2027-02-12"), dagit("2027-01-11", 0, 3, "2027-02-05")], // fatura şüpheli kaydından SONRA
  F8: [K3, fat("2026-12-05", 200, "2027-04-12"), sup("2026-12-10", 150), vade("2027-01-11", 0, 2, "2027-02-05"), coz("2027-02-01")],
  F9: [K3, fat("2026-12-05", 200, "2027-04-12"), sup("2026-12-10", 150), inn("2027-01-08", 100), vade("2027-01-11", 0, 2, "2027-02-05")],
  F10: [K3, kart(1, "2026-12-06", 2, "2027-03-05", 200), fat("2026-12-07", 200, "2027-04-12"), sup("2026-12-10", 250), dagit("2027-01-11", 0, 3, "2027-02-05")],
  F11: [kart(0, "2026-12-04", 3, "2027-05-05", 300, "fatura"), fat("2026-12-05", 200, "2027-04-12"), sup("2026-12-10", 150), dagit("2027-01-11", 0, 3, "2027-02-05")],
  F12: [K3, fat("2026-12-05", 200, "2027-04-12"), sup("2026-12-10", 150)], // dokunulmamış
  F13: [K3, fat("2026-12-05", 200, "2027-04-12"), sup("2026-12-10", 150), { gun: "2027-01-11", op: "ekle", i: 0, tutar: 100, ilk: "2027-02-05" }],
  F14: [kart(0, "2026-12-04", 3, "2027-01-15", 300), fat("2026-12-05", 200, "2027-03-05"), sup("2026-12-10", 170), dagit("2027-01-11", 0, 3, "2027-05-15")], // K'de payı OLMAYAN fatura kartın önüne geçer
  F15: [kart(0, "2026-12-04", 3, "2027-01-15", 300), borc("2026-12-05", 200), sup("2026-12-10", 270), dagit("2027-01-11", 0, 3, "2027-05-15")],
  F16: [kart(0, "2026-12-04", 3, "2027-01-15", 300), kart(1, "2026-12-05", 2, "2027-03-05", 200), sup("2026-12-10", 170), dagit("2027-01-11", 0, 3, "2027-05-15")],
  F17: [kart(0, "2026-12-01", 2, "2027-06-10", 600), inn("2026-12-02", 100), kart(1, "2026-12-03", 2, "2027-02-05", 600), sup("2026-12-10", 200), { gun: "2027-01-11", op: "sil", i: 1, sira: 0 }], // payın taksiti silinir, öbür kartta 100 boş yer
  F18: [kart(0, "2026-12-01", 2, "2027-06-10", 600), inn("2026-12-02", 300), kart(1, "2026-12-03", 2, "2027-02-05", 600), sup("2026-12-10", 200), { gun: "2027-01-11", op: "sil", i: 1, sira: 0 }], // öbür kartta 300 boş yer
  F19: [kart(0, "2026-12-01", 2, "2027-06-10", 600), inn("2026-12-02", 100), kart(1, "2026-12-03", 2, "2027-02-05", 600), sup("2026-12-10", 200), { gun: "2027-01-11", op: "tutar", i: 1, sira: 0, tutar: 100 }], // payın taksiti küçülür
  F20: [kart(0, "2026-12-03", 1, "2027-05-05", 300), fat("2026-12-04", 200, "2027-05-05"), sup("2026-12-10", 100), inn("2027-01-08", 100)], // eşit vade: yalnız kartta pay
  F21: [fat("2026-12-03", 200, "2027-05-05"), kart(0, "2026-12-04", 1, "2027-05-05", 300), sup("2026-12-10", 100), inn("2027-01-08", 100)], // eşit vade: yalnız faturada pay
  F22: [K3, sup("2026-12-10", 150), { gun: "2027-01-12", op: "alis", tutar: 80 }], // kalıcı test K13: alış en eski taksitten netleşir mi (devirsizde, 2.5.3'te)
};
function uret(seed, no) {
  const z = rastgele(seed * 100003 + no * 7919); const A = []; const n = z.sans(0.3) ? 2 : 1; const KG = [5, 10, 15, 20, 25];
  const gunler = []; while (gunler.length < 9) { const g = z.tam(1, 27); if (!gunler.includes(g)) gunler.push(g); } gunler.sort((a, b) => a - b); let gi = 0; const g = () => gunYap(2026, 12, gunler[Math.min(gi++, 8)]);
  let top = 0; const digeri = () => { const t = z.tam(1, 8) * 50; top += t; if (z.sans(0.75)) A.push(fat(g(), t, gunYap(2027, z.tam(1, 8), z.sec([7, 12, 17, 22, 27])))); else A.push(borc(g(), t)); };
  if (z.sans(0.4)) digeri();
  for (let i = 0; i < n; i += 1) { const count = z.tam(2, 4); const t = count * z.sec([100, 150, 200]); top += t; A.push({ gun: g(), op: "kart", i, t: z.sec(["elle", "fatura", "fatura"]), count, ilk: gunYap(2027, z.tam(1, 8), z.sec(KG)), toplam: t, fiyat: 0, ay: z.sec([1, 1, 2]) }); A.at(-1).fiyat = A.at(-1).t === "fatura" ? t / count : 0; if (z.sans(0.35)) digeri(); }
  if (z.sans(0.3)) { const t = z.tam(1, 4) * 50; if (t < top - 100) { A.push(inn(g(), t)); top -= t; } }
  A.push(sup(g(), Math.max(50, Math.min(top - 50, z.tam(1, 12) * 50)))); if (z.sans(0.25)) digeri();
  const S = []; const nOp = z.tam(1, 3);
  for (let j = 0; j < nOp; j += 1) S.push({ op: z.sec(["dagit", "dagit", "vade", "vade", "sil", "ekle", "tutar"]), i: z.tam(0, n - 1), count: z.tam(1, 5), ilk: gunYap(2027, z.tam(1, 10), z.sec(KG)), sira: z.tam(0, 3), tutar: z.tam(1, 6) * 50, ay: z.sec([1, 1, 2]) });
  if (z.sans(0.3)) S.splice(z.tam(0, S.length), 0, { op: "in", tutar: z.tam(1, 6) * 50 });
  const gn = [7, 8, 11, 12, 13, 14]; S.forEach((s, j) => A.push({ gun: gunYap(2027, 1, gn[j]), ...s }));
  if (z.sans(0.35)) A.push(coz(z.sec(["2027-01-25", "2027-03-01"]))); if (z.sans(0.15)) A.push(inn("2027-03-02", z.tam(1, 5) * 50));
  return A;
}
const [T, N] = ras ? ras.split(":").map(Number) : [0, 0];
const H = ras ? Object.fromEntries(Array.from({ length: N }, (_, i) => [`${T}-${String(i).padStart(3, "0")}`, uret(T, i)])) : ELLE;
const s = saat("2026-01-02"); const kok = geciciKlasor(); const O = Object.entries(H).map(([ad, adim]) => ({ ad: `Cari ${ad}x`, adim, k: [], f: [], od: [], yeniOd: 1 }));
const side = await ac(kod, kok, s.now); const son = { adim: {}, oku: {}, mutabakat: {}, meta: {} };
try {
  const company = (await side.api.post("/api/companies", { name: "F" })).data.company.id; const p = islemler(side.api, company);
  s.gun("2026-12-01"); for (const o of O) { o.C = await p.cari(o.ad); await p.ok("telefon", side.api.put(p.w(`accounts/${o.C}`), { name: o.ad, type: "customer", phone: "05321234567" })); }
  const OKU = ["2027-01-05", "2027-01-20", "2027-02-20", "2027-03-20", "2027-04-21", "2027-06-21"];
  for (const gun of [...new Set([...O.flatMap(o => o.adim.map(a => a.gun)), ...OKU])].sort()) {
    s.gun(gun); if (gun === "2027-01-05" && tur === "devirli") await devret(side.api, company, "2026-12-31");
    for (const o of O) for (const a of o.adim) if (a.gun === gun) {
      let r; if (a.op === "coz") { const l = await p.ok("ş", side.api.get(p.w(`accounts/${o.C}/doubtful`))); const x = (l.records || l.items || l).find(y => (y.remaining ?? y.remainingAmount ?? 1) > 0); r = x ? `${(await side.api.post(p.w(`accounts/${o.C}/doubtful/${x.id}/release`), { date: gun, reason: "ödeyecek", note: "ödeyecek" })).status}` : "kayıt yok"; }
      else if (a.op === "alis") r = `${(await side.api.post(p.w("invoices"), { kind: "purchase", accountId: o.C, issueDate: gun, dueDate: "2027-06-01", serialNo: `ALIS-${o.ad}`, number: `ALIS-${o.no ?? o.ad}`, lines: [{ name: "Mal", qty: 1, unitPrice: a.tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })).status}`;
      else r = await uygula(p, o, a);
      (son.adim[o.ad] ||= []).push(`${gun} ${a.op} ${r}`); }
    if (OKU.includes(gun)) { son.oku[gun] = await gorunum(p, O); son.mutabakat[gun] = (await p.ok("m", side.api.get(p.w("ledger/integrity")))).ok ? "ok" : "BOZUK"; }
  }
  for (const o of O) son.meta[o.ad] = { dokun: true, et: ["supheli"], adim: o.adim };
  writeFileSync(cikti, JSON.stringify(son)); console.log("TAMAM", kod, tur, ras, JSON.stringify(son.mutabakat));
} catch (e) { console.log("HATA", kod, tur, e.stack.slice(0, 1500)); process.exitCode = 1; } finally { await side.kapat().catch(() => {}); temizle(kok); }
