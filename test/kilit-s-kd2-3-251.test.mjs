// 2.5.1 KİLİT PAKETİ — S-KD2-3 = A (KULLANICI 27.11.2026 18:16 UTC, AYNEN: "önerlerini uygula" — Kural Değişikliği Farkı Düzeltme Fişi etkinken Dönem Kilidi'nin 'Kilidi Aç'ı
// REDDEDİLİR; program açık Türkçe iletiyle 'önce düzeltme fişini ters kaydedin' der — DEVİR NEDEN DURDU düzeninin dört alanıyla: ne oldu / neden / ne yapmalı / nereye).
// Sorunun örneği: fark için fiş yazıldı; kilit açılıp yeniden konunca fark ikinci kez düzeltilirse 602 / 519 iki kez sayılır. Kabul: etkin fiş varken açma (Kilidi Kaldır ve kilidi daha
// erken güne almak — BAŞ MİMAR KD3-4 KABUL) 409 + dört alan, kilit DEĞİŞMEZ (veri tabanından — ders 3); aynı güne yeniden kaydetme açma değildir (200); fiş ters kaydedilince açılır;
// yeniden kilitlenince ikinci fiş yazılamaz, defter değişmezi (karma 1–5 sınıfı = yeni kuralla baştan türetilmiş) tutar. Ekran: GET kilit yanıtı Kilidi Kaldır'ı pasif + nedenli verir.
// Veri: programın ürettiği v2.4.9 fikstürü (surum-2.4.9-s127; kilit 31.12.2025; Excel kartlarının kural farkı — test/kural-farki-duzeltme-250 [1] ile aynı kaynak).
// ESKİ KOD (taban) beklenen nedenle KIRMIZI: Kilidi Kaldır 200 (kilit kalkar), GET'te unlock alanı yok.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { readFixture, unpackFixture } from "./guvenilirlik/fikstur.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const URL = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `kkd-${process.pid}-${String(++seq).padStart(8, "0")}`;
const codeOf = res => res.data?.code ?? res.data?.error?.code;
const bodyOf = res => (res.data?.error && typeof res.data.error === "object" ? res.data.error : res.data) || {};
const class15 = entries => {
  const out = new Map();
  for (const entry of entries) for (const line of entry.lines) if (/^[1-5]/.test(line.account)) out.set(line.account, (out.get(line.account) || 0) + line.debit - line.credit);
  return out;
};
function invariantBad(app) {
  const karma = class15(app.ledger.book({}));
  const fresh = class15(app.ledger.build().filter(entry => !String(entry.id).startsWith("voucher")));
  return [...new Set([...karma.keys(), ...fresh.keys()])].filter(key => (karma.get(key) || 0) !== (fresh.get(key) || 0)).map(key => `${key}: karma ${(karma.get(key) || 0) / 100} ↔ baştan ${(fresh.get(key) || 0) / 100}`);
}

