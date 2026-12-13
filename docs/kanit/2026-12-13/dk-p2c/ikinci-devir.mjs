// dk-p2c (a)(b)(d): 2.5.2 ile devredilmiş dosyanın (uret-v252 kopyası) İKİNCİ devrinin ön izlemesi (K 31.12.2027, bugün 05.02.2028) — Ocak 2027 mahsubuna DOKUNULMADAN; ileti AYNEN.
import path from "node:path";
import { cpSync, mkdtempSync } from "node:fs";
import { boot, sides, ENV, listView, preview, kdvRows, kapat, out } from "./ortak.mjs";
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp2c-s2b-"));
cpSync(process.env.SRC, root, { recursive: true });
try {
  const side = await boot({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: process.env.BUGUN || "2028-02-05T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  out("liste", await listView(side.api));
  const pv = await preview(side.api, process.env.KESIM || "2027-12-31");
  out("ikinci devir ön izleme", { state: pv.state, kdvDurdurur: kdvRows(pv.durdurur), digerDurdurur: pv.durdurur.filter(r => !/kdv/.test(r.kod)).map(r => r.kod), kdvUyarir: kdvRows(pv.uyarir).map(r => [r.kod, r.ayrinti, r.neOldu]) });
} finally { await kapat(); }
process.exit(0);
