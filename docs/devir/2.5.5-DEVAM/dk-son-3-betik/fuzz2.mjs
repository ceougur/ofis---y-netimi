// A1 / A2: alış fiyatı — aynı istekler ESKİ sürüm ile yeni kodda; kart fiyatı, miktar, değer satır satır; sonra göç, devir, Devri Yenile. node fuzz2.mjs <tohum0> <n> <adım> <etiket>
import { mkdtempSync, cpSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const T = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a34a2d33cee999732/test/";
const { boot } = await import(T + "banka-210-ortak.mjs");
const { bootVersion } = await import(T + "guvenilirlik/surumler.mjs");
const { saat } = await import(T + "fixtures/para-254-ortak.mjs");
const { at } = await import(T + "fixtures/devir-d4b2-ortak.mjs");
const { liveOf } = await import(T + "fixtures/devir-d4c1-ortak.mjs");
const { devret } = await import(T + "fixtures/ikiz-255-ortak.mjs");
const { yenileBaslat, bitir } = await import(T + "fixtures/d4c2-yenile-ortak.mjs");
const [T0, N, ADIM] = process.argv.slice(2, 5).map(Number); const ESKI = process.argv[5] || "v2.5.4";
const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gunEkle = (g, n) => new Date(Date.parse(g + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const istat = {}, sinif = {}; const env = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const fark = (tur, m) => { sinif[tur] = (sinif[tur] || 0) + 1; if (sinif[tur] <= 6) console.log(`FARK ${tur}\n  ${m}`); };
const sql = (f, q, ...a) => { const d = new DatabaseSync(f, { readOnly: true }); try { return d.prepare(q).all(...a).map(r => ({ ...r })); } finally { d.close(); } };
const dok = f => Object.fromEntries(sql(f, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").filter(t => !["sessions", "audit_events", "integrity_log"].includes(t.name) && !t.name.startsWith("sqlite_")).map(t => [t.name, JSON.stringify(sql(f, `SELECT * FROM "${t.name}"`))]));
const basla = Date.now();
for (let tohum = T0; tohum < T0 + N && Date.now() - basla < 230e3; tohum++) {
  const R = rng(tohum * 104729 + 7), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), sec = a => a[Math.floor(R() * a.length)];
  let bugun = "2026-11-01"; const s = saat(bugun); const kok = mkdtempSync(path.join(tmpdir(), "fa-"));
  const ac = async (ad, ver, dir) => { if (ver === "yeni") { const b = await boot({ now: s.now, env, ...(dir ? { dataDir: dir + "/d", backupDir: dir + "/b" } : {}) }); return { ad, api: b.api, app: b.app, side: b, kapat: () => b.server.close() }; } const e = await bootVersion(ver, { dataDir: dir + "/d", backupDir: dir + "/b", now: s.now, env }); return { ad, api: await e.login(), app: e.app, side: { server: e }, kapat: () => e.close() }; };
  const P = await ac("P", ESKI, kok + "/p"); let E = P, Y = P, iki = [P]; const PRE = Math.floor(ADIM * 0.4);
  for (const t of iki) { t.co = (await t.api.post("/api/companies", { name: "Stok" })).data.company.id; t.w = u => at(`/api/workspace/${u}`, t.co); t.dosya = liveOf(t.side, t.co); t.C = (await t.api.post(t.w("accounts"), { name: "Satıcı", type: "supplier" })).data.id; t.M = (await t.api.post(t.w("accounts"), { name: "Alıcı", type: "customer" })).data.id; t.U = []; }
  const q = (t, x, ...a) => sql(t.dosya, x, ...a); const iz = [];
  const yeniUrun = async no => { const f = sec([0, 0, 100, 37.5]), m = sec([0, 0, 10]), ad = "Ürün " + no; for (const t of iki) { const r = await t.api.post(t.w("stock"), { name: ad, unit: "Adet", unitPrice: String(f), ...(m ? { openingQty: String(m), openingPay: "none" } : {}) }); t.U.push(r.data.id); } iz.push(`ürün ${no} fiyat ${f} açılış ${m} ${bugun}`); };
  for (let z = 0; z < 5; z++) await yeniUrun(z);
  const F = t => q(t, "SELECT id, status, kind, issue_date AS gun FROM invoices WHERE status='issued' AND kind IN ('purchase','sale','purchase_return') ORDER BY rowid"); const MV = t => q(t, "SELECT id, item_id AS item, kind, qty, unit_price AS up, amount, date, reason FROM stock_moves WHERE invoice_id = '' ORDER BY rowid");
  const satirlar = (tek = false) => { const n = ri(1, 3), l = []; for (let z = 0; z < n; z++) { const u = ri(0, 4); if (tek && l.some(x => x.u === u)) continue; const qty = ri(1, 12), p = R() < 0.2 ? 0 : sec([100, 120, 150, 160, 0.0745, 33.33]); l.push({ u, qty, p }); if (!tek && R() < 0.25) l.push({ u, qty: 1, p: R() < 0.5 ? 0 : p + 10 }); } return l; };
  const ln = (t, l) => l.map(x => ({ itemId: t.U[x.u], name: "", qty: x.qty, unitPrice: x.p, discountRate: 0, vatRate: 0 }));
  const F0 = { force: true, stockForce: true, cashForce: true };
  const karsilastir = (ne, ayirt = false) => { const o = t => q(t, "SELECT name, unit_price AS f, (SELECT COALESCE(SUM(CASE kind WHEN 'in' THEN qty ELSE -qty END),0) FROM stock_moves m WHERE m.item_id=i.id) AS q FROM stock_items i ORDER BY rowid"); const [a, b] = [o(E), o(Y)]; if (JSON.stringify(a) !== JSON.stringify(b)) { fark(ayirt ? "FİYAT(tekrarlı Düzenle = KALAN 1)" : "FİYAT", `t${tohum} ${ne}\n  E ${JSON.stringify(a)}\n  Y ${JSON.stringify(b)}`); return false; } return true; };
  const gec = async () => { await P.kapat(); for (const h of ["e", "y"]) cpSync(kok + "/p", kok + "/" + h, { recursive: true }); E = await ac("E", "v2.5.4", kok + "/e"); Y = await ac("Y", "yeni", kok + "/y"); iki = [E, Y]; for (const t of iki) { for (const z of ["co", "w", "C", "M", "U"]) t[z] = P[z]; t.dosya = liveOf(t.side, t.co); } iz.push("--- dosya " + ESKI + " ile yazıldı; bundan sonra iki sürüm"); karsilastir("açılış"); };
  let kopuk = false; const tekrar = l => new Set(l.map(x => x.u)).size < l.length;
  for (let no = 0; no < ADIM && !kopuk; no++) {
    if (no === PRE) await gec();
    if (R() < 0.45) { const g = gunEkle(bugun, ri(1, 4)); if (g <= "2027-01-04") { bugun = g; s.gun(g); } }
    const fs = F(Y), mv = MV(Y), x = R(); if (JSON.stringify(F(E).map(z => [z.kind, z.gun])) !== JSON.stringify(fs.map(z => [z.kind, z.gun])) || MV(E).length !== mv.length) { fark('LİSTE AYRIŞTI', `t${tohum} ${iz.at(-1)} E ${F(E).length} Y ${fs.length}`); kopuk = true; break; } let ad, f, ekran = null, tk = false;
    const g = R() < 0.7 ? bugun : gunEkle(bugun, -ri(1, 20));
    if (x < 0.28 || !fs.length) { const l = satirlar(); ad = `alış ${g} ${JSON.stringify(l)}`; f = t => t.api.post(t.w("invoices"), { kind: "purchase", accountId: t.C, number: "A" + no, issueDate: g, lines: ln(t, l), payment: { rest: "open" }, ...F0 }); }
    else if (x < 0.45) { const j = ri(0, fs.length - 1), l = satirlar(R() < 0.93); tk = tekrar(l); ad = `düzenle #${j} ${fs[j].kind} ${JSON.stringify(l)}`; if (q(Y, 'SELECT item_id FROM invoice_lines WHERE invoice_id=? AND item_id<>"" GROUP BY item_id HAVING COUNT(*)>1'.replaceAll('"', "'"), fs[j].id).length) tk = true; f = t => { const d = F(t)[j]; return t.api.post(t.w(`invoices/${d.id}/edit`), { kind: d.kind, accountId: d.kind === "sale" ? t.M : t.C, issueDate: d.gun, number: d.kind === "purchase" ? "A" + j + "d" + no : undefined, lines: ln(t, l), payment: { rest: "open" }, ...F0 }); }; }
    else if (x < 0.55) { const j = ri(0, fs.length - 1); ad = `iptal #${j}`; f = t => t.api.post(t.w(`invoices/${F(t)[j].id}/cancel`), { reason: "x", ...F0 }); }
    else if (x < 0.62) { const j = ri(0, fs.length - 1); ad = `sil #${j}`; f = t => t.api.del(t.w(`invoices/${F(t)[j].id}?force=1&stockForce=1&cashForce=1`), F0); }
    else if (x < 0.65) { const js = [...new Set([ri(0, fs.length - 1), ri(0, fs.length - 1)])], hangi = sec(["bulk-delete", "bulk-cancel"]); ad = `${hangi} ${js}`; f = t => t.api.post(t.w(`invoices/${hangi}`), { ids: js.map(j => F(t)[j].id), reason: "x", ...F0 }); }
    else if (x < 0.75) { const u = ri(0, 4), k = R() < 0.75 ? "in" : "out", p = sec([0, 90, 110, 130]), n = ri(1, 9), pay = p && R() < 0.4 ? "account" : "none"; ad = `stok ${k} ü${u} ${n}×${p} ${pay} ${g}`; f = t => t.api.post(t.w(`stock/${t.U[u]}/moves`), { kind: k, qty: String(n), unitPrice: String(p), pay, ...(pay === "account" ? { accountId: k === "in" ? t.C : t.M } : {}), date: g, note: "n" + no, force: true, similarOk: true }); }
    else if (x < 0.79 && mv.length) { const j = ri(0, mv.length - 1), p = sec([0, 95, 115]); ad = `stok düzelt #${j} ${p}`; f = t => { const m = MV(t)[j]; return t.api.put(t.w(`stock/${m.item}/moves/${m.id}`), { kind: m.kind, qty: String(m.qty), unitPrice: String(p), pay: "none", date: m.date, note: "d" + no, force: true, similarOk: true }); }; }
    else if (x < 0.85 && mv.length) { const j = ri(0, mv.length - 1); ad = `stok sil #${j}`; f = t => { const m = MV(t)[j]; return t.api.del(t.w(`stock/${m.item}/moves/${m.id}?force=1`)); }; }
    else if (x < 0.91) { const z = ri(0, 2); ad = `geri yükle ${z}`; f = t => t.api.post(at("/api/admin/trash/restore", t.co), { id: "trash:" + (q(t, "SELECT id FROM trash WHERE restored_at IS NULL ORDER BY rowid DESC")[z]?.id || "yok") }); }
    else if (x < 0.95) { const u = ri(0, 4), p = sec([0, 80, 140]); ad = `elle ü${u} ${p}`; f = t => t.api.put(t.w(`stock/${t.U[u]}`), { unitPrice: String(p) }); }
    else { const u = ri(0, 4), p = sec([70, 170]); ad = `excel ü${u} ${p}`; f = t => t.api.post(t.w("stock/import"), { matrix: [["Ürün", "Birim", "Alış Fiyatı"], ["Ürün " + u, "Adet", String(p)]], headerAt: 0, roles: { 0: "name", 1: "unit", 2: "price" }, mode: "update", fileName: "x.xlsx" }); }
    const ys = []; for (const t of iki) { const r = await f(t); ys.push({ st: r.status + (ad.startsWith("bulk") ? `/${(r.data?.results || []).filter(z => z.ok).length}` : ""), err: String(r.data?.error || r.data?.message || "").slice(0, 200) }); }
    if (ys.length < 2) ys.push(ys[0]);
    iz.push(`#${no} ${bugun} ${ad} → ${ys.map(y => y.st)}${String(ys[1].st).slice(0, 3) !== '200' ? " " + ys[1].err : ""}`);
    const a0 = `${ad.split(" ")[0]}:${ys[1].st}`; istat[a0] = (istat[a0] || 0) + 1;
    if (ys[0].st !== ys[1].st) { fark("YANIT", `t${tohum} ${iz.at(-1)} E: ${ys[0].err}`); kopuk = /İptal|ters kayıt/.test(ys.map(y => y.err).join()) ? "beklenen" : true; }
    if (!karsilastir(iz.at(-1), tk && ad.startsWith("düzenle"))) { if (tk) { const l = JSON.parse(ad.slice(ad.indexOf('['))); const a = q(E, 'SELECT unit_price f FROM stock_items ORDER BY rowid'), b = q(Y, 'SELECT unit_price f FROM stock_items ORDER BY rowid'); a.forEach((z, u) => { if (z.f !== b[u].f) { const son = l.filter(x => x.u === u && x.p > 0).at(-1)?.p; if (Math.abs((son ?? -1) - b[u].f) > 0.001) fark('KALAN1-YANLIŞ', `t${tohum} ü${u} beklenen ${son} Y ${b[u].f} E ${z.f} ${iz.at(-1)}`); else istat['KALAN1 doğru'] = (istat['KALAN1 doğru'] || 0) + 1; } }); } kopuk = true; if ((sinif.FİYAT || 0) <= 2) console.log("   iz:\n   " + iz.join("\n   ")); }
  }
  const mut = async t => { const r = (await t.api.get(t.w("ledger/integrity"))).data; return r.ok ? "yeşil" : JSON.stringify((r.checks || []).filter(c => c.ok === false).map(c => [c.code, c.difference])); };
  const [me, my] = [await mut(E), await mut(Y)]; if (me !== my) fark("MUTABAKAT", `t${tohum} E ${me} Y ${my}`);
  // Göç: eski dosyanın kopyası yeni kodla açılır.
  bugun = "2027-01-05"; s.gun(bugun); await E.kapat(); cpSync(kok + "/e", kok + "/x", { recursive: true });
  const E2 = await ac("E", "v2.5.4", kok + "/e"); let X = await ac("X", "yeni", kok + "/x"); for (const t of [E2, X]) { t.co = E.co; t.w = E.w; t.dosya = liveOf(t.side, t.co); }
  await X.api.get(X.w("stock")); await X.kapat(); const d1 = dok(X.dosya); X = await ac("X", "yeni", kok + "/x"); X.co = E.co; X.w = E.w; X.dosya = liveOf(X.side, X.co); await X.api.get(X.w("stock")); await X.kapat(); const d2 = dok(X.dosya);
  for (const k of Object.keys(d2)) if (d1[k] !== d2[k] && k !== 'users' && k !== 'settings') { const [a, b] = [JSON.parse(d1[k]).map(z => JSON.stringify(z)), JSON.parse(d2[k]).map(z => JSON.stringify(z))]; fark("İKİNCİ AÇILIŞ YAZDI", `t${tohum} ${k} önce ${a.filter(z => !b.includes(z)).join().slice(0, 300)} sonra ${b.filter(z => !a.includes(z)).join().slice(0, 300)}`); }
  for (const k of ["stock_items", "stock_moves", "stock_price_history"]) if (JSON.stringify(sql(E2.dosya, `SELECT * FROM ${k}`)) !== d2[k]) fark("GÖÇ YAZDI", `t${tohum} ${k}`);
  X = await ac("X", "yeni", kok + "/x"); X.co = E.co; X.w = E.w; X.dosya = liveOf(X.side, X.co);
  const bareler = new Set(sql(E2.dosya, "SELECT name FROM stock_items WHERE COALESCE(unit_price,0)=0").map(r => r.name)); // S-255-28 adayı (K günü 0)
  const hist0 = new Set(sql(E2.dosya, "SELECT DISTINCT i.name AS n FROM stock_price_history h JOIN stock_items i ON i.id=h.item_id WHERE h.old_price=0 AND h.changed_at >= '2026-12-31T15'").map(r => r.n));
  const ozet = t => sql(t.dosya, "SELECT i.name, i.unit_price AS kart, m.kind, m.qty, m.unit_price AS bf, m.amount, m.date, m.is_opening AS ac FROM stock_items i LEFT JOIN stock_moves m ON m.item_id=i.id ORDER BY i.rowid, m.date, m.kind, m.qty, m.unit_price");
  const kiyas = (ne, a, b) => { const g = r => { const o = {}; for (const z of r) (o[z.name] ||= []).push(JSON.stringify({ ...z, name: undefined })); return o; }; const [ga, gb] = [g(a), g(b)]; for (const ad of Object.keys({ ...ga, ...gb })) if (String((ga[ad] || []).sort()) !== String((gb[ad] || []).sort())) fark(`${ne}${bareler.has(ad) || hist0.has(ad) ? " (31.12'de 0 fiyatlı: S-255-28 adayı)" : ""}`, `t${tohum} ${ad}\n  E ${ga[ad]}\n  X ${gb[ad]}`); };
  try {
    for (const t of [E2, X]) for (const r of sql(t.dosya, "SELECT i.id, (SELECT COALESCE(SUM(CASE kind WHEN 'in' THEN qty ELSE -qty END),0) FROM stock_moves m WHERE m.item_id=i.id) AS q FROM stock_items i ORDER BY rowid")) if (r.q < 0) { const c = await t.api.post(t.w(`stock/${r.id}/moves`), { kind: "in", qty: String(-r.q + 1), unitPrice: "0", pay: "none", date: "2026-12-31", note: "sayım", similarOk: true }); if (c.status !== 200) console.log("  sayım", c.status, JSON.stringify(c.data).slice(0, 200)); }
    for (const t of [E2, X]) { const on = await t.api.post("/api/admin/devir/preview", { company: t.co, cutoff: "2026-12-31", option: "borc-alacak" }); let j; do { await new Promise(z => setTimeout(z, 50)); j = (await t.api.get(`/api/admin/devir/preview/${on.data.id}`)).data; } while (j.state === "running"); const dn = (j.result?.onDenetim?.durdurur || []).map(z => `${z.kod}: ${z.neOldu}`); if (dn.length) console.log("  durduran", t.ad, dn.join(" · ").slice(0, 500)); }
    for (const t of [E2, X]) await devret(t.api, t.co);
    kiyas("DEVİR", ozet(E2), ozet(X));
    bugun = "2027-01-10"; s.gun(bugun);
    const p0 = sec([200, 210]); for (const t of [E2, X]) { const u = sql(t.dosya, "SELECT id FROM stock_items ORDER BY rowid"); const r = await t.api.post(t.w("invoices"), { kind: "purchase", accountId: E.C, number: "OCAK1", issueDate: bugun, lines: [{ itemId: u[tohum % 5].id, name: "", qty: 3, unitPrice: p0, discountRate: 0, vatRate: 0 }], payment: { rest: "open" }, ...F0 }); if (r.status !== 200) fark("OCAK ALIŞI", `t${tohum} ${t.ad} ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); }
    // Devri Yenile: arşivdeki son geçerli alış iptal edilir + bir ürün elle değişir
    const c = R(); const hs = {};
    for (const t of [E2, X]) { const job = await yenileBaslat(t.api, t.co, {}); const o = u => `${at(u, t.co)}${at(u, t.co).includes("?") ? "&" : "?"}hofArchive=2026&yenile=${job.id}`; const kf = path.join(path.dirname(t.dosya)); 
      const list = (await t.api.get(o("/api/workspace/invoices?tab=all&limit=200"))).data.invoices.filter(i => i.kind === "purchase" && i.status === "issued").sort((a, b) => (a.number < b.number ? -1 : 1)); const h = list[Math.floor(c * list.length)]; let r = { status: "yok" }; if (h) r = await t.api.post(o(`/api/workspace/invoices/${h.id}/cancel`), { reason: "y", ...F0 }); hs[t.ad] = `${h?.number} ${r.status} ${r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 200)}`; const son = await bitir(t.api, job); hs[t.ad] += ` → ${son.state} ${JSON.stringify(son.nedenler || "").slice(0, 200)}`; t.son = son.state; }
    istat["yenile " + E2.son + "/" + X.son] = (istat["yenile " + E2.son + "/" + X.son] || 0) + 1; if (E2.son !== X.son) fark("YENİLE-SONUÇ", `t${tohum} ${JSON.stringify(hs)}`); else kiyas("YENİLE", ozet(E2), ozet(X));
  } catch (e) { fark("HATA", `t${tohum} ${String(e.stack || e).slice(0, 700)}`); }
  for (const t of [E2, X, Y]) await t.kapat(); console.log(`tohum ${tohum} bitti ${iz.length} adım kopuk=${kopuk}`);
}
console.log("SINIFLAR", JSON.stringify(sinif)); console.log("İSTATİSTİK", JSON.stringify(istat)); process.exit(0);
