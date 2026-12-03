// 2.5.2 KİLİT TUR 4a — S-KLDK-1 = A (KULLANICI 03.12.2026 03:57 UTC, BM-SORU-1, AYNEN: "sorularına önerini uygula"): Kural Farkı Düzeltme Fişi varken kilidin geri alınması
// YALNIZ fişin düzelttiği günün ÖNCESİNE inişte reddedilir; o güne kadar serbest, fiş yerinde kalır, ikinci fiş açılmaz; ileti üç adımı ve fişin düzelttiği dönemi yazar (2.5.1'deki gibi).
// Kâhin (beklenen sayılar) KARAR METNİNDEN: kilit 31.12.2025; fiş 01.01.2026, 22.300,00 TL; kilit 31.03.2026; 31.01.2026'ya geri = KABUL; 30.11.2025'e = RET (iletide 31.12.2025 ve
// öncesi + üç adım); kilit 31.12.2025 → Ters Kaydet (01.01.2026) → kilit 30.11.2025 = KABUL → program 22.300,00'lük farkı yeni fişle öneriyor. Birden çok etkin fiş: kural HER fişe ayrı
// (görev metni madde 1 — kararın doğrudan okuması); iki etkin fiş 2.5.1 verisinde oluşuyor (docs/devir/2.5.2-DEVAM/kilit4a-tasarim.md §3) — eski sürümün kilit yoluyla kurulur.
// Defter değişmezi: 1–5 sınıfı "baştan (güncel kural) − karma" farkı ya 0 (fark düzeltilmiş) ya da TEK fişin satırları (fark bir kez, düzeltilmemiş) — hiçbir adımda iki kat değil.
// Veri: programın ürettiği v2.4.9 fikstürü surum-2.4.9-s127. Saat sahte ve sabit (ders 13); lisans servisi yok (ders 30). Sayılar yanıt gövdesinden ve veri tabanından (ders 3).
// ESKİ KOD (taban t252-f-sinama1) beklenen nedenle KIRMIZI: 31.01.2026'ya geri alma 409 rule-diff-correction-active, iletide '31.03.2026 ve öncesi', üç adım yok; iki fişte ileti
// ikisini de engelleyen sayar (30.11.2025'e inişte yalnız 31.12.2025'i düzelten fiş engellemeli).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { readFixture, unpackFixture } from "./guvenilirlik/fikstur.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { eskiSurumKilidi } from "./fixtures/eski-kilit-yolu.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const URL = "/api/admin/ledger/rule-diff-correction";
const LOCK_URL = "/api/admin/period-lock";
let seq = 0;
const rid = () => `k4a-${process.pid}-${String(++seq).padStart(8, "0")}`;
const codeOf = res => res.data?.code ?? res.data?.error?.code;
const bodyOf = res => (res.data?.error && typeof res.data.error === "object" ? res.data.error : res.data) || {};
const metinOf = res => (typeof res.data?.error === "string" ? res.data.error : bodyOf(res).message || bodyOf(res).error || "");
const class15 = entries => {
  const out = new Map();
  for (const entry of entries) for (const line of entry.lines) if (/^[1-5]/.test(line.account)) out.set(line.account, (out.get(line.account) || 0) + line.debit - line.credit);
  return out;
};
/** 1–5 sınıfı: baştan (güncel kural, fişsiz) − karma (donmuş + canlı + fişler). */
function gap(app) {
  const karma = class15(app.ledger.book({}));
  const fresh = class15(app.ledger.build().filter(entry => !String(entry.id).startsWith("voucher")));
  const out = {};
  for (const key of new Set([...karma.keys(), ...fresh.keys()])) {
    const value = (fresh.get(key) || 0) - (karma.get(key) || 0);
    if (value) out[key] = value;
  }
  return out;
}
/** Fişin 1–5 sınıfı satırlarının neti (borç artı). */
function lines15(voucher) {
  const out = {};
  for (const line of voucher.lines) if (/^[1-5]/.test(line.account)) out[line.account] = (out[line.account] || 0) + line.debit - line.credit;
  for (const key of Object.keys(out)) if (!out[key]) delete out[key];
  return out;
}

