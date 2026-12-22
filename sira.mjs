// Tasarımın yamasında (kopya) sütun sırası: karşı örnek arar. KOK=kopya (tasarım) ya da son3 (bugün)
import { startTestServer, loginAdmin, gorunum, yukle, form, tablo } from "./ortak.mjs";
const S = "SATILIK";
const goster = async (a, ad) => { const v = await gorunum(a); const r = v.rows.filter(x => x.__sheet === S || !x.__sheet); const sat = await tablo(a); console.log(ad); console.log("   yeni liste :", v.columns ? JSON.stringify(Object.fromEntries(Object.entries(v.columns).map(([k, x]) => [k, x.order]))) : "-"); console.log("   satırlarda :", sat.join(" | "), "| satır", r.length); };
const duz = async (a, k, field, value) => (await a.post("/api/workspace/overrides", { sourceName: (await gorunum(a)).sourceUrl, caseKey: k, field, value })).status;
const dene = async (ad, fn, opt) => { const sv = await startTestServer(opt); try { console.log("== " + ad); await fn(await loginAdmin(sv), sv); } catch (e) { console.log("HATA", e.message.slice(0, 300)); } finally { await sv.close(); } };
const kisi = (h, i) => [`${10 + i}.12.2026`, "DAİRE", `${100 + i}`, "3+1", "2", `Kişi ${h}`];
const B = ["TARİH", "TİP", "METRE", "ODA", "KAT", "MÜLK SAHİBİ"];
await dene("1 Devamı: hepsi yeni satır, yeni sütun CEPHE Excel'de TARİH'in sağında", async a => {
  await yukle(a, { [S]: [B, ...["Ayla", "Berk", "Can"].map(kisi)] });
  await yukle(a, { [S]: [["TARİH", "CEPHE", ...B.slice(1)], ...["Deniz", "Ece"].map((h, i) => { const k = kisi(h, i + 5); return [k[0], "KUZEY", ...k.slice(1)]; })] }, "merge");
  await goster(a, " beklenen: CEPHE, TARİH'in hemen sağında");
});
{ let csv = [B, ...["Ayla", "Berk", "Can"].map(kisi)];
  const fetchImpl = async t => String(t).includes("/edit") ? new Response('<script>"gid":"0","name":"SATILIK"</script>') : String(t).includes("format=xlsx") ? new Response("yok", { status: 404 }) : new Response(csv.map(r => r.join(",")).join("\n"), { headers: { "content-type": "text/csv" } });
  await dene("2 Sheets: sütun adı değişir / satır kaybolur", async a => {
    const st = await a.post("/api/workspace/dataset/stage", { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/ORNEK/edit" }); await a.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "replace" });
    csv = [["TARİH", "CEPHE", ...B.slice(1)], ...["Berk", "Can"].map((h, i) => { const k = kisi(h, i + 1); return [k[0], "KUZEY", ...k.slice(1)]; })];
    console.log("   eşitleme", JSON.stringify((await a.post("/api/workspace/dataset/sync")).data.data));
    await goster(a, " Ayla satırı Sheet'ten silindi (programda durur), CEPHE TARİH'in sağına eklendi");
  }, { fetchImpl }); }
await dene("3 düzeltmesi olan sütun yeni Excel'de yok (Yerine Koy)", async a => {
  await yukle(a, { [S]: [["DOSYA NO", ...B, "NOTUM"], ...["Ayla", "Berk", "Can"].map((h, i) => [`2026/${i + 1}`, ...kisi(h, i), ""])] });
  const v = await gorunum(a); console.log("   yaz", await duz(a, v.rows[0].__hofKey, "NOTUM", "Anahtar komşuda"));
  await yukle(a, { [S]: [["DOSYA NO", ...B], ...["Ayla", "Berk", "Can"].map((h, i) => [`2026/${i + 1}`, ...kisi(h, i)])] });
  await goster(a, " NOTUM'da kullanıcının yazdığı değer"); console.log("   değer:", (await gorunum(a)).rows[0].NOTUM, "| form:", (await form(a, S)).join(" | "));
});
await dene("4 Veriyi Kaldır: düzeltmeyle yazılmış sütunlar", async a => {
  await yukle(a, { [S]: [B, ...["Ayla", "Berk"].map(kisi)] });
  const r = (await a.post("/api/workspace/records", { sheet: S, values: { ODA: "2+1" } })).data.data;
  console.log("   yaz", await duz(a, r.caseKey, "TARİH", "01.12.2026"), await duz(a, r.caseKey, "MÜLK SAHİBİ", "Kişi Zeki"));
  console.log("   kaldır", (await a.del("/api/workspace/dataset?confirm=1")).status);
  await goster(a, " kalan kayıt"); console.log("   form:", (await form(a, "")).join(" | "));
});
await dene("5 başlık adı benzeşen Excel ('Yerine Koy'): yönetici METRE'yi başa almış, yeni dosyada METREKARE", async a => {
  await yukle(a, { [S]: [B, ...["Ayla", "Berk", "Can"].map(kisi)] });
  const o = ["METRE", "TARİH", "TİP", "ODA", "KAT", "MÜLK SAHİBİ"]; console.log("   sırala", (await a.post("/api/workspace/columns/order", { tab: S, order: o })).status);
  const st = await a.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "o.xlsx", sheets: [{ name: S, matrix: [B.map(x => x === "METRE" ? "METREKARE" : x), ...["Ayla", "Berk", "Can"].map(kisi)] }] });
  console.log("   eşleşen ad", JSON.stringify(st.data.data.schema?.renamed)); await a.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "replace", confirm: true });
  await goster(a, " beklenen (tasarım S6): METREKARE başta kalır");
});
await dene("6 Veriyi Kaldır → aynı adlı sekmeyle başka sıralı Excel", async a => {
  await yukle(a, { [S]: [B, ...["Ayla", "Berk"].map(kisi)] }); await a.post("/api/workspace/columns/order", { tab: S, order: [...B].reverse() });
  console.log("   kaldır", (await a.del("/api/workspace/dataset?confirm=1")).status);
  await yukle(a, { [S]: [B, ...["Deniz", "Ece"].map(kisi)] }); await goster(a, " yeni yükleme (Excel sırası TARİH…)");
});
await dene("7 sütun bir yüklemede yok, sonraki yüklemede geri geliyor (yönetici TİP'i başa almış)", async a => {
  const R = ["Ayla", "Berk"].map(kisi); await yukle(a, { [S]: [B, ...R] }); await a.post("/api/workspace/columns/order", { tab: S, order: ["TİP", "TARİH", "METRE", "ODA", "KAT", "MÜLK SAHİBİ"] });
  const siz = l => l.filter((_, i) => i !== 1); await yukle(a, { [S]: [siz(B), ...R.map(siz)] }); await yukle(a, { [S]: [B, ...R] }); await goster(a, " TİP geri geldi");
});
