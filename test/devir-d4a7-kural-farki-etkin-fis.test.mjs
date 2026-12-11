// 2.5.2 D4a TUR 7 — İş 1 (c) BM-K2-1 (d4a7-tasarim.md §1c): saf S-KD-2'de (yalnız 'kural-farki-kilit'; alt defter farkı YOK) etkin Kural Farkı Düzeltme Fişi varken iletinin adımları
// SUNUCUNUN kilit kuralıyla yürümeli (DEVİR NEDEN DURDU — adım gerçekten yürür). Sunucu kuralı (routes/ledger.mjs unlockBlock; 2.5.2 KİLİT TUR 4a, S-KLDK-1 = A): kilit, etkin fişin
// DÜZELTTİĞİ günün (fiş tarihi − 1) öncesine alınamaz; o güne ya da sonrasına alınabilir (fiş yerinde kalır). BM-K2-1 (2.5.1) yazıldığında her geri alma reddediliyordu; S-KLDK-1 ile
// 'önce Ters Kaydet' YALNIZ kilidin gideceği gün (K − 1) fişin düzelttiği günden önceyse gerekir — yani fiş YENİ YILDA (K'den sonra) yazılmışsa.
// İş 0 (c) kök neden: okuyucu (plan-reader.mjs preflightFacts) etkin fiş listesini YALNIZ alt defter farkı varken dolduruyordu → saf S-KD-2'de fiş 01.01'deyken ileti 'kilidi 30.12'ye
// alın' adımıyla başlıyor, sunucu o adımı 409 ile reddediyor.
// Senaryo d3-kural deseni: kural değişikliği test kancasıyla (__testLedgerRule); çareler GERÇEK API (PUT period-lock, Kural Farkı Düzeltme Fişi, Ters Kaydet). Ön izleme kancalı ledger ile
// aynı işlevden (runPreview). Beklenen sayılar ELLE: kanca satışa B 659 / A 198 ekler; ilk tutar 3.000,00 TL (fişle düzeltilir), sonra 5.000,00 TL'ye çıkar → 2.000,00 TL fark kalır.
// TABANDA BEKLENEN KIRMIZI: 2. durumda (fiş 01.01.2027) 'kural-farki-kilit' iletisinin ilk adımı "Yönetim › Sistem › Dönem Kilidi'nde …" (Ters Kaydet adımı YOK); 1. durum tabanda da yeşil
// (koruma: düzeltme gereksiz Ters Kaydet adımı EKLEMEMELİ).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";

const worker = await import("../server/lib/devir/plan-worker.mjs");
const K = "2026-12-31";
const TODAY = "2027-02-10";
let seq = 0;
const rid = () => `d4a7-kural-${process.pid}-${String(++seq).padStart(6, "0")}`;
const CORRECTION = "/api/admin/ledger/rule-diff-correction";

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
  const party = (await must("cari", ctx.api.post("/api/workspace/accounts", { name: "Kural Müşterisi", type: "customer" }))).id;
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
  const ruleItems = out => out.onDenetim.durdurur.filter(row => row.kod.startsWith("kural-farki"));
  const noText = id => {
    const no = ctx.app.store.get("SELECT year, no FROM ledger_vouchers WHERE id = ?", id);
    return `Fiş ${no.year}-${String(no.no).padStart(6, "0")}`;
  };
  return { ctx, rule, lock, correct, preview, ruleItems, noText };
}

