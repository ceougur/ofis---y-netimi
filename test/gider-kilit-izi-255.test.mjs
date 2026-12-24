// 2.5.5 go — Gider Ödemesi ve Alacak Yaz nedeninin KİLİT İZİ ve MUTABAKAT KAPISI (go-sunucu-girdi.md §3.8, §5 hücre 30, §11). Nasıl bozulur: (1) karşılık satırı tanınmayan kaynak sayılırsa her
// kayıt TAM denetime düşer (100 binde ~1 sn); (2) iki yeni alan izde değilse kilitli dönemdeki gider türü kapı dışından sessizce değişir; (3) yeni girdi eski koşunun tanımına sayılırsa güncelleyen
// kilitli dosyada "Donmuş Dönemin Kaynağı Değişti" yanlış alarmı. Eski sürüm verisi o sürümün GERÇEK koduyla (v2.5.4; etiketi yoksa v2.5.3 — iz tanımı aynı: 2.5.2).
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { LOCK_SQL_VERSION, lockDigestOf } from "../server/lib/integrity.mjs";
import { ADMIN_PASSWORD } from "./helpers.mjs";
import { lockAndWait, waitForFreeze } from "./fixtures/donma-bekle.mjs";
import { ACC, NOW, TODAY, bootGO, duzenek, esit, must } from "./gider-odemesi-255-ortak.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";

const LOCK = "2026-09-30";
const ESKI = ["v2.5.4", "v2.5.3"].find(tag => tagsAvailable([tag]));

