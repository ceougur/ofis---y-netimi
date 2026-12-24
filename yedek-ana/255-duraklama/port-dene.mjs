// Z7 (4) ölçümü: güncellemenin deneme açılışında seçilen iç portu başka bir program alırsa ne olur (bugünkü kod).
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const K = process.argv[2];
const o = await import(path.join(K, "test/guncelleme-gercek/ortak.mjs"));
const work = mkdtempSync(path.join(tmpdir(), "port-dene-"));
const rel = o.releaseEntry(o.buildTestRelease(work, "9.0.1"));
const root = path.join(work, "kur");
await o.prepareInstall(root, {});
const feed = await o.startFeed({ releases: [rel] });
// Açılışta yayın var: servis eski sürümü açmadan 9.0.1'i kurar (deneme açılışı = ilk iç port).
const s = await o.startService(root, { feed: feed.url, retryDelays: [], portTut: JSON.parse(process.argv[3] || "[1]") });
try {
  await o.waitFor(async () => ((await s.status()).updates.lastResult ? true : Promise.reject(new Error("sonuç yok"))), { timeoutMs: 90_000 });
  const st = await s.status();
  console.log("SONUÇ", JSON.stringify(st.updates.lastResult), "çalışan", await s.appVersion(), "atlanan", JSON.stringify(st.updates.skippedVersions));
} catch (e) { console.log("HATA", e.message); }
console.log(s.log().split("\n").filter(l => /başlatılıyor|deneme|kullanımda|kapandı|hazır:|doğrulanamadı|kurulamadı|güncellendi|yeni port/.test(l)).map(l => l.slice(0, 220)).join("\n"));
await s.stop(); await feed.close(); rmSync(work, { recursive: true, force: true });
