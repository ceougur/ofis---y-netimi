// 2.5.1 KİLİT PAKETİ — BM-T5-3 (D3 tur 5 BAŞ MİMAR KARARI, AYNEN: "alt defter kural farkı iletisinin 1. adımı 'Kilidi Aç' — S-KD2-3 = A ile etkin düzeltme fişi varken reddedilecek;
// iletiye 'önce Ters Kaydet' adımı eklenir") + S-KD2-3 = A (kullanıcı 27.11 18:16 UTC) + DEVİR NEDEN DURDU (kullanıcı 27.11 11:39 UTC: ne oldu / neden / ne yapmalı / nereye).
// Senaryo (test kancası __testLedgerRule — test/devir-d3-kural deseni; çareler GERÇEK API): kilit 30.11.2026; eski kural aynı caride 120 +4.000 / 128 −4.000 (alt defter — fişle düzeltilmez)
// ile donmuş; yeni kural satışa 659 / 198 3.000,00 TL ekler (fişle düzeltilir). Kural Farkı Düzeltme Fişi yazılır (01.12.2026) → yalnız alt defter farkı kalır, fiş ETKİN.
// Beklenen (karar metninden, ELLE): ön denetimin "Kilidi Açıp Yeniden Kilitleyin" iletisinin 1. adımı fişi Ters Kaydet ile geri almak (fiş numarası ve tarihiyle); fiş etkinken Kilidi Aç
// 409; adımlar sırayla uygulanınca (Ters Kaydet → Kilidi Aç → Yeniden Kilitle) alt defter farkı kalkar. Fiş YOKKEN ileti AYNEN (devir-d3-kural testi). Eski kodda KIRMIZI: 1. adım "Kilidi Aç".
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { katalogaYaz } from "./fixtures/devir-d3-ileti-katalog.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const worker = await import("../server/lib/devir/plan-worker.mjs").catch(() => null);
const K = "2026-12-31";
const LOCK = "2026-11-30";
const TODAY = "2027-02-10";
const CORRECTION = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `kbm53-${process.pid}-${String(++seq).padStart(6, "0")}`;
const forInvoice = (entries, id, change) => entries.map(entry => (entry.id.includes(id) ? change(entry) : entry));
const line120 = entry => entry.lines.find(line => line.account === "120");
// Eski kural (dondurulan): aynı caride 120 +4.000 / 128 −4.000. Yeni kural (canlı): satışa 659 / 198 3.000,00 TL.
const oldRule = (entries, ids) => forInvoice(entries, ids.invoices[0], entry => ({ ...entry, lines: [...entry.lines.map(line => (line.account === "120" ? { ...line, debit: line.debit + 400000 } : line)), { ...line120(entry), account: "128", debit: 0, credit: 400000 }] }));
const newRule = (entries, ids) =>
  forInvoice(entries, ids.invoices.at(-1), entry => {
    const base = entry.lines.find(line => line.account === "600");
    return { ...entry, lines: [...entry.lines, { ...base, account: "659", sub: "", party: "", debit: 300000, credit: 0 }, { ...base, account: "198", sub: "", party: "", debit: 0, credit: 300000 }] };
  });

