import { sirket } from "./b3.mjs"; import * as x from "./ortak.mjs";
const { kes, sorgu, at } = x; const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, kart, taksite, tahsilat, faturaya, iade, cek, karsiliksiz, dagit, once, elle, supheli, borcYaz } = ik;
const H = {
  A: [parcaliFatura("01.12", 1000, "20.01")],
  S: [parcaliFatura("01.12", 900, "20.01"), supheli("10.12", 800)],
  S2: [parcaliFatura("01.12", 900, "20.01"), supheli("10.12", 800)],
  K: [kart("01.12", 2, 300, "10.01")],
  I: [parcaliFatura("02.12", 500, "20.01"), iade("08.01", 0, 100)],
};
const bosOdeme = { cash: [], cheques: [], endorse: [], rest: "open" };
await sirket("cümleler", H, { sonra: async ({ yenile, oz, O, p, s, api, company }) => {
  const den = async (ad, f) => console.log(`\n-- ${ad}\n   ${await yenile(f)}`);
  // D4: durdurmaması gerekenler
  await den("D4 taksitli Aralık faturası oturumda", o => o.fatura(O.A.C, "2026-12-15", 1, { cash: [], rest: "installments", installments: { count: 2, firstDue: "2027-03-01", everyMonths: 1 } }));
  await den("D4 Kayıt Tarihi boş kart", o => o.ok("kart", o.api.post(o.w("plans"), { name: "Boş Tarihli", total: "100", accountId: O.A.C, mode: "auto", count: "1", firstDue: "2027-03-01", coversBalance: false })));
  await den("D4 carisiz kart, Aralık", o => o.ok("kart", o.api.post(o.w("plans"), { name: "Carisiz", registeredOn: "2026-12-20", total: "100", mode: "auto", count: "1", firstDue: "2027-03-01" })));
  await den("D4 Mevcut Borç kartı Aralık tarihli", o => o.borcKarti(O.A.C, "2026-12-20", 300, 2, "2027-03-01"));
  // D6: k-sonrası çeşitleri
  await den("aynı faturaya iki Ocak tahsilatı", async o => { for (const t of [100, 150]) await o.kayit(O.A.C, "in", t, "2027-01-09", { invoiceId: O.A.f[0].id }); });
  await den("çok kayıt (7) + stok/gider/fatura/kart tahsilatı", async o => {
    for (let i = 1; i <= 4; i += 1) await o.kayit(O.A.C, i % 2 ? "in" : "debt", i * 10, `2027-01-0${i}`);
    await o.fatura(O.A.C, "2027-01-05", 1, { rest: "open" }, { fiyat: 77 });
    await o.ok("taksit", o.api.post(o.w(`plans/${O.K.k[0]}/entries`), { kind: "in", amount: "55", method: "cash", date: "2027-01-03", similarOk: true, cashForce: true }));
    const r = await o.api.post(o.w("cash"), { kind: "out", amount: "33", date: "2027-01-02", description: "Kırtasiye", cashForce: true }); if (r.status !== 200) console.log("kasa", r.status, kes(r.data, 200));
  });
  await den("peşinli Ocak faturası (tek kayıt)", o => o.fatura(O.A.C, "2027-01-05", 1, { cash: [{ method: "cash", amount: 40 }], rest: "open" }, { fiyat: 100 }));
  await den("Aralık tahsilatının günü Ocak'a alınıyor", async o => { const r = await o.kayit(O.A.C, "in", 60, "2026-12-11"); const id = r.entry?.id || r.entryId || r.id; await o.ok("düzelt", o.api.put(o.w(`accounts/${O.A.C}/entries/${id}`), { kind: "in", amount: "60", date: "2027-01-11", note: "x", method: "cash", similarOk: true, cashForce: true })); });
  // D5: şüphelideki
  await den("şüpheli: fatura iptali", o => o.iptal(O.S.f[0].id));
  await den("şüpheli: iki cari + iadesi olan fatura iptali", async o => { await o.iptal(O.S.f[0].id); await o.iade(O.S2.C, { ...O.S2.f[0], arsiv: "" }, "2026-12-15", 50); await o.iptal(O.I.f[0].id); });
  await den("şüpheli: Aralık tahsilatı 400 (fatura işi yok)", o => o.kayit(O.S.C, "in", 400, "2026-12-20"));
  // önerilen adım: yeni yılda şüpheliyi azalt, sonra iade gir
  const { records } = await p.ok("sup", p.api.get(p.w(`accounts/${O.S.C}/doubtful`)));
  const rel = await p.api.post(p.w(`accounts/${O.S.C}/doubtful/${records[0].id}/release`), { date: "2027-02-20", amount: "800", reason: "other", note: "x" }); console.log("şüpheliden çıkar", rel.status, kes(rel.data, 150));
  try { await p.iade(O.S.C, O.S.f[0], "2027-02-20", 90); console.log("yeni yıl iadesi tamam", await oz()); } catch (e) { console.log("yeni yıl iadesi", e.message.slice(0, 300)); }
  await den("önerilen adımdan sonra Yenile (başka düzeltme)", o => o.kayit(O.A.C, "in", 10, "2026-12-20"));
  console.log(await oz());
  // ikinci kullanıcı: oturum sürerken yeni yıl
  const job = await x.yenileBaslat(api, company);
  const t = await p.api.post(p.w(`accounts/${O.A.C}/entries`), { kind: "in", amount: "20", date: "2027-02-20", note: "ikinci", method: "cash", similarOk: true, cashForce: true });
  console.log("oturum sürerken yeni yıla tahsilat:", t.status, kes(t.data, 350));
  const okuma = await p.api.get(p.w(`accounts/${O.A.C}`)); console.log("okuma", okuma.status, kes(okuma.data, 200));
  await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
} });
process.exit(0);
