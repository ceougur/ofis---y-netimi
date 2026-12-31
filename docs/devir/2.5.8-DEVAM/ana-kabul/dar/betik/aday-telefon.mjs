// Carinin telefon kutusunda iki numara: kabulde "Bu Müşteri Kayıtlı Olabilir" telefonla buluyor mu?
const A = process.env.AGAC; const { kur, T } = await import(`${A}/test/fixtures/teklif-258.mjs`);
const k = await kur({ time: "2027-01-10T09:00:00" }); const a = k.admin; const D = r => r.data.data ?? r.data;
const L = [{ name: "Mutfak dolabı", qty: 1, unit: "Adet", unitPrice: 30000, vatRate: 20 }];
const kayitli = [["Tek Numara", "0532 111 22 33"], ["İki Numara", "0533 444 55 66 / 0216 111 22 33"], ["Sabit Önce", "0216 222 33 44 - 0534 555 66 77"], ["Notlu", "0535 666 77 88 (eşi)"], ["Artılı", "+90 536 777 88 99"], ["Yabancı", "+49 1512 3456789 (2)"]];
for (const [ad, tel] of kayitli) await k.cari(ad, { phone: tel });
for (const [ad, tel] of [["A", "0532 111 22 33"], ["B", "0533 444 55 66"], ["C", "0534 555 66 77"], ["D", "05356667788"], ["E", "0536 777 88 99"], ["F", "+49 1512 3456789"], ["G", "0216 111 22 33"], ["H", "0533 444 55 66 / 0216 111 22 33"]]) {
  const t = D(await a.post(T, { kind: "offer", party: { name: `${ad} Firması`, phone: tel }, lines: L }));
  const r = await a.post(`${T}/${t.id}/accept`, { updatedAt: t.updatedAt });
  console.log(ad, tel, "→", r.status, r.status === 409 ? "ÖNERDİ: " + r.data.candidates.map(x => `${x.name} (${x.reasons.join("+")})`).join(", ") : `YENİ CARİ AÇILDI: ${D(r).account?.name} created=${D(r).account?.created}`);
}
await k.server.close();
