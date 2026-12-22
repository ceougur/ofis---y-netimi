// Kabul betiklerinin ortak yardımcıları. Uydurma veri (telefonlar 0500). KOK = program kökü (kos.sh verir).
import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK; if (!KOK) throw new Error("KOK verilmedi");
export const al = yol => import(pathToFileURL(path.join(KOK, yol)).href);
export const { startTestServer, loginAdmin, createUser, ADMIN_PASSWORD } = await al("test/helpers.mjs");
const { columnOrder } = await al("server/lib/sources.mjs"); const { readZip } = await al("server/lib/zip.mjs");
export const chromium = () => createRequire(path.join(KOK, "package.json"))("playwright").chromium;
export const j = x => JSON.stringify(x);
const SONUC = []; const NOLAR = new Set();
export function hucre(no, ad, beklenen, gorulen) { // tek satır; beklenen ile görülen JSON eşitliği
  if (NOLAR.has(no)) throw new Error(`hücre no iki kez: ${no}`); NOLAR.add(no);
  const tuttu = j(beklenen) === j(gorulen); SONUC.push([no, tuttu ? "TUTTU" : "TUTMADI"]);
  console.log(`${no} | ${ad} | beklenen ${j(beklenen)} | görülen ${j(gorulen)} | ${tuttu ? "TUTTU" : "TUTMADI"}`);
}
// Bölüm: kendi sunucusu; hata, bölümün henüz yazılmamış hücrelerini HATA yapar, öbür bölümleri durdurmaz.
export async function bolum(nolar, is, secenek) {
  let sv; try { sv = await startTestServer(secenek); await is(await loginAdmin(sv), sv); for (const n of nolar) if (!NOLAR.has(n)) throw new Error("hücre yazılmadı"); }
  catch (e) { if (process.env.IZ) console.log(String(e.stack).split("\n").filter(l => /tablo\/|- /.test(l)).slice(0, 12).join("\n")); for (const n of nolar) if (!NOLAR.has(n)) { NOLAR.add(n); SONUC.push([n, "HATA"]); console.log(`${n} | HATA: ${String(e.message).split("\n")[0].slice(0, 260)}`); } }
  finally { await sv?.close(); }
}
export function bitir(BUGUN_TUTMAZ) {
  const say = d => SONUC.filter(x => x[1] === d).length;
  const olmaz = SONUC.filter(x => x[1] !== "TUTTU").map(x => x[0]);
  let kod = olmaz.length ? 1 : 0;
  if (process.argv.includes("--bugun")) {
    const fazla = olmaz.filter(n => !BUGUN_TUTMAZ.includes(n)), eksik = BUGUN_TUTMAZ.filter(n => !olmaz.includes(n)), hata = SONUC.filter(x => x[1] === "HATA").map(x => x[0]);
    kod = fazla.length || eksik.length || hata.length ? 1 : 0;
    console.log(kod ? `BUGÜN FARKI: listede yok ama tutmadı ${j(fazla)} · listede var ama tuttu ${j(eksik)} · hata ${j(hata)}` : "BUGÜN: beklenen listeyle birebir aynı");
  }
  console.log(`hücre ${SONUC.length} · tuttu ${say("TUTTU")} · tutmadı ${say("TUTMADI")} · hata ${say("HATA")}`);
  process.exitCode = kod;
}
export const iste = async (r, ad) => { const x = await r; if (x.status !== 200) throw new Error(`${ad}: ${x.status} ${j(x.data).slice(0, 200)}`); return x.data.data; };
export const gorunum = async c => (await c.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(j({ json: { sheetUrl: "dataset://ofis" } }))}`)).data.result.data.json;
const sekmede = (v, s) => v.rows.filter(r => (s ? r.__sheet === s : true));
// Ekranın sütun sırası: yanıttaki liste (yeni program), yoksa satırların anahtar sırası (bugünkü paketin kuralı).
export const ekranSira = async (c, s) => { const v = await gorunum(c); return v.columns?.[s]?.order || columnOrder(sekmede(v, s)); };
export const formu = async (c, s) => iste(c.get(`/api/workspace/sources/columns?tab=${encodeURIComponent(s)}`), "form");
export const formSira = async (c, s) => (await formu(c, s)).columns;
export const excel = async (c, s) => { const r = await c.raw("GET", `/api/workspace/export.xlsx?${s ? `tab=${encodeURIComponent(s)}` : ""}`); if (r.status !== 200) throw new Error(`excel ${r.status}`);
  const xml = readZip(r.buffer).find(e => /worksheets\/sheet1\.xml$/.test(e.name)).data.toString("utf8");
  const coz = t => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  return [...xml.matchAll(/<row [^>]*>(.*?)<\/row>/gs)].map(m => { const o = []; for (const h of m[1].matchAll(/<c r="([A-Z]+)\d+"[^>]*?(?:\/>|>(.*?)<\/c>)/gs)) { let n = 0; for (const k of h[1]) n = n * 26 + k.charCodeAt(0) - 64; o[n - 1] = coz((h[2] || "").replace(/<[^>]+>/g, "")); } return Array.from(o, x => x ?? ""); }); };
export const excelSira = async (c, s) => (await excel(c, s))[0];
export const raporSira = async (c, s) => { const r = await c.get(`/api/workspace/report-center/tablo-verisi?tab=${encodeURIComponent(s)}`); if (r.status !== 200) throw new Error(`Tablo Verisi ${r.status}`); const x = r.data.data.report || r.data.data; return x.headers; };
export const hazirla = (c, sayfalar, ek = {}) => iste(c.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: Object.entries(sayfalar).map(([name, matrix]) => ({ name, matrix })), ...ek }), "önizleme");
export const yukle = async (c, sayfalar, mode = "replace", ek = {}) => { const s = await hazirla(c, sayfalar); await iste(c.post("/api/workspace/dataset/commit", { stageId: s.stageId, mode, confirm: true, ...ek }), "yükleme"); return s; };
export const kayit = (c, s, values) => iste(c.post("/api/workspace/records", { sheet: s, values }), "yeni kayıt");
export const duz = async (c, caseKey, field, value) => c.post("/api/workspace/overrides", { sourceName: (await gorunum(c)).sourceUrl, caseKey, field, value });
export const duzelt = async (...x) => iste(duz(...x), "düzeltme");
export const sil = async (c, caseKey) => iste(c.post("/api/workspace/deleted", { sourceName: (await gorunum(c)).sourceUrl, caseKey }), "satır silme");
export const sirala = (c, s, order, expected) => c.post("/api/workspace/columns/order", { tab: s, order, ...(expected ? { expected } : {}) });
export const satir = async (c, bul) => (await gorunum(c)).rows.find(bul);
export const cozumleme = async c => { const x = await iste(c.get("/api/workspace/insight"), "çözümleme"); return x.analysis || x; };
export const kisi = async c => (await cozumleme(c)).primary?.person ?? null;
export const rapor = async (c, tur) => { const r = await iste(c.get(`/api/workspace/reports/${tur}?from=2020-01-01&to=2035-12-31`), tur); const x = r.report; for (const k of ["generatedAt", "ms", "at"]) delete x[k]; return x; };
// Karşılaştırma özeti: kişi sütunu, Veri Sağlığı puanı, son tarihler, üç tablo raporu.
export const ozet = async c => { const a = await cozumleme(c); const d = await iste(c.get("/api/workspace/dues"), "takvim"); return { kisi: a.primary?.person ?? null, puan: a.quality?.score ?? null, son: j(d.deadlines || []), kalem: j(d.items || []), r: await Promise.all(["cari-ekstre", "vade-takip", "nakit-akis"].map(async k => j(await rapor(c, k)))) }; };
export const farklar = (x, y) => [...["kisi", "puan", "son", "kalem"].filter(k => x[k] !== y[k]), ...["Tablodaki Kişiler", "Tablodaki Vadeler", "Tablodaki Nakit Akışı"].filter((_, i) => x.r[i] !== y.r[i])];
export const gun = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); const p = x => String(x).padStart(2, "0"); return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`; };
// Sahte Google Sheets: csvAl() o anki tabloyu verir; ad "" ise sekme adı okunamaz.
export const sheets = (csvAl, ad = "SATILIK") => ({ fetchImpl: async t => String(t).includes("/edit") ? new Response(ad ? `<script>"gid":"0","name":"${ad}"</script>` : "<html><title>Örnek</title></html>") : String(t).includes("format=xlsx") ? new Response("yok", { status: 404 }) : new Response(csvAl().map(r => r.join(",")).join("\n"), { headers: { "content-type": "text/csv" } }) });
export const sheetsBagla = async c => { const s = await iste(c.post("/api/workspace/dataset/stage", { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/ORNEK/edit" }), "Sheets önizleme"); await iste(c.post("/api/workspace/dataset/commit", { stageId: s.stageId, mode: "replace" }), "Sheets bağlama"); };
export const esitle = async c => { const r = await c.post("/api/workspace/dataset/sync"); return r.data?.data ?? r.data; };
export async function giris(page, base, kullanici = "admin", parola = ADMIN_PASSWORD) {
  await page.goto(base); await page.fill("#hof-auth input[name=username]", kullanici); await page.fill("#hof-auth input[name=password]", parola);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]); await page.waitForSelector(".dynamic-table thead th");
}
