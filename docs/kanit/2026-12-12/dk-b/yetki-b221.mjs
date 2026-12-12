// DK-B (b): B 221 — Devir Raporu uçları kişiye göre değiştirilmiş yetkiyle (Muhasebe'den Finans Raporları kaldırıldı; Personel'e verildi).
// Kullanım: node yetki-b221.mjs <kod kökü> <devirli veri klasörü>
import path from "node:path";
import { pathToFileURL } from "node:url";

const [root, work] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { startTestServer, loginAdmin, createUser } = await imp("test/helpers.mjs");
const { apiOf } = await imp("test/banka-210-ortak.mjs");
const { NOW } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const server = await startTestServer({ now: NOW, dataDir: path.join(work, "data"), backupDir: path.join(work, "backups") });
const adminClient = await loginAdmin(server);
const admin = apiOf(adminClient);
const users = await admin.get("/api/admin/users");
const list = users.data?.users || users.data || [];
const stamp = Date.now().toString(36);
let seq = 0;
const make = async (role, grants) => {
  const username = `dkb-${role}-${stamp}-${(seq += 1)}`;
  const client = await createUser(server, adminClient, { username, role });
  const all = (await admin.get("/api/admin/users")).data;
  const row = (all.users || all).find(u => u.username === username);
  if (grants) {
    const r = await admin.client.patch(`/api/admin/users/${row.id}`, { grants });
    console.log(`yetki değişikliği ${role} ${JSON.stringify(grants)} → ${r.status}`);
  }
  // Yetki değişikliğinden sonra yeniden giriş (oturumdaki yetki tazelensin).
  const fresh = server.client();
  await fresh.login(username, "Personel-2026!");
  return apiOf(fresh);
};
const cases = {
  "muhasebe (varsayılan)": await make("muhasebe"),
  "muhasebe (Finans Raporları kaldırıldı)": await make("muhasebe", { add: [], remove: ["overview.view"] }),
  "personel (varsayılan)": await make("personel"),
  "personel (Finans Raporları verildi)": await make("personel", { add: ["overview.view"], remove: [] }),
};
const q = "company=sirket-001&year=2026";
for (const [name, api] of Object.entries(cases)) {
  const out = [];
  for (const url of ["/api/admin/devir/rapor", "/api/admin/devir/rapor.pdf", "/api/admin/devir/rapor.xlsx", "/api/admin/devir/archives", "/api/admin/devir/geri-al/on-bilgi"]) {
    const res = await api.raw("GET", `${url}?${q}`);
    out.push(`${url.replace("/api/admin/devir/", "")}=${res.status}`);
  }
  const fin = await api.raw("GET", "/api/workspace/overview/nakit-akisi?preset=next30&overdue=1");
  console.log(`${name}: ${out.join(" ")} | Nakit Akış=${fin.status}`);
}
await server.app.close();
void list;
