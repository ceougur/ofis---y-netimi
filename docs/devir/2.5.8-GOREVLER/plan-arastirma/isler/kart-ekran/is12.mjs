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
for (const [ad, odeme] of [["kart ödenmemiş (kesinti 900)", 0], ["kart karttan tamamen ödenmiş (kesinti yok)", 900], ["cariden tamamen ödenmiş", -900]]) {
  const C = await o.cari(`Müşteri ${ad}`, "customer");
  const r = await o.must("borç", api.post(`${W}/accounts/${C}/entries`, { kind: "debt", amount: "900", date: BUGUN, similarOk: true }));
  const k = await o.must("kart", api.post(`${W}/plans`, { name: "Kart", registeredOn: BUGUN, total: "900", accountId: C, mode: "auto", count: "3", firstDue: "2026-12-05", coversBalance: true }));
  if (odeme > 0) await o.must("öde", api.post(`${W}/plans/${k.id}/entries`, { kind: "in", amount: "900", method: "cash", date: BUGUN, similarOk: true }));
  if (odeme < 0) await o.must("öde", api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: "900", method: "cash", date: BUGUN, similarOk: true }));
  for (const p of [page, p2]) { await p.evaluate(id => HOF.plans.open(id), k.id); await p.waitForTimeout(1500); await olay(p); }
  console.log(`# ${ad}\n  önce          : admin ${await oku(page)} || ayşe ${await oku(p2)}`);
  await o.must("borç sil", api.del(`${W}/accounts/${C}/entries/${r.entryId}`)); await p2.waitForTimeout(3500);
  console.log(`  borç silindi  : veri ${(await api.get(`${W}/plans/${k.id}`)).data.status} · admin ${await oku(page)} || ayşe ${await oku(p2)}\n     olaylar admin: ${await olay(page)}\n     olaylar ayşe : ${await olay(p2)}`);
  const t = (await o.must("silinenler", api.get("/api/admin/trash"))).find(x => x.kind === "account-entry" && x.ref === r.entryId);
  const g = await api.post("/api/admin/trash/restore", { id: t.id }); await p2.waitForTimeout(3500);
  console.log(`  geri yüklendi : ${g.status} veri ${(await api.get(`${W}/plans/${k.id}`)).data.status} · admin ${await oku(page)} || ayşe ${await oku(p2)}\n     olaylar admin: ${await olay(page)}\n     olaylar ayşe : ${await olay(p2)}`);
  await o.shot(`${odeme}-admin`, page); await o.shot(`${odeme}-ayse`, p2);
  // yenileme sayılmasın diye pencere kapatılır
  for (const p of [page, p2]) { await p.keyboard.press("Escape"); await p.waitForTimeout(400); }
}
await o.browser.close(); process.exit(0);
