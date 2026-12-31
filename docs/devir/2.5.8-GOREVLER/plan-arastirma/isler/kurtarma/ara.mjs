// Silme ile geri yükleme arasına iş girince + S-257-3'ün örneği. Hem v2.5.7'de hem denemede koşar.
import { ac, fark, S, U, W } from "./ortak.mjs";
const yalniz = process.argv[3] || "";
const de = (ad, r) => console.log(`   ${ad}: ${r.status} ${r.code ? `[${r.code}] ` : ""}${r.error ?? r.data?.message ?? ""}`);
const yaz = f => console.log(f.length ? `   FARKLI (${f.length}):\n      ${f.map(l => l.slice(0, 330)).join("\n      ")}` : "   AYNI");
const kisa = o => Object.entries(o).filter(([k]) => /bakiye|gecikmiş|kasa|stok|kart|defter (100|120|391|600)|fatura|mutabakat/.test(k)).map(([k, v]) => `${k}=${v}`).join(" | ");
const T = {
  "ÖRNEK S-257-3 (12.000: 2.000 peşin + 5 taksit, 10 adet mal; iki gün sonra başka satış)": async P => {
    const C = await P.cari("Ali"), V = await P.cari("Veli"), I = await P.urun("Masa"); await P.giris(I, 30, 700, "2026-09-01");
    const f = await P.fatura(C, "2026-10-01", [U(I, 10, 1200)], { cash: [{ amount: 2000, method: "cash" }], rest: "installments", installments: { count: 5, firstDue: "2026-11-01", everyMonths: 1 } });
    await P.fatura(V, "2026-10-03", [S("Nakliye", 1, 500)]);
    const once = await P.oku(); console.log("   ÖNCE  ", kisa(once)); de("sil", await P.fsil(f.id)); const silik = await P.oku(); console.log("   SİLİK ", kisa(silik));
    de("geri yükle", await P.geri(f.id)); yaz(fark(once, await P.oku()));
    de("elle yeniden, 01.10 tarihiyle", await P.api.post(`${W}invoices`, { kind: "sale", accountId: C, issueDate: "2026-10-01", lines: [U(I, 10, 1200)], payment: { cash: [{ amount: 2000, method: "cash" }], cheques: [], endorse: [], rest: "installments", installments: { count: 5, firstDue: "2026-11-01", everyMonths: 1 } }, force: true, cashForce: true }));
  },
  "Mevcut Borç kartının içindeki fatura": async P => {
    const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); await P.kart(C, "2026-10-02", 900, 3, "2026-10-15", true); await P.kayit(C, "in", 300, "2026-10-20");
    const once = await P.oku(); await P.fsil(f.id); de("geri yükle", await P.geri(f.id)); yaz(fark(once, await P.oku()));
  },
  "birlikte silinen 4 fatura (aynı müşteri, içinde kart), ters sırayla geri": async P => {
    const C = await P.cari("Ali"); const ids = []; for (const t of [100, 200, 300, 400]) ids.push((await P.fatura(C, "2026-10-01", [S("Hizmet", 1, t)])).id); await P.kart(C, "2026-10-02", 1000, 4, "2026-10-15", true); await P.kayit(C, "in", 150, "2026-10-20");
    const once = await P.oku(); await P.ok("toplu", P.api.post(`${W}invoices/bulk-delete`, { ids, reason: "x", force: true }));
    for (const x of (await P.copler()).filter(x => x.kind === "invoice")) de(x.title, await P.api.post("/api/admin/trash/restore", { id: x.id })); yaz(fark(once, await P.oku()));
  },
  "bağlı tahsilat bu arada silinmiş": async P => {
    const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); const e = await P.kayit(C, "in", 300, "2026-10-10", { invoiceId: f.id }); await P.fsil(f.id); await P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`); de("geri yükle", await P.geri(f.id));
  },
  "arada yeni borç ve tahsilat": async P => {
    const once = async (sil) => { const C = await P.cari(sil ? "Ali" : "İkiz"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); if (sil) await P.fsil(f.id); await P.kayit(C, "debt", 200, "2026-10-05"); await P.kayit(C, "in", 500, "2026-10-10"); if (sil) de("geri yükle", await P.geri(f.id)); const d = await P.ok("c", P.api.get(`${W}accounts/${C}`)); return `${d.totals.balance} / gecikmiş ${d.totals.overdueDebt}`; };
    console.log("   ikiz:", await once(false)); console.log("   silinip dönen:", await once(true));
  },
  "KDV mahsubu bu arada yapılmış": async P => {
    const C = await P.cari("Ali"); await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 1000, { vatRate: 20 })]); const f = await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 500, { vatRate: 20 })]); await P.fsil(f.id);
    const m = await P.api.post(`${W}tax/vat-offset`, { month: "2026-10" }); de("mahsup", m); de("geri yükle", await P.geri(f.id)); const o = await P.oku(); console.log("  ", Object.entries(o).filter(([k]) => /391|360|mutabakat/.test(k)).join(" | "));
  },
  "stok bu arada satılmış": async P => {
    const C = await P.cari("Ali"), I = await P.urun("Vida"); await P.giris(I, 10, 5, "2026-09-01"); const f = await P.fatura(C, "2026-10-01", [U(I, 8, 10)]); await P.fsil(f.id); await P.fatura(C, "2026-10-05", [U(I, 7, 10)]); de("geri yükle", await P.geri(f.id)); console.log("   stok", (await P.oku())["stok Vida"]);
  },
  "alış peşin ödemesi Kasa'yı eksiye düşürür": async P => {
    const C = await P.cari("Ted", "supplier"); await P.kasa("in", 1000, "2026-09-01"); const f = await P.fatura(C, "2026-10-01", [S("Kira", 1, 900)], { cash: [{ amount: 900, method: "cash" }] }, { kind: "purchase", number: "A1" }); await P.fsil(f.id); await P.kasa("out", 800, "2026-10-05"); de("geri yükle", await P.geri(f.id, { cashForce: false })); console.log("   Kasa", (await P.oku())["kasa cash"]);
  },
  "AL-1 yeniden girilmiş": async P => {
    const C = await P.cari("Ted", "supplier"); const g = () => P.fatura(C, "2026-10-01", [S("Kira", 1, 900)], {}, { kind: "purchase", number: "AL-1" }); const f = await g(); await P.fsil(f.id); await g(); de("geri yükle", await P.geri(f.id)); console.log("   Ted bakiye", (await P.oku())["Ted bakiye"]);
  },
  "ürünü silinmiş": async P => {
    const C = await P.cari("Ali"), I = await P.urun("Vida"); await P.giris(I, 10, 5, "2026-09-01"); const f = await P.fatura(C, "2026-10-01", [U(I, 8, 10)]); await P.fsil(f.id); await P.api.del(`${W}stock/${I}?force=1`); de("geri yükle", await P.geri(f.id)); console.log("  ", (await P.oku()).mutabakat.slice(0, 300));
  },
};
for (const [ad, k] of Object.entries(T)) { if (yalniz && !yalniz.split("|").some(y => ad.includes(y))) continue; const P = await ac(); console.log(`## ${ad}`); try { await k(P); } catch (e) { console.log("   HATA", e.message.slice(0, 700)); } await P.kapat(); }
process.exit(0);
