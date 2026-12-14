// DAR KONTROL P345b — madde 2 / 3 (NE ARA (b); BAŞ MİMAR YORUMU 2-a / 3-a). Kullanım: ROOT=<kod ağacı> TZ=<tz> node p2-kilit-yollari.mjs
// Programın API'sinden: Dönem Kilidi reddi (yeni kasa, var olan cari hareketini silme, fatura iptali, taksit kartına tahsilat) ve devredilmiş yıl reddi (yeni kasa kaydı,
// var olan carinin K öncesi hareketini silme, fatura iptali) — yanıt kodu, code, lockedUntil / devirBase, ileti alanları (1. adım ayrı) ve veri tabanı sayısı (ret yazım yapmadı).
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");

const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const tracked = [];
const out = [];
const yaz = (yol, res, sayac) => {
  const d = res.data || {};
  const ileti = d.ileti || d.error?.ileti || {};
  const ilk = (ileti.neYapmali || [])[0] || "";
  out.push(`${yol}: ${res.status} code=${d.code || ""} lockedUntil=${d.lockedUntil ?? ""} devirBase=${d.devirBase ?? ""} kayıt-sayısı-değişmedi=${sayac} | 1. adım: ${ilk} | adım sayısı ${(ileti.neYapmali || []).length} | öbür adımlar: ${(ileti.neYapmali || []).slice(1).join(" / ")} | nereye: ${ileti.nereye?.ekran || ""} | neOldu: ${ileti.neOldu || ""}`);
};
const count = (side, sql) => side.store.get(sql).n;
try {
  const side = await boot({ now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  tracked.push(side);
  const api = side.api;
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
  const cari = (await must("cari", api.post("/api/workspace/accounts", { name: "Kilit Carisi", type: "customer", registeredOn: "2026-01-01" }))).id;
  const borc = await must("borç", api.post(`/api/workspace/accounts/${cari}/entries`, { kind: "debt", amount: "1000", date: "2026-11-10", note: "Borç Dekontu", similarOk: true }));
  const inv = await must("satış", api.post("/api/workspace/invoices", { payment: { ...open, dueDate: "2026-11-20" }, force: true, cashForce: true, kind: "sale", accountId: cari, issueDate: "2026-11-15", lines: [{ name: "Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 0 }] }));
  const kart = await must("kart", api.post("/api/workspace/plans", { accountId: cari, name: "Kilit Kartı", total: "1200", mode: "auto", count: 2, firstDue: "2026-11-20", registeredOn: "2026-11-01" }));
  const kartId = kart.id || kart.plan?.id;
  // Devirli kopya (K = 31.12.2026) kilitten ÖNCE kurulur; devirsiz dosyaya Dönem Kilidi 30.11.2026.
  const devirli = await devirliKur(side, { K, now: NOW });
  tracked.push(devirli);
  await must("Dönem Kilidi", api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30", force: true }));
  const entryId = borc.id || borc.entry?.id || borc.entryId;
  for (const [ad, s] of [["DEVİRSİZ (kilit 30.11.2026)", side], ["DEVİRLİ (devir 31.12.2026)", devirli]]) {
    out.push(`## ${ad}`);
    let n = count(s, "SELECT COUNT(*) AS n FROM cash_entries");
    yaz("yeni kasa kaydı 25.11.2026", await s.api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-11-25", description: "geç belge" }), count(s, "SELECT COUNT(*) AS n FROM cash_entries") === n);
    n = count(s, "SELECT COUNT(*) AS n FROM account_entries");
    yaz("var olan cari hareketini silme (10.11.2026)", await s.api.del(`/api/workspace/accounts/${cari}/entries/${entryId}?reason=${encodeURIComponent("deneme")}`), count(s, "SELECT COUNT(*) AS n FROM account_entries") === n);
    n = count(s, "SELECT COUNT(*) AS n FROM invoices WHERE status = 'issued'");
    yaz("fatura iptali (15.11.2026)", await s.api.post(`/api/workspace/invoices/${inv.id}/cancel`, { reason: "deneme" }), count(s, "SELECT COUNT(*) AS n FROM invoices WHERE status = 'issued'") === n);
    n = count(s, "SELECT COUNT(*) AS n FROM plan_entries");
    yaz("taksit kartına tahsilat 25.11.2026", await s.api.post(`/api/workspace/plans/${kartId}/entries`, { kind: "in", amount: "100", date: "2026-11-25", method: "cash", cashForce: true }), count(s, "SELECT COUNT(*) AS n FROM plan_entries") === n);
  }
  console.log(`# ROOT ${ROOT} TZ ${process.env.TZ}`);
  for (const line of out) console.log(line);
} finally {
  for (const side of tracked) {
    await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
    if (side.root) removeTestDir(side.root);
    else if (side.server.root) removeTestDir(side.server.root);
  }
}
