// DAR KONTROL BKT-3 — S-BKT2-1 = A sunucu yoklaması (kenar durumları). Ürün koduna dokunmaz; veri programın API'siyle kurulur.
// Kullanım: DEPO=<kök> NOW=<ISO> node prob-api.mjs
//  - Silinenler: açılışlı kartı olan cari silinir → geri getirilir; açılış hareketi silinir → Silinenler'den geri gelir
//  - ay / yıl sınırı: NOW'a göre Bu Hafta / Bu Ay / Dün; açılışın günü sınırın öbür yanında
//  - kabul zinciri her grup: Liste (işaretli / işaretsiz) = Grup Özeti satırı = grup raporu = Cari Bazında Tahsilat
//  - Kasa: açılış Kasa'ya girmez (Kasa bakiyesi / Kasa raporu)
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { loginAdmin, startTestServer } = await imp("test/helpers.mjs");
const NOW = process.env.NOW || "2026-11-01T10:00:00+03:00";
let at = Date.parse(NOW);
const clock = () => (at += 7);
const unwrap = response => ({ ...response, data: response.data && typeof response.data === "object" && "ok" in response.data ? (response.data.ok ? response.data.data : response.data) : response.data });
const server = await startTestServer({ now: clock, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const client = await loginAdmin(server);
const api = { get: async url => unwrap(await client.get(url)), post: async (url, body) => unwrap(await client.post(url, body)), put: async (url, body) => unwrap(await client.put(url, body)), del: async url => unwrap(await client.del(url)) };
const store = server.app.store;
const lines = [];
const log = line => {
  lines.push(line);
  console.log(line);
};
let bad = 0;
const check = (cond, what) => {
  if (!cond) bad += 1;
  log(`  ${cond ? "✓" : "✗"} ${what}`);
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const num = cell => {
  const raw = String(cell ?? "").replace(/−/g, "-");
  const neg = raw.trim().startsWith("-");
  const v = Number(raw.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  return neg ? -v : v;
};
const today = store.get("SELECT 1").__x || null;
try {
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const TODAY = (await must("liste", api.get("/api/workspace/accounts?limit=1"))).today;
  log(`DEPO=${ROOT} NOW=${NOW} TZ=${process.env.TZ || "(sistem)"} sunucu bugünü=${TODAY}`);
  const group = async (name, parentId = "") => (await must(`grup ${name}`, api.post("/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
  const excel = async (name, phone, total, count, paid) => {
    const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen"], [name, phone, total, count, "05.12.2026", paid]];
    const preview = await must(`önizleme ${name}`, api.post("/api/workspace/plans/import/preview", { matrix }));
    await must(`içe aktarım ${name}`, api.post("/api/workspace/plans/import", { matrix, headerAt: preview.headerAt, roles: preview.roles, fileName: "taksit.xlsx" }));
    return store.get("SELECT id, phone, name FROM accounts WHERE phone = ? AND deleted_at IS NULL", phone);
  };
  const setGroup = (acc, groupId, subgroupId = "") => must(`grup ${acc.name}`, api.put(`/api/workspace/accounts/${acc.id}`, { name: acc.name, type: "customer", registeredOn: "2026-01-05", phone: acc.phone, groupId, subgroupId }));
  const planOf = acc => store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", acc.id);
  const listOf = q => must(`liste ${q}`, api.get(`/api/workspace/accounts?limit=5000&status=all&${q}`));
  const summary = q => must(`özet ${q}`, api.get(`/api/workspace/accounts/group-summary?status=all&${q}`));
  const report = (id, q) => must(`${id} ${q}`, api.get(`/api/workspace/report-center/${id}?${q}`));
  const G = await group("G Grubu");
  const G1 = await group("Alt 1", G);
  // Açılışlı (bugün yüklenen) Excel carisi + karttan nakit; Excel ile bugün; ayrıca açılışı DÜNE taşınan cari (düzeltme ile tarih değişir)
  const a = await excel("Sınır Ahmet", "0533 600 00 01", "1.000", "4", "200");
  await setGroup(a, G, G1);
  await must("a kart 50", api.post(`/api/workspace/plans/${planOf(a).id}/entries`, { kind: "in", amount: "50", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  const b = await excel("Dün Açılış Berk", "0533 600 00 02", "800", "4", "120");
  await setGroup(b, G);
  const bPlan = planOf(b);
  const bOpen = store.get("SELECT id, date, method FROM plan_entries WHERE plan_id = ? AND opening = 1", bPlan.id);
  const yesterday = (await listOf("period=yesterday")).period.from;
  const ed = await api.put(`/api/workspace/plans/${bPlan.id}/entries/${bOpen.id}`, { amount: "120", date: yesterday, method: bOpen.method || "cash", cashForce: true, similarOk: true });
  log(`  açılışın tarihini düne taşıma: ${ed.status} ${ed.status === 200 ? "" : JSON.stringify(ed.data).slice(0, 200)}; veri tabanında tarih ${store.get("SELECT date FROM plan_entries WHERE id = ?", bOpen.id).date}`);
  // Silinenler: açılışlı cari silinip geri getirilir
  const c = await excel("Silinip Gelen Cem", "0533 600 00 03", "600", "3", "90");
  await setGroup(c, G);
  const delC = await api.del(`/api/workspace/accounts/${c.id}?cashForce=1`);
  log(`  açılışlı kartı olan cariyi silme: ${delC.status} ${delC.status === 200 ? "" : JSON.stringify(delC.data).slice(0, 220)}`);
  // Açılış hareketi silinir → Silinenler'den geri gelir
  const d = await excel("Açılışı Geri Gelen Duru", "0533 600 00 04", "400", "4", "40");
  await setGroup(d, G, G1);
  const dPlan = planOf(d);
  const dOpen = store.get("SELECT id FROM plan_entries WHERE plan_id = ? AND opening = 1", dPlan.id);
  const delD = await api.del(`/api/workspace/plans/${dPlan.id}/entries/${dOpen.id}?cashForce=1`);
  log(`  açılış hareketini silme: ${delD.status}`);

  // Kuruş: açılış 0,10 + karttan 0,20 → Tahsilat tam 0,3 (kayan nokta 0.30000000000000004 olmamalı); TOPLAM kuruşla
  const k = await excel("Kuruş Kâmil", "0533 600 00 05", "10,00", "2", "0,10");
  await setGroup(k, G);
  await must("k kart 0,20", api.post(`/api/workspace/plans/${planOf(k).id}/entries`, { kind: "in", amount: "0,20", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  const kl = (await listOf("period=today")).accounts.find(item => item.name === "Kuruş Kâmil");
  check(kl && kl.collected.total === 0.3 && kl.collected.opening === 0.1 && kl.collected.cash === 0.2, `kuruş: Kâmil Tahsilat ${kl?.collected.total} (açılış ${kl?.collected.opening}, nakit ${kl?.collected.cash}) = 0.3 tam`);
  const chain = async (label, q, rq) => {
    log(`■ ${label} (${q})`);
    const all = await listOf(q);
    const paid = await listOf(`${q}&paid=1`);
    const s = await summary(q);
    const sp = await summary(`${q}&paid=1`);
    const g = await report("grup-tahsilat-gecikme", rq);
    const ct = await report("cari-tahsilat", rq);
    const headers = g.headers;
    const gRow = name => g.rows.find(row => row[0] === name);
    const tot = ct.summary.find(row => row[0] === "Toplam")?.[1];
    log(`  Liste kartı ${all.totals.collected.total} · ${all.totals.collectedCount} cari (açılış ${all.totals.collected.opening}); işaretli ${paid.totals.collected.total} · ${paid.totals.collectedCount} (${paid.accounts.length} satır); Grup Özeti ${s.totals.collected.total} · ${s.totals.collectedCount} / işaretli ${sp.totals.collected.total} · ${sp.totals.collectedCount}; grup raporu TOPLAM ${g.footers?.[0]?.[headers.indexOf("Tahsilat")] ?? g.footer?.[headers.indexOf("Tahsilat")]}; Cari Bazında Tahsilat Toplam ${tot}`);
    for (const item of all.accounts.filter(row => row.collected && row.collected.total)) log(`    satır ${item.name}: ${item.collected.total} (nakit ${item.collected.cash}, açılış ${item.collected.opening})`);
    check(all.totals.collected.total === paid.totals.collected.total && all.totals.collectedCount === paid.totals.collectedCount, "Liste işaretli = işaretsiz (Tahsilat, N cari)");
    check(s.totals.collected.total === all.totals.collected.total && sp.totals.collected.total === all.totals.collected.total, "Grup Özeti (işaretli / işaretsiz) TOPLAM = Liste kartı");
    check(num(tot) === all.totals.collected.total, `Cari Bazında Tahsilat Toplam ${num(tot)} = Liste ${all.totals.collected.total}`);
    for (const row of s.groups) {
      const filter = `group=${row.kind === "none" ? "__none" : row.id}`;
      const l = await listOf(`${q}&${filter}`);
      const lp = await listOf(`${q}&${filter}&paid=1`);
      const gr = gRow(row.name);
      check(row.collected.total === l.totals.collected.total && lp.totals.collected.total === l.totals.collected.total && (!gr || num(gr[headers.indexOf("Tahsilat")]) === row.collected.total), `${row.name}: Grup Özeti ${row.collected.total} = Liste ${l.totals.collected.total} = işaretli ${lp.totals.collected.total} = grup raporu ${gr ? num(gr[headers.indexOf("Tahsilat")]) : "(satır yok)"}`);
    }
    return all;
  };
  await chain("Bugün", "period=today", `from=${TODAY}&to=${TODAY}`);
  const yest = await chain("Dün", "period=yesterday", `from=${yesterday}&to=${yesterday}`);
  const wk = await listOf("period=week");
  const mo = await listOf("period=month");
  await chain("Bu Hafta", "period=week", `from=${wk.period.from}&to=${wk.period.to}`);
  await chain("Bu Ay", "period=month", `from=${mo.period.from}&to=${mo.period.to}`);
  await chain("Bu Yıl", `period=range&from=${TODAY.slice(0, 4)}-01-01&to=${TODAY.slice(0, 4)}-12-31`, `from=${TODAY.slice(0, 4)}-01-01&to=${TODAY.slice(0, 4)}-12-31`);
  log(`  dönem sınırları: Bu Hafta ${wk.period.from}–${wk.period.to}, Bu Ay ${mo.period.from}–${mo.period.to}, Dün ${yesterday}`);
  check(yest.accounts.some(item => item.name === "Dün Açılış Berk" && item.collected.total === 120), "Dün: tarihi düne taşınan açılış Dün'de 120");

  // Silinenler'den geri getirme
  const trash = (await must("silinenler", api.get("/api/admin/trash")));
  log(`  Silinenler: ${JSON.stringify(trash.map(item => `${item.kind}:${item.label || item.title || item.name || ""}`)).slice(0, 400)}`);
  for (const item of trash.filter(row => row.kind === "account")) log(`  cari geri getirme: ${(await api.post("/api/admin/trash/restore", { id: item.id })).status}`);
  for (const item of (await must("silinenler2", api.get("/api/admin/trash"))).filter(row => row.kind !== "account")) log(`  ${item.kind} geri getirme: ${(await api.post("/api/admin/trash/restore", { id: item.id })).status}`);
  log(`  veri tabanı: Cem silinmiş mi ${Boolean(store.get("SELECT deleted_at d FROM accounts WHERE id = ?", c.id).d)}; Cem kartı ${JSON.stringify(store.get("SELECT deleted_at d FROM plans WHERE account_id = ?", c.id))}; Duru açılışı ${JSON.stringify(store.get("SELECT amount, date FROM plan_entries WHERE id = ?", dOpen.id))}`);
  await chain("Bugün (geri getirmeden sonra)", "period=today", `from=${TODAY}&to=${TODAY}`);
  // Kasa: açılış Kasa'ya girmez
  const cash = store.get("SELECT COALESCE(SUM(CASE WHEN kind='in' THEN amount ELSE -amount END),0) s FROM cash_entries").s;
  log(`  Kasa (cash_entries) net ${cash} — beklenen yalnız karttan nakit 50 (açılışlar Kasa'ya girmez)`);
  const plansCash = store.get("SELECT COALESCE(SUM(amount),0) s FROM plan_entries WHERE opening = 0 AND kind = 'in'").s;
  log(`  taksit tahsilatı (açılış hariç) ${plansCash}`);
} catch (error) {
  bad += 1;
  log(`HATA ${error.stack}`);
} finally {
  await server.close();
  log(`SONUÇ: ${bad ? `${bad} uyuşmazlık` : "uyuşmazlık yok"}`);
  process.exit(bad ? 1 : 0);
}
