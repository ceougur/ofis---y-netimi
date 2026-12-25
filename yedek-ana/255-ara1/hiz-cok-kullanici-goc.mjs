import path from "node:path"; import { pathToFileURL } from "node:url"; import { readFileSync, readdirSync } from "node:fs"; import { DatabaseSync } from "node:sqlite";
const A = "/root/destek-ortam/ana-yk/hiz-255", D = process.argv[2];
const o = await import(pathToFileURL(path.join(A, "tools/olcek-ortak.mjs")).href), h = JSON.parse(readFileSync(`${D}/hazir.json`, "utf8"));
const t = Date.now(), s = await o.startServer(`${D}/data`, o.dayStart(h.gun, h.parca)); console.log("açıldı ms", Date.now() - t);
const c = o.createClient(s.base); if ((await c.login("admin", o.PASS)).status !== 200) throw new Error("giriş");
for (const k of o.unwrap(await c.get("/api/companies")).companies) { const b = await o.programBalances(o.scoped(c, k.id)); console.log(k.code, "kasa", b.cash, "banka", b.bank); }
await s.close(); for (const f of ["destekofis.sqlite", "sirketler/002/destekofis.sqlite"]) console.log(f, new DatabaseSync(`${D}/data/${f}`, { readOnly: true }).prepare("SELECT max(version) v FROM schema_migrations").get());
console.log(readdirSync(`${D}`, { recursive: true }).filter(f => /backups.*sqlite|zip$/.test(f)).slice(0, 8)); process.exit(0);
