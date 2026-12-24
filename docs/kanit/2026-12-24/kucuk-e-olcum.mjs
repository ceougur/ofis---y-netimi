// 10.000 görev: GET /tasks?status=open&mine=1 ve status=completed; önce (eski kopya) / sonra. DEPO=<kök>
import path from "node:path"; import { pathToFileURL } from "node:url"; import fs from "node:fs";
const D = process.env.DEPO; const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(D, "test/helpers.mjs")).href);
const s = await startTestServer({}); const admin = await loginAdmin(s);
const me = (await admin.get("/api/auth/me")).data.data.id;
await admin.post("/api/admin/users", { username: "derya", name: "Derya Dal", role: "personel", password: "Kucuk-Paket-2026!", mustChangePassword: false, grants: { add: ["tasks.create"], remove: [] } });
const derya = s.client(); await derya.login("derya", "Kucuk-Paket-2026!"); const did = (await derya.get("/api/auth/me")).data.data.id;
s.app.store.tx(() => { for (let i = 0; i < 10000; i += 1) s.app.store.run("INSERT INTO tasks (id, title, case_key, assignee, assignee_id, due_date, priority, status, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)", `task-o${i}`, `Görev ${i}`, `2026/${i}`, "x", i % 20 ? me : did, "2026-12-24", ["normal", "high", "urgent"][i % 3], i % 2 ? "open" : "completed", me, new Date(1.79e12 + i * 1000).toISOString()); });
console.log(path.basename(D), "yük", fs.readFileSync("/proc/loadavg", "utf8").trim());
for (const [ad, c, q] of [["rozet mine=1 (Derya)", derya, "status=open&mine=1"], ["rozet mine=1 (yönetici)", admin, "status=open&mine=1"], ["completed (Derya)", derya, "status=completed"], ["completed (yönetici)", admin, "status=completed"], ["tüm açık (yönetici)", admin, "status=open"]]) {
  const t = []; let n = 0;
  for (let i = 0; i < 15; i += 1) { const a = performance.now(); n = (await c.get(`/api/workspace/tasks?${q}`)).data.data.length; t.push(performance.now() - a); }
  t.sort((x, y) => x - y); console.log(`${ad}: ortanca ${t[7].toFixed(1)} ms, en çok ${t[14].toFixed(1)} ms, ${n} satır`);
}
await s.close();
