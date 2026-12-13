// s2 (c): 2.5.2 ile devredilmiş yeni yıl dosyasını (s2-uret-v252.mjs çıktısının KOPYASI) KOK kodu ile açar: liste, Ocak Geri Al → ön izleme → yeniden mahsup, mizan, KDV Özeti.
import path from "node:path";
import { cpSync, mkdtempSync } from "node:fs";
import { boot, sides, ENV, listView, reverse, previewMonth, offset, mizan, ozet, vatOpen, kapat, out } from "./ortak.mjs";
const { SRC } = process.env;
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "s2ac-"));
cpSync(SRC, root, { recursive: true });
try {
  const side = await boot({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2027-02-10T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const api = side.api;
  out("vat_openings", vatOpen(side.store));
  out("liste [ay, H, İ, ödenecek, devreden, durum]", await listView(api));
  out("mizan önce", await mizan(api));
  out("KDV Özeti Ocak önce [devreden, ödenecek, sonraki] + notlar", await ozet(api, "2027-01-01", "2027-01-31"));
  await reverse(api, "2027-01");
  const p = (await previewMonth(api, "2027-01")).preview;
  out("Ocak ön izleme [H, İ, taşınan, ödenecek] + uyarı", [[p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor], p.warnings]);
  const o = await offset(api, "2027-01");
  out("Ocak yeniden [H, İ, ödenecek]", [o.outMinor, o.inMinor, o.payableMinor]);
  out("liste sonra", await listView(api));
  out("mizan sonra", await mizan(api));
} finally { await kapat(); }
