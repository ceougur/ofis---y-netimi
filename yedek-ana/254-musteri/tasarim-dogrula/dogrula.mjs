// 2.5.4 MI hazırlığı — iki tasarım notunun ve çürütmelerinin dayandığı BUGÜNKÜ davranışı ana oturumun kendi verisiyle ölçer.
// KOK = program kökü (son3 = 2.5.3 ile aynı program; v252 = yayındaki 2.5.2). Uydurma veri; ürün koduna dokunmaz.
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const KOK = process.env.KOK;
const al = yol => import(pathToFileURL(path.join(KOK, yol)).href);
const { startTestServer, loginAdmin } = await al("test/helpers.mjs");
const { columnOrder } = await al("server/lib/sources.mjs");
const { waNumber } = await al("server/lib/whatsapp/alici.mjs");
const GORUN = `/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: { sheetUrl: "dataset://ofis" } }))}`;
const gorunum = async a => (await a.get(GORUN)).data.result.data.json;
const iste = async (r, ad) => { const x = await r; if (x.status !== 200) throw new Error(`${ad} ${x.status} ${JSON.stringify(x.data).slice(0, 240)}`); return x.data.data; };
const yukle = async (a, ad, matrix, mode = "replace", ek = {}) => {
  const st = await iste(a.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: [{ name: ad, matrix }] }), "stage");
  return iste(a.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode, confirm: true, ...ek }), "commit");
};
const analiz = async a => { const x = (await a.get("/api/workspace/insight")).data.data; return x.analysis || x; };
const kisi = async a => (await analiz(a)).primary?.person ?? null;
const duz = async (a, key, field, value) => { const v = await gorunum(a); return (await a.post("/api/workspace/overrides", { sourceName: v.sourceUrl, caseKey: key, field, value })).status; };
const sira = async a => columnOrder((await gorunum(a)).rows).join(" | ");
const yaz = (...x) => console.log("  ", ...x);
async function bolum(ad, is, secenek) {
  const sv = await startTestServer(secenek);
  try { console.log("== " + ad); await is(await loginAdmin(sv), sv); } catch (e) { console.log("HATA", String(e.stack).slice(0, 400)); process.exitCode = 1; } finally { await sv.close(); }
}

await bolum("A Boş alanlı kayıt kişi sütununu değiştirir mi", async a => {
  await yukle(a, "SATIS", [["TARİH", "ALICI", "SATICI", "TUTAR"],
    ["02.12.2026", "Deniz Akça", "Umut Seren", "410.000,00"], ["05.12.2026", "Irmak Doru", "Yağız Koru", "520.000,00"],
    ["09.12.2026", "Toprak Ören", "Bahar Süer", "630.000,00"], ["11.12.2026", "Güneş Alkan", "Çınar Uysal", "740.000,00"]]);
  const rapor = async () => { const r = (await a.get("/api/workspace/reports/cari-ekstre?from=2026-01-01&to=2027-12-31")).data.data?.report; const m = JSON.stringify(r).match(/Deniz Akça|Umut Seren/g) || []; return m[0] || "yok"; };
  yaz("önce      :", await sira(a), "→ kişi", await kisi(a), "| raporda ilk kişi", await rapor());
  const k = await iste(a.post("/api/workspace/records", { sheet: "SATIS", values: { SATICI: "Kaya Tuna", TUTAR: "900.000,00" } }), "kayıt");
  yaz("boş alanlı:", await sira(a), "→ kişi", await kisi(a), "| raporda ilk kişi", await rapor());
  yaz("alanlar sonradan yazıldı", await duz(a, k.caseKey, "ALICI", "Ekin Baran"), await duz(a, k.caseKey, "TARİH", "20.12.2026"));
  yaz("dolunca   :", await sira(a), "→ kişi", await kisi(a));
  const k2 = await iste(a.post("/api/workspace/records", { sheet: "SATIS", values: { TARİH: "21.12.2026", ALICI: "Ada Işık", SATICI: "Rüzgar Taş", TUTAR: "100.000,00" } }), "kayıt 2");
  yaz("bütün alanları dolu yeni kayıt:", await sira(a), "→ kişi", await kisi(a), k2.caseKey ? "" : "?");
});