describe("D4a TUR 7 — İş 1 (c) BM-K2-1: saf S-KD-2'de etkin düzeltme fişi varken iletinin adımları sunucunun kilit kuralıyla yürür", () => {
  it("1) etkin fiş eski yılda (31.12.2026; düzelttiği gün 30.12): kilit 30.12'ye fiş yerinde kalarak alınabilir — ileti Ters Kaydet İSTEMEZ, adımlar sırayla yürür", { timeout: 180_000 }, async () => {
    const t = await setup();
    try {
      await must("kilit 30.12", t.lock("2026-12-30"));
      t.rule.on = true;
      const voucher = await t.correct();
      assert.equal(voucher.date, "2026-12-31");
      await must("kilit K", t.lock(K));
      assert.deepEqual(t.ruleItems(t.preview()).map(row => row.kod), [], "ilk fark düzeltildi");
      t.rule.amount = 500000;
      const out = t.preview();
      const items = t.ruleItems(out);
      assert.deepEqual(items.map(row => row.kod), ["kural-farki-kilit"], out.onDenetim.durdurur.map(row => row.kod).join(", "));
      assert.match(items[0].neYapmali[0], /^Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına 30\.12\.2026 yazıp Kilitle'yi seçin/);
      assert.equal(items[0].neYapmali.some(step => /Ters Kaydet/.test(step)), false, items[0].neYapmali.join(" | "));
      // Adımlar sırayla (iletinin dediği): kilit 30.12 (fiş yerinde) → fiş (31.12) → kilit K → geçer.
      await must("kilit 30.12 (fiş etkin)", t.lock("2026-12-30"));
      const second = await t.correct();
      assert.equal(second.date, "2026-12-31");
      await must("kilit K", t.lock(K));
      const after = t.preview();
      assert.deepEqual(t.ruleItems(after).map(row => row.kod), [], after.onDenetim.durdurur.map(row => row.kod).join(", "));
    } finally {
      await t.ctx.server.close();
    }
  });

  it("2) etkin fiş YENİ YILDA (01.01.2027; düzelttiği gün 31.12): ilk adım o fişin Ters Kaydet'i; adımsız kilit 30.12 sunucuda 409; adımlar sırayla uygulanınca devir geçer", { timeout: 180_000 }, async () => {
    const t = await setup();
    try {
      await must("kilit K", t.lock(K));
      t.rule.on = true;
      const voucher = await t.correct();
      assert.equal(voucher.date, "2027-01-01", "kilit K iken fiş K + 1'e düşer");
      t.rule.amount = 500000;
      const out = t.preview();
      const items = t.ruleItems(out);
      assert.ok(items.some(row => row.kod === "kural-farki-kilit"), out.onDenetim.durdurur.map(row => row.kod).join(", "));
      const item = items.find(row => row.kod === "kural-farki-kilit");
      const noText = t.noText(voucher.id);
      // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.2 D4c TUR 4 — İş 4 (K; S-DKK4A-1 = A)): adımlar Dönem Kilidi'nin KENDİ iletisinden (lib/lock-guide.mjs; PUT'un 409 iletisiyle aynı cümle) — kural aynı
      // (önce o fişin Ters Kaydet'i, sonra kilit 30.12), cümle Dönem Kilidi'ninki.
      assert.equal(item.neYapmali[0], `Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden ${noText} için Ters Kaydet'i seçin (ters kayıt fişin kendi tarihiyle yazılır: 01.01.2027).`);
      assert.match(item.neYapmali[1], /^Sonra Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına 30\.12\.2026 yazıp Kilitle'yi seçin/);
      // İletinin dediği doğru mu: Ters Kaydet ATLANIRSA kilit 30.12'ye alınamaz (sunucu kuralı).
      const refused = await t.lock("2026-12-30");
      assert.equal(refused.status, 409, `etkin fiş (01.01.2027) varken kilit 30.12: ${refused.status} ${JSON.stringify(refused.data).slice(0, 300)}`);
      // Adımlar sırayla: Ters Kaydet (fişin kendi tarihi 01.01.2027) → kilit 30.12 → fiş (31.12, 5.000) → kilit K → geçer.
      await must("Ters Kaydet", t.ctx.api.post(`/api/admin/ledger/vouchers/${voucher.id}/reverse`, { requestId: rid(), date: "2027-01-01" }));
      await must("kilit 30.12 (ters kayıttan sonra)", t.lock("2026-12-30"));
      const second = await t.correct();
      assert.equal(second.date, "2026-12-31");
      await must("kilit K", t.lock(K));
      const after = t.preview();
      assert.deepEqual(t.ruleItems(after).map(row => row.kod), [], after.onDenetim.durdurur.map(row => row.kod).join(", "));
    } finally {
      await t.ctx.server.close();
    }
  });
});
