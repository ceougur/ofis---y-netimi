// (1) bugünkü kapıcı yeni yola ne yanıt verir; (2) açılmamış ikinci şirketin bağlantısı bakım turuna giriyor mu. node olgular.mjs <depo>
import path from "node:path"; import { mkdtempSync } from "node:fs"; import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2]); const imp = p => import(pathToFileURL(path.join(repo, p)));
const { startWa, URLS, TOKEN, WABA, PNID } = await imp("test/whatsapp-248-ortak.mjs");
const { startKapi } = await imp("test/kapi-yerel.mjs"); const { rawRequest } = await imp("test/mobil-uzak-ortak.mjs");
const kapi = await startKapi({ now: () => Date.now() });
const res = await fetch(`${kapi.base}/v1/ofis/oabcdefghijklmnop/wa/yenile`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: "{}" });
console.log("(1) bugünkü kapıcı, yeni yol:", res.status, (await res.text()).slice(0, 200)); await kapi.close(); void rawRequest;
const dir = mkdtempSync(path.join(process.env.TMPDIR, "ol-")); const dataDir = path.join(dir, "data"), backupDir = path.join(dir, "backups");
let c = await startWa({ maxCompanies: 2, dataDir, backupDir }); const d = (await c.api.post("/api/companies", { name: "İkinci Şirket", select: false })).data.data; const two = d.company || d; const q = `hofCompany=${encodeURIComponent(two.id)}`;
console.log("002 bağlantısı:", (await c.api.put(`${URLS.conn}?${q}`, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN })).status, "işçideki şirket:", c.wa.scheduler.size());
const fake = c.fake; await c.server.close();
c = await startWa({ maxCompanies: 2, dataDir, backupDir, fake, connect: false, ack: false, office: null }); await new Promise(r => setTimeout(r, 500)); await c.wa.scheduler.maintain();
console.log("(2) program yeniden açıldı; işçideki şirket:", c.wa.scheduler.size(), "· ortak kayıtta bağlı şirket:", Object.values(c.wa.registry.snapshot()).filter(x => x.configured).length);
await c.api.get(`${URLS.conn}?${q}`); console.log("    002 ekrandan açılınca:", c.wa.scheduler.size());
await c.server.close(); await fake.close(); process.exit(0);
