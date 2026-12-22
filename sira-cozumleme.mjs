// (A) Satır anahtar sırası çözümlemenin kişi sütununu değiştirir mi? (B) Excel'de KAYIT ADI varsa bugün ne olur? (C) Dosya No'suz satıra ad verip Excel yeniden yüklenirse?
// (D) Sheets eşitlemesinde sütun adı değişirse? (E) silinen sütun geri gelince nereye?
import { startTestServer, loginAdmin, createUser, gorunum, yukle, tablo, form, yaz } from "./ortak.mjs";
const H = "ABCDEFGHIJ"; const S = "KAYITLAR";
const kisi = async a => (await a.get("/api/workspace/insight")).data.data.analysis;
console.log("== A ALICI / SATICI (iki taraf sütunu, ikisi de dolu ve tekrarsız)");
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv);
  await yukle(a, { [S]: [["TARİH", "ALICI", "SATICI", "TUTAR"], ...[...H].map((h, i) => [`${10 + i}.12.2026`, `Alici Kişi${h}`, `Satici Kişi${h}`, `${i + 1}00,00`])] });
  console.log("  kişi sütunu, ilk:", (await kisi(a)).primary.person);
  await a.post("/api/workspace/records", { sheet: S, values: { SATICI: "Satici KişiYeni", TUTAR: "50,00" } });
  console.log("  yalnız SATICI + TUTAR dolu kayıt eklendi →", (await kisi(a)).primary.person, "| tablo:", (await tablo(a, S)).join(" | "));
  await a.post("/api/workspace/records", { sheet: S, values: { SATICI: "Satici KişiYeni2", ALICI: "Alici KişiYeni2" } });
  await a.post("/api/workspace/overrides", { sourceName: (await gorunum(a)).sourceUrl, caseKey: (await gorunum(a)).rows.find(r => r.__hofRecord && !r.ALICI).__hofKey, field: "ALICI", value: "Alici KişiYeni" });
  console.log("  iki sütun da dolu, kayıtta SATICI önce →", (await kisi(a)).primary.person);
} finally { await sv.close(); } }
console.log("== B Excel'de KAYIT ADI sütunu var");
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv);
  await yukle(a, { [S]: [["TARİH", "KAYIT ADI", "ADRES"], ...[...H].map((h, i) => [`${10 + i}.12.2026`, `Portföy ${h}`, `Lale Sokak ${i}`])] });
  console.log("  kişi sütunu:", (await kisi(a)).primary.person);
  const e = await a.post("/api/workspace/columns/add", { tab: S, after: "ADRES", name: "Kayıt Adı" }); console.log("  + Ekle 'Kayıt Adı':", e.status, e.data.error || "");
  const g = await gorunum(a); await a.post("/api/workspace/overrides", { sourceName: g.sourceUrl, caseKey: g.rows[0].__hofKey, field: "Kayıt Adı", value: "YENİ AD" });
  const r = (await gorunum(a)).rows[0]; console.log("  'Kayıt Adı' alanına düzeltme → satır:", JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith("__")))));
} finally { await sv.close(); } }
console.log("== C Dosya No'suz satır, kişi sütunu yok; karttan ad (düzeltme) + Excel yeniden (bir hücre değişik)");
{ const sv = await startTestServer(); try { const a = await loginAdmin(sv);
  const m = fiyat => [["TARİH", "TİP", "FİYAT", "ADRES"], ...[...H].map((h, i) => [`${10 + i}.12.2026`, "DAİRE", i === 0 ? fiyat : `${i + 1}.000.000`, `Lale Sokak ${i}`])];
  await yukle(a, { [S]: m("1.000.000") }); const g = await gorunum(a); console.log("  anahtar:", g.rows[0].__hofKey);
  for (const i of [0, 1]) await a.post("/api/workspace/overrides", { sourceName: g.sourceUrl, caseKey: g.rows[i].__hofKey, field: "Kayıt Adı", value: `AD ${i}` });
  const p = await createUser(sv, a, { username: "personel1" });
  console.log("  PERSONEL olmayan bir sütuna yazabiliyor mu (düzeltme yolu):", (await p.post("/api/workspace/overrides", { sourceName: g.sourceUrl, caseKey: g.rows[2].__hofKey, field: "Kayıt Adı", value: "AD 2" })).status);
  console.log("  PERSONEL Yeni Kayıt'ta olmayan bir sütun gönderirse:", (await p.post("/api/workspace/records", { sheet: S, values: { "Kayıt Adı": "PERSONEL ADI" } })).status, "| + Ekle:", (await p.post("/api/workspace/columns/add", { tab: S, after: "ADRES", name: "X" })).status);
  const st = (await a.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "o.xlsx", sheets: [{ name: S, matrix: m("1.100.000") }] })).data.data;
  console.log("  önizleme bağları:", JSON.stringify(st.bonds.replace).slice(0, 420));
  const c = await a.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode: "replace" }); console.log("  onaysız yükleme:", c.status, JSON.stringify(c.data).slice(0, 260));
  const c2 = await a.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode: "replace", confirm: true }); console.log("  onaylı:", c2.status);
  console.log("  adlar:", (await gorunum(a)).rows.map(r => r["Kayıt Adı"] || "-").join(" | "));
} finally { await sv.close(); } }
console.log("== D Sheets'te METRE → M2 (eşitleme) ve yeni sütun; E sil / geri getir; sekme adı; sekme sil / geri");
{ let csv; const fetchImpl = async t => String(t).includes("/edit") ? new Response('<script>"gid":"0","name":"SATILIK"</script>') : String(t).includes("format=xlsx") ? new Response("yok", { status: 404 }) : new Response(csv.map(r => r.join(",")).join("\n"), { headers: { "content-type": "text/csv" } });
  csv = [["TARİH", "METRE", "KAT"], ["1.12.2026", "90", "1"], ["2.12.2026", "95", "2"]];
  const sv = await startTestServer({ fetchImpl }); try { const a = await loginAdmin(sv); const s = "SATILIK";
  const st = await a.post("/api/workspace/dataset/stage", { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/ORNEK/edit" }); await a.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "replace" });
  console.log("  + Ekle OTOPARK (TARİH'in sağına):", (await a.post("/api/workspace/columns/add", { tab: s, after: "TARİH", name: "OTOPARK" })).status); yaz("tablo", await tablo(a, s));
  csv = [["TARİH", "M2", "CEPHE", "KAT"], ["1.12.2026", "90", "K", "1"], ["2.12.2026", "95", "G", "2"]];
  console.log("  eşitleme", (await a.post("/api/workspace/dataset/sync")).status); yaz("tablo", await tablo(a, s));
  await a.post("/api/workspace/columns/hide", { tab: s, column: "CEPHE" }); yaz("CEPHE silindi", await tablo(a, s));
  console.log("  sekme adı → PORTFÖY", (await a.post("/api/workspace/tabs/rename", { tab: s, name: "PORTFÖY" })).status, (await gorunum(a)).tabs.map(t => t.title)); yaz("tablo", await tablo(a, "PORTFÖY"));
  const h = await a.post("/api/workspace/tabs/hide", { tab: "PORTFÖY" }); console.log("  sekme silindi", h.status, "geri", (await a.post("/api/workspace/tabs/unhide", { tab: s, original: s })).status); yaz("tablo", await tablo(a, "PORTFÖY"));
  console.log("  CEPHE geri", (await a.post("/api/workspace/columns/unhide", { tab: s, column: "CEPHE" })).status); yaz("tablo", await tablo(a, "PORTFÖY"));
} finally { await sv.close(); } }
