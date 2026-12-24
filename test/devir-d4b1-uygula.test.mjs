// 2.5.2 D4b TUR 1 — devri UYGULAYAN kodun KURU KOŞUSU (kopyada üret → doğrula; TAKAS YOK): iki çalışma dosyası (arşiv ≤K, yeni yıl >K + açılışlar), değişmezler, CANLI DOSYA BAYT BAYT
// AYNI (sha256). Tasarım: docs/devir/2.5.2-DEVAM/d4b1-tasarim.md. Veri programın KENDİ API'sinden (ders 17); beklenen sayılar senaryodan elle hesaplandı (programın planından DEĞİL — ders 5);
// sayılar çalışma dosyalarından salt okunur sorguyla (ders 3).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { must } from "./banka-210-ortak.mjs";
import { K, applyDry, dbPathOf, liveSha, readDb, scenario } from "./fixtures/devir-d4b1-ortak.mjs";

const signed = rows => Math.round(rows.reduce((sum, row) => sum + (row.kind === "debt" ? 1 : -1) * row.amount * 100, 0));

describe("D4b tur 1 — kuru koşu (Borç ve Alacakları Aktar, kilitsiz): iki çalışma dosyası, değişmezler, canlı dosya aynen", () => {
  let ctx;
  let job;
  let shaBefore;
  let shaAfter;
  let backupsBefore;
  before(async () => {
    ctx = await scenario();
    backupsBefore = (await must("devir yedekleri", ctx.api.get("/api/admin/devir/backups"))).backups.length;
    shaBefore = liveSha(dbPathOf(ctx.side));
    ({ job } = await applyDry(ctx.api));
    shaAfter = liveSha(dbPathOf(ctx.side));
  });
  after(async () => ctx?.side.server.close());
  const files = () => job.sonuc.dosyalar;

  it("iş bitti (durdurmadı); canlı dosya bayt bayt aynı (testin kendi sha256'sı ve ucun özeti); bakım kipi kapalı; kalıcı devir yedeği alındı", async () => {
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 800));
    assert.equal(shaAfter, shaBefore, "canlı dosya değişmedi (test)");
    assert.equal(job.canli.ayni, true, "canlı dosya değişmedi (uç)");
    const maint = await must("bakım", ctx.api.get("/api/admin/maintenance"));
    assert.equal(maint.active.length, 0);
    const backups = (await must("devir yedekleri", ctx.api.get("/api/admin/devir/backups"))).backups;
    assert.equal(backups.length, backupsBefore + 1);
    assert.match(backups.at(-1).name || backups[0].name, /devir-oncesi-2026$/);
    for (const key of ["arsiv", "yeniYil"]) assert.ok(existsSync(files()[key].yol), `${key} dosyası`);
    assert.equal(path.basename(path.dirname(files().arsiv.yol)), job.runId);
  });

  // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.2 D4a TUR 7 — İş 2, 'bekleyen' sınıfının kaldırılması; BM-D4A6-1 (4) (g); d4a7-tasarim.md §0 (b)): önceden üç değişmez (devirli-devirsiz-bekleyen,
  // mutabakat-yeni-yil, yeni-k-oncesi-madde) kabul dışı 'bekleyen' sınıfındaydı; artık HER değişmez kabul koşuludur ve bu senaryoda hepsi yeşil.
  it("bütün değişmezler kabul koşulu ('bekleyen' sınıfı yok) ve iki kopyada yeşil; eski bekleyen üç değişmez de ölçülmüş", () => {
    const rows = job.sonuc.degismezler;
    assert.ok(rows.length >= 15, `değişmez sayısı ${rows.length}`);
    assert.deepEqual(rows.filter(row => !row.kabul).map(row => row.kod), [], "kabul dışı değişmez yok");
    for (const row of rows) assert.equal(row.ok, true, `${row.kod}: ${String(JSON.stringify(row.ayrinti)).slice(0, 600)}`);
    for (const kod of ["devirli-devirsiz-bekleyen", "mutabakat-yeni-yil", "yeni-k-oncesi-madde"]) assert.ok(rows.some(row => row.kod === kod), kod);
  });

  it("ARŞİV: K günü satırları var, K+1 satırları yok; Ocak'ta tahsil edilen çek arşivde portföyde; kilit ve kapsam K; kapanış fişleri K tarihli; arşiv işareti; oturum boş; örnek kimliği yeni", () => {
    const live = readDb(dbPathOf(ctx.side), db => ({ instance: db.get("SELECT value FROM settings WHERE key = 'meta.instanceId'")?.value || "", sessions: db.get("SELECT COUNT(*) AS n FROM sessions").n }));
    readDb(files().arsiv.yol, db => {
      assert.deepEqual(db.all("SELECT note FROM account_entries WHERE account_id = ? AND date = ? ORDER BY rowid", ctx.ids.a, K).map(row => row.note), ["K günü bir", "K günü iki"], "K günü, yazım sırasıyla");
      assert.equal(db.get("SELECT COUNT(*) AS n FROM account_entries WHERE date > ?", K).n, 0);
      assert.equal(db.get("SELECT COUNT(*) AS n FROM cash_entries WHERE date > ?", K).n, 0);
      assert.equal(db.get("SELECT status FROM cheques WHERE id = ?", ctx.ids.ocakTahsil).status, "portfolio", "Ocak'ta tahsil edilen çek K'de portföyde");
      assert.equal(db.get("SELECT COUNT(*) AS n FROM cheque_events WHERE cheque_id = ? AND date > ?", ctx.ids.ocakTahsil, K).n, 0);
      assert.equal(db.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, K);
      assert.equal(db.get("SELECT through FROM ledger_snapshot_runs WHERE state = 'done' ORDER BY no DESC LIMIT 1").through, K);
      const vouchers = db.all("SELECT date, type FROM ledger_vouchers");
      assert.ok(vouchers.length >= 1, "kapanış fişi yazıldı");
      for (const row of vouchers) assert.equal(row.date, K);
      const mark = JSON.parse(db.get("SELECT value FROM settings WHERE key = 'devir.archive'").value);
      assert.deepEqual([mark.year, mark.cutoff, mark.runId, mark.companyId], ["2026", K, job.runId, "sirket-001"]);
      assert.equal(db.get("SELECT COUNT(*) AS n FROM sessions").n, 0, "arşivde oturum yok");
      assert.ok(live.sessions >= 1, "canlıda oturum var (ön koşul)");
      assert.notEqual(db.get("SELECT value FROM settings WHERE key = 'meta.instanceId'").value, live.instance, "örnek kimliği yenilendi (G8)");
      assert.equal(db.get("PRAGMA journal_mode").journal_mode, "delete");
      assert.ok(db.get("SELECT COUNT(*) AS n FROM users").n >= 1, "001: kullanıcılar arşivde aynen");
    });
  });

  it("YENİ YIL: ≤K satır yok; K+1 kullanıcı satırları aynen; açılışlar (elle hesaplanan tutarlar) devir_run ile; taban, kilit, donmuş defter kapsamı K", () => {
    readDb(files().yeniYil.yol, db => {
      for (const table of ["account_entries", "cash_entries", "stock_moves", "plan_entries", "fin_events", "cheque_events"]) {
        assert.equal(db.get(`SELECT COUNT(*) AS n FROM ${table} WHERE date <= ?`, K).n, 0, `${table}: ≤K satır yok`);
      }
      assert.deepEqual(db.all("SELECT note FROM account_entries WHERE account_id = ? AND date = '2027-01-01' AND devir_run = '' ORDER BY rowid", ctx.ids.a).map(row => row.note), ["K+1 bir", "K+1 iki"], "K+1 satırları yazım sırasıyla");
      // Kasa açılışı: 50.000 açılış + 400 (çek tahsili) − 600 (çek ödemesi) + 400 (kart tahsilatı) + 4.000 (uzman tahsilatı) = 54.200 (elle).
      const cash = db.all("SELECT kind, amount, date, is_opening AS opening FROM cash_entries WHERE devir_run = ?", job.runId);
      assert.deepEqual(cash, [{ kind: "in", amount: 54200, date: "2027-01-01", opening: 1 }]);
      // Uzmanın ilk kabul testi: açılış 6.000 (Aralık 10.000 − 4.000); açık kalemin vadesi belgenin günü (05.12.2026).
      const uzman = db.all("SELECT kind, amount, due_date AS due, is_opening AS opening FROM account_entries WHERE account_id = ? AND devir_run = ? ORDER BY rowid", ctx.ids.u, job.runId);
      assert.equal(signed(uzman), 600000, "uzman: açılış 6.000");
      assert.ok(uzman.some(row => row.opening === 0 && row.kind === "debt" && row.amount === 6000 && row.due === "2026-12-05"), `açık kalem: ${JSON.stringify(uzman)}`);
      // Stok: U1 K'de 7 adet; U2 K'de 0 → açılışsız. DEĞER: kilitsiz yılda devir anındaki kart fiyatıyla (Ç6 S236 = A "kilit anının kartları" — devir arşivi devir günü kilitlenir;
      // kart fiyatı Ocak alışıyla 120'ye çıktı) 7 × 120 = 840 — D3 planının yearEnd(K) değeri; ilk elle beklentim (ortalama 100 → 700) bu kuralı görmüyordu (rapor: DOĞRULANMADI-1).
      // 2.5.5: kart ile fiyatı bu dosyada aynı anda (donuk saat) yazılır, fiyat geçmişi satır düşürmez. Saat işlerken 31.12'de fiyatı olmayan ürün son fiyatlı girişle açılır (S-255-28 = A): devir-d4a6-stok-degeri.
      assert.deepEqual(db.all("SELECT item_id AS urun, kind, qty, amount FROM stock_moves WHERE devir_run = ?", job.runId), [{ urun: ctx.ids.u1, kind: "in", qty: 7, amount: 840 }]);
      // Taksit kartı: ödenen 400 tek açılış.
      assert.deepEqual(db.all("SELECT plan_id AS kart, amount, opening FROM plan_entries WHERE devir_run = ?", job.runId), [{ kart: ctx.ids.plan, amount: 400, opening: 1 }]);
      // 2.5.4 (BM-254-IKI-KART): alan, kartın K'de borç sırasında kalan payıdır — carinin karta bağlanmamış çek / senet tahsilatları (4.900) kartın 800'ünü kapatmış: pay 0.
      assert.deepEqual(db.get("SELECT devir_run AS run, devir_open_minor AS pay FROM plans WHERE id = ?", ctx.ids.plan), { run: job.runId, pay: 0 });
      // Evrak: K'de açık altı evrak tek "devir" olayıyla; kapanmış iki evrak budandı.
      const events = db.all("SELECT cheque_id AS c, to_status AS s FROM cheque_events WHERE kind = 'devir' AND devir_run = ? ORDER BY cheque_id", job.runId);
      const want = [["portfoy", "portfolio"], ["ciro", "endorsed"], ["karsiliksiz", "bounced"], ["verilen", "pending"], ["senet", "portfolio"], ["ocakTahsil", "portfolio"]].map(([key, s]) => ({ c: ctx.ids[key], s })).sort((x, y) => (x.c < y.c ? -1 : 1));
      assert.deepEqual(events, want);
      for (const key of ["tahsil", "odenen"]) assert.equal(db.get("SELECT COUNT(*) AS n FROM cheques WHERE id = ?", ctx.ids[key]).n, 0, `${key} budandı`);
      assert.deepEqual(db.all("SELECT kind FROM cheque_events WHERE cheque_id = ? ORDER BY created_at, rowid", ctx.ids.ocakTahsil).map(row => row.kind), ["devir", "collect"], "devir olayı K sonrası olaydan önce");
      // Ayarlar ve donmuş defter.
      const years = JSON.parse(db.get("SELECT value FROM settings WHERE key = 'devir.years'").value);
      assert.deepEqual(years.map(row => [row.year, row.cutoff, row.runId]), [["2026", K, job.runId]]);
      assert.equal(db.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, K);
      assert.deepEqual(db.all("SELECT kind, state, from_date AS f, through AS t, reason, line_count AS n FROM ledger_snapshot_runs"), [{ kind: "freeze", state: "done", f: "", t: K, reason: "devir", n: 0 }]);
      assert.equal(db.get("SELECT COUNT(*) AS n FROM ledger_snapshots").n, 0);
      assert.equal(db.get("SELECT COUNT(*) AS n FROM ledger_vouchers WHERE date <= ?", K).n, 0, "≤K fiş yok");
      assert.ok(db.get("SELECT COUNT(*) AS n FROM sessions").n >= 1, "yeni yılda oturumlar aynen");
    });
  });
});

