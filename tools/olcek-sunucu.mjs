// Ölçek araçlarının ayrı süreçteki sunucusu (tools/olcek-ortak.mjs startServer ile açılır). Komutlar süreç iletisiyle: auto-backup (yedek
// zamanlayıcısının bir turu), loop-reset / loop (olay döngüsü gecikmesi), close.
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";
import { ROOT, baseOptions } from "./olcek-ortak.mjs";

const conf = JSON.parse(process.env.OLCEK_SUNUCU);
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
// ARACIN DİŞİ (yalnız bozma denemesi): OLCEK_BOZ_500=n → n'inci cari hareketi isteğine sunucu hiç yazmadan 500 döner; koşu KIRMIZI bitmeli.
if (Number(process.env.OLCEK_BOZ_500) > 0) {
  const { default: http } = await import("node:http");
  const emit = http.Server.prototype.emit;
  let left = Number(process.env.OLCEK_BOZ_500);
  http.Server.prototype.emit = function (name, req, res) {
    if (name === "request" && req.method === "POST" && /\/accounts\/[^/]+\/entries/.test(req.url) && (left -= 1) === 0) {
      console.log("BOZMA: bir isteğe 500 dönüldü");
      req.resume();
      res.writeHead(500, { "content-type": "application/json" });
      return res.end('{"ok":false,"error":"bozma denemesi","code":"olcek-boz"}');
    }
    return emit.apply(this, arguments);
  };
}
const loop = monitorEventLoopDelay({ resolution: 10 });
loop.enable();
const app = createApp({ ...baseOptions(conf.dataDir, { now: conf.now, ...conf.extra }), startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
process.send({ cmd: "ready", port });
process.on("message", async message => {
  if (message.cmd === "auto-backup") {
    const started = performance.now();
    let results = [];
    let error = "";
    try {
      results = app.runDueBackups().map(item => ({ name: item.name, path: item.path, size: item.size }));
    } catch (caught) {
      error = String(caught?.message || caught);
    }
    process.send({ cmd: "auto-backup", ms: performance.now() - started, results, error });
  } else if (message.cmd === "loop-reset") {
    loop.reset();
    // Sıfırlamadan sonraki ilk örnek yalnız başlangıç anıdır (süre yazılmaz): iki aralık beklenir, yoksa hemen ardından gelen işin donması hiç ölçülmez.
    await new Promise(resolve => setTimeout(resolve, 40));
    process.send({ cmd: "loop-reset" });
  } else if (message.cmd === "loop") {
    // Son durma ancak bir sonraki zamanlayıcı turunda örneklenir: iki örnekleme aralığı beklenir, yoksa kısa işin donması 0 okunur.
    await new Promise(resolve => setTimeout(resolve, 40));
    process.send({ cmd: "loop", p50: loop.percentile(50) / 1e6, p95: loop.percentile(95) / 1e6, p99: loop.percentile(99) / 1e6, max: loop.max / 1e6, mean: loop.mean / 1e6, rss: process.memoryUsage().rss });
  } else if (message.cmd === "close") {
    await app.close();
    process.send({ cmd: "closed" }, () => process.exit(0));
  }
});
// Ölçümü süren süreç düşerse sunucu da kapanır (sahipsiz süreç kalmaz).
process.on("disconnect", () => process.exit(0));
