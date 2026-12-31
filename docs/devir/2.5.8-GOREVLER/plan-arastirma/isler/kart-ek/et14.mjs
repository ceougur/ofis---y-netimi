// ET-14: borç silinir → araya bir işlem → borç geri yüklenir; ikizinde silme hiç yok. Fark = hata.
import { ac, W, TL, L, suz } from "./ortak.mjs";
async function kos(ad, { ara, dagit = 320, borc = 120, vade = "2026-11-20", stok = 20, taksit = 2, elleBorc = 0, satisSonra = false }) {
  const out = [];
  for (const sil of [0, 1]) {
    const P = await ac("2026-11-02"), { api, ok } = P; const C = await P.cari("Deniz"); const I = (await ok("ürün", api.post(`${W}stock`, { name: "Kablo", unit: "Adet", salePrice: "10" }))).id; await ok("giriş", api.post(`${W}stock/${I}/moves`, { kind: "in", qty: "100", unitPrice: "5", pay: "none", date: "2026-11-01" }));
    let f = null;
    if (stok) await ok("satış", api.post(`${W}stock/${I}/moves`, { kind: "out", qty: String(stok), unitPrice: "10", pay: "account", accountId: C, date: "2026-11-02" }));
    if (elleBorc) await P.kayit(C, "debt", elleBorc, "2026-11-02");
    if (ara === "faturaiade") { f = await P.fat(C, "2026-11-02", [L("Mal", 20, 10)]); f.line = (await ok("oku", api.get(`${W}invoices/${f.id}`))).lines[0].id; }
    const b = await P.kayit(C, "debt", borc, "2026-11-02", { dueDate: vade }); P.gun("2026-11-03"); const k = await P.kart(C, "2026-11-03", dagit, taksit, "2026-12-01"); P.gun("2026-11-05");
    if (sil) await ok("sil", api.del(`${W}accounts/${C}/entries/${b}`));
    if (ara === "stokiade") await ok("iade", api.post(`${W}stock/${I}/moves`, { kind: "in", reason: "return", qty: "10", unitPrice: "10", pay: "account", accountId: C, date: "2026-11-05" }));
    if (ara === "faturaiade") await P.fat(C, "2026-11-05", [{ ...L("Mal", 10, 10), originLineId: f.line }], {}, { kind: "sale_return", originalId: f.id });
    if (ara === "alacak") await P.kayit(C, "credit", 100, "2026-11-05", { reason: "discount" });
    if (ara === "tahsilat") await P.kayit(C, "in", 100, "2026-11-05");
    if (ara === "karttan") await ok("karttan", api.post(`${W}plans/${k}/entries`, { kind: "in", amount: "100", date: "2026-11-05", method: "cash", cashForce: true }));
    if (sil) { const cop = (await ok("çöp", api.get("/api/admin/trash"))).find(x => x.ref === b || x.id.includes(b)); const r = await api.post("/api/admin/trash/restore", { id: cop.id }); if (r.status !== 200) out.push("geri " + r.status + r.error); }
    const say = async g => { P.gun(g); const t = await P.t(C), y = await P.k(k); return `${g.slice(5)} bakiye ${TL(t.balance)} gecikmiş ${TL(t.overdueDebt)} Kalan ${TL(y.totals.remaining)}/${TL(y.totals.total)}`; };
    P.gun("2026-12-15"); const y = await P.k(k); out.push(`${sil ? "  silindi+geri" : "  hiç       "}: ${y.items.map(i => `${i.dueDate.slice(5)} ${TL(i.amount)}→${TL(i.remaining)}`).join(" · ")} | ${await say("2026-11-25")} | ${await say("2026-12-15")} | ${await say("2027-01-15")}`);
    await P.kapat();
  }
  console.log("##", ad, out[0].split(": ").slice(1).join() === out[1].split(": ").slice(1).join() ? "AYNI" : "FARKLI"); console.log(out.join("\n"));
}
const T = { stokiade: { ara: "stokiade" }, stokiadeVadesiz: { ara: "stokiade", vade: "" }, stokiadeVadeSonra: { ara: "stokiade", vade: "2027-02-20" }, faturaiade: { ara: "faturaiade", stok: 0 }, alacak: { ara: "alacak" }, tahsilat: { ara: "tahsilat" }, karttan: { ara: "karttan" }, hic: { ara: "" }, stokiade3: { ara: "stokiade", taksit: 3, dagit: 300 } };
for (const [ad, o] of Object.entries(T)) if (!suz || suz.split(",").includes(ad)) try { await kos(ad, o); } catch (e) { console.log("##", ad, "HATA", e.message.slice(0, 300)); }
process.exit(0);