describe("BM-T5-3 — etkin Kural Farkı Düzeltme Fişi varken devirin alt defter iletisi önce Ters Kaydet der", () => {
  it("alt defter farkı + etkin fiş: 1. adım Ters Kaydet (fiş no + tarih); Kilidi Aç 409; adımlar uygulanınca alt defter farkı kalkar", { timeout: 180_000 }, async () => {
    assert.ok(worker, "D3 ön izleme yok");
    const rule = { old: false, live: false, ids: {} };
    rule.fn = entries => {
      let out = entries;
      if (rule.old) out = oldRule(out, rule.ids);
      if (rule.live) out = newRule(out, rule.ids);
      return out;
    };
    const ctx = await boot({ now: { time: `${TODAY}T12:00:00+03:00`, fixed: true }, __testLedgerRule: rule });
    try {
      const party = (await must("cari", ctx.api.post("/api/workspace/accounts", { name: "Kural Müşterisi A", type: "customer" }))).id;
      const invoices = [];
      for (const [date, price] of [["2026-03-10", 10000], ["2026-06-10", 5000]]) invoices.push((await must(`satış ${date}`, ctx.api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: date, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id);
      rule.ids = { invoices };
      // Eski kuralla donmuş kilitli dönem (eski sürümün dondurduğu veri; aynı işlevin eşzamanlı kipi).
      rule.old = true;
      ctx.store.tx(() => {
        ctx.app.context.period.setLock(LOCK);
        ctx.app.ledger.snapshots.freezeSync({ through: LOCK, reason: "test" });
      });
      rule.old = false;
      rule.live = true;
      const preview = () => worker.runPreview({ store: ctx.app.store, ledger: ctx.app.context.ledger, job: { K, today: TODAY, option: "borc-alacak", company: null, isRoot: true } });
      const lock = async value => {
        const res = await ctx.api.put("/api/admin/period-lock", { lockedUntil: value });
        if (res.status === 200) await ctx.app.ledger.snapshots.runPending();
        return res;
      };
      // Kural Farkı Düzeltme Fişi (fişle düzeltilebilen 659 / 198) — yalnız alt defter farkı kalır.
      const view = await must("Kural Farkı ön izleme", ctx.api.get(CORRECTION));
      assert.equal(view.disabled, false, view.reason);
      assert.equal(view.date, "2026-12-01");
      const voucher = (await must("Kural Farkı Düzeltme Fişi", ctx.api.post(CORRECTION, { requestId: rid(), digest: view.digest, confirm: true }))).voucher;
      const out = preview();
      const items = out.onDenetim.durdurur.filter(row => row.kod.startsWith("kural-farki"));
      assert.deepEqual(items.map(row => row.kod), ["kural-farki-alt-defter"], out.onDenetim.durdurur.map(row => row.kod).join(", "));
      const row = items[0];
      assert.deepEqual(iletiDenetimi(row), [], "dört alan, yasak kalıp yok");
      assert.deepEqual(row.neYapmali, [
        // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.2 D4c TUR 4 — İş 4 (K; S-DKK4A-1 = A)): 1. adım Dönem Kilidi'nin Kilidi Kaldır reddiyle AYNI cümle (lib/lock-guide.mjs) — kural aynı.
        `Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden ${voucher.noText} için Ters Kaydet'i seçin (ters kayıt fişin kendi tarihiyle yazılır: 01.12.2026).`,
        // BEKLENTİ BİLEREK DEĞİŞTİ (tur 2 — BM (b)): ekrandaki adlar; 1. adımın sonu "kilit açılamaz" → "kilit kaldırılamaz" (ekranın düğmesi Kilidi Kaldır).
        "Yönetim › Sistem › Dönem Kilidi'nde Kilidi Kaldır'ı seçin.",
        "Sonra Son Kapalı Gün (Dahil) alanına 30.11.2026 yazıp Kilitle'yi seçin; kilitli dönem güncel kuralla yeniden donar.",
        "Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın.",
      ]);
      assert.equal(row.nereye.ekran, "Yönetim › Sistem › Dönem Kilidi");
      assert.match(row.metin, /Ters Kaydet/);
      katalogaYaz("kilit-bm-t5-3", "BM-T5-3: alt defter farkı (aynı caride 120 / 128) + etkin Kural Farkı Düzeltme Fişi, kilit 30.11.2026", row, "API + kural kancası");
      // İletinin 1. adımı atlanırsa (fiş etkinken Kilidi Aç) program reddeder — iletinin sırası programın kendi kuralıyla aynı.
      const refused = await lock("");
      assert.equal(refused.status, 409, JSON.stringify(refused.data).slice(0, 300));
      assert.equal(refused.data?.code ?? refused.data?.error?.code, "rule-diff-correction-active");
      assert.equal(ctx.app.context.period.lockedUntil(), LOCK);
      // Adımlar sırayla (gerçek API): Ters Kaydet → Kilidi Aç → Yeniden Kilitle (dondurma güncel kuralla) → alt defter farkı kalkar.
      assert.equal((await ctx.api.post(`/api/admin/ledger/vouchers/${voucher.id}/reverse`, { requestId: rid() })).status, 200);
      assert.equal((await lock("")).status, 200);
      assert.equal((await lock(LOCK)).status, 200);
      const after = preview();
      assert.deepEqual(after.onDenetim.durdurur.filter(r => r.kod === "kural-farki-alt-defter"), [], after.onDenetim.durdurur.map(r => r.kod).join(", "));
    } finally {
      await ctx.server.close();
    }
  });
});
