// 2.5.2 A 20 (H1) — ÖNERİ YAMASININ (yama-uclar.patch: routes/devir.mjs, lib/devir/devir-backups.mjs, lib/company-backups.mjs) UÇTAN EŞDEĞERLİK BETİĞİ.
// AYNI betik eski kodda (t252-hiz20-taban) ve yamalı kodda koşulur; ikisinin normalleştirilmiş çıktısı (zaman / kimlik / ölçülen süre alanları hariç) BAYT BAYT aynı olmalı.
// Kopyada test/ altına konur: node test/devir-hiz-uc-esdeger.mjs > cikti.json   (HUKUK_LICENSE_URL=http://127.0.0.1:9, TZ verilir)
// Kapsam (yamanın değiştirdiği her yol — ders 10): (1) ön izleme sonucu (GET /preview/:id gövdesi — bayt kipiyle gönderilen), (2) Devri Başlat redleri özetten
// (DURDURUR maddesi: bankaya geçmemiş POS → 409 on-denetim, iletisi; bayat ön izleme → 409), (3) kuru koşu (uygula-dene: devir yedeği iş parçacığında + kopyada üret
// / doğrula) sonucu, (4) devir yedeğinin listesi + doğrulaması (manifest dosyaları, boyları, özetleri), (5) yedeğin veri tabanının tablo içeriği (yedek kimliğinin
// zamanı hariç), (6) takaslı devir (001: yeniden başlatma bekler) sonucu, (7) Devri Geri Al'ın ön bilgisi (aynı yedek yardımcısının komşusu).
// DERS 59 — hangi yanlış kod bu karşılaştırmayı geçerdi? Yamalı yolun eski yolla AYNI sonucu vermesi isteniyor; veri ayırt edici seçildi: DURDURUR var (özet boş olsa
// ret gelmez), banka satırları var, Türkçe harfli adlar var (kodlama hatası metni değiştirir), kuru koşuda gerçek bakiyeler (yedek boş kopyadan alınsa değişmezler
// kırmızı olur), K'den sonra kayıt var (yedek WAL'ı görmese sayı farklı olur — son kayıt bilerek denetim noktasından sonra).
import { readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { boot, must } from "./banka-210-ortak.mjs";

const K = "2026-12-31";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const out = {};
const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}[:\-]\d{2}[:\-]\d{2}/;
const norm = value => {
  // Dizi sırası normalleştirmeden SONRA sıralanır: kimlikler (rastgele uuid) iki koşuda farklı olduğundan kimliğe göre sıralanan listelerin sırası koşudan koşuya değişir
  // (eski kodun iki koşusunda da). Bayt bayt aynılık (sıra dahil) birim testte: test/devir-hiz-onizleme.test.mjs (aynı veri, aynı koşu, metin ↔ bayt).
  if (Array.isArray(value)) return value.map(norm).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : JSON.stringify(a) > JSON.stringify(b) ? 1 : 0));
  if (value && typeof value === "object") {
    const res = {};
    for (const [key, item] of Object.entries(value)) {
      if (/^(zamanlama|sureler|startedAt|finishedAt|createdAt|hazirlanma|preparedAt|an|id|runId|calisma|devirCalisma|canli|onIzlemeAni)$/.test(key)) continue;
      res[key] = norm(item);
    }
    return res;
  }
  if (typeof value === "string") {
    return value
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<uuid>")
      .replace(/ev-[0-9a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/g, "<olay>")
      .replace(/destekofis-test-[A-Za-z0-9]{6}/g, "<gecici>")
      // İki koşuda doğal olarak farklı: lisans saati (gerçek saat) ve parola özeti (rastgele tuz).
      .replace(/highWater\\*":\d+/g, "highWater<saat>")
      .replace(/password_hash\\*":\\*"[0-9a-f]+:[0-9a-f]+/g, "password_hash<ozet>")
      .replace(/\d{4}-\d{2}-\d{2}T\d{2}[:\-]\d{2}[:\-]\d{2}[.\-]\d{3}Z/g, "<an>")
      .replace(/devir-\d{4}-[0-9a-z]{6,}/g, "<calisma>")
      .replace(/\b[0-9a-f]{64}\b/g, "<sha>");
  }
  return value;
};
const poll = async (api, url) => {
  for (let i = 0; i < 3000; i += 1) {
    const job = await must(url, api.get(url));
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error(`bitmedi: ${url}`);
};
async function fixture(ctx, withPos) {
  const api = ctx.api;
  const opening = { date: "2026-01-01", amount: "0", confirmed: true };
  const z = (await must("Z", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz Şubesi", kind: "demand", currency: "TRY", usePos: true, opening }))).id;
  const m = (await must("M", api.post("/api/workspace/accounts", { name: "Işıklı Ağaç İşleri", type: "customer" }))).id;
  const t = (await must("T", api.post("/api/workspace/accounts", { name: "Şükrü Öğün Tedarik", type: "supplier" }))).id;
  const line = price => [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 }];
  await must("M satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: m, issueDate: "2026-11-01", lines: line(6000), payment: pay, force: true }));
  await must("T alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: t, number: "AL-T1", issueDate: "2026-11-05", lines: line(3000), payment: pay, force: true }));
  await must("havale", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "3000", date: "2026-11-10", note: "Havale", method: "bank", bankAccountId: z }));
  await must("EFT", api.post(`/api/workspace/accounts/${t}/entries`, { kind: "out", amount: "1500", date: "2026-11-20", note: "EFT", method: "bank", bankAccountId: z }));
  await must("kasa", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "250", date: "2026-12-15", note: "Nakit", method: "cash" }));
  if (withPos) {
    await must("P", api.post("/api/workspace/bank/pos", { name: "Mağaza POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }));
    const p = ctx.store.get("SELECT id FROM pos_terminals WHERE name = 'Mağaza POS'").id;
    await must("POS", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "800", date: "2026-12-30", note: "POS", method: "card", posId: p, posInstallments: 1 }));
  }
  ctx.app.db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  // K'den sonra kayıt (denetim noktasından SONRA — WAL'da).
  await must("K+ havale", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "600", date: "2027-01-05", note: "Havale", method: "bank", bankAccountId: z }));
}
let CID = "";
const previewOf = async api => {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", { company: CID, cutoff: K, option: "borc-alacak" }));
  const job = await poll(api, `/api/admin/devir/preview/${started.id}`);
  return { job, id: started.id };
};
const dumpDb = file => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const res = {};
    for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()) {
      res[name] = db.prepare(`SELECT * FROM "${name}"`).all().map(row => JSON.stringify(row).replace(/createdAt\\{0,3}":\\{0,3}"[0-9T:.\-Z]+/g, "createdAt")).sort();
    }
    return res;
  } finally {
    db.close();
  }
};

