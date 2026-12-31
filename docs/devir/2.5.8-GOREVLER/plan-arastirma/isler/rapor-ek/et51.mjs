// ET-51: WhatsApp kayıt dosyası bozuk → program açılıyor mu; gönderim kapalı mı; dosya geri konunca ikinci ileti gidiyor mu. node et51.mjs <ağaç>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { copyFileSync, mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import path from "node:path";
const agac = process.argv[2];
const { startWa, URLS } = await import(`${agac}/test/whatsapp-248-ortak.mjs`);
const T = "/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/rapor-ek/tmp";
const dataDir = mkdtempSync(path.join(T, "wa-"));
const mk = o => startWa({ dataDir, dbPath: path.join(dataDir, "d.sqlite"), log: { info() {}, warn() {}, debug() {}, error: (...a) => console.log("GÜNLÜK HATA:", String(a[0]).slice(0, 200)) }, ...o });
let ctx = await mk({});
const id1 = (await ctx.account("Ali Deneme", "0500 111 22 33", 500)).id, id2 = (await ctx.account("Veli Deneme", "0500 111 22 44", 700)).id;
const b = await ctx.batch({ kind: "statement", preset: "thisMonth", ids: [id1] });
console.log("1. gönderim", b.status, JSON.stringify(b.data).slice(0, 160)); await ctx.drain();
console.log("Meta'ya giden ileti:", ctx.messages().length);
const b2 = await ctx.batch({ kind: "statement", preset: "thisMonth", ids: [id2] }); console.log("2. toplu iş açıldı, gönderilmeden program kapanıyor", b2.status);
const fake = ctx.fake; await ctx.server.close();
const f = path.join(dataDir, "whatsapp-gonderim.sqlite"); console.log("dosya var:", existsSync(f));
copyFileSync(f, f + ".saglam"); for (const e of ["-wal", "-shm"]) rmSync(f + e, { force: true });
writeFileSync(f, Buffer.alloc(8192, 0x41));
try {
  ctx = await mk({ fake, connect: false, ack: false, office: null });
} catch (error) { console.log("PROGRAM AÇILMADI:", error.code, error.message); process.exit(0); }
console.log("PROGRAM AÇILDI; cari listesi", (await ctx.api.get("/api/workspace/accounts")).status);
const pre = await ctx.api.post(URLS.preview, { kind: "statement", preset: "thisMonth", ids: [id1] }); console.log("önizleme", pre.status, JSON.stringify(pre.data.data?.startBlock || pre.data).slice(0, 330));
const yeni = await ctx.batch({ kind: "statement", preset: "thisMonth", ids: [id1] }); console.log("yeni gönderim", yeni.status, JSON.stringify(yeni.data).slice(0, 260));
await ctx.drain(); console.log("bozukken Meta'ya giden toplam:", ctx.messages().length);
const l = await ctx.api.get(URLS.batches); console.log("liste", l.status, JSON.stringify((l.data.data?.batches || l.data.data || []).map?.(x => [x.state, x.stateLabel, x.lockNote || x.note])).slice(0, 500));
console.log("bozuk dosya yerinde:", readFileSync(f)[0] === 0x41);
await ctx.server.close();
for (const e of ["-wal", "-shm"]) rmSync(f + e, { force: true }); copyFileSync(f + ".saglam", f);
ctx = await mk({ fake, connect: false, ack: false, office: null }); await ctx.drain();
console.log("dosya geri konunca: toplam ileti", ctx.messages().length, "(2 beklenir)");
const tekrar = await ctx.batch({ kind: "statement", preset: "thisMonth", ids: [id1] }); console.log("aynı kişi, aynı dönem yeniden:", tekrar.status, JSON.stringify(tekrar.data).slice(0, 200));
await ctx.server.close(); await fake.close(); process.exit(0);
