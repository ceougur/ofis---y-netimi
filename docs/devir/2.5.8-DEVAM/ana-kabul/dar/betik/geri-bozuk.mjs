// S-258-23: yedek 1 Aralık'ta alınır, 5 Aralık'ta Ali'ye "Bu Ay" ekstresi gider, AYNI GÜN DEĞİL — 10 Aralık'ta o yedek geri yüklenir, 15 Aralık'ta kayıt bozulur.
// Sorulan: Kenara Al sonrası Ali'ye aynı dönem ikinci ileti gider mi; bozulmasaydı ne olurdu (ikiz).
const [kok, mod] = process.argv.slice(2);
const { startWa, URLS } = await import(`${kok}/test/whatsapp-248-ortak.mjs`);
const { ADMIN_PASSWORD } = await import(`${kok}/test/helpers.mjs`);
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const dataDir = mkdtempSync(path.join(tmpdir(), "gb-"));
const log = { info() {}, warn() {}, debug() {}, error() {} };
const secenek = gun => ({ dataDir, dbPath: path.join(dataDir, "d.sqlite"), backupDir: path.join(dataDir, "yedek"), log, now: { time: `2026-12-${gun}T10:00:00+03:00`, fixed: true } });
const G = ids => ({ kind: "statement", preset: "thisMonth", ids });
let c = await startWa(secenek("01"));
const { fake } = c;
const ali = (await c.account("Ali", "0500 111 22 33", 500)).id;
const sirket = (await c.api.get("/api/companies")).data.data.companies[0];
const yedek = (await c.api.post("/api/admin/backups", { scope: "one", companyId: sirket.id })).data.data.backups[0].name;
await c.server.close();
const ac = gun => startWa({ ...secenek(gun), fake, connect: false, ack: false, office: null });
c = await ac("05");
console.log("05.12 Ali'ye Bu Ay ekstresi:", (await c.batch(G([ali]))).status); await c.drain();
console.log("giden", c.messages().length);
await c.server.close();
c = await ac("10");
const r = await c.api.post("/api/admin/backups/restore", { name: yedek, company: sirket.id, confirm: sirket.code, password: ADMIN_PASSWORD });
console.log("10.12 geri yükleme", r.status, r.data?.data?.staged ?? r.data?.error);
await c.server.close();
c = await ac("10");
let d = await c.batch(G([ali]));
console.log("10.12 geri yüklemeden sonra Ali'ye yeniden:", d.status, d.data.error || "GİTTİ"); await c.drain();
await c.server.close();
if (mod === "bozuk") { for (const t of ["-wal", "-shm"]) rmSync(path.join(dataDir, "whatsapp-gonderim.sqlite" + t), { force: true }); writeFileSync(path.join(dataDir, "whatsapp-gonderim.sqlite"), Buffer.alloc(8192, 0)); }
try { c = await ac("15"); } catch (e) { console.log("15.12 program AÇILMADI:", e.message); await fake.close(); process.exit(0); }
console.log("15.12 kart:", (await c.api.get(URLS.conn)).data.data.recordBroken ? "gönderim kapalı" : "olağan");
if (mod === "bozuk") console.log("Kenara Al:", (await c.api.post("/api/admin/whatsapp/set-aside", {})).status);
d = await c.api.post(URLS.preview, G([ali]));
console.log("15.12 önizleme alreadySent:", JSON.stringify(d.data.data?.alreadySent), "kişi:", JSON.stringify(d.data.data?.people?.map(p => p.skip)));
d = await c.batch(G([ali]));
console.log("15.12 Ali'ye Bu Ay:", d.status, d.data.error || "GİTTİ"); await c.drain();
console.log(`SONUÇ (${mod}): Ali'ye Aralık ekstresi toplam ${c.messages().filter(m => m.to === "+905001112233").length} ileti`);
await c.server.close(); await fake.close(); rmSync(dataDir, { recursive: true, force: true });
