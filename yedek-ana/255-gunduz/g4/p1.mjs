// P1/P2: her dizi iki üründe yürür: A (yanlış belgelerle, sonra silinir) ve B (yanlışlar hiç yazılmaz).
import { ofis, must, W, rng, govde, al, integrityOf } from "./ortak.mjs";
const N = Number(process.env.N || 160), seed = Number(process.env.SEED || 71), DEVIR = process.env.DEVIR !== "0";
const r = rng(seed); const sec = a => a[Math.floor(r() * a.length)]; const para = () => Math.round((20 + r() * 900) * 100) / 100;
const o = await ofis("2026-12-20T09:00:00+03:00");
const t = await o.cari("Toptancı", "supplier"), m = await o.cari("Alıcı"); let no = 0;
const st = (i, q, p, e = {}) => ({ itemId: i.id, name: i.name, qty: q, unitPrice: p, vatRate: 20, ...e });
const alis = (lines, d) => must("alış", o.api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: t.id, number: `AL-${++no}`, issueDate: d, pricesIncludeVat: false, lines, payment: { rest: "open" } }));
const gunFiyat = (id, g) => { const s = new Date(`${g}T23:59:59.999+03:00`).toISOString(); return o.say("SELECT old_price p FROM stock_price_history WHERE item_id=? AND changed_at>? ORDER BY changed_at,id LIMIT 1", id, s)?.p ?? o.kart(id); };
const gunler = []; for (let i = 20; i <= 31; i++) gunler.push(`2026-12-${i}`); gunler.push("2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04");
const fark = [], diziler = []; const tur = {}; let hata = {};
const dolgu = await o.urun("Dolgu", 1, 5); await alis([st(dolgu, 1, 6)], "2026-12-20"); // geçmişin ilk satırı erken
// diziler gün gün iç içe: her dizi kendi olay listesini üretir, saat ilerler
for (let d = 0; d < N; d++) { const ilk = para(); diziler.push({ d, ilk, A: await o.urun(`A${d}`, 21, ilk), B: await o.urun(`B${d}`, 21, ilk), belgeler: [], log: [`ilk ${ilk}`], bil: new Set(), plan: Math.floor(3 + r() * 6) }); }
const denk = async (z, f) => { await f(z.A, "A"); await f(z.B, "B"); };
async function adim(z, gun) {
  const canli = z.belgeler.filter(b => !b.sil); const k = r(); const kartA = o.kart(z.A.id);
  const fiyat = r() < 0.15 && canli.length ? sec(canli).p : r() < 0.12 ? kartA : para(); const q = 1 + Math.floor(r() * 6);
  const yanlis = r() < 0.45;
  if (k < 0.42 || !canli.length) {
    const b = { tip: r() < 0.3 ? "giris" : "fatura", yanlis, p: fiyat, q, ad: `${yanlis ? "YANLIS" : "alis"}${z.belgeler.length}`, sira: z.belgeler.length };
    const cift = b.tip === "fatura" && r() < 0.15 ? para() : 0; if (cift) { b.cift = fiyat; b.p = cift; }
    for (const h of yanlis ? ["A"] : ["A", "B"]) {
      const i = z[h];
      if (b.tip === "fatura") b[h] = (await alis([...(cift ? [st(i, 1, b.cift)] : []), st(i, q, b.p)], gun)).id;
      else { await must("giriş", o.api.post(`${W}/stock/${i.id}/moves`, { kind: "in", qty: String(q), unitPrice: String(fiyat).replace(".", ","), pay: "none", date: gun })); b[h] = o.say("SELECT id FROM stock_moves WHERE item_id=? ORDER BY rowid DESC LIMIT 1", i.id).id; }
    }
    z.belgeler.push(b); z.log.push(`${gun} ${b.tip} ${b.ad} ${cift ? b.cift + "+" : ""}${b.p}`);
  } else if (k < 0.62) {
    const b = sec(canli.filter(x => x.tip === "fatura")); if (!b) return;
    const yeni = r() < 0.35 ? (b.eski ?? para()) : para(); b.eski = b.p;
    if (b.yanlis) { const s = z.belgeler.slice(b.sira + 1); if (s.length) z.bil.add("bilinen2"); }
    else if (z.belgeler.some(x => x.yanlis && !x.sil && x.sira > b.sira)) z.bil.add("oncekiDuzelt");
    for (const h of b.yanlis ? ["A"] : ["A", "B"]) { const doc = await o.oku(b[h]); await must("düzenle", o.api.post(`${W}/invoices/${b[h]}/edit`, { ...govde(doc), lines: [st(z[h], b.q, yeni)], force: true })); }
    b.p = yeni; z.log.push(`${gun} düzenle ${b.ad} ${yeni}`);
  } else if (k < 0.72) {
    const p = para(); await denk(z, i => must("elle", o.api.put(`${W}/stock/${i.id}`, { unitPrice: String(p).replace(".", ",") }))); z.log.push(`${gun} elle ${p}`); z.elle = true;
  } else if (k < 0.8) {
    await denk(z, i => must("satış", o.api.post(`${W}/invoices`, { scenario: "goods_sale", accountId: m.id, issueDate: gun, lines: [st(i, 1, 100)], payment: { rest: "open" }, force: true }))); z.log.push(`${gun} satış`);
  } else if (k < 0.87) {
    const b = sec(canli.filter(x => x.tip === "fatura" )); if (!b) return; // üründen çıkar
    if (!b.yanlis) return;
    if (z.belgeler.length > b.sira + 1) z.bil.add("cikarSonra");
    const doc = await o.oku(b.A); await must("çıkar", o.api.post(`${W}/invoices/${b.A}/edit`, { ...govde(doc), lines: [st(dolgu, 1, 6)], force: true })); b.sil = true; z.log.push(`${gun} ${b.ad}'dan ürün çıkarıldı`);
  } else { const b = sec(canli.filter(x => x.yanlis)); if (b) await sil(z, b, gun); }
}
async function sil(z, b, gun, toplu = null) {
  if (b.sil) return; b.sil = true;
  const once = o.hep("SELECT unit_cost c FROM invoice_lines l JOIN invoices i ON i.id=l.invoice_id WHERE l.item_id=? AND i.kind='sale' ORDER BY l.rowid", z.A.id);
  const yol = b.tip === "giris" ? "del" : sec(["sil", "iptal", "iptal", "geri"]);
  if (b.tip === "giris") await must("hareket sil", o.api.del(`${W}/stock/${z.A.id}/moves/${b.A}?force=1`));
  else if (yol === "iptal") await must("iptal", o.api.post(`${W}/invoices/${b.A}/cancel`, { reason: "Yanlış", force: true }));
  else { await must("sil", o.api.del(`${W}/invoices/${b.A}?force=1`)); if (yol === "geri") { const k = (await must("çöp", o.api.get("/api/admin/trash"))).find(x => x.kind === "invoice"); await must("geri", o.api.post("/api/admin/trash/restore", { id: k.id })); } }
  const sonra = o.hep("SELECT unit_cost c FROM invoice_lines l JOIN invoices i ON i.id=l.invoice_id WHERE l.item_id=? AND i.kind='sale' ORDER BY l.rowid", z.A.id);
  if (JSON.stringify(once) !== JSON.stringify(sonra)) console.log("SATIŞ MALİYETİ DEĞİŞTİ", z.d);
  z.log.push(`${gun} SİL(${yol}) ${b.ad}`);
}
for (let s = 0; s < 9; s++) { // dokuz tur; her tur bir gün
  const gun = gunler[s + (s > 5 ? 3 : 0)]; o.gun(gun);
  for (const z of diziler) if (s < z.plan) await adim(z, gun).catch(e => { hata[e.message.slice(0, 90)] = (hata[e.message.slice(0, 90)] || 0) + 1; z.bozuk = true; });
}
o.gun("2027-01-04");
const mizanOnce = JSON.stringify((await must("mizan", o.api.get(`${W}/ledger/trial-balance?from=2026-01-01&to=2027-01-04`).then(x => x.status === 200 ? x : { status: 200, data: { yok: x.status } }))));
for (const z of diziler) { const kal = z.belgeler.filter(b => b.yanlis && !b.sil).sort(() => r() - 0.5); 
  const f = kal.filter(b => b.tip === "fatura");
  if (f.length > 1 && r() < 0.5) { const x = await must("toplu", o.api.post(`${W}/invoices/bulk-delete`, { ids: f.map(b => b.A), force: true })); if (x.results.some(y => !y.ok)) console.log("toplu ret", JSON.stringify(x.results).slice(0, 300)); f.forEach(b => (b.sil = true)); z.log.push(`toplu sil ${f.map(b => b.ad)}`); }
  for (const b of kal) await sil(z, b, "2027-01-04"); }
