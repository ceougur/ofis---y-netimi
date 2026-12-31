process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const agac = process.argv[2] || "/home/user/ofis---y-netimi";
const { startMockEdm, BUYER_VKN, OUR_VKN } = await import(`${agac}/test/einvoice-mock.mjs`);
const { startTestServer, ADMIN_PASSWORD } = await import(`${agac}/test/helpers.mjs`);
const { resetEdmCaches } = await import(`${agac}/server/lib/einvoice/edm.mjs`);
export { BUYER_VKN };
import { writeFileSync } from "node:fs"; import { execFileSync } from "node:child_process";
export const D = "/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-ad-stok";
export const W = "/api/workspace";
export async function kur({ edoc = true, submit = "", opts = {} } = {}) {
  resetEdmCaches?.();
  const edm = await startMockEdm();
  const fetchImpl = (i, n) => { const u = String(typeof i === "string" || i instanceof URL ? i : i.url); if (!u.startsWith("http://127.0.0.1")) throw new Error("ağ yok " + u); const k = globalThis.__edm; if (globalThis.__yavas) return new Promise(r => setTimeout(r, globalThis.__yavas)).then(() => fetch(i, n)); if (k) { globalThis.__edm = null; k.geldi(); return k.kapi.then(() => fetch(i, n)); } return fetch(i, n); };
  const server = await startTestServer({ edocEnabled: edoc, fetchImpl, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, ...opts });
  const c = server.client(); await c.login("admin", ADMIN_PASSWORD);
  const sar = c => Object.fromEntries(["get", "post", "put", "del"].filter(m => c[m]).map(m => [m, async (u, b) => { const r = await c[m](u, b); const d = r.data; return { ...r, data: d && typeof d === "object" && "ok" in d ? (d.ok ? d.data : d) : d }; }]));
  const api = sar(c);
  const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`); return r.data; };
  const SELLER = { name: "Deneme Ofis Ltd.", taxNo: OUR_VKN, taxOffice: "Çankaya", address: "Atatürk Blv. 1", district: "Çankaya", city: "Ankara", email: "bilgi@deneme.com.tr" };
  await ok("ayar", api.put(`${W}/invoices/settings`, { seller: SELLER, ...(edoc ? { efatura: true, earsiv: true } : {}), ...(edoc ? { integrator: { env: "test", baseUrl: edm.url, username: "edmkullanici", password: "Gizli-Parola-1", senderAlias: "urn:mail:defaultgb@deneme.com.tr", ...(submit ? { submitMode: submit } : {}) } } : {}) }));
  const pdf = async (id, ad) => { const r = await fetch(`${server.url || server.base || ""}${W}/invoices/${id}/pdf`, { headers: { cookie: c.cookie || "" } }).catch(e => ({ status: 0, e })); return r; };
  return { edm, server, c, sar, api, ok, pdf, son: async () => { await server.close(); await edm.close(); } };
}
export const xmlAd = xml => (/<cac:AccountingCustomerParty>([\s\S]*?)<\/cac:AccountingCustomerParty>/.exec(xml)?.[1] || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
export const pdfMetin = (buf, ad) => { const f = `${D}/tmp/${ad}.pdf`; writeFileSync(f, buf); return execFileSync("pdftotext", ["-layout", f, "-"]).toString(); };
