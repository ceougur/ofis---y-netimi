// dk-p2d P2d-e: 2.5.2 ile devredilmiş dosyada (KOPYA = SRC) Ocak 2027'yi KOK (v2.5.2) koduyla Geri Al'ır; ADIM=2 ise Ocak'ı yeniden mahsup eder + 10.02.2027 Şubat satışı 100 + Şubat mahsubu (01.03.2027).
// Sonuç klasörü yerinde değişir (SRC bir kopyadır). Ardından ac2.mjs ile yeni / eski kod açar.
import path from "node:path";
import { boot, sides, ENV, listView, reverse, offset, must, kapat, out } from "./ortak.mjs";
const { SRC, ADIM = "1" } = process.env;
try {
  const side = await boot({ dataDir: path.join(SRC, "data"), backupDir: path.join(SRC, "backups"), now: { time: "2027-02-10T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  if (ADIM === "1") await reverse(side.api, "2027-01");
  if (ADIM === "2") {
    const M = side.store.get("SELECT id FROM accounts WHERE name = 'KDV Müşterisi'")?.id;
    await must("şubat", side.api.post("/api/workspace/invoices", { kind: "sale", accountId: M, issueDate: "2027-02-10", lines: [{ name: "Şubat", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
    side.server.clock.set("2027-03-01T10:00:00+03:00");
    const o = await offset(side.api, "2027-02");
    out("v2.5.2 Şubat mahsubu [H, İ, ödenecek]", [o.outMinor, o.inMinor, o.payableMinor]);
  }
  out("v2.5.2 sonrası liste", await listView(side.api));
} finally { await kapat(); }
process.exit(0);
