// dk-c M3: REPO koduyla DIR veri klasöründe Geri Al ön bilgisini okur; pencere metnini (D5.geriAlYedekMetni + esc) bu sürecin TZ'sinde üretir.
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
const { REPO, DIR } = process.env;
const T = rel => import(path.join(REPO, rel));
const { apiOf } = await T("test/banka-210-ortak.mjs");
const { startTestServer, loginAdmin } = await T("test/helpers.mjs");
const { NOW } = await T("test/fixtures/devir-d4b1-ortak.mjs");
const server = await startTestServer({ dataDir: path.join(DIR, "data"), backupDir: path.join(DIR, "backups"), now: NOW });
const api = apiOf(await loginAdmin(server));
const r = await api.get("/api/admin/devir/geri-al/on-bilgi?company=sirket-001&year=2026");
console.log("on-bilgi", r.status, JSON.stringify(r.data?.yedek));
const src = readFileSync(path.join(REPO, "client/assets/hof-devir.js"), "utf8");
const box = { Intl, URLSearchParams, Date };
vm.runInNewContext(`${src.slice(src.indexOf("/* D5-SAF-BASLA */"), src.indexOf("/* D5-SAF-BITIS */"))}\nthis.D5 = D5;`, box);
const D5 = box.D5;
const y = r.data?.yedek || {};
const metin = D5.geriAlYedekMetni ? D5.geriAlYedekMetni(y) : "(işlev yok)";
console.log(`TZ=${process.env.TZ} pencere: “${metin}” | esc: “${D5.esc(metin)}”`);
for (const alan of ["", "   ", "<img src=x onerror=alert(1)> & \"Ayşe\"", "Ç".repeat(300)]) {
  const m = D5.geriAlYedekMetni({ ...y, alan });
  console.log(`  alan=${JSON.stringify(alan.slice(0, 40))} → “${D5.esc(m).slice(0, 140)}” (uzunluk ${m.length})`);
}
await server.app.close();
process.exit(0);
