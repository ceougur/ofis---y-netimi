// Tasarımın en önemli iddiaları, BUGÜNKÜ programda (son3) kendi betiğimle; + personelin serbest sayfadaki bütün sütun yolları
import { startTestServer, loginAdmin, createUser, gorunum, yukle, tablo } from "./ortak.mjs";
const S = "SATILIK"; const dene = async (ad, fn) => { const sv = await startTestServer(); try { console.log("== " + ad); const a = await loginAdmin(sv); await fn(a, await createUser(sv, a, { username: "personel1" }), sv); } catch (e) { console.log("HATA", e.stack.slice(0, 300)); } finally { await sv.close(); } };
const kisiS = async a => { const x = (await a.get("/api/workspace/insight")).data.data; return (x.analysis || x).primary?.person; };
await dene("A boş alanlı kayıt sırayı bozar, kişi sütununu değiştirir", async a => {
  await yukle(a, { [S]: [["TARİH", "ALICI", "SATICI", "TUTAR"], ...["Ali Ak", "Veli Boz", "Can Er", "Ece Su"].map((x, i) => [`${10 + i}.12.2026`, x, ["Oya Gül", "Mert Kır", "Naz Tan", "Pelin Us"][i], `${i + 1}00,00`])] }); console.log("  ", (await tablo(a)).join(" | "), "kişi", await kisiS(a));
  const r = async () => { const x = (await a.get("/api/workspace/reports/cari-ekstre?from=2026-01-01&to=2027-12-31")).data.data.report; return JSON.stringify(x).match(/Ali Ak|Oya Gül/g)?.join(","); }; console.log("   Tablodaki Kişiler:", await r());
  await a.post("/api/workspace/records", { sheet: S, values: { SATICI: "Zeki Ün", TUTAR: "900,00" } }); console.log("  ", (await tablo(a)).join(" | "), "kişi", await kisiS(a), "| Tablodaki Kişiler:", await r());
});
await dene("B 'Kayıt Adı' düzeltmesi ADI hücresini ezer", async a => { await yukle(a, { [S]: [["ADI", "SOYADI", "VADE"], ["Ali", "Ak", "10.12.2026"], ["Oya", "Gül", "11.12.2026"]] }); const v = await gorunum(a); await a.post("/api/workspace/overrides", { sourceName: v.sourceUrl, caseKey: v.rows[0].__hofKey, field: "Kayıt Adı", value: "Bahçeli Ev" }); const r = (await gorunum(a)).rows[0]; console.log("   ADI:", r.ADI, "| Kayıt Adı:", r["Kayıt Adı"] ?? null); });
await dene("C serbest sayfada PERSONELİN sütun yolları", async (a, p) => {
  const y = await a.post("/api/workspace/free", { name: "SERBEST", names: ["TARİH", "TİP", "ODA"], columns: 4, rows: 3 }); const id = y.data.data?.sheet?.id || y.data.data?.id; const d = async () => { const x = (await a.get(`/api/workspace/free/${id}`)).data.data; return x.sheet?.columns || x.columns; }; let c = await d(); const g = x => x.map(k => k.header).join(" | "); console.log("  ", g(c));
  const rows = (await a.get(`/api/workspace/free/${id}`)).data.data; const row = (rows.rows || rows.sheet.rows)[0]; const rid = row.id || row;
  const yaz = async (ad, r) => { console.log("  ", ad, r.status, r.data.error || "", "→", g(await d())); };
  await yaz("boş kolonu sil", await p.del(`/api/workspace/free/${id}/columns/${c[3].id}`)); await yaz("araya kolon", await p.post(`/api/workspace/free/${id}/columns`, { index: 1, count: 1, names: ["ARAYA"] })); c = await d();
  await a.put(`/api/workspace/free/${id}/cells`, { cells: [{ row: rid, col: c[2].id, raw: "5" }] }); await yaz("Toplam kolonu", await p.post(`/api/workspace/free/${id}/totals`, { kind: "column" }));
  await yaz("sığmayan yapıştırma (grow)", await p.put(`/api/workspace/free/${id}/cells`, { grow: true, cells: [{ r: 0, c: 8, raw: "x" }] })); await yaz("sayfayı sil", await p.del(`/api/workspace/free/${id}`).catch(e => ({ status: "?", data: { error: e.message } }))).catch(() => {});
});