console.log("== B Karttaki numara → WhatsApp adresi (istemcinin kendi kodu, hof-workspace.js)");
{
  const kaynak = fs.readFileSync(path.join(KOK, "client/assets/hof-workspace.js"), "utf8");
  const bas = kaynak.indexOf("const extractPhones = text => {"), son = kaynak.indexOf("const openWhatsApp", bas);
  if (bas < 0 || son < 0) throw new Error("extractPhones bulunamadı");
  const extractPhones = new Function(kaynak.slice(bas, son) + "\nreturn extractPhones;")();
  for (const m of ["0500 111 22 33", "+90 500 111 22 33", "+49 1512 3456789", "0049 1512 3456789", "+49 151 23456789", "+44 7500 123456", "+31 6 50012345", "+33 6 51 23 45 67", "+994 50 123 45 67", "+7 915 123 45 67", "+1 (505) 123-4567", "0212 555 44 33"])
    yaz(JSON.stringify(m).padEnd(24), "kart düğmesi →", JSON.stringify(extractPhones(m)).padEnd(18), "| ekstre kuralı →", waNumber(m).valid ? waNumber(m).wa : waNumber(m).reason);
  for (const m of ["1. 0500 111 22 33", "10500111223"]) yaz(JSON.stringify(m).padEnd(24), "ekstre kuralı →", waNumber(m).valid ? waNumber(m).wa : waNumber(m).reason);
}

await bolum("C Programın Excel çıktısında 'Kayıt Adı' sütunu olursa (başka sayfaya yükleme)", async a => {
  const bas = ["PLAKA", "ŞOFÖR", "TARİH", "TUTAR"], sat = Array.from({ length: 12 }, (_, i) => [`34 ABC ${100 + i}`, ["Deniz Akça", "Umut Seren", "Irmak Doru"][i % 3], `${10 + i}.12.2026`, `${i + 1}.000,00`]);
  await yukle(a, "ARAC", [bas, ...sat]); const x = await analiz(a); yaz("adsız  : kişi", x.primary?.person, "| Veri Sağlığı", x.quality?.score ?? x.health?.score ?? "?");
  await yukle(a, "ARAC", [[...bas, "Kayıt Adı"], ...sat.map((r, i) => [...r, i < 3 ? ["Köşe Dükkân", "Bahçeli Ev", "Göl Manzaralı"][i] : ""])]);
  const y = await analiz(a); yaz("adlı   : kişi", y.primary?.person, "| Veri Sağlığı", y.quality?.score ?? y.health?.score ?? "?");
});

{
  let csv = [["TARİH", "TİP", "ADRES", "NOT"], ["01.12.2026", "DAİRE", "Birinci Sokak", "a"], ["02.12.2026", "ARSA", "İkinci Sokak", "b"], ["03.12.2026", "DAİRE", "Üçüncü Sokak", "c"]];
  const fetchImpl = async t => String(t).includes("/edit") ? new Response('<script>"gid":"0","name":"LISTE"</script>') : String(t).includes("format=xlsx") ? new Response("yok", { status: 404 }) : new Response(csv.map(r => r.join(",")).join("\n"), { headers: { "content-type": "text/csv" } });
  await bolum("D Sheets'e bağlı, Dosya No'su ve kişisi olmayan tablo: elle düzeltilmiş satır Sheets'te değişir", async a => {
    const st = await iste(a.post("/api/workspace/dataset/stage", { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/ORNEK/edit" }), "stage"); await iste(a.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode: "replace" }), "commit");
    const v = await gorunum(a); yaz("1. satırın NOT hücresi elle düzeltildi", await duz(a, v.rows[0].__hofKey, "NOT", "elle"));
    csv = csv.map((r, i) => i === 1 ? [r[0], "VİLLA", r[2], r[3]] : i === 3 ? [r[0], r[1], "YENİ ADRES", r[3]] : r);
    const s = (await a.post("/api/workspace/dataset/sync")).data; const d = s.data ?? s; yaz("eşitleme: bekletildi", d.held ?? false, "| neden", d.reason ?? "-");
    yaz("3. satırın değişikliği geldi mi:", (await gorunum(a)).rows.some(r => r.ADRES === "YENİ ADRES"));
  }, { fetchImpl });
}
