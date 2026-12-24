// kullanım: node hiz.mjs <ağaç> — 100.000 içe alınan satır (5 sekme) + 500 elle eklenen kayıt; view() ve ekran yanıtı süresi
import path from "node:path"; import { mkdtempSync, rmSync, readFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const tree = process.argv[2];
const { createApp } = await import(pathToFileURL(path.join(tree, "server/app.mjs")));
const root = mkdtempSync("/root/destek-ortam/tablo/tmp/hiz-");
const app = createApp({ dataDir: path.join(root, "d"), backupDir: path.join(root, "b"), logLevel: "error", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: "Prova-Admin-2026!", HUKUK_LICENSE_URL: "http://127.0.0.1:9", HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
const { port } = await app.listen(0, "127.0.0.1"); const B = `http://127.0.0.1:${port}`; let cookie = "";
const call = async (m, u, b) => { const t = performance.now(); const r = await fetch(B + u, { method: m, headers: { "content-type": "application/json", cookie }, body: b && JSON.stringify(b) }); if (r.headers.get("set-cookie")) cookie = r.headers.get("set-cookie").split(";")[0]; const text = await r.text(); if (!r.ok) throw new Error(u + r.status + text.slice(0, 200)); return { ms: performance.now() - t, data: JSON.parse(text) }; };
await call("POST", "/api/auth/login", { username: "admin", password: "Prova-Admin-2026!" });
const H = ["DOSYA NO", "TARİH", "MÜŞTERİ", "TELEFON", "VADE", "TUTAR", "ADRES", "NOT", "TİP", "KAT"];
const sheets = Array.from({ length: 5 }, (_, s) => ({ name: `S${s}`, matrix: [H, ...Array.from({ length: 20000 }, (_, i) => [`${s}-${i}`, "01.03.2026", `Kişi ${s} ${i}`, `0532${String(1000000 + i)}`, "01.06.2026", "1.000,00", `Sok ${i}`, "", "Daire", String(i % 9)])] }));
const st = await call("POST", "/api/workspace/dataset/stage", { kind: "excel", fileName: "a.xlsx", sheets });
const commit = await call("POST", "/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "replace", confirm: true });
for (let i = 0; i < 500; i += 1) await call("POST", "/api/workspace/records", { sheet: `S${i % 5}`, values: { ADRES: `Yeni ${i}`, KAT: "1" } });
const rec = []; for (let i = 0; i < 3; i += 1) rec.push((await call("POST", "/api/workspace/records", { sheet: "S1", values: { ADRES: `Son ${i}` } })).ms);
const u = "/api/trpc/sheets.getRows?input=" + encodeURIComponent('{"json":{}}');
const out = []; for (let i = 0; i < 6; i += 1) { await call("POST", "/api/workspace/overrides", { caseKey: `0-${i}`, field: "NOT", value: "x" + i }); out.push(Math.round((await call("GET", u)).ms)); }
const st2 = await call("POST", "/api/workspace/dataset/stage", { kind: "excel", fileName: "a.xlsx", sheets });
const commit2 = await call("POST", "/api/workspace/dataset/commit", { stageId: st2.data.data.stageId, mode: "replace", confirm: true });
console.log(tree.includes("eski") ? "ÖNCE" : "SONRA", "ilk yükleme", Math.round(commit.ms), "· yeni kayıt", rec.map(Math.round).join("/"), "· getRows", out.join("/"), "· yeniden yükleme", Math.round(commit2.ms), "ms · yük", readFileSync("/proc/loadavg", "utf8").slice(0, 14));
await app.close(); rmSync(root, { recursive: true, force: true }); process.exit(0);
