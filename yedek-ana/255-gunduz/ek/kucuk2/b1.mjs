// K8 (2.5.4 ekranından açılan kullanıcı → yeni sürümde dokunmadan kaydet), K7, K1 ekran
import { YENI, ESKI, PASS, PP, ac, tarayici, sayfa, gir, cek, yazi, api, kok, TOP, MODAL } from "./ort.mjs";
import { execFileSync } from "node:child_process"; import { DatabaseSync } from "node:sqlite"; import path from "node:path";
const root = process.argv[3] || kok("b1"); const evre = process.argv[2];
const ham = () => { const db = new DatabaseSync(path.join(root, "data/destekofis.sqlite"), { readOnly: true }); try { return db.prepare("SELECT username, role, role_key, grants_json FROM users ORDER BY username").all().map(r => [r.username, r.role_key || r.role, r.grants_json]); } finally { db.close(); } };
const s = await ac(evre === "eski" ? ESKI : YENI, root); const b = await tarayici(); const p = await sayfa(b);
const yeniKul = async (ad, rol) => {
  await p.click("#adm-new-user, [data-new-user]").catch(async () => { await p.evaluate(() => [...document.querySelectorAll("button")].find(x => /Yeni Kullanıcı/.test(x.textContent)).click()); });
  await p.waitForSelector(`${TOP} input[name=username]`);
  await p.fill(`${TOP} input[name=name]`, `Ad ${ad}`); await p.fill(`${TOP} input[name=username]`, ad); await p.selectOption(`${TOP} select[name=role]`, rol); await p.fill(`${TOP} input[name=password]`, PP);
  await p.uncheck(`${TOP} input[name=mustChangePassword]`, { force: true }).catch(() => {});
  await p.click(`${TOP} button[type=submit]`); await p.waitForFunction(x => [...document.querySelectorAll("#adm-users code")].some(c => c.textContent === x), ad);
};
await gir(p, s.base, "admin", PASS, "/admin.html"); await p.waitForSelector("#adm-users tr[data-id]");
if (evre === "eski") {
  await api(p, "/api/admin/roles", "POST", { name: "Veznedar", description: "", permissions: ["cash.view", "cash.manage", "accounts.view", "accounts.manage", "bank.view", "bank.move", "bank.reconcile"] });
  await p.reload(); await p.waitForSelector("#adm-users tr[data-id]");
  const roller = (await api(p, "/api/admin/roles")).d; const oz = roller.custom[0].key;
  for (const r of ["personel", "avukat", "muhasebe", oz]) await yeniKul(`e${r === oz ? "ozel" : r}`, r);
  // doğrudan API ile (dış) eklenmiş gizli yetkili personel
  await api(p, "/api/admin/users", "POST", { username: "egizli", name: "Ad egizli", role: "personel", password: PP, mustChangePassword: false, grants: { add: ["bank.view", "bank.reconcile", "cash.view"], remove: ["records.export"] } });
  console.log(JSON.stringify(ham(), null, 0)); await b.close(); await s.app.close();
  console.log(execFileSync(process.execPath, [process.argv[1], "yeni", root], { encoding: "utf8", env: process.env, stdio: ["ignore", "pipe", "inherit"], timeout: 200000 })); process.exit(0);
}
const once = Object.fromEntries(ham().map(x => [x[0], x])); const perms = async () => Object.fromEntries((await api(p, "/api/admin/users")).d.map(u => [u.username, u.permissions]));
const p0 = await perms();
for (const ad of ["epersonel", "eavukat", "emuhasebe", "eozel", "egizli"]) {
  const satir = `#adm-users tr:has(code:text-is("${ad}"))`; const hap = await yazi(p, `${satir} [data-perms]`);
  await p.click(`${satir} [data-perms]`); await p.waitForSelector(".adm-perm-panel [data-summary]"); const ozet = await yazi(p, ".adm-perm-panel [data-summary]");
  if (ad === "emuhasebe") await cek(p, "k8-panel");
  await p.click(".adm-perm-panel [data-perm-save]"); await p.waitForFunction(() => !document.querySelector(".adm-perm-panel")); await p.waitForTimeout(250);
  const son = ham().find(x => x[0] === ad); const p1 = (await perms())[ad];
  console.log("K8", ad, "| hap:", hap, "| özet:", ozet, "| bildirim:", await p.evaluate(() => [...document.querySelectorAll(".hof-toast")].at(-1)?.textContent), "\n   önce", once[ad][2], "\n   sonra", son[2], "\n   etkin fark +", p1.filter(x => !p0[ad].includes(x)), "-", p0[ad].filter(x => !p1.includes(x)));
}
const roller = (await api(p, "/api/admin/roles")).d;
for (const r of [...roller.builtIn, ...roller.custom]) { const ad = `y${r.key.replace(/[^a-z]/gi, "").slice(0, 8).toLowerCase()}`; await yeniKul(ad, r.key); const u = (await api(p, "/api/admin/users")).d.find(x => x.username === ad); console.log("K8 yeni", r.key, "rolün", r.permissions.length, "kişinin", u.permissions.length, "eksik", r.permissions.filter(k => !u.permissions.includes(k)), JSON.stringify(u.grants)); }
// tek kutu
{ const ad = "eavukat", satir = `#adm-users tr:has(code:text-is("${ad}"))`; const a = (await perms())[ad]; await p.click(`${satir} [data-perms]`); await p.waitForSelector(".adm-perm-panel"); await p.click('.adm-perm-panel [data-perm="records.delete"]'); await p.click(".adm-perm-panel [data-perm-save]"); await p.waitForFunction(() => !document.querySelector(".adm-perm-panel")); await p.waitForTimeout(250); const c = (await perms())[ad]; console.log("K8 tek kutu", "+", c.filter(x => !a.includes(x)), "-", a.filter(x => !c.includes(x))); }
// ---- K7: yavaş / düşen yanıt ----
for (const [form, uc, giris, yaz] of [["#adm-office", "/api/admin/system", "#adm-office-name", "/api/admin/office"], ["#adm-negative", "/api/admin/negative-policy", "#adm-negative-cash", "/api/admin/negative-policy"], ["#adm-network", "/api/admin/network", "#adm-network-address", "/api/admin/network"]]) {
  for (const kip of ["yavaş", "düşen"]) {
    const q = await sayfa(b); let puts = 0; await q.context().addCookies(await p.context().cookies());
    await q.route(u => u.pathname === uc, async rt => { if (rt.request().method() !== "GET") { return rt.continue(); } if (kip === "düşen") return rt.abort(); await new Promise(r => setTimeout(r, 2500)); await rt.continue(); });
    q.on("request", r => { if (r.method() === "PUT") puts += 1; });
    await q.goto(`${s.base}/admin.html`); await q.waitForSelector("#adm-users tr[data-id]"); await q.click('.adm-tabs [data-tab="system"]').catch(async () => q.evaluate(() => document.querySelector('.adm-tabs [data-tab="system"]').click()));
    await q.click('.adm-tabs [data-tab="users"]'); await q.click('.adm-tabs [data-tab="system"]'); await q.waitForTimeout(200);
    const d1 = await q.evaluate(f => [document.querySelector(`${f}-save`).disabled, document.querySelector(`${f} [data-okunan]`).textContent, document.querySelector(`${f} [data-okunan]`).hidden], form);
    await q.focus(giris).catch(() => {}); await q.keyboard.press("Enter"); await q.waitForTimeout(150); await q.click(`${form}-save`, { force: true, timeout: 1000 }).catch(() => {});
    const p1 = puts; await q.evaluate(f => document.querySelector(f).requestSubmit?.(), form).catch(() => {}); await q.waitForTimeout(200); const p2 = puts;
    if (kip === "düşen") await cek(q, `k7-dusen-${form.slice(5)}`);
    await q.waitForTimeout(3500);
    const d2 = await q.evaluate(f => [document.querySelector(`${f}-save`).disabled, document.querySelector(`${f} [data-okunan]`).textContent, document.querySelector(`${f} [data-okunan]`).hidden], form);
    console.log("K7", form, kip, "okunmadan", d1, "PUT (Enter+tık)", p1, "programlı submit", p2 - p1, "→ sonra", d2); await q.context().close();
  }
}
console.log("BITTI"); await b.close(); await s.app.close(); process.exit(0);
