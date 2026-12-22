// MI-3: ad sütununun komşuları. KOK=kopya
import { startTestServer, loginAdmin, createUser, gorunum, yukle } from "./ortak.mjs";
const S = "SATILIK", ek = n => { const d = new Date(Date.now() + n * 864e5); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };
const duz = async (a, k, field, value) => (await a.post("/api/workspace/overrides", { sourceName: (await gorunum(a)).sourceUrl, caseKey: k, field, value })).status;
const dene = async (ad, fn, opt) => { const sv = await startTestServer(opt); try { console.log("== " + ad); await fn(await loginAdmin(sv), sv); } catch (e) { console.log("HATA", e.stack.slice(0, 400)); } finally { await sv.close(); } };
const H = [..."ABCDEFGHIJKLMNOPQRST"], AD = ["Deniz Manzaralı", "Toplam Yapı Dükkanı", "Bahçeli Ev"];
const oz = async a => { const i = (await a.get("/api/workspace/insight")).data.data; const p = i.analysis || i; return { kisi: p.primary?.person ?? null, puan: p.quality?.score ?? p.score ?? null }; };
const rap = async (a, k) => { const r = await a.get(`/api/workspace/reports/${k}?from=2026-01-01&to=2027-12-31`); if (r.status !== 200) return `HTTP ${r.status}`; const x = r.data.data.report; for (const s of ["generatedAt", "ms", "at"]) delete x[s]; return JSON.stringify(x); };
const sira = async a => Object.fromEntries(Object.entries((await gorunum(a)).columns || {}).map(([k, x]) => [k, x.order.join(" | ") + (x.name ? "  (ad işaretli)" : "")]));
const TABLO = { emlak: [["TARİH", "TİP", "ADRES", "TELEFON", "BİTİŞ"], ...H.map((h, i) => [ek(-i), "DAİRE", `Lale Sokak ${i + 1}`, `0532 101 11 ${10 + i}`, ek(i % 5)])],
  sahipli: [["MÜLK SAHİBİ", "TELEFON", "VADE", "BORÇ"], ...H.map((h, i) => [`Kişi${h} Soy${h}`, `0532 101 11 ${10 + i}`, ek(i % 5), `${i + 1}00,00`])],
  arac: [["PLAKA", "ŞOFÖR", "MUAYENE BİTİŞ", "BORÇ"], ...H.map((h, i) => [`34 ABC ${100 + i}`, `Şoför${h} Bir`, ek(i % 5), `${i + 1}00,00`])] };