async function boot() {
  const name = "surum-2.4.9-s127";
  const meta = readFixture(name);
  const today = meta.oncesi?.today || String(meta.now || "").slice(0, 10);
  const fixture = unpackFixture(name);
  const server = await bootVersion(CURRENT, { dataDir: fixture.dataDir, backupDir: fixture.backupDir, maxCompanies: 10, now: { time: `${today}T12:00:00+03:00`, fixed: true }, integrityScan: false });
  await server.app.ledger.snapshots.runPending();
  const api = await server.login();
  const app = server.app;
  const t = {
    app, api, meta,
    lockOf: () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "",
    lockEvents: () => app.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type LIKE 'ledger.period.%'").n,
    fisCount: () => app.store.get("SELECT COUNT(*) AS n FROM ledger_vouchers WHERE type = 'rule-diff-correction'").n,
    active: () => app.store.all("SELECT v.year || '-' || v.no AS no FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' AND NOT EXISTS (SELECT 1 FROM ledger_vouchers r WHERE r.reversal_of = v.id) ORDER BY v.date").map(row => row.no),
    async post() {
      const view = (await api.get(URL)).data;
      assert.equal(view.disabled, false, `ön koşul: fiş yazılabilir (${view.code} ${view.reason})`);
      const res = await api.post(URL, { requestId: rid(), digest: view.digest, confirm: true });
      assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 400));
      return res.data.voucher;
    },
    async lock(value) {
      const res = await api.put(LOCK_URL, { lockedUntil: value, force: true });
      await app.ledger.snapshots.runPending();
      return res;
    },
    async accept(value, what) {
      const before = t.fisCount();
      const res = await t.lock(value);
      assert.equal(res.status, 200, `${what}: ${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
      assert.equal(t.lockOf(), value, `${what}: kilit (veri tabanı)`);
      assert.equal(t.fisCount(), before, `${what}: fiş sayısı değişmedi`);
      return res;
    },
    async refuse(value, what) {
      const lock = t.lockOf();
      const events = t.lockEvents();
      const res = await t.lock(value);
      assert.equal(res.status, 409, `${what}: ${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
      assert.equal(codeOf(res), "rule-diff-correction-active", what);
      assert.equal(t.lockOf(), lock, `${what}: kilit değişmedi (veri tabanı)`);
      assert.equal(t.lockEvents(), events, `${what}: kilit izi yazılmadı`);
      const body = bodyOf(res);
      const ileti = { ...body.ileti, metin: metinOf(res) };
      assert.deepEqual(iletiDenetimi(ileti), [], `${what}: ileti denetimi ${JSON.stringify(ileti)}`);
      console.log(`İLETİ (${what}): ${ileti.metin}`);
      return { body, ileti };
    },
    view: async () => (await api.get(URL)).data,
    card: async () => (await api.get("/api/workspace/ledger/lock")).data,
    close: async () => {
      await server.close().catch(() => {});
      fixture.cleanup();
    },
  };
  return t;
}

