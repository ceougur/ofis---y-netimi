// D4a TUR 8 — İş 0 (c) BM-K4A-1 (1) YENİDEN ÜRETİM (KOD YOK). Senaryo düzeni test/devir-d4a7-kural-farki-etkin-fis.test.mjs ile aynı (kural kancası __testLedgerRule;
// çareler GERÇEK API). Kullanım: TZ=<tz> HUKUK_LICENSE_URL=http://127.0.0.1:9 node k4a1.mjs <kod kökü>
// Alt durumlar: (A) etkin fiş K−1'den çok önceyi düzeltiyor (fiş 01.07.2026; kilit K) — fark yokken / yeni fark varken devir duruyor mu, ileti Ters Kaydet istiyor mu, adımlar yürüyor mu;
// (B) etkin fiş yeni yılda (01.01.2027) ve kilit fişin tarihinden ileride (31.01.2027) — iletinin ilk adımı (Ters Kaydet) sunucuda yürüyor mu.
import path from "node:path";
import { pathToFileURL } from "node:url";

const [root] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const worker = await imp("server/lib/devir/plan-worker.mjs");
const out = (label, value) => console.log(JSON.stringify({ [label]: value }));
const K = "2026-12-31";
const TODAY = "2027-02-10";
let seq = 0;
const rid = () => `d4a8-k4a1-${process.pid}-${String(++seq).padStart(6, "0")}`;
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
    return { status: res.status, ileti: res.status === 200 ? "" : res.data?.error || res.data?.message || JSON.stringify(res.data).slice(0, 400) };
  };
  const correct = async () => {
    const view = await must("Kural Farkı ön izleme", ctx.api.get(CORRECTION));
    if (view.disabled) return { disabled: view.reason };
    return (await must("Kural Farkı Düzeltme Fişi", ctx.api.post(CORRECTION, { requestId: rid(), digest: view.digest, confirm: true }))).voucher;
  };
  const reverse = async (id, date) => {
    const res = await ctx.api.post(`/api/admin/ledger/vouchers/${id}/reverse`, { requestId: rid(), date });
    return { status: res.status, ileti: res.status === 200 ? "" : res.data?.error || res.data?.message || JSON.stringify(res.data).slice(0, 400) };
  };
  const preview = () => worker.runPreview({ store: ctx.app.store, ledger: ctx.app.context.ledger, job: { K, today: TODAY, option: "borc-alacak", company: null, isRoot: true } });
  const items = res => res.onDenetim.durdurur.map(row => ({ kod: row.kod, baslik: row.baslik, neOldu: row.neOldu, neden: row.neden, neYapmali: row.neYapmali, nereye: row.nereye?.ekran }));
  return { ctx, rule, lock, correct, reverse, preview, items };
}

// (A) fiş 01.07.2026 (düzelttiği gün 30.06.2026), kilit K.
{
  const t = await setup();
  try {
    out("A:kilit 30.06", await t.lock("2026-06-30"));
    t.rule.on = true;
    const voucher = await t.correct();
    out("A:fis", { tarih: voucher.date });
    out("A:kilit K", await t.lock(K));
    out("A1:farkYok:durdurur", t.items(t.preview()));
    t.rule.amount = 500000;
    const res = t.items(t.preview());
    out("A2:yeniFark:durdurur", res);
    // İletinin adımları sırayla: kilit 30.12 → fiş → kilit K.
    out("A2:adim kilit 30.12", await t.lock("2026-12-30"));
    const second = await t.correct();
    out("A2:adim fis", { tarih: second.date ?? null, disabled: second.disabled ?? null });
    out("A2:adim kilit K", await t.lock(K));
    out("A2:sonra:durdurur", t.items(t.preview()));
  } finally {
    await t.ctx.server.close();
  }
}

// (B) kilit K → fiş 01.01.2027 → kilit 31.01.2027 (fişin tarihinden ileride) → yeni fark.
{
  const t = await setup();
  try {
    out("B:kilit K", await t.lock(K));
    t.rule.on = true;
    const voucher = await t.correct();
    out("B:fis", { tarih: voucher.date });
    out("B:kilit 31.01.2027", await t.lock("2027-01-31"));
    t.rule.amount = 500000;
    const res = t.items(t.preview());
    out("B:durdurur", res);
    // İletinin ilk adımı Ters Kaydet ise: fişin kendi tarihiyle ters kayıt.
    out("B:adim1 Ters Kaydet (01.01.2027)", await t.reverse(voucher.id, "2027-01-01"));
    out("B:adim kilit 30.12 (ters kayıtsız)", await t.lock("2026-12-30"));
    // Çıkış var mı: kilidi fişin düzelttiği güne (31.12) almak → ters kayıt → kilit 30.12 → fiş → kilit.
    out("B:cikis kilit 31.12", await t.lock(K));
    out("B:cikis Ters Kaydet", await t.reverse(voucher.id, "2027-01-01"));
    out("B:cikis kilit 30.12", await t.lock("2026-12-30"));
    const second = await t.correct();
    out("B:cikis fis", { tarih: second.date ?? null, disabled: second.disabled ?? null });
    out("B:cikis kilit 31.01.2027", await t.lock("2027-01-31"));
    out("B:cikis sonra:durdurur", t.items(t.preview()));
  } finally {
    await t.ctx.server.close();
  }
}
