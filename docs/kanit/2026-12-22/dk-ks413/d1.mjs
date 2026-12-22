// (d) DEVİR: aynı 14 cari devirsiz (kilitsiz), devirsiz (kilit 31.12) ve devirli; ödeme devirden sonra silinir / çek karşılıksız çıkar. Karşılaştırma: devirli = devirsiz ve üç kod.
import path from "node:path"; import { pathToFileURL } from "node:url";
import { Dunya, KOD, T3, W } from "./ortak.mjs";
const { takas } = await import(pathToFileURL(path.join(KOD, "test/fixtures/devir-d4b2-ortak.mjs")).href);
const V = {
  S1: { oede: "nakit", D: 1000, once: ["2026-12-20", 3] }, S2: { oede: "nakit", D: 1000, once: ["2026-12-20", 2] }, S3: { oede: "nakit", D: 1000, once: ["2027-01-03", 3] }, S4: { oede: "nakit", D: 1000, once: ["2027-01-03", 2] },
  S5: { oede: "nakit", tutar: 150, kart: 150, D: 1000, once: ["2026-12-20", 3] }, S6: { oede: "nakit", D: 1000, sonra: 3 }, S7: { oede: "nakit", D: 1000, sonra: 1 },
  C1: { oede: "cek", D: 1000, once: ["2026-12-20", 3] }, C2: { oede: "cek", D: 1000, once: ["2027-01-03", 3] }, C3: { oede: "cek", D: 1000, sonra: 3 }, C4: { oede: "cek", D: 200, once: ["2026-12-20", 2] }, C5: { oede: "cek", tutar: 150, kart: 150, D: 1000, once: ["2027-01-03", 3] },
  O1: { oede: "ocak", D: 1000, once: ["2027-01-03", 3] }, O2: { oede: "ocak", D: 1000, sonra: 3 }, O3: { oede: "ocak", D: 1000, once: ["2026-12-20", 2] }, O4: { oede: "ocak", kart: 150, D: 200, once: ["2027-01-03", 2] },
};
for (const kip of ["devirsiz", "devirsiz-kilitli", "devirli"]) {
  const d = new Dunya(); await d.ac(); console.log(JSON.stringify({ senaryo: kip }));
  try {
    d.co = (await d.must("002", "post", "/api/companies", { name: "Devir Şirketi" })).company.id;
    const L = {}; const sec = a => { const k = L[a]; d.C = k.C; d.n = k.n; d.adlar = new Map([[k.n.F, "F"], [k.n["F.plan"], "K-F"], ...(k.n.R ? [[k.n.R, "R"]] : [])]); };
    d.gun("2026-01-01"); await d.must("kasa", "post", W("cash/opening"), { amount: "50000", date: "2026-01-01" });
    d.gun("2026-12-01"); for (const a of Object.keys(V)) { d.n = {}; await d.cari(`Cari ${a}`); await d.fatura("F", "2026-12-01", { taksit: T3 }); L[a] = { C: d.C, n: d.n }; }
    d.gun("2026-12-10"); for (const [a, v] of Object.entries(V)) { sec(a); if (v.oede === "nakit") await d.tahsil("bagsiz", v.tutar || 300, "2026-12-10"); if (v.oede === "cek") await d.cek("cek", v.tutar || 300, "2026-12-10"); if (v.kart) await d.kartTahsil("kartpara", "F", v.kart, "2026-12-10"); }
    d.gun("2026-12-11"); for (const [a, v] of Object.entries(V)) { sec(a); await d.tahsil("D", v.D, "2026-12-11", "debt"); }
    d.gun("2026-12-20"); for (const [a, v] of Object.entries(V)) if (v.once?.[0] === "2026-12-20") { sec(a); await d.iade("R", "F", "2026-12-20", v.once[1]); }
    d.gun("2027-01-02"); for (const [a, v] of Object.entries(V)) if (v.oede === "ocak") { sec(a); await d.tahsil("bagsiz", 300, "2027-01-02"); }
    d.gun("2027-01-03"); for (const [a, v] of Object.entries(V)) if (v.once?.[0] === "2027-01-03") { sec(a); await d.iade("R", "F", "2027-01-03", v.once[1]); }
    d.gun("2027-01-05"); const bak = async ad => { for (const a of Object.keys(V)) { sec(a); const o = await d.oku({ genis: false }); const w = (await d.api.post(d.at(W("whatsapp/targets")), { kind: "message", all: true, status: "all" })).data.recipients.find(x => x.id === d.C); d.yaz(`${a} ${ad}`, { bakiye: o.bakiye, gecikmis: o.gecikmis, kart: { "K-F": o.kart["K-F"] }, cariKart: o.cariKart, wa: w?.overdue?.amount ?? 0, F: o.fatura.F || null, R: o.fatura.R || null }); } };
    await bak("önce");
    if (kip === "devirli") { const r = await takas(d.api, { company: d.co }); if (r.job.state !== "done") throw new Error(`devir ${r.job.state} ${JSON.stringify(r.job.nedenler || r.job.error).slice(0, 900)}`); } else if (kip === "devirsiz-kilitli") await d.kilit("2026-12-31");
    await bak("devirden sonra");
    for (const [a, v] of Object.entries(V)) if (v.sonra) { sec(a); await d.iade("R", "F", "2027-01-05", v.sonra); } await bak("iadeler");
    for (const [a, v] of Object.entries(V)) { sec(a); if (v.oede === "cek") await d.is("karşılıksız", "post", W(`cheques/${d.n.cek}/actions`), { action: "bounce", date: "2027-01-05" }); else if (v.oede === "ocak") await d.sil("bagsiz"); } await bak("ödeme kalktı");
    d.gun("2027-04-05"); await bak("5 nisan");
  } catch (e) { console.log(JSON.stringify({ adim: "HATA", islem: d.kayit.splice(-5), hata: String(e.stack || e).slice(0, 1500) })); }
  await d.kapat().catch(() => {});
}
