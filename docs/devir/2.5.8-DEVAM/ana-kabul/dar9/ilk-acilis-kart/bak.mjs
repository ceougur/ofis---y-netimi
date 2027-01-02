// node bak.mjs <AĞAÇ> <uret klasörü> <gün> <cari no>: kopyada carinin ham kartları ve defteri
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs"; import os from "node:os"; import path from "node:path";
import { ac, islem } from "./ortak.mjs";
const [kok, src, gun, ...nolar] = process.argv.slice(2);
const { ikinci, O } = JSON.parse(readFileSync(`${src}/O.json`));
const data = path.join(mkdtempSync(path.join(os.tmpdir(), "bak-")), "data"); cpSync(`${src}/data`, data, { recursive: true });
const x = await ac(kok, { dataDir: data, gun });
for (const no of nolar) { const o = O.find(z => z.no === no); const p = islem(x.api, o.s2 ? ikinci : "");
  const c = await p.X(x.api.get(p.w(`accounts/${o.C}`)));
  console.log("==", no, JSON.stringify(c.totals));
  for (const l of c.ledger) console.log("  ", l.date, l.label, l.note, l.debit, l.credit, l.dueDate || "", JSON.stringify(l.remaining ?? ""));
  for (const k of c.plans) { const d = await p.X(x.api.get(p.w(`plans/${k.id}`))); console.log("  kart", k.name, k.registeredOn, JSON.stringify(d.totals), "\n    ", d.items.map(i => `${i.seq} ${i.dueDate} ${i.amount}→${i.remaining}${i.note ? " " + i.note : ""}`).join("\n     ")); }
}
await x.server.close(); rmSync(path.dirname(data), { recursive: true, force: true });
