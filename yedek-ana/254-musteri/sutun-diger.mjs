// Müşteri isteği 1: sütun sırasını başka ne bozar? (yalnız API; ekranla aynı kural: ilk satırların anahtar sırası)
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.env.KOK;
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
const { columnOrder } = await import(pathToFileURL(path.join(KOK, "server/lib/sources.mjs")).href);
const S = "SATILIK";
const B = ["TARİH", "TİP", "METRE", "ODA", "KAT"];
const kur = async (satirlar, ek = async () => {}) => {
  const server = await startTestServer();
  try {
    const admin = await loginAdmin(server);
    const yukle = async (m, mode = "replace") => {
      const st = (await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: [{ name: S, matrix: m }] })).data.data;
      const r = await admin.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode });
      if (r.status !== 200) console.log("   yükleme yanıtı", r.status, JSON.stringify(r.data).slice(0, 200));
    };
    await yukle([B, ...satirlar]);
    const oku = async () => columnOrder((await admin.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: { sheetUrl: "dataset://ofis" } }))}`)).data.result.data.json.rows.filter(r => r.__sheet === S || r.__sheet === undefined));
    const excel = async () => (await admin.get(`/api/workspace/sources/columns?tab=${encodeURIComponent(S)}`)).data.data.columns;
    await ek({ admin, yukle, oku, excel });
    return { tablo: await oku(), form: await excel() };
  } finally { await server.close(); }
};
const yaz = (ad, r) => console.log(`${ad}\n   tablo: ${r.tablo.join(" | ")}${JSON.stringify(r.tablo) === JSON.stringify(B) ? "  (AYNI)" : "  (DEĞİŞTİ)"}\n   form : ${r.form.join(" | ")}`);
const R = [["19.12.2026", "DAİRE", "157", "4+1", "1"], ["18.12.2026", "VİLLA", "300", "5+2", "0"]];
yaz("a) ilk satırda boş hücre", await kur([["", "DAİRE", "", "3+1", "2"], ...R]));
yaz("b) elle eklenen kayıt yalnız ODA dolu", await kur(R, async ({ admin }) => { console.log("   yanıt", (await admin.post("/api/workspace/records", { values: { ODA: "2+1" }, caseKey: "K-1", sheet: S })).status); }));
yaz("c) dolu kayıt + sonra ilk kaydın bir alanı boşaltılır", await kur(R, async ({ admin }) => {
  const r = await admin.post("/api/workspace/records", { values: { TARİH: "21.12.2026", TİP: "DAİRE", METRE: "120", ODA: "2+1", KAT: "3" }, caseKey: "K-1", sheet: S });
  const o = await admin.post("/api/workspace/overrides", { sourceName: r.data.data.sourceName, caseKey: "K-1", field: "TARİH", value: "" });
  console.log("   yanıt", r.status, o.status);
}));
yaz("d) aynı Excel sütunları farklı sırayla, Devamı olarak ekle", await kur(R, async ({ yukle }) => { await yukle([["ODA", "TARİH", "TİP", "METRE", "KAT"], ["1+1", "20.12.2026", "DAİRE", "60", "4"]], "merge"); }));
yaz("e) aynı Excel sütunları farklı sırayla, Yerine koy", await kur(R, async ({ yukle }) => { await yukle([["ODA", "TARİH", "TİP", "METRE", "KAT"], ["1+1", "20.12.2026", "DAİRE", "60", "4"]], "replace"); }));
yaz("f) Excel satırları silinir, elle eklenen kalır", await kur([R[0]], async ({ admin, oku }) => {
  const satir = (await admin.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: { sheetUrl: "dataset://ofis" } }))}`)).data.result.data.json;
  await admin.post("/api/workspace/records", { values: { ODA: "2+1", TARİH: "21.12.2026" }, caseKey: "K-1", sheet: S });
  const s = await admin.post("/api/workspace/deleted", { caseKey: satir.rows[0].__hofKey, sourceName: satir.sourceUrl });
  console.log("   silme yanıtı", s.status, "tablo", (await oku()).join(" | "));
}));