const RAPOR = ["cari-ekstre", "vade-takip", "nakit-akis"];
for (const [ad, m] of Object.entries(TABLO)) await dene(`1 raporlar: ${ad}`, async a => {
  await yukle(a, { [S]: m }); const once = [await oz(a)]; for (const k of RAPOR) once.push(await rap(a, k)); const v = await gorunum(a);
  for (let i = 0; i < 3; i += 1) await duz(a, v.rows[i].__hofKey, "Kayıt Adı", AD[i]);
  const son = [await oz(a)]; for (const k of RAPOR) son.push(await rap(a, k));
  ["çözümleme", ...RAPOR].forEach((k, i) => console.log("  ", k, JSON.stringify(once[i]) === JSON.stringify(son[i]) ? "AYNI" : "DEĞİŞTİ", String(JSON.stringify(son[i])).length, i ? "" : JSON.stringify(son[i])));
});
await dene("2 Excel'e Aktar → aynı dosyayı geri yükle (satırlar değişmeden)", async a => {
  await yukle(a, { [S]: TABLO.arac }); let v = await gorunum(a); for (let i = 0; i < 3; i += 1) await duz(a, v.rows[i].__hofKey, "Kayıt Adı", AD[i]);
  v = await gorunum(a); const bas = v.columns[S].order, mat = [bas, ...v.rows.map(r => bas.map(c => r[c] ?? ""))]; console.log("   aktarılan başlık", bas.join(" | "), JSON.stringify(await oz(a)));
  await yukle(a, { [S]: mat }); v = await gorunum(a); console.log("   YERİNE KOY aynı sayfa:", JSON.stringify(await sira(a)), "adlar", v.rows.slice(0, 4).map(r => r["Kayıt Adı"] ?? null).join(" / "), JSON.stringify(await oz(a)));
  const st = await a.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "aktar.xlsx", sheets: [{ name: S, matrix: mat }] }); const c = await a.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "session", name: "YENİ" });
  console.log("   YENİ SAYFA:", c.status, JSON.stringify(await sira(a)), JSON.stringify(await oz(a)));
});
await dene("3 ad işaretliyken Excel'de KAYIT ADI gelir", async a => {
  await yukle(a, { [S]: TABLO.emlak }); const v = await gorunum(a); await duz(a, v.rows[0].__hofKey, "Kayıt Adı", AD[0]);
  await yukle(a, { [S]: [[...TABLO.emlak[0], "KAYIT ADI"], ...TABLO.emlak.slice(1).map((r, i) => [...r, `Portföy ${i + 1}`])] }); console.log("   ", JSON.stringify(await sira(a)), JSON.stringify(await oz(a)));
  const r = (await gorunum(a)).rows[1]; console.log("    2. satır KAYIT ADI:", r["KAYIT ADI"], "| Kayıt Adı:", r["Kayıt Adı"] ?? null);
});
await dene("4 yönetici TİP sütununa daha önce 'Kayıt Adı' görünen adını vermiş", async (a, sv) => {
  await yukle(a, { [S]: TABLO.emlak }); console.log("   takma ad", (await a.put("/api/workspace/columns", { columns: { TİP: "Kayıt Adı" } })).status); const v = await gorunum(a);
  console.log("   ad yaz", await duz(a, v.rows[0].__hofKey, "Kayıt Adı", AD[0]), JSON.stringify(await sira(a)));
  const r = await a.put("/api/workspace/columns", { columns: { ADRES: "Açık Adres" } }); console.log("   başka sütuna ad ver:", r.status, r.data.error || "");
  const q = await a.put("/api/workspace/columns", { columns: { "Kayıt Adı": "Portföy Adı" } }); console.log("   Kayıt Adı'na görünen ad ver:", q.status, q.data.error || "");
});
await dene("5 Kayıt Adı sütunu silinir", async a => {
  await yukle(a, { [S]: TABLO.emlak }); const v = await gorunum(a); for (let i = 0; i < 3; i += 1) await duz(a, v.rows[i].__hofKey, "Kayıt Adı", AD[i]);
  console.log("   sil", JSON.stringify((await a.post("/api/workspace/columns/hide", { tab: S, column: "Kayıt Adı" })).data).slice(0, 200)); const r = (await gorunum(a)); console.log("   sıra", JSON.stringify(await sira(a)), "| satırda ad:", r.rows[0]["Kayıt Adı"] ?? null, r.rows[0].__hofName ?? null, JSON.stringify(await oz(a)));
});
{ let csv = TABLO.emlak.slice(0, 6); const fetchImpl = async t => String(t).includes("/edit") ? new Response('<script>"gid":"0","name":"SATILIK"</script>') : String(t).includes("format=xlsx") ? new Response("yok", { status: 404 }) : new Response(csv.map(r => r.join(",")).join("\n"), { headers: { "content-type": "text/csv" } });
  await dene("6 Sheets, Dosya No ve kişi yok: adı yazılmış satırda bir hücre değişir", async a => {
    const st = await a.post("/api/workspace/dataset/stage", { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/ORNEK/edit" }); await a.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "replace" });
    const v = await gorunum(a); console.log("   ad", await duz(a, v.rows[0].__hofKey, "Kayıt Adı", AD[0]));
    csv = csv.map((r, i) => i === 1 ? [r[0], "VİLLA", ...r.slice(2)] : i === 4 ? [r[0], r[1], "YENİ ADRES", ...r.slice(3)] : r); const s = (await a.post("/api/workspace/dataset/sync")).data; console.log("   eşitleme:", JSON.stringify(s.data ?? s).slice(0, 420));
    const w = await gorunum(a); console.log("   adsız 4. satırın değişikliği geldi mi:", w.rows.some(r => r.ADRES === "YENİ ADRES"));
  }, { fetchImpl }); }
await dene("7 PERSONEL: yalnız elle girilmiş tabloda en eski kayıt kalıcı silinince sıra", async (a, sv) => {
  await yukle(a, { [S]: TABLO.emlak.slice(0, 3) }); const x = (await a.post("/api/workspace/records", { sheet: S, values: { TARİH: "1.12.2026", TİP: "DAİRE", ADRES: "A" } })).data.data; await a.post("/api/workspace/records", { sheet: S, values: { ADRES: "B", TELEFON: "05321011199", TİP: "VİLLA", TARİH: "2.12.2026" } });
  await a.del("/api/workspace/dataset?confirm=1"); console.log("   önce", JSON.stringify(await sira(a)));
  await a.post("/api/workspace/deleted", { caseKey: x.caseKey, sourceName: (await gorunum(a)).sourceUrl }); console.log("   silindi", JSON.stringify(await sira(a)));
});
await dene("8 sekmesiz eski satırlar (dataset_rows.tab boş; elle kurulmuş)", async (a, sv) => {
  await yukle(a, { [S]: TABLO.emlak.slice(0, 4) }); const st = sv.app?.store || sv.store; if (!st) return console.log("   store yok", Object.keys(sv).join(","));
  for (const r of st.all("SELECT row_id AS id, values_json AS v FROM dataset_rows")) { const v = JSON.parse(r.v); delete v.__sheet; st.run("UPDATE dataset_rows SET tab = '', values_json = ? WHERE row_id = ?", JSON.stringify(v), r.id); }
  await a.post("/api/workspace/tabs/rename", { tab: "x", name: "y" }); await a.post("/api/workspace/columns/hide", { tab: "", column: "TELEFON" }); console.log("   sıra", JSON.stringify(await sira(a)), "| satır anahtarı", Object.keys((await gorunum(a)).rows[0]).join(","));
});
