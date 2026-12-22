// MI-1 / MI-3 denemelerinin ortak yardımcıları. Uydurma veri; KOK = program kökü.
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK || "/root/destek-ortam/ana-yk/son3";
export const al = yol => import(pathToFileURL(path.join(KOK, yol)).href);
export const { startTestServer, loginAdmin, createUser, ADMIN_PASSWORD } = await al("test/helpers.mjs");
export const { columnOrder } = await al("server/lib/sources.mjs");
export const XLSX = null;
export const chromium = () => createRequire("/home/user/ofis---y-netimi/package.json")("playwright").chromium;
export const gorunum = async c => (await c.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: { sheetUrl: "dataset://ofis" } }))}`)).data.result.data.json;
export const yukle = async (admin, sayfalar, mode = "replace", ek = {}) => {
  const st = await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: Object.entries(sayfalar).map(([name, matrix]) => ({ name, matrix })), ...ek });
  if (st.status !== 200) throw new Error(`stage ${st.status} ${JSON.stringify(st.data).slice(0, 300)}`);
  const r = await admin.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode, confirm: true });
  if (r.status !== 200) throw new Error(`commit ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  return r.data.data;
};
export const tablo = async (c, sekme) => columnOrder((await gorunum(c)).rows.filter(r => !sekme || r.__sheet === sekme)); // paketteki dT ile aynı kural
export const form = async (c, sekme) => (await c.get(`/api/workspace/sources/columns?tab=${encodeURIComponent(sekme)}`)).data.data.columns;
export const yaz = (ad, dizi, asil) => console.log(`   ${ad}: ${dizi.join(" | ")}${asil ? (JSON.stringify(dizi) === JSON.stringify(asil) ? "  [AYNI]" : "  [FARKLI]") : ""}`);
export async function giris(page, base, kullanici = "admin", parola = ADMIN_PASSWORD) {
  await page.goto(base);
  await page.fill("#hof-auth input[name=username]", kullanici);
  await page.fill("#hof-auth input[name=password]", parola);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
}
