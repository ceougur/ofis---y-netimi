// İş 3 + 4: tohumlu rastgele iki yıllık ikiz; Açık Faturalar, bakiye, gecikmiş VE Kapatılacak Fatura listesi (satış + alış, belge + kalan) karşılaştırılır; yeni yıllarda listeden rastgele belgeye bağlı tahsilat / ödeme / Mahsup Et.
// node is34-tara.mjs <ağaç> <tohum> <cari>
const [agac, tohum, adet] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
const { devret, sorgu } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { liveOf } = await import(`${agac}/test/fixtures/devir-d4c1-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
let x = (tohum * 2654435761) >>> 0; const R = n => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ (x >>> 15), x | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n; };
const gunU = (y, a, b) => `${y}-${String(a + R(b - a + 1)).padStart(2, "0")}-${String(1 + R(28)).padStart(2, "0")}`;
const cariler = [];
for (let i = 0; i < adet; i++) {
  const adim = [], belge = [];
  const uret = (y, a, b, n, yeni) => { const alisGun = new Set(); for (const gun of Array.from({ length: n }, () => gunU(y, a, b)).sort()) {
    const t = 50 * (1 + R(12)), z = R(100);
    if (z < (yeni ? 40 : 60)) { let kind = R(2) ? "sale" : "purchase"; if (kind === "purchase" && alisGun.has(gun)) kind = "sale"; if (kind === "purchase") alisGun.add(gun); belge.push({ adet: t / 50, gun }); const v = `${y}-12-${10 + R(18)}`; adim.push({ gun, a: "belge", s: belge.length - 1, kind, t, vade: v < gun ? gun : v }); }
    else if (z < (yeni ? 45 : 65) && belge.length) { const s = R(belge.length), q = belge[s]; if (q.adet > 0) { const k = 1 + R(q.adet); q.adet -= k; adim.push({ gun, a: "iade", s, k }); } }
    else if (yeni && z < 55) adim.push({ gun, a: "bagli", yon: R(2) ? "in" : "out", r: R(1000), pay: [0.5, 1, 1, 1.5][R(4)] });
    else if (yeni && z < 58) adim.push({ gun, a: "kart", t });
    else if (yeni && z < 96) adim.push({ gun, a: "mahsup", r: R(1000), q: R(1000), pay: [0.5, 1][R(2)] });
    else adim.push({ gun, a: "kayit", kind: ["in", "out", "debt", "credit"][R(4)], t });
  } };
  uret(2026, 10, 12, 3 + R(4)); uret(2027, 2, 12, 3 + R(4), true); uret(2028, 1, 1, 1 + R(2), true); for (const q of adim) if (q.gun.startsWith("2028-01") && q.gun < "2028-01-06") q.gun = "2028-01-06";
  adim.sort((p, q) => (p.gun < q.gun ? -1 : p.gun > q.gun ? 1 : 0)); cariler.push(adim);
}
const sonek = no => String(no).replace(/^A[0-9A-F]+-/, "A-");
async function kos(devirli) {
  const s = saat("2026-09-01"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
  const O = []; for (let i = 0; i < adet; i++) O.push({ C: await p.cari(`Cari ${i}`), f: [], yol: [] });
  const OKU = ["2027-01-10", "2028-01-05x", "2028-01-31"]; const r = O.map(() => ({}));
  const liste = async (o, side2) => (await p.secici(o.C, side2)).map(q => ({ id: q.id, ad: `${sonek(q.no)} ${q.kalan / 100}`, kalan: q.kalan })).sort((a, b) => (a.ad < b.ad ? -1 : 1));
  const oku = async ad => { await p.mutabakat(ad); for (const [i, o] of O.entries()) { const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`); const k = ["Fatura Tarihi", "Taraf", "Kalan"].map(a => headers.indexOf(a)); const t = await p.oku(o.C); r[i][ad] = { sayi: `bakiye ${t.bakiye / 100} gecikmiş ${t.gecikmis} kart ${t.kart} · açık: ${rows.map(q => k.map(c => q[c]).join(" ")).sort().join(" | ") || "yok"}`, liste: `satış [${(await liste(o, "sale")).map(q => q.ad)}] alış [${(await liste(o, "purchase")).map(q => q.ad)}]` }; } };
  const gunler = [...new Set([...cariler.flat().map(a => a.gun), "2027-01-05", "2028-01-05", "2027-01-10", "2028-01-31"])].sort(); const say = { yapilan: 0, atlanan: 0, ret: 0 };
  for (const gun of gunler) {
    s.gun(gun);
    if (gun.endsWith("-01-05")) { const y = Number(gun.slice(0, 4)) - 1; if (devirli) { await devret(side.api, company, `${y}-12-31`); for (const [i, o] of O.entries()) for (const [n, f] of o.f.entries()) if (f && Number(cariler[i].find(a => a.a === "belge" && a.s === n).gun.slice(0, 4)) === y) f.arsiv = `arsiv:${y}:${f.id}`; } else await p.kilit(`${y}-12-31`); if (y === 2027) await oku("2028-01-05x"); }
    for (const [i, adim] of cariler.entries()) for (const a of adim) if (a.gun === gun) { const o = O[i]; let yol = "ok";
      if (a.a === "belge") o.f[a.s] = await p.fatura(o.C, gun, a.t / 50, { rest: "open" }, { kind: a.kind, fiyat: 50, vade: a.vade });
      else if (a.a === "iade") await p.iade(o.C, o.f[a.s], gun, a.k).catch(e => { yol = `iade ret ${String(e.message).match(/: (\d{3})/)?.[1]}`; });
      else if (a.a === "kayit") await p.kayit(o.C, a.kind, a.t, gun);
      else if (a.a === "kart") await p.kart(o.C, gun, a.t, 1, `${gun.slice(0, 4)}-12-31`);
      else if (a.a === "mahsup") { yol = "yok"; const yil = gun.slice(0, 4); const ls = { sale: await liste(o, "sale"), purchase: await liste(o, "purchase") };
        const benim = o.f.map((f, n) => ({ f, b: adim.find(q => q.a === "belge" && q.s === n) })).filter(q => q.f && q.b.gun.startsWith(yil)).map(q => ({ ...q, satir: ls[q.b.kind].find(w => w.id === q.f.id), karsi: ls[q.b.kind === "sale" ? "purchase" : "sale"] })).filter(q => q.satir && q.karsi.length);
        if (benim.length) { const m = benim[a.r % benim.length]; const h = m.karsi[a.q % m.karsi.length]; const tutar = Math.max(1, Math.round((Math.min(m.satir.kalan, h.kalan) / 100) * a.pay)); const c = await p.api.post(p.w(`invoices/${m.f.id}/offsets`), { counterType: h.id.startsWith("devir-") ? "entry" : "invoice", counterId: h.id, amount: String(tutar), date: gun }); yol = `${m.satir.ad} × ${h.ad} ← ${tutar}: ${c.status}`; say[c.status === 200 ? "mahsup" : "ret"] = (say[c.status === 200 ? "mahsup" : "ret"] || 0) + 1; } }
      else { const l = await liste(o, a.yon === "in" ? "sale" : "purchase"); if (!l.length) yol = "liste boş"; else { const h = l[a.r % l.length]; const tutar = Math.max(1, Math.round((h.kalan / 100) * a.pay)); const c = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: a.yon, amount: String(tutar), date: gun, note: "bağlı", method: "cash", similarOk: true, cashForce: true, invoiceId: h.id }); yol = `${h.ad} ← ${tutar}: ${c.status}`; say[c.status === 200 ? "yapilan" : "ret"]++; } if (yol === "liste boş") say.atlanan++; }
      o.yol.push(`${gun} ${a.a}${a.kind ? ` ${a.kind}` : ""} ${a.t || a.k * 50 || a.yon || ""}${a.a === "iade" ? ` (${a.s + 1}.)` : ""} ${yol}`); }
    if (gun === "2027-01-10") await oku(gun); if (gun === "2028-01-31") await oku(gun);
  }
  if (devirli) { const g = sorgu(liveOf(side, company), "SELECT substr(data,1,1) i, COUNT(*) s FROM devir_history GROUP BY 1"); console.log("bağlı işlem", JSON.stringify(say), "geçmiş", JSON.stringify(g)); }
  await side.server.close(); return { r, yol: O.map(o => o.yol) };
}
const A = await kos(false), B = await kos(true); const say = { "sayı farkı": {}, "liste farkı": {}, "adım farkı": 0 }; const ornek = [];
for (let i = 0; i < adet; i++) { const y = A.yol[i].findIndex((a, n) => a !== B.yol[i][n]); if (y >= 0) say["adım farkı"]++; for (const g of Object.keys(A.r[i])) for (const [k, ad] of [["sayi", "sayı farkı"], ["liste", "liste farkı"]]) if (A.r[i][g][k] !== B.r[i][g][k]) { say[ad][g] = (say[ad][g] || 0) + 1; if (y < 0 || A.r[i][g] === undefined) ornek.push(`cari ${i} ${g} ${ad} (adımlar aynı)\n  ${A.yol[i].join(" · ")}\n  devirsiz ${A.r[i][g][k]}\n  devirli  ${B.r[i][g][k]}`); } }
console.log(ornek.slice(0, 12).join("\n")); console.log(`tohum ${tohum}, ${adet} cari:`, JSON.stringify(say), "adımları aynıyken ayrılan", new Set(ornek.map(q => q.split(" ")[1])).size); process.exit(0);
