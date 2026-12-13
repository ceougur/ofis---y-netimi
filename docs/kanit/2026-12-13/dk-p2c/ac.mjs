// dk-p2c (a)(b)(e): 2.5.2 ile devredilmiş yeni yıl dosyasını (uret-v252.mjs çıktısının KOPYASI) KOK kodu ile açar (bugün 10.02.2027):
// açılış artığı (KOK'un vatOpeningResidue'su, defterin açılış maddeleriyle), liste, KDV Özeti Ocak, mizan; Ocak Geri Al → KDV Özeti / ön izleme → yeniden mahsup; mizan; Şubat ön izlemesi;
// sonra Mizan / Bilanço kaynağı (ledger) 191 / 190 / 360. İkinci devir ayrı betikte (ikinci-devir.mjs).
import path from "node:path";
import { cpSync, mkdtempSync } from "node:fs";
import { boot, sides, ENV, listView, reverse, previewMonth, offset, mizan, ozet, vatOpen, kapat, out, imp } from "./ortak.mjs";
const { SRC } = process.env;
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp2c-ac-"));
cpSync(SRC, root, { recursive: true });
try {
  const side = await boot({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2027-02-10T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const api = side.api;
  out("vat_openings", vatOpen(side.store));
  try {
    const { vatOpeningResidue } = await imp("server/lib/vat-carry.mjs");
    const ids = side.store.all("SELECT DISTINCT entry_id AS id FROM ledger_lines WHERE entry_id LIKE 'voucher-open:devir-vat:%'");
    out("defterde açılış maddesi sayısı", ids.length);
  } catch (e) { out("açılış maddeleri", "okunamadı: " + e.message.slice(0, 120)); }
  out("liste [ay, H, İ, ödenecek, devreden, durum]", await listView(api));
  out("mizan önce", await mizan(api));
  out("KDV Özeti Ocak önce", await ozet(api, "2027-01-01", "2027-01-31"));
  await reverse(api, "2027-01");
  out("KDV Özeti Ocak (Geri Al'dan sonra)", await ozet(api, "2027-01-01", "2027-01-31"));
  const p = (await previewMonth(api, "2027-01")).preview;
  out("Ocak ön izleme [H, İ, taşınan, ödenecek, izin]", [p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor, p.allowed]);
  const o = await offset(api, "2027-01");
  out("Ocak yeniden [H, İ, ödenecek]", [o.outMinor, o.inMinor, o.payableMinor]);
  out("liste sonra", await listView(api));
  out("mizan sonra", await mizan(api));
  const sub = (await previewMonth(api, "2027-02")).preview;
  out("Şubat ön izleme [H, İ, taşınan, ödenecek]", [sub.outMinor, sub.inMinor, sub.carriedInMinor, sub.payableMinor]);
} finally { await kapat(); }
process.exit(0);