const kiyas = z => { const a = gunler.map(g => gunFiyat(z.A.id, g)), b = gunler.map(g => gunFiyat(z.B.id, g)); return { kart: [o.kart(z.A.id), o.kart(z.B.id)], gun: gunler.filter((g, i) => Math.abs(a[i] - b[i]) > 0.0049).map(g => `${g}:${gunFiyat(z.A.id, g)}≠${gunFiyat(z.B.id, g)}`) }; };
let temiz = 0;
for (const z of diziler) { if (z.bozuk) continue; const k = kiyas(z); const qa = (await must("s", o.api.get(`${W}/stock/${z.A.id}`))).qty, qb = (await must("s", o.api.get(`${W}/stock/${z.B.id}`))).qty; if (qa !== qb) console.log("MİKTAR", z.d, qa, qb);
  if (Math.abs(k.kart[0] - k.kart[1]) > 0.0049 || k.gun.length) fark.push({ z, k }); else temiz++; }
console.log(`KOK=${process.env.KOK.split("/").pop()} tohum=${seed} dizi=${N} aynı=${temiz} farklı=${fark.length} bozuk=${diziler.filter(z => z.bozuk).length}`, JSON.stringify(hata));
const g = {}; for (const f of fark) { const a = [...f.z.bil].sort().join("+") || (f.z.elle ? "elle" : "SAF"); (g[a] ||= []).push(f); }
for (const [a, l] of Object.entries(g)) { l.sort((x, y) => x.z.log.length - y.z.log.length); console.log(`\n== ${a}: ${l.length}`); for (const f of l.slice(0, 4)) console.log(` dizi ${f.z.d} kart ${f.k.kart.join(" ≠ ")}\n   ${f.z.log.join(" | ")}\n   gün: ${f.k.gun.slice(0, 4).join(" ")}`); }
await o.mutabakat("dizi sonu");
if (DEVIR) {
  const ay = await o.api.post(`${W}/tax/vat-offset`, { month: "2026-12" }); console.log("KDV mahsup", ay.status, ay.error || "");
  const { restart, takas } = await al("test/fixtures/devir-d4b2-ortak.mjs");
  const { job } = await takas(o.ham); console.log("devir", job.state, JSON.stringify(job.nedenler || job.error || "").slice(0, 500));
  if (job.state === "done") { const y = await restart(o); const ac = id => { const x = y.app.store.get("SELECT qty, amount FROM stock_moves WHERE item_id=? AND is_opening=1", id); return x ? `${x.qty}/${x.amount}` : "yok"; };
    let ayni = 0; const f = []; for (const z of diziler) { if (z.bozuk) continue; const a = ac(z.A.id), b = ac(z.B.id); a === b ? ayni++ : f.push(`${z.d}: ${a}≠${b}${fark.some(q => q.z === z) ? "" : " (GÜN FİYATI AYNIYDI)"}`); } for (const q of fark) console.log("  açılış", q.z.d, "kart", q.k.kart.join("/"), "A", ac(q.z.A.id), "B", ac(q.z.B.id), "gün31", q.k.gun.some(g => g.startsWith("2026-12-31"))); console.log("örnek", ac(diziler[0].A.id), ac(diziler[1].A.id), ac(diziler[1].B.id), JSON.stringify(y.app.store.get("SELECT MIN(date) a, MAX(date) b, COUNT(*) n, SUM(is_opening) ac FROM stock_moves"))); console.log("devir açılış aynı", ayni, "farklı", f.length, f.slice(0, 12).join("; ")); await y.server.close(); }
} else await o.server.close();
process.exit(0);
