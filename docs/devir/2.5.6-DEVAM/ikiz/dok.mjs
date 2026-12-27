// Ön yükleme: ekran testi veri klasörünü silmeden hemen önce içindeki bütün veri tabanlarını satır satır döker (testin kendisine dokunulmaz).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { syncBuiltinESMExports } from "node:module";
import { DatabaseSync } from "node:sqlite";
const HEDEF = process.env.IKIZ_HEDEF, TMP = path.resolve(os.tmpdir());
const eski = fs.rmSync, mk = fs.mkdtempSync; let sira = 0; const kokler = [], dokulen = new Set();
const tara = (d, l = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) tara(p, l); else if (/\.(db|sqlite)$/.test(e.name)) l.push(p); } return l; };
const dok = kok => {
  if (dokulen.has(kok) || !fs.existsSync(kok)) return; dokulen.add(kok);
  const no = kokler.indexOf(kok), cikti = {};
  for (const f of tara(kok).sort()) {
    const ad = path.relative(kok, f).replace(/\d{4}-?\d\d-?\d\d[T_-]?\d[\d_-]*/g, "<an>").replace(/[0-9a-f]{8,}/g, "<k>"); let db;
    try {
      db = new DatabaseSync(f, { readOnly: true }); const t = {};
      for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()) {
        try { t[name] = db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all(); } catch { try { t[name] = db.prepare(`SELECT * FROM "${name}"`).all(); } catch (e) { t[name] = "OKUNAMADI " + e.message; } }
      }
      let a = ad, i = 1; while (cikti[a]) a = `${ad}#${++i}`; cikti[a] = t;
    } catch (e) { cikti[ad] = "OKUNAMADI " + e.message; } finally { try { db?.close(); } catch {} }
  }
  fs.writeFileSync(path.join(HEDEF, `${String(no).padStart(2, "0")}-${path.basename(kok).replace(/.{6}$/, "")}.json`), JSON.stringify(cikti, (k, v) => typeof v === "bigint" ? String(v) : v instanceof Uint8Array ? "blob:" + Buffer.from(v).toString("base64").slice(0, 200) + ":" + v.length : v));
};
fs.mkdtempSync = (...a) => { const p = mk(...a); if (!/playwright|chromium/i.test(String(p))) kokler.push(path.resolve(String(p))); return p; };
fs.rmSync = (p, o) => { const k = path.resolve(String(p)); if (kokler.includes(k) && k.startsWith(TMP)) { try { dok(k); } catch (e) { fs.appendFileSync(path.join(HEDEF, "hata.txt"), e.stack + "\n"); } } return eski(p, o); };
process.on("exit", () => { for (const k of kokler) { try { dok(k); } catch (e) { fs.appendFileSync(path.join(HEDEF, "hata.txt"), e.stack + "\n"); } } });
syncBuiltinESMExports();
