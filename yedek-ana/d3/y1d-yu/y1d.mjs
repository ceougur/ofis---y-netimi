// Y-1d yeniden üretimi (ana oturum, kendi betiği): 2.5.2 ile devredilmiş yeni yıl dosyasının KOPYASI KOK koduyla açılır (bugün 10.02.2027);
// liste (durum), Geri Al → ön izleme → yeniden mahsup; mizan 191 / 360 önce-sonra; ikinci devir ön izlemesinin KDV durdurucuları.
import path from "node:path";
import { cpSync, mkdtempSync } from "node:fs";
import { boot, sides, ENV, listView, reverse, previewMonth, offset, mizan, kapat, out } from "./ortak.mjs";
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "y1d-"));
cpSync(process.env.SRC, root, { recursive: true });
try {
  const side = await boot({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2027-02-10T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const api = side.api;
  out("liste önce", await listView(api));
  out("mizan önce", await mizan(api));
  await reverse(api, "2027-01");
  const p = (await previewMonth(api, "2027-01")).preview;
  out("Ocak ön izleme [H, İ, taşınan, ödenecek]", [p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor]);
  const o = await offset(api, "2027-01");
  out("Ocak yeniden [H, İ, ödenecek]", [o.outMinor, o.inMinor, o.payableMinor]);
  out("mizan sonra", await mizan(api));
} finally { await kapat(); }
process.exit(0);
