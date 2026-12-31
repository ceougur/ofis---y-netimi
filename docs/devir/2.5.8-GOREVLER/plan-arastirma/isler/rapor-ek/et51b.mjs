// ET-51 ek: bozuk dosya kenara alınır (elle), program boş defterle açılır → önceki gönderimler şirket dosyasından tanınıyor mu. node et51b.mjs <ağaç>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, renameSync, rmSync } from "node:fs"; import path from "node:path";
const agac = process.argv[2]; const { startWa } = await import(`${agac}/test/whatsapp-248-ortak.mjs`);
const dataDir = mkdtempSync("/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/rapor-ek/tmp/wb-"); const mk = o => startWa({ dataDir, dbPath: path.join(dataDir, "d.sqlite"), log: { info() {}, warn() {}, debug() {}, error() {} }, ...o });
let ctx = await mk({}); const a = (await ctx.account("Ali", "0500 111 22 33", 500)).id, b = (await ctx.account("Veli", "0500 111 22 44", 700)).id, c = (await ctx.account("Can", "0500 111 22 55", 700)).id;
const G = ids => ({ kind: "statement", preset: "thisMonth", ids }); await ctx.batch(G([a])); await ctx.drain(); await ctx.batch(G([b])); const fake = ctx.fake; await ctx.server.close();
const f = path.join(dataDir, "whatsapp-gonderim.sqlite"); renameSync(f, f + ".bozuk"); for (const e of ["-wal", "-shm"]) rmSync(f + e, { force: true });
ctx = await mk({ fake, connect: false, ack: false, office: null }); await ctx.drain(); console.log("yeni defterle açıldı; toplam ileti", ctx.messages().length, "(Ali 1; Veli'nin bekleyen işi gitmemeli)");
for (const [ad, id] of [["Ali (almıştı)", a], ["Veli (bekliyordu)", b], ["Can (hiç)", c]]) { const r = await ctx.batch(G([id])); console.log(ad.padEnd(20), r.status, (r.data.error || "toplu iş açıldı").slice(0, 150)); } await ctx.drain(); console.log("toplam ileti", ctx.messages().length);
const l = (await ctx.api.get("/api/workspace/whatsapp/batches")).data.data.batches; console.log(JSON.stringify(l.map(x => x.stateLabel))); await ctx.server.close(); await fake.close(); process.exit(0);
