// Sahte sunucu + yerel geçici PostgreSQL. Hiçbir şey silmez: her senaryo yeni adlı boş veritabanı açar (kalıptan kopya).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
export const B = "/root/destek-ortam/dk-operator2";
const CONN = name => `host=/var/tmp/dk-operator2-pg port=54377 user=postgres dbname=${name}`;
const FLAGS = ["-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1"];
const run = (name, q) => execFileSync("psql", [CONN(name), ...FLAGS, "-c", q], { encoding: "utf8", maxBuffer: 1 << 28 }).trim();
export const sql = (db, q) => run(db.name, q);
const sqlAsync = (db, q) => new Promise((ok, no) => execFile("psql", [CONN(db.name), ...FLAGS, "-c", q], { encoding: "utf8", maxBuffer: 1 << 28 }, (e, out, err) => (e ? no(new Error((err.split("\n")[0] || e.message).replace(/^ERROR:\s+/, ""))) : ok(out.trim()))));
export function newDb(db) {
  db.kalip = `dk_${db.version}_${Date.now()}`;
  db.no = 0;
  run("postgres", `create database ${db.kalip}`);
  run(db.kalip, `do $$ begin begin create role anon nologin; exception when duplicate_object or unique_violation then null; end; begin create role service_role nologin; exception when duplicate_object or unique_violation then null; end; end $$; create schema if not exists extensions; create extension if not exists pgcrypto schema extensions;`);
  execFileSync("psql", [CONN(db.kalip), "-X", "-q", "-v", "ON_ERROR_STOP=1", "-f", `${B}/site/supabase/lisans.sql`], { stdio: ["ignore", "ignore", "pipe"] });
  clear(db);
}
export function clear(db) {
  db.no += 1;
  db.name = `${db.kalip}_${db.no}`;
  run("postgres", `create database ${db.name} template ${db.kalip}`);
}
const OPS = { overview: "op_overview()", installations: "op_installations()", licenses: "op_licenses()", events: "op_events(A)", infra: "op_infra(A)", edoc_usage: "op_edoc_usage(A)" };
for (const n of ["create_license", "update_license", "set_license_status", "update_installation", "set_trial", "forget_installation", "release_license", "delete_license", "license_code"]) OPS[n] = `op_${n}(A,'127.0.0.1')`;
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", webp: "image/webp" };
const wait = ms => new Promise(r => setTimeout(r, ms));
export async function serve(version, db) {
  const heads = JSON.parse(fs.readFileSync(`${B}/${version}/web/vercel.json`, "utf8")).headers;
  const hdr = src => Object.fromEntries(heads.find(h => h.source === src).headers.map(h => [h.key, h.value]));
  const S = { rules: [], log: [], pending: 0 };
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, "http://x");
    if (u.pathname === "/api/operator") {
      let raw = "";
      for await (const c of req) raw += c;
      const { action, args = {} } = JSON.parse(raw);
      S.log.push({ action, args, t: Date.now() });
      S.pending++;
      const send = (st, o) => {
        S.pending--;
        res.writeHead(st, { "content-type": "application/json", ...hdr("/api/(.*)") });
        res.end(JSON.stringify(o));
      };
      const rule = S.rules.find(r => r.action === action && r.times > 0);
      if (rule) rule.times--;
      try {
        if (rule?.fail) {
          await wait(rule.delay || 0);
          return send(rule.fail.status || 503, { ok: false, code: rule.fail.code || "SERVICE_UNAVAILABLE", error: rule.fail.error || "Sunucu şu anda yanıt veremiyor. Biraz sonra tekrar deneyin." });
        }
        if (action === "me") return send(200, { ok: true, session: { createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 4e7).toISOString() } });
        if (action === "logout") return send(200, { ok: true });
        const out = JSON.parse(await sqlAsync(db, `select lisans.${OPS[action].replace("A", () => `$j$${JSON.stringify(args)}$j$::jsonb`)}`));
        if (action === "infra") out.cloudflare = { status: "not_configured", missing: ["CF_ACCOUNT_ID"] };
        await wait(rule?.delay || 0); // veri istek anında okundu, yanıt gecikir
        send(200, out);
      } catch (e) {
        send(400, { ok: false, code: "INVALID", error: e.message });
      }
      return;
    }
    const p = path.join(B, version, "web", u.pathname === "/admin" ? "/admin.html" : u.pathname);
    if (!fs.existsSync(p)) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "content-type": TYPES[p.split(".").pop()] || "application/octet-stream", ...(u.pathname === "/admin" ? hdr("/admin") : {}) });
    res.end(fs.readFileSync(p));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  S.url = `http://127.0.0.1:${server.address().port}/admin`;
  S.close = () => {
    server.closeAllConnections();
    server.close();
  };
  S.rule = (action, o = {}) => S.rules.push({ action, times: 1, ...o });
  S.mark = () => {
    S.log.length = 0;
  };
  S.count = () => {
    const c = {};
    for (const { action } of S.log) c[action] = (c[action] || 0) + 1;
    return JSON.stringify(c);
  };
  return S;
}
export const M = n => String(n).padStart(32, "a");
export const inst = (db, n, o = {}) => sql(db, `insert into lisans.installations (machine,version,office_name,contact,phone,email,note,last_seen,trial_id,trial_started_at,trial_expires_at,trial_status) values ('${M(n)}','2.5.3','${o.ad ?? ""}','${o.kisi ?? ""}','${o.tel ?? ""}','${o.eposta ?? ""}','${o.not ?? ""}',now()-interval '${n} hours','DEN-${n}',now()-interval '20 days',now()+interval '${o.gun ?? 20} days','${o.durum ?? "active"}')`);
export const ev = (db, type, count, o = {}) => sql(db, `insert into lisans.events (at,type,actor,machine) select now()-interval '${o.basla ?? 0} days'-g*interval '${o.adim ?? "1 minute"}','${type}','${o.actor ?? "servis"}',${o.m ? `'${M(o.m)}'` : "null"} from generate_series(1,${count}) g`);
