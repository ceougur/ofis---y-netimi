// 2.5.2 ana oturum — KİLİT SONDASI (BM-DKK4B1-1 (3); ders 6: uyuşmazlık önce hatadır). dk-k4b1/uret.mjs'in genişletilmiş kopyası.
// Soru: 2.5.1'de etkin Kural Farkı Düzeltme Fişi varken kilidi KALDIRILMIŞ veride (2.5.1 izin veriyordu) Mutabakat Testi ve Kural Farkı ekranı kullanıcıya
// ne söylüyor, Ters Kaydet'ten sonra karma ↔ baştan farkı kapanıyor mu; v2.5.1'in gerçek kodu ve yeni kod, iki saat dilimi. YALNIZ API (kullanıcının yolu).
// Kullanım: ROOT=<kod kökü> [BASE=<önceki durum adı>] [YENI=1] node sonda.mjs <ad> <işlem>...
//   işlem: fis | kilit:<YYYY-MM-DD|bos> | ters:son (etkin son Kural Farkı fişini Ters Kaydet) | mut (Mutabakat Testi) | kf (Kural Farkı ekranı)
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { boot, unpack, copyState, VERI, lockOf, activeOf, allFis, gap, rid } from "./ortak.mjs";

const ROOT = process.env.ROOT;
if (!ROOT) throw new Error("ROOT yok");
const [name, ...ops] = process.argv.slice(2);
const fx = process.env.BASE ? copyState(process.env.BASE) : await unpack();
const s = await boot(ROOT, { dataDir: fx.dataDir, backupDir: fx.backupDir, today: fx.today, current: !!process.env.YENI });
const URL = "/api/admin/ledger/rule-diff-correction";
const log = [];
const out = { name, root: ROOT, base: process.env.BASE || "", tz: process.env.TZ || "", ops, adimlar: [] };
const kisa = v => JSON.stringify(v).slice(0, 900);
const durum = () => `kilit ${lockOf(s.app) || "(yok)"} · etkin ${activeOf(s.app).map(r => `${r.year}-${r.no}@${r.date}`).join(",") || "-"} · bütün fiş/ters ${allFis(s.app).length} · fark ${JSON.stringify(gap(s.app))}`;
try {
  await s.app.ledger.snapshots.runPending();
  log.push(`başlangıç ${durum()}`);
  for (const op of ops) {
    const adim = { op };
    if (op === "fis") {
      const view = (await s.api.get(URL)).body;
      if (view.disabled) { adim.sonuc = `ÖNERİLMEDİ (${view.code} — ${view.reason})`; }
      else {
        const res = await s.api.post(URL, { requestId: rid("u"), digest: view.digest, confirm: true });
        adim.sonuc = res.status === 200 ? `200 ${res.body.voucher.noText} ${res.body.voucher.date} ${res.body.voucher.lines.reduce((a, l) => a + l.debit, 0) / 100} TL` : `${res.status} ${kisa(res.data)}`;
      }
    } else if (op.startsWith("kilit:")) {
      const value = op.slice(6) === "bos" ? "" : op.slice(6);
      const res = await s.api.put("/api/admin/period-lock", { lockedUntil: value, force: true });
      await s.app.ledger.snapshots.runPending();
      adim.sonuc = `${res.status}${res.status === 200 ? "" : " " + kisa(res.data)}`;
    } else if (op === "ters:son") {
      const f = activeOf(s.app).at(-1);
      if (!f) adim.sonuc = "etkin fiş yok";
      else {
        const res = await s.api.post(`/api/admin/ledger/vouchers/${f.id}/reverse`, { requestId: rid("t") });
        await s.app.ledger.snapshots.runPending();
        adim.sonuc = `${f.year}-${f.no}: ${res.status} ${res.status === 200 ? res.body.voucher.date : kisa(res.data)}`;
      }
    } else if (op === "mut") {
      const res = await s.api.get("/api/workspace/ledger/integrity");
      const b = res.body || {};
      const rd = [...(b.failures || []), ...(b.checks || [])].filter(i => i.code === "ledger:rule-diff");
      adim.sonuc = `${res.status} · sapma ${(b.failures || []).filter(i => !i.notice && i.code !== "ledger:rule-diff").map(i => i.name).join(" | ") || "yok"}`;
      adim.kuralFarki = rd.map(i => ({ ok: i.ok, name: i.name, count: i.count, difference: i.difference, hint: i.hint, corrected: i.corrected, correction: i.correction }));
    } else if (op === "kf") {
      const res = await s.api.get(URL);
      const v = res.body || {};
      adim.sonuc = `${res.status} · ${v.disabled ? `KAPALI (${v.code}) ${v.reason}` : "ÖNERİYOR"}`;
      adim.ekran = { code: v.code, reason: v.reason, date: v.date, total: v.total ?? v.totalMinor, lines: (v.lines || []).map(l => `${l.account} ${l.debit || 0}/${l.credit || 0}`), notes: v.notes || v.hint || v.messages };
    } else throw new Error(op);
    adim.durum = durum();
    out.adimlar.push(adim);
    log.push(`${op}: ${adim.sonuc}\n     ${adim.durum}${adim.kuralFarki ? `\n     Kural Farkı: ${kisa(adim.kuralFarki)}` : ""}${adim.ekran ? `\n     Ekran: ${kisa(adim.ekran)}` : ""}`);
  }
} finally {
  await s.close().catch(() => {});
}
const dir = path.join(VERI, name);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
cpSync(fx.dataDir, path.join(dir, "data"), { recursive: true });
cpSync(fx.backupDir, path.join(dir, "backups"), { recursive: true });
writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ name, base: process.env.BASE || "", root: ROOT, ops, today: fx.today, fisler: [], okAll: true }, null, 1));
fx.cleanup();
console.log(`${name} [${ops.join(" ")}] TZ=${process.env.TZ}\n  ${log.join("\n  ")}`);
console.log("JSON " + JSON.stringify(out));
