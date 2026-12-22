// Tasarım denemesi (kopya/ üzerinde; dene-yama.py). KOK=…/kopya
import { createRequire } from "node:module";
import { startTestServer, loginAdmin, createUser, gorunum, yukle, al, form, tablo } from "./ortak.mjs";
const { buildXlsx } = await al("server/lib/xlsx-write.mjs"); const { inflateRawSync } = await import("node:zlib");
const S = "SATILIK", B = ["TARİH", "TİP", "METRE", "ODA", "KAT"], R = [["19.12.2026", "DAİRE", "157", "4+1", "1"], ["18.12.2026", "VİLLA", "300", "5+2", "0"]];
let hata = 0; const bak = (ad, var_, bek) => { const x = JSON.stringify(var_), y = JSON.stringify(bek); if (x !== y) hata += 1; console.log(`${x === y ? "GEÇTİ" : "KALDI"} ${ad}: ${x}${x === y ? "" : ` | beklenen ${y}`}`); };
const sira = async (a, s = S) => (await gorunum(a)).columns[s]?.order;
const duzelt = async (a, k, field, value) => (await a.post("/api/workspace/overrides", { sourceName: (await gorunum(a)).sourceUrl, caseKey: k, field, value })).status;
const excelBas = async (base, a, s) => { const r = await fetch(`${base}/api/workspace/export.xlsx?tab=${encodeURIComponent(s)}`, { headers: { cookie: a.cookie || a.jar || "" } }); return r; };
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv), p = await createUser(sv, a, { username: "personel1" });
  await yukle(a, { [S]: [B, ...R] });
  await a.post("/api/workspace/records", { sheet: S, values: { ODA: "2+1" } }); bak("yalnız ODA dolu kayıt", await sira(a), B); bak("  form", await form(a, S), B);
  const D1 = ["KAT", "TARİH", "TİP", "METRE", "ODA"];
  const once = await sira(a);
  bak("personel sıralayamaz", (await p.post("/api/workspace/columns/order", { tab: S, order: D1, expected: once })).status, 403);
  bak("yönetici sıralar", (await a.post("/api/workspace/columns/order", { tab: S, order: D1, expected: once })).status, 200); bak("  sıra", await sira(a), D1); bak("  personelde", await sira(p), D1); bak("  form", await form(a, S), D1);
  bak("ikinci yönetici eski ekrandan", (await a.post("/api/workspace/columns/order", { tab: S, order: B, expected: once })).status, 409);
  await yukle(a, { [S]: [["ODA", "CEPHE", "TARİH", "TİP", "METRE", "KAT"], ["1+1", "K", "20.12.2026", "DAİRE", "60", "4"]] }, "merge"); bak("Devamı, başka sıra + yeni CEPHE", await sira(a), ["KAT", "TARİH", "TİP", "METRE", "ODA", "CEPHE"]);
  await yukle(a, { [S]: [["METRE", "KAT", "ODA", "CEPHE", "TARİH", "TİP"], ["1", "2", "3", "4", "5", "6"]] }); bak("Yerine Koy, başka sıra", await sira(a), ["KAT", "TARİH", "TİP", "METRE", "ODA", "CEPHE"]);
  await a.post("/api/workspace/columns/hide", { tab: S, column: "TİP" }); bak("TİP silindi", await sira(a), ["KAT", "TARİH", "METRE", "ODA", "CEPHE"]);
  await a.post("/api/workspace/columns/order", { tab: S, order: ["CEPHE", "ODA", "KAT", "TARİH", "METRE"] }); await a.post("/api/workspace/columns/unhide", { tab: S, column: "TİP" });
  bak("TİP silikken yeniden dizildi, sonra geri geldi", await sira(a), ["CEPHE", "ODA", "KAT", "TARİH", "TİP", "METRE"]);
  await a.post("/api/workspace/columns/add", { tab: S, after: "ODA", name: "OTOPARK" }); bak("+ Ekle ODA'nın sağına", await sira(a), ["CEPHE", "ODA", "OTOPARK", "KAT", "TARİH", "TİP", "METRE"]);
  await a.post("/api/workspace/tabs/rename", { tab: S, name: "PORTFÖY" }); bak("sekme adı değişti", await sira(a, "PORTFÖY"), ["CEPHE", "ODA", "OTOPARK", "KAT", "TARİH", "TİP", "METRE"]);
  await a.post("/api/workspace/tabs/hide", { tab: "PORTFÖY" }); await a.post("/api/workspace/tabs/unhide", { original: S }); bak("sekme silinip geldi", await sira(a, "PORTFÖY"), ["CEPHE", "ODA", "OTOPARK", "KAT", "TARİH", "TİP", "METRE"]);
  const g = await gorunum(a); for (const r of g.rows.filter(r => !r.__hofRecord)) await a.post("/api/workspace/deleted", { caseKey: r.__hofKey, sourceName: g.sourceUrl });
  bak("bütün Excel satırları silindi", await sira(a, "PORTFÖY"), ["CEPHE", "ODA", "OTOPARK", "KAT", "TARİH", "TİP", "METRE"]);
  const s = await a.post("/api/workspace/columns/order", { tab: "PORTFÖY", order: null }); bak("Excel'deki Sıraya Dön", s.data.data.order, ["METRE", "KAT", "ODA", "OTOPARK", "CEPHE", "TARİH", "TİP"]);
} finally { await sv.close(); } }
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv); // hiç dizilmemiş tablo
  await yukle(a, { [S]: [B, ...R] }); await yukle(a, { [S]: [["ODA", "TARİH", "TİP", "METRE", "KAT"], ["1+1", "20.12.2026", "DAİRE", "60", "4"]] }); bak("hiç dizilmemiş + başka sıralı Yerine Koy", await sira(a), B);
} finally { await sv.close(); } }
{ let csv = [B, ...R]; const fetchImpl = async t => String(t).includes("/edit") ? new Response('<script>"gid":"0","name":"SATILIK"</script>') : String(t).includes("format=xlsx") ? new Response("yok", { status: 404 }) : new Response(csv.map(r => r.join(",")).join("\n"), { headers: { "content-type": "text/csv" } });
  const sv = await startTestServer({ fetchImpl }); try { const a = await loginAdmin(sv);
  const st = await a.post("/api/workspace/dataset/stage", { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/ORNEK/edit" }); await a.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "replace" });
  await a.post("/api/workspace/columns/order", { tab: S, order: ["METRE", "TARİH", "TİP", "ODA", "KAT"] });
  csv = [["ODA", "TARİH", "YENİ", "TİP", "METRE", "KAT"], ["4+1", "19.12.2026", "x", "DAİRE", "157", "1"], ["5+2", "18.12.2026", "y", "VİLLA", "300", "0"]]; await a.post("/api/workspace/dataset/sync");
  bak("Sheets: sıra değişti + YENİ", await sira(a), ["METRE", "TARİH", "YENİ", "TİP", "ODA", "KAT"]);
  csv = csv.map((r, i) => i ? r : r.map(x => x === "METRE" ? "M2" : x)); await a.post("/api/workspace/dataset/sync"); console.log("BİLGİ Sheets'te METRE → M2 (yönetici METRE'yi başa almıştı):", JSON.stringify(await sira(a)));
} finally { await sv.close(); } }
const N = 20, H = "ABCDEFGHIJKLMNOPQRST", ek = n => { const d = new Date(Date.now() + n * 864e5); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };
const T = { "kişisiz emlak": [["İLAN TARİHİ", "EMLAK TİPİ", "TELEFON", "ADRES", "SÖZLEŞME BİTİŞ"], ...[...H].map((h, i) => [ek(-i), "DAİRE", `0532 101 11 ${10 + i}`, `Lale Sokak ${i + 1}`, ek(i % 5)])],
  araç: [["PLAKA", "ŞOFÖR", "MUAYENE BİTİŞ"], ...[...H].map((h, i) => [`34 ABC ${100 + i}`, `Deneme Soför${h}`, ek(i % 5)])],
  "adı / soyadı": [["ADI", "SOYADI", "VADE", "BORÇ"], ...[...H].map((h, i) => [`Deneme${h}`, `Soyad${h}`, ek(i % 5), `${i + 1}00,00`])] };
for (const [ad, m] of Object.entries(T)) { const sv = await startTestServer(); try { const a = await loginAdmin(sv), p = await createUser(sv, a, { username: "personel1" }); await yukle(a, { [S]: m });
  const oku = async () => { const i = (await a.get("/api/workspace/insight")).data.data.analysis, d = (await a.get("/api/workspace/dues")).data.data; delete i.generatedAt; delete i.ms; return { i, d: (d.deadlines || []).map(({ ...x }) => x), it: (d.items || []).length }; };
  const once = await oku(), g = await gorunum(a), adlar = ["Deniz Manzaralı", "Toplam Yapı Dükkanı", "Bahçeli Ev"];
  for (let i = 0; i < 3; i += 1) await duzelt(p, g.rows[i].__hofKey, "Kayıt Adı", adlar[i]);
  const sonra = await oku(); bak(`MI-3 ${ad}: çözümleme aynı`, JSON.stringify(sonra.i) === JSON.stringify(once.i), true); bak(`  son tarihler (${once.d.length}) aynı`, JSON.stringify(sonra.d) === JSON.stringify(once.d), true);
  const v = await gorunum(a); bak("  adlar (personel yazdı)", v.rows.slice(0, 4).map(r => r["Kayıt Adı"] ?? null), [...adlar, null]); bak("  öbür hücreler", v.rows.slice(0, 3).map(r => m[0].map(c => r[c])), m.slice(1, 4)); bak("  sıra", await sira(a), [...m[0], "Kayıt Adı"]);
} finally { await sv.close(); } }
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv); await yukle(a, { [S]: [["TARİH", "KAYIT ADI", "ADRES"], ["1.12.2026", "Portföy A", "Lale 1"]] });
  await duzelt(a, (await gorunum(a)).rows[0].__hofKey, "Kayıt Adı", "YENİ"); const v = await gorunum(a); bak("Excel'in kendi KAYIT ADI sütunu", [v.columns[S].order, v.rows[0]["KAYIT ADI"]], [["TARİH", "KAYIT ADI", "ADRES"], "YENİ"]);
} finally { await sv.close(); } }
console.log("kalan:", hata);
