// 2.5.2 D4c TUR 4 — İş 4 (K; S-DKK4A-1 = A — KULLANICI 03.12.2026 14:55 UTC, AYNEN: "önerini uygula,"; d4c3-rapor §10 yaması): devrin ön denetiminin kilit adımları Dönem Kilidi'nin
// KENDİ iletisinden (lib/lock-guide.mjs — PUT /api/admin/period-lock'un 409 iletisiyle aynı işlev, kilidin şimdiki yerinden). TEK TABLO: kilit yerleri × bir / iki fiş — ön denetimin
// 'kural-farki-kilit' ve 'kural-farki-fis-yeni-yilda' iletilerinin ilk adımları = sunucunun aynı hedef (K − 1) için verdiği ret iletisinin adımları (sözcüğü sözcüğüne; nokta eki hariç);
// 2.5.1 verisinde (gerçek v2.4.9 → v2.5.1 koduyla üretilmiş dosya) Kilidi Kaldır yolu (alt defter iletisi). İki TZ: komut satırında TZ ile.
// Önceden (taban) ön denetim kendi kopyasıyla 'Önce … fişini Ters Kaydet ile geri alın; fiş etkinken kilit … gününe alınamaz' + '… (kilit geriye alınır)' yazıyordu: fiş kilitli dönemdeyken
// kilidi fişin düzelttiği güne alma adımı YOKTU (ters kayıt o adım olmadan reddedilir), iki fişte gruplama / sıra yoktu.
// Beklenen ADIM TÜRLERİ ELLE (programdan türetilmedi): kural S-KLDK-1 = A — ters kayıt fişin kendi tarihiyle, kilit fişin düzelttiği günde ya da gerisinde olmalı; fişler düzelttiği güne
// göre en geçten; kilit zaten o günde / gerisindeyse kilit adımı yok.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Ön denetimin kendi kopyası (taban): her satırda ilk adım farklı — kırmızı. Kilit adımını her zaman yazan kod: (a) ve (c) satırları
// (kilit fişin düzelttiği günde) kırmızı. Kilit adımını hiç yazmayan kod: (b), (c), (d) kırmızı. Gruplamayı / sırayı ters kuran kod (en erken önce): (c), (d) kırmızı. Kilidi Kaldır
// yolunu kilit iniş planından okuyan kod: 2.5.1 satırı (K − 1 fişi engellemiyor, plan boş) kırmızı. Ayırt edemediği: kilit fişin önünde ya da iki fişin arasında (fiş gününden
// önce) — sunucu kilidi o yere indirmez (409), API'yle kurulamaz; DENENMEYEN.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { readDevirFacts } from "../server/lib/devir/plan-reader.mjs";
import { devirPreflight } from "../server/lib/devir/preflight.mjs";

const worker = await import("../server/lib/devir/plan-worker.mjs");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const K = "2026-12-31";
const TODAY = "2027-02-10";
const CORRECTION = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `d4c4-kilit-${process.pid}-${String(++seq).padStart(6, "0")}`;
const sides = [];
const roots = [];
after(async () => {
  for (const side of sides) await side?.server?.app?.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});
const bare = list => (list || []).map(step => String(step).replace(/\.$/, ""));

