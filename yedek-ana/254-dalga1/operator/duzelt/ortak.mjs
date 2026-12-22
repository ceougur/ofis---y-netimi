import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire("/home/user/ofis---y-netimi/node_modules/x.js");
export const { chromium } = require("playwright");
export const B = "/root/destek-ortam/dk-operator"; export const SIR = "k".repeat(40);
const CONN = "host=/var/tmp/dkop port=5477 user=postgres";
export function psql(db, sql, vars = {}) {
  return new Promise((ok, no) => {
    const p = spawn("psql", [`${CONN} dbname=${db}`, "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", ...Object.entries(vars).flatMap(([k, v]) => ["-v", `${k}=${v}`])]);
    let o = "", e = ""; p.stdout.setEncoding("utf8").on("data", d => (o += d)); p.stderr.on("data", d => (e += d));
    p.on("close", c => (c ? no(new Error(e)) : ok(o.trim()))); p.stdin.end(sql);
  });
}
export async function dbKur(ad, sema) {
  await psql("postgres", `drop database if exists ${ad};`); await psql("postgres", `create database ${ad}${sema ? ` template ${sema}` : ""};`);
  if (sema) return;
  await psql(ad, `do $$ begin begin create role anon nologin; exception when duplicate_object then null; end; begin create role service_role nologin; exception when duplicate_object then null; end; end $$;
   create schema extensions; create extension pgcrypto schema extensions;`);
  await psql(ad, fs.readFileSync(`${B}/site/supabase/lisans.sql`, "utf8"));
  await psql(ad, `insert into lisans.settings(key,value) values('api_secret_sha256',encode(sha256(convert_to(repeat('k',40),'UTF8')),'hex')),('operator_password',extensions.crypt('op-parola-1',extensions.gen_salt('bf',4)));`);
}
const csp = JSON.parse(fs.readFileSync(`${B}/site/web/vercel.json`, "utf8")).headers.find(h => h.source === "/admin").headers;
const TUR = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".html": "text/html" };
// ayar: { gecikme:{action:ms}, hata:{action:status|"kes"}, taklit:{action:fn(args)} , cagri:[] }
export function sun(kok, db, ayar = {}) {
  ayar.cagri = []; ayar.gecikme ||= {}; ayar.hata ||= {}; ayar.taklit ||= {}; let belirtec = null;
  const s = http.createServer(async (q, r) => {
    const yol = q.url.split("?")[0];
    if (yol === "/api/operator") {
      let g = ""; for await (const c of q) g += c; const { action, args = {}, password } = JSON.parse(g);
      const t0 = Date.now(); let y;
      try {
        if (ayar.taklit[action]) y = await ayar.taklit[action](args);
        else if (db) y = JSON.parse(await psql(db, `select public.lisans_operator(:'s', nullif(:'o',''), :'a', :'g'::jsonb, '127.0.0.1');`, { s: SIR, o: belirtec || "", a: action, g: JSON.stringify(action === "login" ? { password } : args) }));
        else y = { ok: true };
        if (action === "login" && y.ok) { belirtec = y.token; y = { ok: true }; }
        if (action === "infra" && !ayar.taklit.infra) y.cloudflare = { status: "not_configured" };
      } catch (e) { y = { ok: false, code: "X", error: String(e.message), status: 503 }; }
      const bek = ayar.gecikme[action]; const ms = typeof bek === "function" ? bek(args) : bek; if (ms) await new Promise(k => setTimeout(k, ms));
      const h = ayar.hata[action]; if (h === "kes") return q.socket.destroy();
      if (h) y = { ok: false, code: h === 401 ? "SESSION" : "SERVICE_UNAVAILABLE", error: h === 401 ? "Oturumunuz kapandı. Lütfen yeniden giriş yapın." : "Sunucu şu anda yanıt veremiyor. Biraz sonra tekrar deneyin.", status: h };
      const b = JSON.stringify(y); ayar.cagri.push({ action, args, ms: Date.now() - t0, bayt: b.length });
      r.writeHead(y.ok ? 200 : y.status || 400, { "content-type": "application/json", "cache-control": "no-store" }); return r.end(b);
    }
    const d = yol === "/admin" ? "/admin.html" : yol; const f = path.join(kok, "web", d);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TUR[path.extname(f)] || "application/octet-stream", ...(yol === "/admin" ? Object.fromEntries(csp.map(h => [h.key, h.value])) : {}) }); r.end(fs.readFileSync(f));
  });
  return new Promise(k => s.listen(0, "127.0.0.1", () => k({ adres: `http://127.0.0.1:${s.address().port}`, ayar, kapat: () => { s.closeAllConnections(); s.close(); } })));
}
export async function giris(sayfa, adres, ek = "") {
  const hata = []; sayfa.on("pageerror", e => hata.push("SAYFA " + e.message)); sayfa.on("console", m => m.type() === "error" && !/401|favicon/.test(m.text()) && hata.push("KONSOL " + m.text().slice(0, 160)));
  await sayfa.goto(`${adres}/admin${ek}`); await sayfa.fill("#loginPassword", "op-parola-1"); await sayfa.click("#loginButton"); await sayfa.waitForSelector("#app:not([hidden])");
  return hata;
}
export const iki = (process.env.KOPYA || "eski,yeni,duzeltilmis").split(",").map(ad => [ad, { eski: `${B}/eski`, yeni: `${B}/site`, duzeltilmis: "/root/destek-ortam/ana-yk/site-om" }[ad]]);
export const metin = (s, q) => s.$$eval(q, x => x.map(e => e.innerText.replace(/\s+/g, " ").trim()));
export const TARAYICI = () => chromium.launch();
