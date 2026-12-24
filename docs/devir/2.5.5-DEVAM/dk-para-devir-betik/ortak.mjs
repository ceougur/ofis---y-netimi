import path from "node:path";
import { mkdtempSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";
export const kok = process.argv[2];
export const al = f => import(pathToFileURL(path.join(process.argv[2], f)).href);
export const YENI = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a472f06d27bf57164";
export const { boot } = await al("test/banka-210-ortak.mjs");
export const { liveOf } = await al("test/fixtures/devir-d4c1-ortak.mjs");
export const { islemler, saat, kurus } = await al("test/fixtures/para-254-ortak.mjs");
export const { waitJob, at } = await al("test/fixtures/devir-d4b2-ortak.mjs");
export const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs");
export const { createLogger } = await al("server/lib/logger.mjs");
export const { bitir, oturum, yenileBaslat } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
export const { bootVersion } = await import(pathToFileURL(path.join(YENI, "test/guvenilirlik/surumler.mjs")).href);
export const kes = (x, n = 700) => JSON.stringify(x ?? null).slice(0, n);
export const uyarilar = [];
export const log = Object.assign(createLogger("silent"), { warn: (...x) => uyarilar.push(x.map(String).join(" ").slice(0, 600)) });
export const devret = async (api, company, yil = 2026, option = "borc-alacak") => {
  const govde = { company, cutoff: `${yil}-12-31`, option };
  const on = await previewOf(api, govde);
  if (on.state !== "done") return { state: "onizleme", on };
  const b = await api.post("/api/admin/devir/uygula", { ...govde, previewId: on.id });
  if (b.status !== 200) return { state: "ret", nedenler: b.data };
  return waitJob(api, b.data.id);
};
export const sorgu = (dosya, sql, ...args) => { const db = new DatabaseSync(dosya, { readOnly: true }); try { return db.prepare(sql).all(...args).map(r => ({ ...r })); } finally { db.close(); } };
const ATLA = new Set(["audit_events", "settings", "sessions", "devir_history", "undo_log", "trash", "notifications"]);
export function dokum(dosya) {
  const db = new DatabaseSync(dosya, { readOnly: true });
  const out = {};
  try {
    for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()) {
      if (ATLA.has(name)) continue;
      out[name] = db.prepare(`SELECT * FROM "${name}"`).all().map(r => { const x = { ...r }; for (const k of Object.keys(x)) if (/(_at|^at|devir_run|run_id|^no|seq|updated_by|row_no)$/.test(k)) delete x[k]; return JSON.stringify(x); }).sort();
    }
  } finally { db.close(); }
  return out;
}
export function fark(a, b) {
  const out = [];
  for (const t of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const [x, y] = [a[t] || [], b[t] || []];
    const cx = new Map(); for (const r of x) cx.set(r, (cx.get(r) || 0) + 1);
    const eklenen = []; for (const r of y) { if (cx.get(r)) cx.set(r, cx.get(r) - 1); else eklenen.push(r); }
    const silinen = [...cx].flatMap(([r, n]) => Array(n).fill(r));
    if (eklenen.length || silinen.length) out.push(`${t}: -${silinen.length} +${eklenen.length}\n     - ${silinen.slice(0, 2).join("\n     - ").slice(0, 900)}\n     + ${eklenen.slice(0, 2).join("\n     + ").slice(0, 900)}`);
  }
  return out;
}
export const tmp = ad => mkdtempSync(path.join(process.env.TMPDIR, `${ad}-`));