async function setup() {
  const rule = { on: false, amount: 300000, invoice: "" };
  rule.fn = entries => (rule.on
    ? entries.map(entry => {
        if (!entry.id.includes(rule.invoice)) return entry;
        const base = entry.lines.find(line => line.account === "600");
        return { ...entry, lines: [...entry.lines, { ...base, account: "659", sub: "", party: "", debit: rule.amount, credit: 0 }, { ...base, account: "198", sub: "", party: "", debit: 0, credit: rule.amount }] };
      })
    : entries);
  const ctx = await boot({ now: { time: `${TODAY}T12:00:00+03:00`, fixed: true }, __testLedgerRule: rule });
  sides.push(ctx);
  const party = (await must("cari", ctx.api.post("/api/workspace/accounts", { name: "Kilit Müşterisi", type: "customer" }))).id;
  rule.invoice = (await must("satış", ctx.api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-03-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 10000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id;
  const lock = async value => {
    const res = await ctx.api.put("/api/admin/period-lock", { lockedUntil: value });
    if (res.status === 200) await ctx.app.ledger.snapshots.runPending();
    return res;
  };
  const correct = async () => {
    const view = await must("Kural Farkı ön izleme", ctx.api.get(CORRECTION));
    assert.equal(view.disabled, false, view.reason);
    return (await must("Kural Farkı Düzeltme Fişi", ctx.api.post(CORRECTION, { requestId: rid(), digest: view.digest, confirm: true }))).voucher;
  };
  const preview = () => worker.runPreview({ store: ctx.app.store, ledger: ctx.app.context.ledger, job: { K, today: TODAY, option: "borc-alacak", company: null, isRoot: true } });
  return { ctx, rule, lock, correct, preview };
}

/** Bir satır: kilidi yerine al, ön denetimi oku, sunucuya aynı hedefi (K − 1) sor; ön denetimin ilk adımları = sunucunun adımları. */
async function row(t, lockAt, kinds, tutar) {
  await must(`kilit ${lockAt}`, t.lock(lockAt));
  const refused = await t.lock("2026-12-30");
  assert.equal(refused.status, 409, `kilit ${lockAt} → 30.12: ${refused.status} ${JSON.stringify(refused.data).slice(0, 300)}`);
  const server = refused.data?.ileti?.neYapmali;
  assert.ok(Array.isArray(server) && server.length, JSON.stringify(refused.data).slice(0, 400));
  assert.deepEqual((refused.data.adimlar || []).map(step => (step.tur === "kilit" || step.tur === "hedef" ? `${step.tur} ${step.gun}` : `ters ${step.fisler.map(fis => fis.tarih).join("+")}`)), kinds, "sunucunun adım türleri (elle beklenen)");
  const out = t.preview();
  const items = out.onDenetim.durdurur.filter(item => item.kod.startsWith("kural-farki"));
  const kilit = items.find(item => item.kod === "kural-farki-kilit");
  assert.ok(kilit, items.map(item => item.kod).join(", "));
  assert.deepEqual(bare(kilit.neYapmali).slice(0, server.length), bare(server), `kural-farki-kilit (kilit ${lockAt})`);
  assert.equal(bare(kilit.neYapmali)[server.length], `Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde ön izlemedeki fişi kaydedin (tarihi 31.12.2026, tutarı ${tutar})`);
  const yeniYil = items.find(item => item.kod === "kural-farki-fis-yeni-yilda");
  assert.ok(yeniYil, items.map(item => item.kod).join(", "));
  assert.deepEqual(bare(yeniYil.neYapmali).slice(0, server.length), bare(server), `kural-farki-fis-yeni-yilda (kilit ${lockAt})`);
  return server;
}

describe("D4c TUR 4 — K: ön denetimin kilit adımları = Dönem Kilidi'nin ret iletisi (tek tablo)", () => {
  it("bir fiş (01.01.2027; düzelttiği gün 31.12.2026) ve iki fiş (+ 04.01.2027; düzelttiği gün 03.01.2027) × kilit yerleri", { timeout: 300_000 }, async () => {
    const t = await setup();
    await must("kilit K", t.lock(K));
    t.rule.on = true;
    const first = await t.correct();
    assert.equal(first.date, "2027-01-01");
    t.rule.amount = 500000;
    // (a) bir fiş, kilit fişin düzelttiği günde (31.12): kilit adımı YOK — ters kayıt, sonra hedef.
    const a = await row(t, K, ["ters 2027-01-01", "hedef 2026-12-30"], "5.000,00 TL");
    assert.match(a[0], /Fiş 2027-000001 için Ters Kaydet'i seçin \(ters kayıt fişin kendi tarihiyle yazılır: 01\.01\.2027\)$/);
    // (b) bir fiş, kilit fişin ardında (02.01 — fiş kilitli dönemde): önce kilit fişin düzelttiği güne.
    const b = await row(t, "2027-01-02", ["kilit 2026-12-31", "ters 2027-01-01", "hedef 2026-12-30"], "5.000,00 TL");
    assert.equal(b[0], "Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 31.12.2026 yazıp Kilitle'yi seçin (fişin düzelttiği gün; fiş yerinde kalır)");
    // İkinci fiş: kilit 03.01 → fiş 04.01.2027 (2.000,00 TL); fark yeniden 2.000,00 TL'ye çıkar. Eski yılın fişi BÜTÜN farkı taşır (yeni yıldaki fişler ters kaydedilecek): 5.000 / 7.000.
    await must("kilit 03.01", t.lock("2027-01-03"));
    const second = await t.correct();
    assert.equal(second.date, "2027-01-04");
    t.rule.amount = 700000;
    // (c) iki fiş, kilit ikinci fişin düzelttiği günde (03.01; birinci fişin ardında): ters 04.01 → kilit 31.12 → ters 01.01 → hedef.
    await row(t, "2027-01-03", ["ters 2027-01-04", "kilit 2026-12-31", "ters 2027-01-01", "hedef 2026-12-30"], "7.000,00 TL");
    // (d) iki fiş, kilit ikisinin ardında (06.01): kilit 03.01 → ters 04.01 → kilit 31.12 → ters 01.01 → hedef.
    await row(t, "2027-01-06", ["kilit 2027-01-03", "ters 2027-01-04", "kilit 2026-12-31", "ters 2027-01-01", "hedef 2026-12-30"], "7.000,00 TL");
  });

  it("2.5.1 verisi (v2.4.9 kilidi + Kural Farkı Düzeltme Fişi 01.12.2026; kilit 02.01.2027): Kilidi Kaldır yolu — alt defter iletisinin adımları = sunucunun Kilidi Kaldır reddi", { timeout: 180_000 }, async () => {
    const root = mkdtempSync(path.join(tmpdir(), "d4c4-kilit-"));
    roots.push(root);
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(HERE, "fixtures", "d4a13-dka611", "v249-251.sqlite.gz"))));
    const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: { time: `${TODAY}T12:00:00+03:00`, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    sides.push(side);
    await side.app.context.ledger.snapshots.runPending();
    const view = await must("Kural Farkı ön izleme", side.api.get(CORRECTION));
    const posted = await side.api.post(CORRECTION, { requestId: rid(), digest: view.digest, confirm: true });
    assert.equal(posted.status, 200, JSON.stringify(posted.data).slice(0, 400));
    assert.equal(posted.data.voucher.date, "2026-12-01");
    assert.equal((await side.api.put("/api/admin/period-lock", { lockedUntil: "2027-01-02" })).status, 200);
    await side.app.context.ledger.snapshots.runPending();
    // Hedef K − 1 (30.12) fişi engellemiyor (düzelttiği gün 30.11) → iniş planı YOK; Kilidi Kaldır engelliyor → kaldırma planı.
    assert.equal((await side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-30" })).status, 200, "30.12'ye iniş serbest");
    assert.equal((await side.api.put("/api/admin/period-lock", { lockedUntil: "2027-01-02" })).status, 200);
    await side.app.context.ledger.snapshots.runPending();
    const refused = await side.api.put("/api/admin/period-lock", { lockedUntil: "" });
    assert.equal(refused.status, 409, JSON.stringify(refused.data).slice(0, 300));
    const server = refused.data.ileti.neYapmali;
    assert.deepEqual(refused.data.adimlar.map(step => step.tur + (step.gun !== undefined ? ` ${step.gun}` : "")), ["kilit 2026-11-30", "ters", "hedef "]);
    const facts = readDevirFacts({ store: side.app.store, ledger: side.app.context.ledger, K, today: TODAY, company: null, accountList: [], archives: [] });
    const rule = facts.preflight.kuralFarki;
    assert.equal(rule.kilitPlani, null, "30.12'ye iniş engelsiz");
    assert.deepEqual(bare(rule.kaldirPlani?.neYapmali), bare(server), "ön denetimin olgusu = sunucunun Kilidi Kaldır iletisi");
    // İletinin kurgusu bu olguyla (alt defter farkı varmış gibi — ileti metni ön denetimin işlevinden): ilk adımlar sunucunun hedef öncesi adımları.
    const out = devirPreflight({ ...facts.preflight, kuralFarki: { ...rule, satir: 0, altDefter: 1, altDefterSatirlari: [{ hesap: "120", alt: "", cari: "c1", cariAd: "Cari 1", minor: -1000 }] } }, null, { isRoot: true, today: TODAY });
    const alt = (out.durdurur || []).find(item => item.kod === "kural-farki-alt-defter");
    assert.ok(alt, JSON.stringify((out.durdurur || []).map(item => item.kod)));
    assert.deepEqual(bare(alt.neYapmali).slice(0, server.length - 1), bare(server).slice(0, -1));
    assert.equal(bare(alt.neYapmali)[server.length - 1], "Yönetim › Sistem › Dönem Kilidi'nde Kilidi Kaldır'ı seçin");
  });
});
