// dk-p2d P2d-e: geri-al-v252.mjs'in değiştirdiği kopyayı (SRC → yeni geçici kopya) KOK koduyla açar (bugün 05.03.2027): liste, Ocak / Şubat ön izleme, mizan.
import path from "node:path";
import { cpSync, mkdtempSync } from "node:fs";
import { boot, sides, ENV, listView, previewMonth, mizan, ozet, kapat, out } from "./ortak.mjs";
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp2d-ac2-"));
cpSync(process.env.SRC, root, { recursive: true });
try {
  const side = await boot({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2027-03-05T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  out("liste", await listView(side.api));
  for (const m of ["2027-01", "2027-02"]) { const p = (await previewMonth(side.api, m)).preview; out(`${m} ön izleme [H, İ, taşınan, ödenecek, izin]`, [p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor, p.allowed]); }
  out("KDV Özeti Ocak", await ozet(side.api, "2027-01-01", "2027-01-31"));
  out("mizan 01.01–31.03.2027", await mizan(side.api, "2027-01-01", "2027-03-31"));
} finally { await kapat(); }
process.exit(0);
