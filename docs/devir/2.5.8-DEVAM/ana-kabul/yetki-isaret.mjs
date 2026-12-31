// node yetki-isaret.mjs <ağaç>: banka hesabına bağlı aynı gün havalesi olan müşteride, banka yetkisi OLMAYAN cari sorumlusu Şüpheli Alacağa Al / Sil yapabiliyor mu?
const agac = process.argv[2];
const { boot, apiOf, localDay } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { login, createClient } = await import(`${agac}/test/helpers.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const side = await boot({ log: createLogger("silent") }); const { api, server } = side;
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const T = localDay(0), Y = localDay(-30);
const hesap = await ok("hesap", api.post("/api/workspace/bank/accounts", { bankName: "Deneme Bankası", name: "Vadesiz", kind: "demand", opening: { date: Y, amount: "0" } }));
const rol = await ok("rol", api.post("/api/admin/roles", { name: "Cari Sorumlusu", permissions: ["accounts.view", "accounts.collect", "accounts.manage", "accounts.doubtful"] }));
await ok("kişi", api.post("/api/admin/users", { username: "cari1", name: "Cari Bir", role: rol.id, password: "Deneme-2026-x", mustChangePassword: false }));
const kisi = await girisYap("cari1", "Deneme-2026-x");
async function girisYap(username, password) {
  if (typeof server.login === "function") return apiOf(await server.login(username, password));
  const c = server.client ? server.client() : createClient(server.url); const r = await c.post("/api/auth/login", { username, password }); if (r.status !== 200) throw new Error(`giriş ${r.status}`); return apiOf(c);
}
for (const [ad, ek] of [["NAKİT", { method: "cash" }], ["HAVALE, hesaba bağlı", { method: "bank", finRef: hesap.id }], ["HAVALE, hesapsız", { method: "bank" }]]) {
  const c = await ok("cari", api.post("/api/workspace/accounts", { name: `Müşteri ${ad}`, type: "customer", registeredOn: Y, similarOk: true }));
  await ok("borç", api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "debt", amount: "500", date: Y, dueDate: localDay(-10), note: "iş" }));
  const o = await ok("ödeme", api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: "100", date: T, similarOk: true, cashForce: true, ...ek }));
  const r = await kisi.post(`/api/workspace/accounts/${c.id}/doubtful`, { amount: "400", date: T, reason: "lawsuit", note: "" });
  const satir = side.db.prepare("SELECT fin_ref, doubtful_skip FROM account_entries WHERE id = ?").get(o.entryId || o.id);
  console.log(`${ad.padEnd(22)} şüpheliye al → ${r.status} ${r.status === 200 ? "" : `${r.code} ${r.error}`} | satır ${JSON.stringify(satir)}`);
  const kayit = side.db.prepare("SELECT id FROM doubtful_receivables WHERE account_id = ? AND status = 'open'").get(c.id);
  if (kayit) { const s = await kisi.del(`/api/workspace/accounts/${c.id}/doubtful/${kayit.id}`); console.log(`${"".padEnd(22)} sil          → ${s.status} ${s.status === 200 ? "" : `${s.code} ${s.error}`}`); }
}
server.close(); process.exit(0);
