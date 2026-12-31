// 1. adım ESKİ (2.5.7) ağaçta: gerçek kodla devir; veri v257/ altında kalır.
import path from "node:path"; import { rmSync } from "node:fs";
const A=process.env.AGAC, B=import.meta.dirname;
const { startTestServer, loginAdmin } = await import(`${A}/test/helpers.mjs`);
const o = await import(`${A}/test/fixtures/devir-d4b2-ortak.mjs`);
const kok=path.join(B,"v257"); rmSync(kok,{recursive:true,force:true});
let server = await startTestServer({ dataDir:path.join(kok,"data"), backupDir:path.join(kok,"backups"), now:o.NOW });
const { apiOf } = await import(`${A}/test/banka-210-ortak.mjs`); let api = apiOf(await loginAdmin(server));
await o.basicScenario(api);
const {job}=await o.takas(api);
console.log("devir", job.state);
let side={server,api}; side=await o.restart(side);
console.log("surum", side.server.app.store.get("PRAGMA user_version").user_version, JSON.stringify(side.server.app.companies.archivesOf("sirket-001").map(x=>[x.year,x.schemaVersion])));
await side.server.app.close();
