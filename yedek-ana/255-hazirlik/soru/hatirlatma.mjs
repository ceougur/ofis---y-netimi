import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const kok = process.argv[2]; const { bootOH } = await import(pathToFileURL(path.join(kok, "test/odeme-hatirlatma-254-ortak.mjs")).href);
const oh = await bootOH();
for (const [ad, type] of [["Ev Sahibi", "other"], ["Mal Satan", "supplier"], ["Müşteri", "customer"]]) {
  const c = await oh.cari(ad, { type }); await oh.entry(c, { kind: "out", amount: 9000, date: "2026-09-01", method: "cash", note: "Eylül kirası" });
  const k = await oh.kart(c), o = await oh.onizle([c]).catch(e => ({ hata: String(e.message).slice(0, 200) }));
  console.log(ad, type, JSON.stringify({ bakiye: k.totals.balance, gecikmis: k.totals.overdueDebt, kisi: (o.people || []).map(p => ({ durum: p.status ?? p.state, neden: p.reason ?? p.skipReason, tutar: p.amount ?? p.overdue, ...(p.params ? { params: p.params } : {}) })), ham: JSON.stringify(o.people?.[0] ?? o).slice(0, 500) }));
}
process.exit(0);
