// DK-B (c)/(d): Geri Al penceresinin 'Dönülecek Yedek' alanı — sunucunun verdiği başlık (alan kişi dahil) ile yeni istemcinin gösterdiği ad.
// Kullanım: node geri-al-yedek-adi.mjs <yeni kod kökü> <devirli veri klasörü (eski-rapor-tablo-adi.mjs'in bıraktığı)>
import path from "node:path";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const [root, work] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { startTestServer, loginAdmin } = await imp("test/helpers.mjs");
const { apiOf } = await imp("test/banka-210-ortak.mjs");
const { NOW } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const server = await startTestServer({ now: NOW, dataDir: path.join(work, "data"), backupDir: path.join(work, "backups") });
const api = apiOf(await loginAdmin(server));
const r = await api.get("/api/admin/devir/geri-al/on-bilgi?company=sirket-001&year=2026");
console.log("on-bilgi:", r.status, JSON.stringify(r.data?.yedek));
const src = readFileSync(path.join(root, "client/assets/hof-devir.js"), "utf8");
const box = { Intl, URLSearchParams, Date };
vm.runInNewContext(`${src.slice(src.indexOf("/* D5-SAF-BASLA */"), src.indexOf("/* D5-SAF-BITIS */"))}\nthis.D5 = D5;`, box);
const y = r.data?.yedek || {};
const shown = box.D5.yedekAdi(y.ad, { alindi: y.alindi }) !== String(y.ad || "") ? box.D5.yedekAdi(y.ad, { alindi: y.alindi }) : y.baslik || y.ad;
console.log("TZ", process.env.TZ, "| sunucu başlığı:", y.baslik, "| yeni pencerede görünen:", shown);
console.log("alan kişi (Yönetici) sunucu başlığında:", /Yönetici|admin/i.test(String(y.baslik)), "| yeni pencerede:", /Yönetici|admin/i.test(shown));
await server.app.close();