describe("S-KD2-3 = A — etkin Kural Farkı Düzeltme Fişi varken Dönem Kilidi açılamaz", () => {
  it("v2.4.9 verisi: fiş yazılır → Kilidi Kaldır ve geriye alma 409 (dört alan, kilit değişmez) → aynı gün 200 → Ters Kaydet → açılır → yeniden kilit → ikinci fiş yok, defter tutar", { timeout: 240_000 }, async () => {
    const name = "surum-2.4.9-s127";
    const meta = readFixture(name);
    const today = meta.oncesi?.today || String(meta.now || "").slice(0, 10);
    const fixture = unpackFixture(name);
    const server = await bootVersion(CURRENT, { dataDir: fixture.dataDir, backupDir: fixture.backupDir, maxCompanies: 10, now: { time: `${today}T12:00:00+03:00`, fixed: true }, integrityScan: false });
    try {
      const { app } = server;
      await app.ledger.snapshots.runPending();
      const api = await server.login();
      const lock = meta.lockedUntil;
      const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
      const lockEvents = () => app.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type LIKE 'ledger.period.%'").n;
      assert.equal(lockOf(), lock, "ön koşul: kilit");
      const view = (await api.get(URL)).data;
      assert.equal(view.disabled, false, `ön koşul: fiş yazılabilir (${view.reason})`);
      const posted = await api.post(URL, { requestId: rid(), digest: view.digest, confirm: true });
      assert.equal(posted.status, 200, JSON.stringify(posted.data));
      const voucher = posted.data.voucher;
      const total = voucher.lines.reduce((sum, line) => sum + line.debit, 0);
      assert.ok(total > 0, "ön koşul: fişin tutarı");
      assert.deepEqual(invariantBad(app), [], "fişten sonra defter değişmezi");

      // (1) Kilidi Kaldır → 409, dört alan, kilit DEĞİŞMEZ.
      const events0 = lockEvents();
      const clear = await api.put("/api/admin/period-lock", { lockedUntil: "" });
      assert.equal(clear.status, 409, JSON.stringify(clear.data));
      assert.equal(codeOf(clear), "rule-diff-correction-active");
      const body = bodyOf(clear);
      const ileti = { ...body.ileti, metin: typeof clear.data?.error === "string" ? clear.data.error : body.message || body.error || "" };
      assert.deepEqual(iletiDenetimi(ileti), [], `ileti denetimi: ${JSON.stringify(ileti)}`);
      console.log(`İLETİ (Kilidi Kaldır reddi): ${ileti.metin}`);
      assert.match(ileti.neOldu, new RegExp(`${voucher.noText} \\(${voucher.date.split("-").reverse().join("\\.")}, `), "ne oldu: fiş numarası + tarihi + tutarı");
      assert.match(ileti.neOldu, new RegExp(`${lock.split("-").reverse().join("\\.")} ve öncesi`), "ne oldu: kilitli dönem");
      assert.match(ileti.neden, /ikinci bir fişle yeniden düzeltilebilir/);
      assert.match(ileti.neYapmali[0], /Ters Kaydet/, "ne yapmalı: önce Ters Kaydet");
      assert.match(ileti.neYapmali.at(-1), /Kilidi Kaldır/, "ne yapmalı: sonra Kilidi Kaldır");
      assert.equal(ileti.nereye.ekran, "Yönetim › Sistem › Kural Farkı Düzeltme Fişi");
      assert.match(ileti.metin, /Ters Kaydet/);
      assert.deepEqual(body.fisler.map(row => [row.no, row.tarih, row.tutarMinor]), [[voucher.noText, voucher.date, total]]);
      assert.equal(lockOf(), lock, "kilit değişmedi (veri tabanı)");
      assert.equal(lockEvents(), events0, "kilit izi yazılmadı");

      // (2b) Ekran: Kilidi Kaldır pasif, nedeni fiş numarasıyla ve Ters Kaydet adımıyla.
      const card = (await api.get("/api/workspace/ledger/lock")).data;
      assert.equal(card.unlock.allowed, false, JSON.stringify(card.unlock));
      assert.match(card.unlock.reason, new RegExp(voucher.noText));
      assert.match(card.unlock.reason, /Ters Kaydet/);

      // (3) Kısmi açma (kilidi daha erken güne almak) da reddedilir; (4) aynı güne yeniden kaydetmek açma değildir.
      const earlier = `${Number(lock.slice(0, 4))}-06-30`;
      const back = await api.put("/api/admin/period-lock", { lockedUntil: earlier });
      assert.equal(back.status, 409, JSON.stringify(back.data));
      assert.equal(codeOf(back), "rule-diff-correction-active");
      assert.match(bodyOf(back).ileti.neden, new RegExp(`${earlier.split("-").reverse().join("\\.")} gününe alınırsa`));
      assert.equal(lockOf(), lock);
      const same = await api.put("/api/admin/period-lock", { lockedUntil: lock });
      assert.equal(same.status, 200, JSON.stringify(same.data));
      assert.equal(lockOf(), lock);

      // (5) İkinci fiş yazılamaz; 602 / 519 iki kez sayılmaz.
      const later = (await api.get(URL)).data;
      assert.equal(later.disabled, true);
      assert.equal(later.code, "rule-diff-nothing", later.reason);
      assert.equal(app.store.get("SELECT COUNT(*) AS n FROM ledger_vouchers WHERE type = 'rule-diff-correction'").n, 1);

      // (6) Fiş ters kaydedilince açılır.
      assert.equal((await api.post(`/api/admin/ledger/vouchers/${voucher.id}/reverse`, { requestId: rid() })).status, 200);
      assert.deepEqual((await api.get("/api/workspace/ledger/lock")).data.unlock, { allowed: true });
      const open = await api.put("/api/admin/period-lock", { lockedUntil: "" });
      assert.equal(open.status, 200, JSON.stringify(open.data));
      assert.equal(lockOf(), "", "kilit kalktı (veri tabanı)");

      // (7) Yeniden kilit: dönem güncel kuralla donar → düzeltilecek fark kalmaz, ikinci fiş yazılmaz; defter değişmezi tutar (fiş + ters kaydı net 0).
      const relock = await api.put("/api/admin/period-lock", { lockedUntil: lock });
      assert.equal(relock.status, 200, JSON.stringify(relock.data));
      await app.ledger.snapshots.runPending();
      const after = (await api.get(URL)).data;
      assert.equal(after.disabled, true, JSON.stringify(after.lines));
      assert.equal(after.code, "rule-diff-nothing", after.reason);
      assert.deepEqual(invariantBad(app), [], "yeniden kilitten sonra defter değişmezi");
    } finally {
      await server.close().catch(() => {});
      fixture.cleanup();
    }
  });
});
