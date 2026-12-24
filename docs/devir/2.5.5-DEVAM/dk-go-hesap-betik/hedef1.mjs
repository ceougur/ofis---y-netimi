// hedefli: kaydet / düzelt / sil sınıfları (tek dosya, bir sunucu)
import { ac, son, bak, kr, not, A, I, bulgu } from "./ort.mjs";
const g = await ac();
const P = (id, e) => { const x = g.satir(id).find(r => r.id === e); return x && [kr(x.amount), x.expense_open_minor, x.gl_reason]; };
const K = e => g.store.all("SELECT account_id, amount, date, note, gl_reason FROM account_entries WHERE source='expense' AND source_id=?", e).map(x => [kr(x.amount), x.date, x.gl_reason]);
const bakiye = async id => kr((await g.kart(id)).totals.balance);
const dok = () => JSON.stringify(g.satir(""));
const bolum = async (ad, f) => { not("##", ad); try { await f(); } catch (e) { bulgu.push(ad + " HATA"); not("  HATA", ad, e.message.slice(0, 600)); } };
await bolum("vadesi gelmemiş alış 5.000 (vade 2027) + ödeme 3.000/8.000", async () => {
  const c = await g.cari("Vadeli"); await g.fatura("purchase", c, 5000, "2026-09-01", { vade: "2027-03-01" }); const y = await g.gider(c, 8000, "2026-10-01"); bak("A5000 K3000", y.expenseWritten, { amount: 3000, open: 5000 }); bak("bakiye", await bakiye(c), 0);
});
await bolum("çek verilmiş", async () => {
  const c = await g.cari("Çekli"); await g.fatura("purchase", c, 5000, "2026-09-01"); await g.cek(c, 2000, "2026-09-10"); const y = await g.gider(c, 4000, "2026-10-01"); bak("A3000 K1000", y.expenseWritten, { amount: 1000, open: 3000 }); bak("bakiye", await bakiye(c), 0);
});
await bolum("avanslı (işaretsiz 1.000 avans) + borç 400 + gider 500", async () => {
  const c = await g.cari("Avanslı"); await g.yaz(c, "out", 1000, "2026-09-01"); await g.yaz(c, "credit", 400, "2026-09-05"); const y = await g.gider(c, 500, "2026-10-01"); bak("A0 K500", y.expenseWritten, { amount: 500, open: 0 }); bak("bakiye +600", await bakiye(c), 60000);
  const v = await g.vade(c); bak("vade 600 avans", v.map(x => [kr(x.amount), x.label, x.avans]), [[60000, "Verilen Avans (Karşılığı Girilmedi)", true]]);
});
await bolum("faturaya bağlı ödeme sonra kutu; bağlı ödemeli carinin gideri", async () => {
  const c = await g.cari("Bağlı"); const f = await g.fatura("purchase", c, 1000, "2026-09-01"); const f2 = await g.fatura("purchase", c, 700, "2026-09-02"); const o = await g.yaz(c, "out", 700, "2026-09-10", { invoiceId: f2.id });
  const r = await g.duz(c, o.entryId, { expense: true, expenseCode: "rent" }); bak("bağlıda 409", [r.status, r.code], [409, "expense-linked-doc"]);
  const y = await g.gider(c, 1500, "2026-09-20"); bak("A1000 K500", y.expenseWritten, { amount: 500, open: 1000 });
  const q = await g.duz(c, y.entryId, { invoiceId: f.id }); bak("işaretliyi faturaya bağlama 409", [q.status, q.code], [409, "expense-linked-doc"]);
  const q2 = await g.duz(c, y.entryId, { invoiceId: f.id, expense: false }); bak("kutu kaldır + bağla", [q2.status, P(c, y.entryId), K(y.entryId)], [200, [150000, -1, ""], []]);
  bak("bakiye", await bakiye(c), 50000);
  const d = await g.duz(c, y.entryId, { invoiceId: "", expense: true, expenseCode: "fuel" }); bak("bağ kaldır + kutu", [d.status, P(c, y.entryId), K(y.entryId)], [200, [150000, 100000, "fuel"], [[50000, "2026-09-20", "fuel"]]]);
});
await bolum("kutu sonradan + aynı düzeltmede tutar, tarih, cari değişir", async () => {
  const c = await g.cari("Sonradan"), c2 = await g.cari("Sonradan2", "other"); await g.yaz(c, "credit", 300, "2026-08-01"); await g.yaz(c2, "credit", 900, "2026-08-01"); const o = await g.yaz(c, "out", 1000, "2026-09-01");
  let r = await g.duz(c, o.entryId, { expense: true, expenseCode: "rent", amount: "2000" }); bak("tutar+kutu A300 K1700", [r.status, P(c, o.entryId), K(o.entryId)[0]?.[0]], [200, [200000, 30000, "rent"], 170000]);
  r = await g.duz(c, o.entryId, { expense: false }); r = await g.duz(c, o.entryId, { expense: true, expenseCode: "rent", accountId: c2, amount: "2000" }); bak("cari+kutu A900 K1100", [r.status, P(c2, o.entryId), K(o.entryId)[0]?.[0]], [200, [200000, 90000, "rent"], 110000]);
  bak("bakiyeler", [await bakiye(c), await bakiye(c2)], [-30000, 0]);
  r = await g.duz(c2, o.entryId, { accountId: c, date: "2026-07-15" }); bak("borçtan önceki tarihe taşı A0 K2000", [r.status, P(c, o.entryId), K(o.entryId)[0]], [200, [200000, 0, "rent"], [200000, "2026-07-15", "rent"]]);
  bak("bakiyeler", [await bakiye(c), await bakiye(c2)], [-30000, -90000]);
  const m = await g.cari("Müşterim", "customer"); r = await g.duz(c, o.entryId, { accountId: m }); bak("müşteriye taşıma red", [r.status, r.code], [409, "expense-customer"]); r = await g.duz(c, o.entryId, { accountId: m, expense: false }); bak("kutu kalkıp taşıma", [r.status, P(m, o.entryId), K(o.entryId)], [200, [200000, -1, ""], []]);
});
await bolum("dokunmadan kaydet: gövde kaydın kendisi", async () => {
  const c = await g.cari("Dokunma"); await g.yaz(c, "credit", 3000, "2026-08-01"); const y = await g.gider(c, 12000, "2026-09-01", "marketing", { note: "Reklam", expenseDefault: true });
  const e = (await g.kart(c)).entries.find(x => x.id === y.entryId); const once = dok(), acc = JSON.stringify(g.store.get("SELECT * FROM accounts WHERE id=?", c));
  const govde = { amount: String(e.amount), date: e.date, note: e.note, method: e.method, invoiceId: "", bankAccountId: "", expense: true, expenseCode: e.expense.code };
  for (const b of [{}, govde, { ...govde, amount: "12.000,00" }]) { const r = await g.duz(c, y.entryId, b); bak("dokunmadan", [r.status, dok() === once, JSON.stringify(g.store.get("SELECT * FROM accounts WHERE id=?", c)) === acc], [200, true, true]); }
  bak("varsayılan", (await g.kart(c)).expenseDefault, "marketing");
  await g.yaz(c, "credit", 5000, "2026-08-15"); const r = await g.duz(c, y.entryId, govde); bak("arada borç girildi, yine sabit", [r.status, P(c, y.entryId)], [200, [1200000, 300000, "marketing"]]);
  const ge = await g.yaz(c, "out", 100, "2026-10-10"); const o1 = dok(); await g.duz(c, ge.entryId, { amount: "100", date: "2026-10-10", expense: false }); bak("işaretsiz dokunmadan", dok() === o1, true);
});
await bolum("0,01 · büyük · K=0", async () => {
  const c = await g.cari("Sınır"); let y = await g.gider(c, 0.01, "2026-09-01"); bak("0,01", [y.expenseWritten, await bakiye(c), (await g.vade(c)).length], [{ amount: 0.01, open: 0 }, 0, 0]);
  y = await g.gider(c, "9999999999,99".replace(",", "."), "2026-09-02").catch(e => ({ expenseWritten: e.message })); not("  büyük:", JSON.stringify(y.expenseWritten)); bak("büyük bakiye", await bakiye(c), 0);
  await g.yaz(c, "credit", 500, "2026-09-03"); y = await g.gider(c, 500, "2026-09-04"); bak("K0", [y.expenseWritten, K(y.entryId)], [{ amount: 0, open: 500 }, []]);
  const a = (await g.adaylar("?entryId=" + y.entryId)).items; bak("K0 aday kapalı", a.map(x => [x.amount, x.code]), [[0, "closed"]]);
  const u = g.satir(c).find(x => x.kind === "credit" && x.source === "" && x.amount === 500); await g.sil(c, u.id); bak("borç silinince avans", [(await g.kart(c)).entries.find(x => x.id === y.entryId).avansLeft, (await g.adaylar("?entryId=" + y.entryId)).items.map(x => [x.amount, x.code, x.expenseCode])], [500, [[500, "", "rent"]]]);
  const w = await g.ofset([{ entryId: y.entryId, amount: "500", expenseCode: "fuel" }]); bak("ofset sonrası", [w.status, P(c, y.entryId), K(y.entryId)], [200, [50000, 0, "fuel"], [[50000, "2026-09-04", "fuel"]]]); bak("bakiye", await bakiye(c), 0);
});
await bolum("işaretli ödeme sonradan avans doğar, düzeltmede büyür", async () => {
  const c = await g.cari("Büyür"); const f = await g.fatura("purchase", c, 3000, "2026-08-01"); const y = await g.gider(c, 12000, "2026-09-01"); const ip = await g.api.post(`${I}/${f.id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }); bak("iptal", ip.status, 200);
  bak("bakiye 3000", await bakiye(c), 300000); const e = (await g.kart(c)).entries.find(x => x.id === y.entryId); bak("avansLeft", [e.avansLeft, e.expense], [3000, { code: "rent", label: "Kira", amount: 9000, open: 3000 }]);
  const w = await g.ofset([{ entryId: y.entryId, amount: "3000", expenseCode: "salary" }]); bak("büyüme", [w.data.total, K(y.entryId), P(c, y.entryId), await bakiye(c)], [3000, [[1200000, "2026-09-01", "salary"]], [1200000, 0, "salary"], 0]);
});
await bolum("silme: karşılık tek başına; ödeme iki kez geri; cari sil/geri", async () => {
  const c = await g.cari("Silme"); const y = await g.gider(c, 700, "2026-09-01", "food", { note: "n" }); const k = g.satir(c).find(x => x.source === "expense"); const d = dok();
  for (const r of [await g.sil(c, k.id), await g.duz(c, k.id, { amount: "5" }), await g.duz(c, k.id, { note: "z" })]) bak("karşılık dokunulmaz", [r.status, r.code], [409, "expense-linked"]); bak("değişmedi", dok() === d, true);
  const s = await g.api.del(`${A}/${c}`); not("  hareketli cari sil:", s.status, JSON.stringify(s.data).slice(0, 200)); 
  await g.sil(c, y.entryId); await g.geri(y.entryId); bak("aynı", dok() === d, true); const iki = await g.geri(y.entryId).catch(e => e.message); not("  ikinci geri:", JSON.stringify(iki).slice(0, 120));
});
await bolum("banka havalesiyle + kasa eksi reddi", async () => {
  const c = await g.cari("Kasa"); const d = dok(); const r = await g.api.post(`${A}/${c}/entries`, { kind: "out", amount: "99999999", date: "2026-10-01", method: "cash", expense: true, expenseCode: "rent", similarOk: true, expenseDefault: true }); bak("kasa sorusu", [r.status, r.code, dok() === d, (await g.kart(c)).expenseDefault], [409, r.code, true, ""]);
  const y = await g.gider(c, 100, "2026-10-01"); const d2 = dok(); const q = await g.api.put(`${A}/${c}/entries/${y.entryId}`, { amount: "99999999" }); bak("kasa düzelt", [q.status, dok() === d2], [409, true]); const b = await g.api.post(`${A}/${c}/entries`, { kind: "out", amount: "100", date: "2026-10-01", method: "cash", expense: true, expenseCode: "rent", cashForce: true }); not("   nakitte benzer sorusu yok:", b.status); const d3 = dok();
  const st = await g.duz(c, y.entryId, { amount: "50", updatedAt: "2020-01-01T00:00:00.000Z" }); bak("sürüm", [st.status, st.code, dok() === d3], [409, "account-entry-stale", true]);
});
await bolum("tür sonradan Müşteri; düzelt; sil; geri", async () => {
  const c = await g.cari("Dönüşen", "other"); await g.yaz(c, "credit", 100, "2026-08-01"); const y = await g.gider(c, 500, "2026-09-01"); await g.ok("tür", g.api.put(`${A}/${c}`, { name: "Dönüşen", type: "customer" })); const r = await g.duz(c, y.entryId, { amount: "600" }); bak("düzelt", [r.status, K(y.entryId)[0]?.[0]], [200, 50000]); const d = dok(); await g.sil(c, y.entryId); const q = await g.geri(y.entryId); bak("geri", [q.status, dok() === d], [200, true]); bak("bakiye", await bakiye(c), 0);
});
await bolum("yabancı alanlar enjekte", async () => {
  const c = await g.cari("Enjekte"), m = await g.cari("EnjMüş", "customer"); const r = await g.ham(c, { kind: "credit", amount: 10, date: "2026-09-01", expense: true, expenseCode: "rent", glReason: "rent", source: "expense", sourceId: "x", expenseOpenMinor: 5 }); const x = g.satir(c)[0]; bak("alan yok sayılır", [r.status, x.source, x.source_id, x.gl_reason, x.expense_open_minor], [200, "", "", "", -1]);
  for (const v of ["asset", "bank", "commission", "goods", "x", 5, {}]) { const q = await g.ham(c, { kind: "out", amount: 10, date: "2026-09-01", expense: true, expenseCode: v }); bak("kod " + JSON.stringify(v), [q.status, q.code], [400, "expense-code-invalid"]); }
  const q = await g.ham(m, { kind: "out", amount: 10, date: "2026-09-01", expense: true }); bak("müşteri", [q.status, q.code], [409, "expense-customer"]); const n = await g.ham(c, { kind: "credit", amount: 10, date: "2026-09-01", reason: "discount" }); bak("tedarikçide neden", [n.status, n.code], [400, "reason-invalid"]);
});
await g.mutabakat("hedef1"); await son(g);