describe("D4b tur 1 — kuru koşu: Sadece Bakiyeyi Aktar ve dönem kilidi (K'de, K'den sonra)", () => {
  it("Sadece Bakiyeyi Aktar: uzmanın carisinde net 0 → yalnız açık kalem (6.000); kabul değişmezleri yeşil", async () => {
    const ctx = await scenario();
    try {
      const { job } = await applyDry(ctx.api, { option: "sadece-bakiye" });
      assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
      for (const row of job.sonuc.degismezler.filter(item => item.kabul)) assert.equal(row.ok, true, row.kod);
      readDb(job.sonuc.dosyalar.yeniYil.yol, db => {
        const rows = db.all("SELECT kind, amount, is_opening AS opening FROM account_entries WHERE account_id = ? AND devir_run = ?", ctx.ids.u, job.runId);
        assert.deepEqual(rows, [{ kind: "debt", amount: 6000, opening: 0 }]);
      });
    } finally {
      await ctx.side.server.close();
    }
  });
  for (const lock of [K, "2027-01-02"]) {
    it(`kilit ${lock}: arşivde kilit önce K'den önceki güne çekilir, kapanış K'de; yeni yılda kilit ${lock === K ? "K" : "aynen"}, kapsam = kilit; canlı aynen`, async () => {
      const ctx = await scenario({ lock });
      try {
        const sha = liveSha(dbPathOf(ctx.side));
        const { job } = await applyDry(ctx.api);
        assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
        assert.equal(liveSha(dbPathOf(ctx.side)), sha);
        assert.deepEqual(job.sonuc.arsiv.kilitGeriCekildi, { onceki: lock, yeni: "2026-12-30" });
        for (const row of job.sonuc.degismezler.filter(item => item.kabul)) assert.equal(row.ok, true, `${row.kod}: ${String(JSON.stringify(row.ayrinti)).slice(0, 400)}`);
        readDb(job.sonuc.dosyalar.arsiv.yol, db => assert.equal(db.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, K));
        readDb(job.sonuc.dosyalar.yeniYil.yol, db => {
          assert.equal(db.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, lock);
          assert.equal(db.get("SELECT through FROM ledger_snapshot_runs WHERE state = 'done' ORDER BY no DESC LIMIT 1").through, lock);
        });
      } finally {
        await ctx.side.server.close();
      }
    });
  }
});
