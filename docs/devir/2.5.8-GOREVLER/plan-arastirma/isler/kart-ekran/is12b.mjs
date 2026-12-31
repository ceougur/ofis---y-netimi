// 12. iş: silinen Borç Yaz geri yüklenince yeniden açılan kart, başka kullanıcının AÇIK kart penceresinde. node is12.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { ortam, W, BUGUN } = await import(`${agac}/test/e2e/gider-255-ortak.mjs`);
const { createUser } = await import(`${agac}/test/helpers.mjs`);
const o = await ortam("is12"); const api = o.api;
await createUser(o.server, api.client, { username: "ayse", role: "muhasebe" });
const page = await o.giris(); // admin sekmesi; işlemler ayrı admin oturumundan (API) = aynı kullanıcının öbür sekmesi
const ctx2 = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" }); const p2 = await ctx2.newPage(); p2.setDefaultTimeout(12000);
const { installPageClock } = await import(`${agac}/test/helpers.mjs`); await installPageClock(p2, o.clock);
await p2.goto(`${o.server.base}/`); await p2.fill("#hof-auth input[name=username]", "ayse"); await p2.fill("#hof-auth input[name=password]", "Personel-2026!");
await Promise.all([p2.waitForEvent("load"), p2.click('#hof-auth button[type="submit"]')]); await p2.waitForFunction(() => Boolean(window.HOF?.plans?.open), null, { timeout: 30000 }); await p2.waitForTimeout(1500);
for (const p of [page, p2]) await p.evaluate(() => { window.OLAY = []; HOF.on("live:workspace.changed", c => OLAY.push(`${c.kind}${c.planId ? ":kart" : c.accountId ? ":cari" : ""}`)); HOF.on("live:overview.changed", c => OLAY.push("overview:" + c.kinds.join("+"))); });
const oku = p => p.evaluate(() => { const m = [...document.querySelectorAll(".hof-modal-backdrop.is-visible .hof-plans-modal")].pop(); const k = [...(m?.querySelectorAll(".hof-kpis > div") || [])].map(n => n.innerText.replace(/\s+/g, " ").trim()).join(" | "); return `${m ? (/Kapatıldı|Kapalı/.test(m.innerText) ? "KAPALI" : /Tamamlandı|Bitti/.test(m.innerText) ? "TAMAMLANDI" : "AÇIK") : "pencere yok"} · ${k}`; });
const olay = async p => p.evaluate(() => OLAY.splice(0).join(", "));
// Ayşe'nin iki sekmesi: biri Taksit kartı, öbürü (p3) Cari kartı açık; işlemler yöneticinin ayrı oturumundan.
const p3 = await ctx2.newPage(); p3.setDefaultTimeout(12000); await installPageClock(p3, o.clock); await p3.goto(`${o.server.base}/`); await p3.waitForFunction(() => Boolean(window.HOF?.accounts?.open), null, { timeout: 30000 }); await p3.waitForTimeout(1200);
const kpi = p => p.evaluate(() => { const m = [...document.querySelectorAll(".hof-modal-backdrop.is-visible .hof-plans-modal")].pop(); return [...(m?.querySelectorAll(".hof-kpis > div") || [])].map(n => n.innerText.replace(/\s+/g, " ").trim()).slice(0, 5).join(" | "); });
const urun = (await o.must("ürün", api.post(`${W}/stock`, { name: "Halı", unit: "Adet", salePrice: "300" }))).id; await o.must("stok", api.post(`${W}/stock/${urun}/moves`, { kind: "in", qty: "100", unitPrice: "1", pay: "none", date: BUGUN }));
const isler = {
  "cari tahsilatı 300": async C => { const r = await o.must("t", api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: "300", method: "cash", date: BUGUN, similarOk: true })); return () => api.del(`${W}/accounts/${C}/entries/${r.entryId}`); },
  "karttan tahsilat 300": async (C, k) => { const r = await o.must("t", api.post(`${W}/plans/${k}/entries`, { kind: "in", amount: "300", method: "cash", date: BUGUN, similarOk: true })); const e = (await api.get(`${W}/plans/${k}`)).data.entries[0]; return () => api.del(`${W}/plans/${k}/entries/${e.id}`); },
  "veresiye stok satışı 300 (300 alınmışken)": async C => { await o.must("t", api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: "300", method: "cash", date: BUGUN, similarOk: true })); const r = await o.must("s", api.post(`${W}/stock/${urun}/moves`, { kind: "out", qty: "1", unitPrice: "300", pay: "account", accountId: C, date: BUGUN, force: true })); const m = o.store.get("SELECT id FROM stock_moves WHERE account_id = ? ORDER BY rowid DESC LIMIT 1", C).id; return () => api.del(`${W}/stock/${urun}/moves/${m}`); },
  "stoktan iade 300": async C => { await o.must("s", api.post(`${W}/stock/${urun}/moves`, { kind: "in", reason: "return", qty: "1", unitPrice: "300", pay: "account", accountId: C, date: BUGUN, force: true })); const m = o.store.get("SELECT id FROM stock_moves WHERE account_id = ? ORDER BY rowid DESC LIMIT 1", C).id; return () => api.del(`${W}/stock/${urun}/moves/${m}`); },
  "alınan çek 300": async C => { const r = await o.must("ç", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: C, amount: "300", issueDate: BUGUN, dueDate: "2026-12-20", date: BUGUN, serialNo: `S${C.slice(-4)}` })); const id = o.store.get("SELECT id FROM cheques ORDER BY rowid DESC LIMIT 1").id; return () => api.del(`${W}/cheques/${id}`); },
};
for (const [ad, kur] of Object.entries(isler)) {
  const C = await o.cari(`M ${ad}`, "customer"); o.clock.advance(60000);
  await o.must("borç", api.post(`${W}/accounts/${C}/entries`, { kind: "debt", amount: "900", date: BUGUN, similarOk: true, dueDate: "2027-03-01" })); o.clock.advance(60000);
  const k = await o.must("kart", api.post(`${W}/plans`, { name: "Kart", registeredOn: BUGUN, total: "900", accountId: C, mode: "auto", count: "3", firstDue: "2026-12-05", coversBalance: true })); o.clock.advance(60000);
  const sil = await kur(C, k.id); o.clock.advance(60000);
  const d = await sil(); if (d.status !== 200) { console.log(`# ${ad}: SİLİNEMEDİ ${d.status} ${d.error}`); continue; } o.clock.advance(60000);
  await p2.evaluate(id => HOF.plans.open(id), k.id); await p3.evaluate(id => HOF.accounts.open(id), C); await p2.waitForTimeout(1800); await olay(p2);
  const [k0, c0] = [await kpi(p2), await kpi(p3)];
  const t = (await o.must("silinenler", api.get("/api/admin/trash")))[0]; const g = await api.post("/api/admin/trash/restore", { id: t.id, cashForce: true });
  await p2.waitForTimeout(4000); const [k1, c1] = [await kpi(p2), await kpi(p3)]; const ol = await olay(p2);
  await p2.evaluate(id => HOF.plans.open(id), k.id); await p3.evaluate(id => HOF.accounts.open(id), C); await p2.waitForTimeout(1800); const [k2, c2] = [await kpi(p2), await kpi(p3)];
  console.log(`# ${ad} (${t.kindLabel}) geri ${g.status} ${g.error || ""}\n  KART penceresi: ${k0 === k2 ? "sayı değişmiyor" : k1 === k2 ? "KENDİLİĞİNDEN YENİLENDİ" : "ESKİ KALDI <<<"}\n     önce ${k0}\n     kendi ${k1}\n     yeniden açınca ${k2}\n  CARİ penceresi: ${c0 === c2 ? "sayı değişmiyor" : c1 === c2 ? "KENDİLİĞİNDEN YENİLENDİ" : "ESKİ KALDI <<<"} ${c1 === c2 ? "" : `${c1} → ${c2}`}\n     olaylar: ${ol}`);
  for (const p of [p2, p3]) { await p.keyboard.press("Escape"); await p.waitForTimeout(400); }
}
await o.browser.close(); process.exit(0);