describe("S-KLDK-1 = A — Kural Farkı Düzeltme Fişi varken kilit, fişin düzelttiği güne kadar geri alınabilir", () => {
  it("BULGU 1 örneği: kilit 31.12.2025 → fiş 01.01.2026 22.300 → kilit 31.03.2026 → 31.01.2026 KABUL → 30.11.2025 RET (31.12.2025 ve öncesi, üç adım) → 31.12.2025 → Ters Kaydet → 30.11.2025 KABUL → yeni fiş önerilir", { timeout: 300_000 }, async () => {
    const t = await boot();
    try {
      assert.equal(t.lockOf(), "2025-12-31", "ön koşul: kilit 31.12.2025");
      const fis = await t.post();
      assert.deepEqual([fis.noText, fis.date, fis.lines.reduce((sum, line) => sum + line.debit, 0)], ["Fiş 2026-000001", "2026-01-01", 2_230_000], "fiş 01.01.2026, 22.300,00 TL");
      const once = lines15(fis);
      assert.ok(Object.keys(once).length > 0, "ön koşul: fişin 1–5 sınıfı satırı var");
      assert.deepEqual(gap(t.app), {}, "fişten sonra fark düzeltilmiş");

      // İleri almak ve aynı güne yeniden kaydetmek denetlenmez.
      await t.accept("2026-03-31", "kilit 31.03.2026'ya ileri");
      await t.accept("2026-03-31", "aynı güne yeniden kaydet");
      assert.deepEqual(gap(t.app), {}, "ileri almadan sonra defter");

      // KABUL: fişin düzelttiği günden sonraya geri alma (2.5.1'deki gibi); fiş yerinde, ikinci fiş açılmaz, fark iki kez sayılmaz.
      await t.accept("2026-01-31", "kilit 31.01.2026'ya geri");
      assert.deepEqual(t.active(), ["2026-1"], "fiş yerinde (etkin)");
      const after = await t.view();
      assert.equal(after.code, "rule-diff-nothing", `ikinci fiş önerilmez: ${after.reason}`);
      assert.deepEqual(gap(t.app), {}, "geri almadan sonra defter (fark bir kez düzeltilmiş)");

      // RET: düzelttiği günün öncesine iniş — iletide 31.12.2025 ve öncesi + üç adım (kilidi 31.12.2025'e al → Ters Kaydet → kilidi 30.11.2025'e al).
      const back = await t.refuse("2025-11-30", "kilit 30.11.2025'e");
      assert.match(back.ileti.neOldu, /^Fiş 2026-000001 \(01\.01\.2026, 22\.300,00 TL\) numaralı Kural Farkı Düzeltme Fişi kilitli dönemin \(31\.12\.2025 ve öncesi\) Kural Değişikliği Farkını düzeltiyor$/);
      assert.match(back.ileti.neden, /^Kilit 30\.11\.2025 gününe alınırsa .*ikinci bir fişle yeniden düzeltilebilir.*en erken 31\.12\.2025 gününe geri alınabilir$/);
      assert.equal(back.ileti.neYapmali.length, 3, JSON.stringify(back.ileti.neYapmali));
      assert.match(back.ileti.neYapmali[0], /^Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına 31\.12\.2025 yazıp Kilitle'yi seçin/);
      assert.match(back.ileti.neYapmali[1], /Kural Farkı Düzeltme Fişi'nde .*Fiş 2026-000001 için Ters Kaydet'i seçin \(ters kayıt fişin kendi tarihiyle yazılır: 01\.01\.2026\)$/);
      assert.match(back.ileti.neYapmali[2], /^Sonra Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına 30\.11\.2025 yazıp Kilitle'yi seçin; o dönemde fark hâlâ varsa program yeni düzeltme fişini önerir$/);
      assert.equal(back.ileti.nereye.ekran, "Yönetim › Sistem › Kural Farkı Düzeltme Fişi");
      assert.deepEqual(back.body.fisler.map(row => [row.no, row.tarih, row.duzelttigiGun, row.tutarMinor]), [["Fiş 2026-000001", "2026-01-01", "2025-12-31", 2_230_000]]);
      assert.equal(back.body.enErken, "2025-12-31");

      // Sınır: bir gün önce RET, düzelttiği gün KABUL (üç adımın birincisi).
      await t.refuse("2025-12-30", "kilit 30.12.2025'e (bir gün önce)");
      await t.accept("2025-12-31", "kilit 31.12.2025'e (fişin düzelttiği gün)");
      assert.deepEqual(gap(t.app), {}, "düzelttiği güne geri almadan sonra defter");
      // Kilit fişin gününde: ret iletisinde 'kilidi 31.12.2025'e al' adımı yok (iki adım).
      const atDay = await t.refuse("2025-11-30", "kilit 31.12.2025'teyken 30.11.2025'e");
      assert.equal(atDay.ileti.neYapmali.length, 2, JSON.stringify(atDay.ileti.neYapmali));
      assert.match(atDay.ileti.neYapmali[0], /Ters Kaydet/);

      // İkinci adım: Ters Kaydet (ekrandaki gibi tarihsiz) fişin kendi tarihiyle.
      const rev = await t.api.post(`/api/admin/ledger/vouchers/${fis.id}/reverse`, { requestId: rid() });
      assert.equal(rev.status, 200, JSON.stringify(rev.data).slice(0, 300));
      assert.equal(rev.data.voucher.date, "2026-01-01", "ters kayıt fişin kendi tarihiyle");
      assert.deepEqual(t.active(), [], "etkin fiş kalmadı");
      assert.deepEqual(gap(t.app), once, "ters kayıttan sonra fark BİR KEZ (fişin satırları kadar) görünür");
      assert.deepEqual((await t.card()).unlock, { allowed: true });

      // Üçüncü adım: kilit 30.11.2025 KABUL → program farkı yeni fişle öneriyor (22.300,00).
      await t.accept("2025-11-30", "kilit 30.11.2025'e");
      const offer = await t.view();
      assert.equal(offer.disabled, false, `yeni fiş önerilir: ${offer.code} ${offer.reason}`);
      assert.equal(offer.totalMinor, 2_230_000, "önerilen fiş 22.300,00 TL");
      assert.equal(offer.date, "2025-12-01");
      assert.deepEqual(gap(t.app), once, "fark bir kez");
      const second = await t.post();
      assert.equal(second.date, "2025-12-01");
      assert.deepEqual(gap(t.app), {}, "yeni fişten sonra fark düzeltilmiş — iki kez sayılmadı");
      assert.deepEqual(t.active(), ["2025-1"]);
    } finally {
      await t.close();
    }
  });

  it("ekran yanıtı ve ileti (kilit 31.03.2026'ya ileri alınmış): dönem fişin DÜZELTTİĞİ gün (31.12.2025), şimdiki kilit değil; en erken gün; Kilidi Kaldır üç adım", { timeout: 300_000 }, async () => {
    const t = await boot();
    try {
      const fis = await t.post();
      assert.deepEqual([fis.noText, fis.date], ["Fiş 2026-000001", "2026-01-01"]);
      await t.accept("2026-03-31", "kilit 31.03.2026'ya ileri");
      // Ekran: Kilidi Kaldır pasif; iletide fişin DÜZELTTİĞİ dönem (şimdiki kilit değil), en erken gün ve üç adım (kaldırma).
      const card = await t.card();
      assert.equal(card.unlock.allowed, false, JSON.stringify(card.unlock));
      assert.doesNotMatch(card.unlock.reason, /31\.03\.2026 ve öncesi/, "şimdiki kilit dönem diye yazılmaz");
      assert.match(card.unlock.reason, /kilitli dönemin \(31\.12\.2025 ve öncesi\)/);
      assert.equal(card.unlock.enErken, "2025-12-31", "en erken geri alma günü = fişin düzelttiği gün");
      assert.match(card.unlock.reason, /en erken 31\.12\.2025 gününe geri alınabilir/);
      const clear = await t.refuse("", "Kilidi Kaldır (kilit 31.03.2026)");
      assert.equal(clear.ileti.neYapmali.length, 3, JSON.stringify(clear.ileti.neYapmali));
      assert.match(clear.ileti.neYapmali[0], /^Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına 31\.12\.2025 yazıp Kilitle'yi seçin/);
      assert.match(clear.ileti.neYapmali[1], /Ters Kaydet/);
      assert.match(clear.ileti.neYapmali[2], /Kilidi Kaldır/);
    } finally {
      await t.close();
    }
  });

  it("iki etkin fiş (2.5.1 verisi): kural her fişe ayrı — 30.11.2025'e inişte yalnız 31.12.2025'i düzelten fiş engeller; adımlar en geç düzelttiği günden başlar", { timeout: 300_000 }, async () => {
    const t = await boot();
    try {
      const a = await t.post();
      assert.deepEqual([a.noText, a.date], ["Fiş 2026-000001", "2026-01-01"]);
      // 2.5.1'in kilit ucu (ret yok): kilit 31.10.2025 → kalan fark 1.100,00 → ikinci fiş 01.11.2025 (tasarım notu §3, mb-eski ile aynı sayılar).
      await eskiSurumKilidi(t.app, "2025-10-31");
      const b = await t.post();
      assert.deepEqual([b.noText, b.date, b.lines.reduce((sum, line) => sum + line.debit, 0)], ["Fiş 2025-000001", "2025-11-01", 110_000], "ikinci fiş 01.11.2025, 1.100,00 TL");
      await t.accept("2025-12-31", "kilit 31.12.2025'e ileri");
      assert.deepEqual(t.active(), ["2025-1", "2026-1"], "iki etkin fiş");
      assert.deepEqual(gap(t.app), {}, "iki fişle defter");
      const nov = await t.refuse("2025-11-30", "30.11.2025 (yalnız F1 engeller)");
      assert.deepEqual(nov.body.fisler.map(row => row.no), ["Fiş 2026-000001"], "engelleyen yalnız 31.12.2025'i düzelten fiş");
      // 2.5.2 KİLİT TUR 4b-1 (S-DKK4A-1 = A, BM-K4A-2): 'en erken' yalnız şimdiki kilitten ÖNCEYSE bir geri alma günüdür — kilit zaten düzelttiği günlerin en geçinde (31.12.2025)
      // → alan boş, iletide "kilit daha geriye alınamaz" (eski beklenti "2025-12-31" ileri / aynı günü 'en erken' diye yazıyordu).
      assert.equal((await t.card()).unlock.enErken, "", "en erken gün yok (kilit düzelttiği günlerin en geçinde)");
      assert.match((await t.card()).unlock.reason, /Fişler yerinde kalırken kilit şimdiki gününden \(31\.12\.2025\) daha geriye alınamaz/);
      assert.doesNotMatch(nov.ileti.metin, /2025-000001/, "31.10.2025'i düzelten fiş iletide yok");
      const oct = await t.refuse("2025-10-31", "31.10.2025 (F2'nin günü; yalnız F1)");
      assert.deepEqual(oct.body.fisler.map(row => row.no), ["Fiş 2026-000001"]);

      const sep = await t.refuse("2025-09-30", "30.09.2025 (ikisi)");
      assert.deepEqual(sep.body.fisler.map(row => row.no).sort(), ["Fiş 2025-000001", "Fiş 2026-000001"]);
      assert.match(sep.ileti.neOldu, /Fiş 2026-000001 \(01\.01\.2026, 22\.300,00 TL\) 31\.12\.2025 ve öncesini ve Fiş 2025-000001 \(01\.11\.2025, 1\.100,00 TL\) 31\.10\.2025 ve öncesini$/);
      assert.equal(sep.ileti.neYapmali.length, 4, JSON.stringify(sep.ileti.neYapmali));
      assert.match(sep.ileti.neYapmali[0], /Fiş 2026-000001 için Ters Kaydet'i seçin \(ters kayıt fişin kendi tarihiyle yazılır: 01\.01\.2026\)$/);
      assert.match(sep.ileti.neYapmali[1], /^Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına 31\.10\.2025 yazıp Kilitle'yi seçin/);
      assert.match(sep.ileti.neYapmali[2], /Fiş 2025-000001 için Ters Kaydet'i seçin \(ters kayıt fişin kendi tarihiyle yazılır: 01\.11\.2025\)$/);
      assert.match(sep.ileti.neYapmali[3], /alanına 30\.09\.2025 yazıp Kilitle'yi seçin/);

      // F1 ters kaydedilince F2'nin gününe kadar serbest; daha geriye yalnız F2 engeller.
      const rev = await t.api.post(`/api/admin/ledger/vouchers/${a.id}/reverse`, { requestId: rid() });
      assert.equal(rev.status, 200, JSON.stringify(rev.data).slice(0, 300));
      await t.accept("2025-11-30", "F1 ters → 30.11.2025");
      assert.equal((await t.card()).unlock.enErken, "2025-10-31");
      const sep2 = await t.refuse("2025-09-30", "F1 ters → 30.09.2025 (yalnız F2)");
      assert.deepEqual(sep2.body.fisler.map(row => row.no), ["Fiş 2025-000001"]);
      assert.equal(sep2.ileti.neYapmali.length, 3, JSON.stringify(sep2.ileti.neYapmali));
      assert.match(sep2.ileti.neYapmali[0], /alanına 31\.10\.2025 yazıp Kilitle'yi seçin/);
      await t.refuse("", "F1 ters → Kilidi Kaldır (F2)");
      await t.accept("2025-10-31", "F1 ters → 31.10.2025 (F2'nin günü)");
      assert.deepEqual(t.active(), ["2025-1"], "F2 yerinde");
      // F1 ters kaydedildi: F1'in düzelttiği farkın 31.10.2025 ve öncesine düşen kısmı yeniden düzeltilmemiş — program onu yeni fişle önerir; yazılınca fark kapanır (iki kez sayılmaz).
      const view = await t.view();
      console.log(`31.10.2025 (F1 ters, F2 etkin): öneri ${view.disabled ? `yok (${view.code})` : `${view.totalMinor / 100} TL, ${view.date}`} · fark ${JSON.stringify(gap(t.app))}`);
      if (!view.disabled) {
        assert.equal(view.date, "2025-11-01");
        await t.post();
      }
      assert.deepEqual(gap(t.app), {}, "31.10.2025'te fark bir kez düzeltilmiş");
    } finally {
      await t.close();
    }
  });
});
