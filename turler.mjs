// MI-1: dört tablo türünde sırayı kim belirliyor, ne bozuyor?
import { startTestServer, loginAdmin, createUser, gorunum, yukle, tablo, form, yaz, columnOrder } from "./ortak.mjs";
const S = "SATILIK", B = ["TARİH", "TİP", "METRE", "ODA", "KAT"];
const R = [["19.12.2026", "DAİRE", "157", "4+1", "1"], ["18.12.2026", "VİLLA", "300", "5+2", "0"]];
const goster = async (ad, a, s = S, asil = B) => { console.log(`  ${ad}`); yaz("tablo", await tablo(a, s), asil); yaz("form ", await form(a, s), asil); };
const kaydet = (a, values, sheet = S) => a.post("/api/workspace/records", { values, sheet });
const duzelt = async (a, k, field, value) => a.post("/api/workspace/overrides", { sourceName: (await gorunum(a)).sourceUrl, caseKey: k, field, value });

console.log("== 1 EXCEL");
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv);
  await yukle(a, { [S]: [B, ...R] }); await goster("yüklendi", a);
  const k = (await kaydet(a, { ODA: "2+1" })).data.data.caseKey; await goster("yalnız ODA dolu yeni kayıt", a);
  await duzelt(a, k, "TARİH", "21.12.2026"); await goster("TARİH sonradan yazıldı", a);
  const g = await gorunum(a); for (const r of g.rows.filter(r => !r.__hofRecord)) await a.post("/api/workspace/deleted", { caseKey: r.__hofKey, sourceName: g.sourceUrl });
  await goster("bütün Excel satırları silindi", a);
} finally { await sv.close(); } }

console.log("== 2 GOOGLE SHEETS (sahte)");
{ let csv = [B, ...R]; const metin = () => csv.map(r => r.join(",")).join("\n");
  const fetchImpl = async t => String(t).includes("/edit") ? new Response('<script>"gid":"0","name":"SATILIK"</script>') : String(t).includes("format=xlsx") ? new Response("yok", { status: 404 }) : new Response(metin(), { headers: { "content-type": "text/csv" } });
  const sv = await startTestServer({ fetchImpl }); try { const a = await loginAdmin(sv);
  const st = await a.post("/api/workspace/dataset/stage", { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/ORNEK/edit" });
  const c = await a.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "replace" }); console.log("  bağlandı", st.status, c.status);
  const s = (await gorunum(a)).rows[0].__sheet; console.log("  sekme adı:", s || "(boş)");
  await goster("ilk hâl", a, s);
  csv = [["ODA", "TARİH", "TİP", "METRE", "KAT"], ["4+1", "19.12.2026", "DAİRE", "157", "1"], ["5+2", "18.12.2026", "VİLLA", "300", "0"]];
  const e = await a.post("/api/workspace/dataset/sync"); console.log("  eşitleme", e.status, JSON.stringify(e.data.data?.counts || e.data).slice(0, 160)); await goster("Sheets'te ODA başa alındı + eşitleme", a, s);
  await kaydet(a, { KAT: "7" }, s); await goster("yalnız KAT dolu yeni kayıt", a, s);
} finally { await sv.close(); } }

console.log("== 3a SERBEST SAYFA (elle açılmış)");
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv); const p = await createUser(sv, a, { username: "personel1" });
  await yukle(a, { VERİ: [["AD", "NOT"], ["x", "y"]] });
  const c = (await a.post("/api/workspace/free", { name: S, names: B, columns: 5, rows: 5 })).data.data; const id = c.id;
  await a.put(`/api/workspace/free/${id}/cells`, { cells: R.flatMap((r, i) => r.map((raw, j) => ({ r: i, c: j, raw }))) });
  await goster("2 satır yazıldı", a);
  const k = (await kaydet(a, { ODA: "2+1" })).data.data.caseKey; await goster("yalnız ODA dolu yeni kayıt", a);
  await duzelt(a, k, "TARİH", "21.12.2026"); await goster("TARİH sonradan yazıldı", a);
  const d = (await p.get(`/api/workspace/free/${id}`)).data.data;
  const kol = d.columns.find(x => x.header === "TARİH").id;
  console.log("  PERSONEL başlık adını değiştirir (TARİH → ODA NO):", (await p.put(`/api/workspace/free/${id}/columns/${kol}`, { name: "ODA NO" })).status);
  console.log("  PERSONEL başa kolon ekler:", (await p.post(`/api/workspace/free/${id}/columns`, { index: 0, names: ["PERSONELİN"] })).status);
  const h = await p.put(`/api/workspace/free/${id}/cells`, { cells: d.rows.slice(0, 2).flatMap(r => [{ row: r.id, col: d.columns[0].id, raw: r.cells[3].raw }, { row: r.id, col: d.columns[3].id, raw: r.cells[0].raw }]) });
  console.log("  PERSONEL iki kolonun hücrelerini yer değiştirir (yapıştırma):", h.status);
  console.log("  PERSONEL dolu kolonu siler:", (await p.del(`/api/workspace/free/${id}/columns/${d.columns[2].id}`)).status);
  await goster("personelin değişikliklerinden sonra", a);
  console.log("  PERSONEL geri al:", (await p.post(`/api/workspace/free/${id}/undo`, {})).status); await goster("geri aldıktan sonra", a);
} finally { await sv.close(); } }

console.log("== 3b SERBEST SAYFA (Excel'den alınmış)");
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv);
  await yukle(a, { VERİ: [["AD", "NOT"], ["x", "y"]] });
  const c = await a.post("/api/workspace/free/import", { name: S, fileName: "o.xlsx", sheet: { name: S, matrix: [B, ...R] } }); console.log("  alındı", c.status);
  await goster("alındı", a); await kaydet(a, { ODA: "2+1" }); await goster("yalnız ODA dolu yeni kayıt", a);
  const c2 = await a.post("/api/workspace/free/import", { name: S, fileName: "o.xlsx", sheet: { name: S, matrix: [["ODA", "TARİH", "TİP", "METRE", "KAT"], ["1+1", "20.12.2026", "DAİRE", "60", "4"]] } });
  console.log("  başka sıralı Excel yeniden alındı", c2.status, "→ yeni sayfa adı:", c2.data.data?.name); await goster("ilk sayfa", a);
} finally { await sv.close(); } }

console.log("== 4 YALNIZ ELLE GİRİLMİŞ KAYITLAR (yüklenen veri kaldırıldı)");
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv);
  await yukle(a, { [S]: [B, ...R] });
  await kaydet(a, { TARİH: "20.12.2026", TİP: "DAİRE", METRE: "90", ODA: "2+1", KAT: "3" }); await kaydet(a, { ODA: "3+1", TİP: "VİLLA" });
  const q = await a.del("/api/workspace/dataset?confirm=1"); console.log("  Veriyi Kaldır", q.status);
  const g = await gorunum(a); console.log("  kalan satır", g.rows.length, "sekmeler", JSON.stringify(g.tabs), "satırın sekmesi", JSON.stringify(g.rows.map(r => r.__sheet ?? null)));
  yaz("tablo", columnOrder(g.rows), B); yaz("form ", await form(a, ""), B);
} finally { await sv.close(); } }
