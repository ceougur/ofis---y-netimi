// olc-p345-254.mjs'in küçük provası için kök şirkette birkaç kayıt (ölçüm değildir)
import path from "node:path"; import { pathToFileURL } from "node:url";
const [root, dir] = process.argv.slice(2); const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href), { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const PASS = "Kapi-Olcum-2026!";
const app = createApp({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2026-12-10T12:00:00+03:00", fixed: true }, moneyStrict: false });
const { port } = await app.listen(0, "127.0.0.1"), c = createClient(`http://127.0.0.1:${port}`); if ((await c.login("admin", PASS)).status !== 200) throw new Error("giriş");
for (let i = 0; i < 4; i += 1) { const r = (await c.post("/api/workspace/accounts", { name: `Prova ${i}`, type: "customer", registeredOn: "2026-10-01" })).data, id = r.data?.id || r.data?.account?.id || r.id || r.account?.id; if (i < 2) console.log((await c.post(`/api/workspace/accounts/${id}/entries`, { kind: "debt", amount: 300, date: "2026-11-01", dueDate: "2026-11-20" })).status); }
await app.close(); console.log("hazır"); process.exit(0);
