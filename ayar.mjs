// (a) "Tümünü Sıfırla" sonrası tasarımın ayar anahtarı duruyor mu; (b) Excel güncellemesinde sütunun ASIL adı değişince işaret ne olur; (c) numara biçimleri: bugünkü düğme ile önerilen kural.
import fs from "node:fs";
const { ac, H, SEKME, BASLIK, SATIR, KOK } = await import("/root/destek-ortam/254-hazirlik/mi2/ortak.mjs");
const { waNumber } = await import(KOK + "/server/lib/whatsapp/alici.mjs");
const src = fs.readFileSync(KOK + "/client/assets/hof-workspace.js", "utf8"); const extractPhones = new Function(src.slice(src.indexOf("const extractPhones ="), src.indexOf("const openWhatsApp")) + "return extractPhones;")();
const oneri = h => h.split(/[,;/|]/).map(waNumber).filter(x => x.valid).map(x => x.wa);      // tasarım 2.9: hücre , ; / | ile bölünür, her parça waNumber
for (const h of ["0500 111 22 33", "0500 111 22 33 - 0500 444 55 66", "0500 111 22 33  0500 444 55 66", "0500 111 22 33\n0500 444 55 66", "Örnek Kişi A 0500 111 22 33 (eşi 0500 444 55 66)", "0500 111 22 33 dahili 5", "1. 0500 111 22 33", "+90 0500 111 22 33", "0212 555 44 33 - 0500 111 22 33", "10500111223", "5001112233.0"]) console.log(JSON.stringify(h).padEnd(56), "bugün", JSON.stringify(extractPhones(h)), "| öneri", JSON.stringify(oneri(h)));
const desen = /(telefon|tel\b|gsm|cep)/i; console.log("telefon deseni:", ["TELEFON", "EV SAHİBİ TEL", "CEP", "CEPHE", "OTEL", "İLETİŞİM", "İRTİBAT NO", "NUMARA", "EV SAHİBİ NO", "TELEFONU"].map(a => a + "=" + desen.test(a)).join(" "));
const { server, admin, kapat } = await ac(); const store = server.app.store || server.app.hubStore; console.log("store", !!store?.setSetting);
const A = "whatsapp.kart-alanlari.u1.s1." + SEKME, B = "kart-paylasim.u1.s1." + SEKME; const v = '["EV SAHİBİ","TELEFON"]';
store.setSetting(A, v, null); store.setSetting(B, v, null);
const kolon = async () => ((await admin.get(`/api/workspace/sources/columns?tab=${encodeURIComponent(SEKME)}`)).data.data.columns || []).join(" | ");
console.log("alan adı FİYAT → Satış Fiyatı", (await admin.put("/api/workspace/columns", { aliases: { "FİYAT": "Satış Fiyatı" }, columns: { "FİYAT": "Satış Fiyatı" } })).status);
const bas2 = BASLIK.map(b => b === "FİYAT" ? "FİYATI" : b); const st = await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek2.xlsx", sheets: [{ name: SEKME, matrix: [bas2, ...SATIR, ["21.12.2026", "Daire", "2+1", "3000000", "Örnek Kişi C", "0500 777 88 99"]] }] });
console.log("önce", await kolon()); console.log("ikinci dosya önizleme şeması", JSON.stringify(st.data.data.preview?.schema ?? st.data.data.schema ?? Object.keys(st.data.data)));
console.log("birleştir", (await admin.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode: "merge" })).status, "sonra", await kolon());
const r = await admin.post("/api/companies/sirket-001/reset", { mode: "all", confirm: "001", password: H.ADMIN_PASSWORD }); console.log("Tümünü Sıfırla", r.status, r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 200));
console.log("sıfırlamadan sonra:", A.slice(0, 24) + "… =", store.setting(A, "(silindi)"), "|", B.slice(0, 14) + "… =", store.setting(B, "(silindi)"));
const st3 = await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "yeni.xlsx", sheets: [{ name: SEKME, matrix: [BASLIK, ...SATIR] }] }); console.log("yeni tablo", (await admin.post("/api/workspace/dataset/commit", { stageId: st3.data.data.stageId, mode: "replace" })).status, "kolonlar", await kolon());
await kapat();
