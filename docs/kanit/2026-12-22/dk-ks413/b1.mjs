// (b) Z2'nin dışındaki yollar: iadenin Düzenle'si, kartın Düzenle'si (taksit tutarı / vade / ekle / Otomatik Dağıt), Kartı Kapat / Yeniden Aç, faturaya bağlı tahsilat, geri ödemeli iade, iade sonrası tahsilat Düzenle'si.
import { senaryo, T3, W } from "./ortak.mjs";
const kur = async (d, { D = 1000, bagsiz = 300, kart = 0 } = {}) => { await d.cari("B1"); await d.fatura("F", "2026-12-01", { taksit: T3 }); d.gun("2026-12-10"); if (bagsiz) await d.tahsil("bagsiz", bagsiz, "2026-12-10"); if (kart) await d.kartTahsil("kartpara", "F", kart, "2026-12-10"); d.gun("2026-12-11"); if (D) await d.tahsil("D", D, "2026-12-11", "debt"); d.gun("2027-01-10"); };
const kartOku = async d => (await d.api.get(d.at(W(`plans/${d.n["F.plan"]}`)))).data;
for (const kilit of [false, true]) for (const kart of [0, 150]) {
  const e = `${kilit ? "kilitli " : ""}kart ${kart}`;
  await senaryo(`iade Düzenle ${e}`, async d => {
    await kur(d, { kart }); if (kilit) await d.kilit("2026-12-31");
    await d.iade("R", "F", "2027-01-10", 1); await d.foto("iade 1"); await d.iadeDuzenle("R", "F", "2027-01-10", 3); await d.foto("→3"); await d.iadeDuzenle("R", "F", "2027-01-10", 2); await d.foto("→2");
    if (kilit) { await d.kilit(""); await d.foto("kilit kalktı"); await d.iadeDuzenle("R", "F", "2027-01-10", 3); await d.foto("kalktıktan sonra →3"); await d.kilit("2026-12-31"); await d.foto("yeniden kilit"); await d.iadeDuzenle("R", "F", "2027-01-10", 1); await d.foto("kilitte →1"); }
    await d.sil("bagsiz"); await d.foto("bağsız silindi"); await d.iptal("R"); await d.foto("iptal");
  });
}
await senaryo("kart Düzenle iadeden önce / sonra", async d => {
  await kur(d); let k = await kartOku(d);
  await d.is("t1 400", "put", W(`plans/${d.n["F.plan"]}/items/${k.items[0].id}`), { amount: "400", dueDate: "2027-02-10", note: "" }); await d.is("t3 200", "put", W(`plans/${d.n["F.plan"]}/items/${k.items[2].id}`), { amount: "200", dueDate: "2027-04-01", note: "" });
  await d.foto("düzenlendi"); await d.iade("R", "F", "2027-01-10", 2); await d.foto("iade 2"); k = await kartOku(d);
  await d.is("dağıt", "post", W(`plans/${d.n["F.plan"]}/distribute`), { count: 2, firstDue: "2027-03-01", everyMonths: 1 }); await d.foto("Otomatik Dağıt"); await d.is("taksit ekle", "post", W(`plans/${d.n["F.plan"]}/items`), { amount: "50", dueDate: "2027-06-01" }); await d.foto("ekle");
  await d.is("kart toplam", "put", W(`plans/${d.n["F.plan"]}`), { total: "500" }); await d.iade("R2", "F", "2027-01-10", 1); await d.foto("iade kalan"); await d.is("sil bagsiz", "get", W("plans")); await d.sil("bagsiz"); await d.foto("silindi"); await d.iptal("R"); await d.foto("R iptal"); await d.iptal("R2"); await d.foto("R2 iptal");
});
for (const kilit of [false, true]) for (const once of [true, false]) await senaryo(`Kartı Kapat ${once ? "iadeden önce" : "iadeden sonra"}${kilit ? " kilitli" : ""}`, async d => {
  await kur(d); if (once) await d.durumKart("F", "closed"); await d.foto("başta"); if (kilit) await d.kilit("2026-12-31"); await d.iade("R", "F", "2027-01-10", 2); await d.foto("iade 2"); if (!once) { await d.durumKart("F", "closed"); await d.foto("kapandı"); }
  await d.sil("bagsiz"); await d.foto("silindi"); await d.durumKart("F", "active"); await d.foto("yeniden açık"); await d.iade("R2", "F", "2027-01-10", 1); await d.foto("iade kalan"); await d.durumKart("F", "closed"); await d.foto("0 kart kapandı"); await d.durumKart("F", "active"); if (kilit) await d.kilit(""); await d.kartTahsil("yeni", "F", 100, "2027-01-10"); await d.foto("karta 100"); await d.iptal("R2"); await d.foto("R2 iptal"); await d.iptal("R"); await d.foto("R iptal");
});
await senaryo("faturaya bağlı tahsilat + geri ödemeli iade", async d => {
  await kur(d, { bagsiz: 0 }); await d.tahsil("bagli", 300, "2027-01-05", "in", { invoiceId: d.n.F }); await d.foto("bağlı 300"); await d.iade("R", "F", "2027-01-10", 3, { payment: { cash: [{ method: "cash", amount: 300 }], cheques: [], endorse: [], rest: "open" } }); await d.foto("geri ödemeli tam iade"); await d.sil("bagli"); await d.foto("bağlı silindi"); await d.iptal("R"); await d.foto("iptal");
});
await senaryo("bağsız + geri ödemeli iade", async d => { await kur(d); await d.iade("R", "F", "2027-01-10", 3, { payment: { cash: [{ method: "cash", amount: 300 }], cheques: [], endorse: [], rest: "open" } }); await d.foto("iade"); await d.sil("bagsiz"); await d.foto("silindi"); await d.iptal("R"); await d.foto("iptal"); });
await senaryo("iadeden sonra tahsilat Düzenle ve yeni tahsilat", async d => { await kur(d); await d.iade("R", "F", "2027-01-10", 2); await d.foto("iade 2"); const s = (await d.api.get(W(`accounts/${d.C}`))).data.ledger.find(l => l.note === "bagsiz");
  for (const a of ["100", "1700"]) { await d.is(`bağsız ${a}`, "put", W(`accounts/${d.C}/entries/${s.entryId || s.id}`), { kind: "in", amount: a, method: "cash", date: "2026-12-10", note: "bagsiz", cashForce: true, similarOk: true }); await d.foto(`bağsız ${a}`); }
  await d.iade("R2", "F", "2027-01-10", 1); await d.foto("iade kalan"); await d.sil("bagsiz"); await d.foto("silindi"); });
