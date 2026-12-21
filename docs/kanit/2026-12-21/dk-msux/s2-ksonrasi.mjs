// Hangi adım K sonrası satıra dokunuyor? Oturumun kopyasında her adımdan sonra programın kendi sessionDiff'i (taban ↔ oturum).
import path from "node:path";
import { existsSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { ac, bitir, dataDirOf, devret, imp, istemci, kapat, K, nedenler, yenileBaslat } from "./ort.mjs";
import { veri } from "./veri.mjs";
const { sessionDiff } = await imp("server/lib/devir/renew.mjs");
const { createStore } = await imp("server/lib/db.mjs");
const bul = (dir, ad) => { for (const n of readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, n.name); if (n.isDirectory()) { const x = bul(p, ad); if (x) return x; } else if (n.name === ad) return p; } return ""; };
const s = await ac("Oturum"); const ids = await veri(s); await devret(s);
const job = await yenileBaslat(s.api, s.company); const c = istemci(s, job);
await c.get("aç", "/api/workspace/ledger/lock");
const ot = bul(dataDirOf(s, s.company), "yenile-kaynak.sqlite"); const tb = path.join(path.dirname(ot), "yenile-taban.sqlite");
const bak = ad => {
  const db = new DatabaseSync(ot, { readOnly: true }); db.exec(`ATTACH '${tb}' AS b`);
  const d = sessionDiff({ sessionStore: createStore(db), K });
  console.log(`\n[${ad}] kSonrasi:`, JSON.stringify(d.kSonrasi), "diğer:", JSON.stringify(Object.fromEntries(Object.entries(d.tablolar).map(([t, r]) => [t, [r.eklenen.length, r.degisen.length, r.silinen.length]]))));
  for (const { tablo } of d.kSonrasi) for (const r of db.prepare(`SELECT 'oturum' AS y, * FROM (SELECT * FROM main.${tablo} EXCEPT SELECT * FROM b.${tablo}) UNION ALL SELECT 'taban', * FROM (SELECT * FROM b.${tablo} EXCEPT SELECT * FROM main.${tablo})`).all()) if ((r.date || r.issue_date || r.value_date || "") > K) console.log("   ", JSON.stringify(r).slice(0, 900));
  db.close();
};
bak("açılış");
await c.kilit("2026-12-29"); bak("kilit 29.12");
await c.kilit(K); bak("kilit yeniden 31.12 — DÜZELTME YOK");
if (process.argv[2] === "bitir") { const r = await bitir(s.api, job); console.log("BİTİR", r.state, JSON.stringify(nedenler(r).map(n => [n.kod, n.neOldu]))); await kapat(); process.exit(0); }
const adim = { borc: () => c.put("700→900", `/api/workspace/accounts/${ids.borc}/entries/${ids.entry}`, { kind: "debt", amount: "900", date: "2026-12-30", note: "x" }),
  "ken tahsilat": () => c.post("ken", `/api/workspace/accounts/${ids.ken}/entries`, { similarOk: true, cashForce: true, note: "geç", method: "cash", kind: "in", amount: "90", date: "2026-12-30" }),
  "pos tahsilat": () => c.post("pos", `/api/workspace/accounts/${ids.pos}/entries`, { similarOk: true, note: "geç", kind: "in", amount: "40", date: "2026-12-30", method: "card", posId: ids.posId, posInstallments: 1 }) };
for (const [ad, f] of Object.entries(adim)) { await c.kilit("2026-12-29"); await f(); bak(ad); await c.kilit(K); bak(`${ad} + kilit`); }
await kapat();