describe("2.5.5 go — kilit izi ve kapı", () => {
  it("30 — kilitli eski sürüm verisi güncellenir: Mutabakat Testi uyarısız, eski koşunun izi kendi tanımıyla; sonra gider ödemesi yazılır", { skip: ESKI ? false : "eski sürüm etiketi yok" }, async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "go-kilit-"));
    const yer = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    try {
      const eski = await bootVersion(ESKI, { ...yer, now: NOW });
      let id;
      try {
        const api = await eski.login();
        id = (await must("cari", api.post(ACC, { name: "Kilitli Tedarikçi", type: "supplier", registeredOn: "2026-01-02" }))).id;
        await must("alacak", api.post(`${ACC}/${id}/entries`, { kind: "credit", amount: "3000", date: "2026-09-01" }));
        await must("ödeme", api.post(`${ACC}/${id}/entries`, { kind: "out", amount: "4000", date: "2026-09-15", method: "cash", cashForce: true }));
        const ham = { get: async url => ({ status: 200, data: { data: (await api.get(url)).data } }), put: async (url, body) => { const r = await api.put(url, body); return { status: r.status, data: { data: r.data } }; } };
        await lockAndWait(ham, LOCK);
      } finally {
        await eski.close();
      }
      const yeni = await bootVersion(CURRENT, { ...yer, now: NOW });
      try {
        const api = await yeni.login("admin", ADMIN_PASSWORD);
        await waitForFreeze({ get: async url => ({ status: 200, data: { data: (await api.get(url)).data } }) });
        const testi = async label => {
          const sonuc = await must(`Mutabakat Testi (${label})`, api.get("/api/workspace/ledger/integrity"));
          esit([sonuc.ok, sonuc.failures], [true, []], label);
          assert.doesNotMatch(JSON.stringify(sonuc), /Kaynağı Değişti/, label);
        };
        await testi("güncelleme sonrası");
        const kosu = yeni.app.store.get("SELECT digest_version AS v, source_digest AS d FROM ledger_snapshot_runs ORDER BY no DESC LIMIT 1");
        esit([kosu.v, kosu.d === lockDigestOf(yeni.app.store, LOCK, { version: "2.5.2" })], ["2.5.2", true]);
        const go = duzenek({ api, store: yeni.app.store, app: yeni.app });
        const p = await go.gider(id, 5000, TODAY);
        // 3.000 borcun tamamı 15.09'da kapanmıştı (1.000 avans) → A 0.
        esit([p.expenseWritten, await go.bakiye(id)], [{ amount: 5000, open: 0 }, 1000]);
        await testi("gider ödemesinden sonra");
      } finally {
        await yeni.close();
      }
    } finally {
      rmSync(kok, { recursive: true, force: true });
    }
  });

  it("kapı: kaydet / düzelt / sil / toplu yaz kapsam süzgecinde kalır (tam denetime DÜŞMEZ)", async () => {
    const go = await bootGO({ gateVerify: false });
    try {
      const yol = async (label, is) => {
        await is();
        const gate = go.app.integrity.stats().gate;
        esit([gate.path, gate.reason], ["scoped", undefined], `${label}: ${JSON.stringify(gate).slice(0, 300)}`);
      };
      const id = await go.cari("Kapı", "supplier");
      await go.alacak(id, 3000, "2026-10-01");
      let p;
      await yol("kaydet", async () => {
        p = (await go.gider(id, 12000, "2026-10-16")).entryId;
      });
      esit(go.karsilik(p).length, 1);
      await yol("düzelt", () => go.duzelt(id, p, { amount: 10000 }));
      await yol("karşılığı kalkan düzeltme", () => go.duzelt(id, p, { amount: 2000 }));
      const q = (await go.odeme(id, 1700, "2026-10-20")).entryId; // açık borç 3.000 − 2.000 = 1.000 → 700 avans
      await yol("toplu yaz", async () => {
        const aday = (await go.adaylar()).items;
        esit(aday.map(row => [row.entryId, row.amount]), [[q, 700]]);
        await must("yaz", go.karsiliginiYaz(aday.map(row => ({ entryId: row.entryId, amount: row.amount, expenseCode: "rent" }))));
      });
      await yol("sil", () => go.sil(id, q));
      const m = await go.cari("Kapı Müşteri", "customer");
      await yol("nedenli alacak", () => go.alacak(m, 50, TODAY, { reason: "discount" }));
      // Yalnız varsayılan değişince de yazım bilgi alanıdır: para kapısı açılmaz.
      await yol("varsayılan", () => go.gider(id, 10, TODAY, "rent", { expenseDefault: true }));
    } finally {
      await go.server.close();
    }
  });

  it("iki alan kilit izinde: kapı dışı değişiklik güncel izi değiştirir, 2.5.2 tanımının izini değiştirmez; kapıdan geçen yazım reddedilir", async () => {
    const go = await bootGO();
    try {
      const id = await go.cari("İz", "supplier");
      const { entryId: p } = await go.gider(id, 9000, "2026-09-16");
      const m = await go.cari("İz Müşteri", "customer");
      const { entryId: n } = await go.alacak(m, 100, "2026-09-17", { reason: "discount" });
      await lockAndWait(go.api.client, LOCK);
      const iz = surum => lockDigestOf(go.store, LOCK, { version: surum });
      const once = { simdi: iz(LOCK_SQL_VERSION), eski: iz("2.5.2") };
      esit(LOCK_SQL_VERSION, "2.5.5");
      const obur = new DatabaseSync(go.store.get("PRAGMA database_list").file);
      try {
        obur.exec("PRAGMA busy_timeout = 5000");
        for (const [ad, sql, args, geri] of [
          ["gider türü", "UPDATE account_entries SET gl_reason = 'marketing' WHERE source_id = ?", [p], "UPDATE account_entries SET gl_reason = 'rent' WHERE source_id = ?"],
          ["açık borca giden kısım", "UPDATE account_entries SET expense_open_minor = 5 WHERE id = ?", [p], "UPDATE account_entries SET expense_open_minor = 0 WHERE id = ?"],
          ["neden", "UPDATE account_entries SET gl_reason = '' WHERE id = ?", [n], "UPDATE account_entries SET gl_reason = 'discount' WHERE id = ?"],
        ]) {
          obur.prepare(sql).run(...args);
          assert.notEqual(iz(LOCK_SQL_VERSION), once.simdi, `${ad}: güncel iz değişmeli`);
          esit(iz("2.5.2"), once.eski, `${ad}: eski tanımın izi değişmemeli`);
          obur.prepare(geri).run(...args);
        }
      } finally {
        obur.close();
      }
      esit(iz(LOCK_SQL_VERSION), once.simdi, "geri alındı");
      for (const kolon of ["gl_reason = 'food'", "expense_open_minor = 7"]) assert.throws(() => go.store.tx(() => go.store.run(`UPDATE account_entries SET ${kolon} WHERE id = ?`, p)), /kilit|kapan|dönem/i, kolon);
      await go.mutabakat("iz");
    } finally {
      await go.server.close();
    }
  });
});
