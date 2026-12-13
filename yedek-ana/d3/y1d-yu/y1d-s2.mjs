// Y-1d (ana oturum): aynı kopyanın İKİNCİ devir ön izlemesi (kesim 31.12.2027, bugün 05.02.2028); Ocak'a dokunulmaz; KDV durdurucusu ve iletisi AYNEN.
import path from "node:path";
import { cpSync, mkdtempSync } from "node:fs";
import { boot, sides, ENV, preview, kapat, out } from "./ortak.mjs";
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "y1d2-"));
cpSync(process.env.SRC, root, { recursive: true });
try {
  const side = await boot({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2028-02-05T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const pv = await preview(side.api, "2027-12-31");
  out("ikinci devir", { state: pv.state, durdurur: pv.durdurur.map(r => [r.kod, (r.neOldu || r.mesaj || r.ileti || JSON.stringify(r)).slice(0, 260)]) });
} finally { await kapat(); }
process.exit(0);
