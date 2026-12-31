// A: gerçek programda ekli numaraya giden ileti + Veri Sağlığı; B: Şirket Verisini Sıfırla (Yalnız Hareketler) + bozuk kayıt; C: KVKK silmesinden sonra .bozuk dosyada telefon; D: bozulma biçimleri
const [kok, is] = process.argv.slice(2);
const { startWa, URLS } = await import(`${kok}/test/whatsapp-248-ortak.mjs`);
const { ADMIN_PASSWORD } = await import(`${kok}/test/helpers.mjs`);
import { mkdtempSync, rmSync, writeFileSync, readFileSync, readdirSync, truncateSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const hatalar = [];
const log = { info() {}, warn(...a) { hatalar.push("W " + a.join(" ")); }, debug() {}, error(...a) { hatalar.push("E " + a.map(x => x?.message || x).join(" ")); } };
const G = ids => ({ kind: "statement", preset: "thisMonth", ids });
const ASIDE = "/api/admin/whatsapp/set-aside";
const kur = () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), "ka-"));
  const file = path.join(dataDir, "whatsapp-gonderim.sqlite");
  const sec = { dataDir, dbPath: path.join(dataDir, "d.sqlite"), backupDir: path.join(dataDir, "yedek"), log };
  return { dataDir, file, sec, temiz: () => ["-wal", "-shm"].forEach(t => rmSync(file + t, { force: true })) };
};
if (is === "A") {
  const o = kur(); const c = await startWa(o.sec);
  const L = [["Hans", "+49 1512 3456789 -12", "+4915123456789"], ["Pierre", "+33 6 12 34 56 78-12", "+33612345678"], ["John", "+1 505 123 4567-12", "+15051234567"], ["Anna", "+(49) 1512 3456789 (2)", "+4915123456789"], ["Jan", "+31 6 12345678 (dahili 2)", "+31612345678"], ["Karl", "+49 1512 3456789-12", "+4915123456789"]];
  for (const [ad, tel, dogru] of L) {
    const a = await c.account(ad, tel, 1500);
    const n = c.messages().length;
    const r = await c.batch(G([a.id])); await c.drain();
    const m = c.messages().slice(n);
    console.log(`${ad} · yazılan "${tel}" · saklanan "${a.phone}" · istek ${r.status} · giden ${m.map(x => x.to).join() || "-"} · doğru ${dogru} · ${m[0]?.to === dogru ? "DOĞRU" : "YANLIŞ NUMARA"}`);
  }
  await c.close(); rmSync(o.dataDir, { recursive: true, force: true });
}
if (is === "B") {
  const o = kur(); let c = await startWa(o.sec); const { fake } = c;
  const ali = (await c.account("Ali", "0500 111 22 33", 500)).id;
  await c.batch(G([ali])); await c.drain();
  const s = (await c.api.get("/api/companies")).data.data.companies[0];
  const r = await c.api.post(`/api/companies/${s.id}/reset`, { confirm: s.code, password: ADMIN_PASSWORD, mode: "movements" });
  console.log("sıfırla", r.status, r.data?.error || "", "wa_jobs:", c.store.get("SELECT COUNT(*) n FROM wa_jobs").n, "cari:", c.store.get("SELECT COUNT(*) n FROM accounts").n);
  const once = await c.batch(G([ali])); console.log("sıfırlamadan sonra (sağlam kayıt):", once.status, once.data.error || "GİTTİ"); await c.drain();
  await c.server.close(); o.temiz(); writeFileSync(o.file, Buffer.alloc(8192, 0x41));
  c = await startWa({ ...o.sec, fake, connect: false, ack: false, office: null });
  console.log("kart", (await c.api.get(URLS.conn)).status, "aside", (await c.api.post(ASIDE, {})).status);
  const son = await c.batch(G([ali])); console.log("bozulma + Kenara Al sonrası:", son.status, son.data.error || "GİTTİ"); await c.drain();
  console.log("Ali'ye toplam ileti", c.messages().length);
  await c.server.close(); await fake.close(); rmSync(o.dataDir, { recursive: true, force: true });
}
if (is === "C") {
  const o = kur(); let c = await startWa(o.sec); const { fake } = c;
  const ali = (await c.account("Ali", "0500 111 22 33", 500)).id;
  await c.batch(G([ali])); await c.drain();
  // başka bir sayfa bozulur: hook_events tablosunun kökü
  const { DatabaseSync } = await import("node:sqlite");
  await c.server.close();
  const db = new DatabaseSync(o.file); db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); const kokS = db.prepare("SELECT rootpage p FROM sqlite_master WHERE name='holds'").get().p; const boy = db.prepare("PRAGMA page_size").get().page_size; db.close();
  o.temiz(); const b = readFileSync(o.file); b.fill(0x41, (kokS - 1) * boy, kokS * boy); writeFileSync(o.file, b);
  c = await startWa({ ...o.sec, fake, connect: false, ack: false, office: null });
  console.log("bozuk mu", Boolean(c.wa.ledger.broken));
  const k = await c.api.post("/api/workspace/whatsapp/kvkk-erase", { accountId: ali, confirm: true });
  console.log("KVKK sil", k.status, JSON.stringify(k.data).slice(0, 400));
  console.log("aside", (await c.api.post(ASIDE, {})).status); await c.drain();
  console.log("şirket dosyasında telefon:", c.store.get("SELECT COUNT(*) n FROM wa_jobs WHERE phone_e164 <> ''").n);
  for (const n of readdirSync(o.dataDir).filter(x => x.startsWith("whatsapp-gonderim"))) console.log(n, statSync(path.join(o.dataDir, n)).size, "telefon geçiyor mu:", readFileSync(path.join(o.dataDir, n)).includes("905001112233"));
  await c.server.close(); await fake.close(); rmSync(o.dataDir, { recursive: true, force: true });
}
if (is === "D") {
  for (const [ad, boz] of [["sıfırlarla dolu 8 KB", f => writeFileSync(f, Buffer.alloc(8192, 0))], ["yarısı kesik", f => truncateSync(f, Math.floor(statSync(f).size / 2))], ["0 bayt", f => truncateSync(f, 0)], ["silme talepleri dosyası bozuk", f => writeFileSync(path.join(path.dirname(f), "whatsapp-silme-talepleri.sqlite"), Buffer.alloc(8192, 0x41))]]) {
    const o = kur(); let c = await startWa(o.sec); const { fake } = c;
    const ali = (await c.account("Ali", "0500 111 22 33", 500)).id; const veli = (await c.account("Veli", "0500 111 22 44", 500)).id;
    await c.batch(G([ali])); await c.drain(); await c.batch(G([veli]));
    await c.server.close(); const { DatabaseSync } = await import("node:sqlite"); const db = new DatabaseSync(o.file); db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); db.close(); o.temiz(); boz(o.file); hatalar.length = 0;
    try { c = await startWa({ ...o.sec, fake, connect: false, ack: false, office: null }); } catch (e) { console.log(ad, "→ AÇILMADI", e.message); await fake.close(); continue; }
    await c.drain(); const once = c.messages().length;
    const y = await c.batch(G([ali]));
    console.log(ad, "→ açıldı; bozuk:", Boolean(c.wa.ledger?.broken), "· kendiliğinden giden:", once - 1, "· Ali yeniden:", y.status, (y.data.error || "").slice(0, 90), "· hata satırı:", hatalar.filter(x => x[0] === "E").slice(0, 2).join(" | ").slice(0, 260));
    await c.server.close(); await fake.close(); rmSync(o.dataDir, { recursive: true, force: true });
  }
}