// (1)(2) DURDURUR'lu veri
{
  const ctx = await boot({ now: { time: "2027-02-10T12:00:00+03:00", fixed: true } });
  CID = ctx.app.companies.list().find(item => item.code === "001").id;
  await fixture(ctx, true);
  const { job, id } = await previewOf(ctx.api);
  const raw = await ctx.api.raw("GET", `/api/admin/devir/preview/${id}`);
  out.durdururOnIzleme = norm(job);
  // Ham gövde (bayt kipiyle gönderilen yol): durum, içerik türü, uzunluk başlığı (varsa gövdeyle tutarlı), JSON geçerli, zamanlama hariç içerik; güvenlik başlıkları.
  const body = JSON.parse(raw.buffer.toString("utf8"));
  const len = raw.headers.get("content-length");
  out.durdururHam = { status: raw.status, type: raw.headers.get("content-type"), cache: raw.headers.get("cache-control"), nosniff: raw.headers.get("x-content-type-options"), frame: raw.headers.get("x-frame-options"), uzunlukTutarli: len === null || Number(len) === raw.buffer.length, govde: norm(body) };
  const res = await ctx.api.post("/api/admin/devir/uygula", { company: CID, cutoff: K, option: "borc-alacak", previewId: id });
  out.durdururBaslat = { status: res.status, body: norm(res.data) };
  // Bayat ön izleme: ön izlemeden sonra kayıt → 409.
  await must("bayat", ctx.api.post("/api/workspace/accounts", { name: "Sonradan Eklenen", type: "customer" }));
  const stale = await ctx.api.post("/api/admin/devir/uygula-dene", { company: CID, cutoff: K, option: "borc-alacak", previewId: id });
  out.bayatBaslat = { status: stale.status, body: norm(stale.data) };
  await ctx.server.close();
}
// (3)–(7) DURDURUR'suz veri: kuru koşu, yedek, takas, Geri Al ön bilgisi
{
  const ctx = await boot({ now: { time: "2027-02-10T12:00:00+03:00", fixed: true } });
  CID = ctx.app.companies.list().find(item => item.code === "001").id;
  await fixture(ctx, false);
  const p1 = await previewOf(ctx.api);
  out.onIzleme = norm(p1.job);
  const dry = await must("kuru koşu", ctx.api.post("/api/admin/devir/uygula-dene", { company: CID, cutoff: K, option: "borc-alacak", previewId: p1.id }));
  out.kuruKosu = norm(await poll(ctx.api, `/api/admin/devir/uygula-dene/${dry.id}`));
  const list = await must("yedekler", ctx.api.get("/api/admin/devir/backups"));
  out.yedekler = norm(list.backups.map(item => ({ ...item, name: item.name?.replace(/^[0-9T\-Z]+-/, "<an>-") })));
  for (const item of list.backups) {
    const verify = await must("yedek doğrula", ctx.api.post("/api/admin/devir/backups/verify", { company: CID, name: item.name }));
    out[`yedekDogrula:${item.label || "?"}`] = norm({ ...verify, name: "<ad>" });
    const dir = path.join(ctx.app.backups.folderOf(ctx.app.companies.get(CID)), "devir-yedekleri", item.name);
    try {
      const manifest = JSON.parse(readFileSync(path.join(dir, "devir-yedegi.json"), "utf8"));
      out[`yedekVt:${item.label || "?"}`] = norm(dumpDb(path.join(dir, manifest.database)));
    } catch (error) {
      out[`yedekVt:${item.label || "?"}`] = `okunamadı: ${error.code || error.message}`;
    }
  }
  const p2 = await previewOf(ctx.api);
  const takas = await must("takas", ctx.api.post("/api/admin/devir/uygula", { company: CID, cutoff: K, option: "borc-alacak", previewId: p2.id }));
  out.takas = norm(await poll(ctx.api, `/api/admin/devir/uygula/${takas.id}`));
  const onBilgi = await ctx.api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(CID)}&year=2026`);
  out.geriAlOnBilgi = { status: onBilgi.status, body: norm(onBilgi.data) };
  await ctx.server.close();
}
console.log(JSON.stringify(out, null, 1));
process.exit(0);
