// Bugünkü kodda: tabloda ADI sütunu varken 'Kayıt Adı' alanına düzeltme yazılırsa nereye düşer?
import { startTestServer, loginAdmin, gorunum, yukle } from "./ortak.mjs";
const sv = await startTestServer(); try { const a = await loginAdmin(sv);
  await yukle(a, { K: [["ADI", "SOYADI"], ["Deneme", "Kişi"]] }); const g = await gorunum(a);
  await a.post("/api/workspace/overrides", { sourceName: g.sourceUrl, caseKey: g.rows[0].__hofKey, field: "Kayıt Adı", value: "Bahçeli Ev" });
  const r = (await gorunum(a)).rows[0]; console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith("__")))));
} finally { await sv.close(); }
