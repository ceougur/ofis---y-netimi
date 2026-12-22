// web/ klasörünü vercel.json'daki güvenlik başlıklarıyla sunan küçük sunucu + /api/operator taklidi.
// Yanıt biçimi ve sınırlar supabase/lisans.sql'den okundu: op_overview 745-784, op_installations 786-791, op_events 799-812 (limit varsayılan 300, en çok 1000), op_update_installation 982-1002.
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { yol } from "./ortak-kabul.mjs";
const GUN = 86_400_000;
const TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp" };
export async function ac() {
  const s = { simdi: Date.now(), kurulumlar: [], lisanslar: [], olaylar: [], istekler: [] };
  const csp = JSON.parse(readFileSync(yol("web/vercel.json"), "utf8")).headers.find(h => h.source === "/admin").headers;
  const kur = m => s.kurulumlar.find(i => i.machine === m);
  const lis = id => s.lisanslar.find(l => l.id === id);
  const olayJson = ({ ip, ...o }, ipli) => ({ ...o, ...(ipli ? { ip: ip || "" } : {}), officeName: kur(o.machine)?.officeName || lis(o.licenseId)?.customer || null });
  const sirali = () => [...s.olaylar].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const bitis = i => Date.parse(["trial", "trial_expired"].includes(i.state) ? i.trial.expiresAt : i.license?.expiresAt || "");
  const uc = {
    me: () => ({ session: { expiresAt: new Date(s.simdi + GUN / 2).toISOString() } }),
    logout: () => ({}),
    infra: () => ({ level: "ok", measuredSince: null, lastRequestAt: new Date(s.simdi).toISOString(), period: { start: new Date(s.simdi).toISOString(), end: new Date(s.simdi).toISOString(), daysLeft: 1 }, limits: {}, vercel: { level: "ok", requests: 1, requestsLimit: 10, requestsPct: 10, todayRequests: 1, transferBytes: 1, transferLimitBytes: 10, transferPct: 10 }, supabase: { level: "ok", dbBytes: 1, dbLimitBytes: 10, dbPct: 10, egressBytes: 1, egressLimitBytes: 10, egressPct: 10, rows: { installations: 1, licenses: 1, events: 1 } }, cloudflare: null }),
    installations: () => ({ items: s.kurulumlar }),
    licenses: () => ({ items: s.lisanslar }),
    events: a => ({ items: sirali().filter(o => (a.machine == null || o.machine === a.machine) && (a.licenseId == null || o.licenseId === a.licenseId)).slice(0, Math.min(Math.max(a.limit ?? 300, 1), 1000)).map(o => olayJson(o, true)) }),
    overview: () => {
      const say = f => s.kurulumlar.filter(f).length;
      const TUR2 = { trial: "trial_ending", trial_expired: "trial_expired", licensed: "license_ending", license_expired: "license_expired" };
      return {
        counts: { installations: s.kurulumlar.length, seenLast7Days: say(i => Date.parse(i.lastSeen) > s.simdi - 7 * GUN), trial: say(i => i.state === "trial"), trialEndingSoon: say(i => i.state === "trial" && bitis(i) <= s.simdi + 7 * GUN), trialExpired: say(i => i.state === "trial_expired"), licensed: say(i => i.state === "licensed"), licenseExpired: say(i => i.state === "license_expired"), blocked: say(i => i.state === "blocked") },
        unusedLicenses: s.lisanslar.filter(l => l.state === "unused").length,
        attention: s.kurulumlar.filter(i => (i.state === "trial" && bitis(i) <= s.simdi + 7 * GUN) || (i.state === "trial_expired" && bitis(i) > s.simdi - 30 * GUN) || (i.state === "licensed" && bitis(i) <= s.simdi + 30 * GUN) || (i.state === "license_expired" && bitis(i) > s.simdi - 30 * GUN)).sort((a, b) => bitis(a) - bitis(b)).slice(0, 100).map(i => ({ kind: TUR2[i.state], machine: i.machine, officeName: i.officeName, contact: i.contact, phone: i.phone, email: i.email, date: new Date(bitis(i)).toISOString() })),
        recent: sirali().filter(o => !["operator.login", "operator.logout", "check.unknown", "trial.repeated", "license.reactivated"].includes(o.type)).slice(0, 12).map(o => olayJson(o, false)),
      };
    },
    update_installation: a => { const i = kur(a.machine); for (const k of ["officeName", "contact", "phone", "email", "note"]) if (k in a) i[k] = String(a[k]).trim(); return { installation: i }; },
  };
  const sunucu = http.createServer(async (q, r) => {
    const p = new URL(q.url, "http://x").pathname;
    const json = (v, k = 200) => { r.writeHead(k, { "content-type": "application/json", "cache-control": "no-store" }); r.end(JSON.stringify(v)); };
    if (p === "/api/operator") {
      let g = ""; for await (const c of q) g += c;
      const { action, args = {} } = JSON.parse(g);
      s.istekler.push([action, args]);
      return uc[action] ? json({ ok: true, ...uc[action](args) }) : json({ ok: false, error: `Taklit uçta yok: ${action}` }, 400);
    }
    if (p.startsWith("/api/")) return json({ ok: true, signer: true, keyId: "deneme", db: true });
    const d = path.normalize(yol("web", p === "/admin" ? "admin.html" : p));
    if (!d.startsWith(yol("web")) || !existsSync(d) || !path.extname(d)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TUR[path.extname(d)] || "application/octet-stream", "x-content-type-options": "nosniff", ...(p === "/admin" ? Object.fromEntries(csp.map(h => [h.key, h.value])) : {}) });
    r.end(readFileSync(d));
  });
  await new Promise(c => sunucu.listen(0, "127.0.0.1", c));
  return { s, adres: `http://127.0.0.1:${sunucu.address().port}`, kapat: () => { sunucu.closeAllConnections(); sunucu.close(); } };
}
