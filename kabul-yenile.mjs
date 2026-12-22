// D2 — Bitir'in TAMAMLANMASI gereken düzeltmeler TEK oturumda; sonuç = ikiz (aynı düzeltme devirden önce) + elle sayı; sonra düzeltmesiz ikinci yenileme.
import { defter } from "./ortak.mjs"; import { T, ac, cariYaz, duzeltmeOturumu, mizan } from "./ortak-y.mjs";
const D = defter(), S = {}, KIM = { A1: "taksitli 1.500, 500 tahsil, 300 iade", A2: "taksitli 1.000, 600 iade (Ocak taksiti biter)", A3: "tahsilatsız fatura iptali", A4: "300 tahsilatlı fatura iptali", A5: "Mevcut Borcu Taksitlendir 700, 400 iade", A7: "A1 + yeni yılda karttan 60 ve bağsız 40 tahsilat", A8: "kart notu değişikliği", A9: "elle borç 700 → 900" };
async function kur(yenile) {
  const d = await ac("2026-01-02"), O = {}; await d.sirket(yenile ? "Yenilenen" : "İkiz"); d.gun("2026-11-01");
  for (const h in KIM) O[h] = { C: await d.cari(`Cari ${h}`) };
  await d.ok("kasa açılışı", "post", "cash/opening", { amount: "5000", date: "2026-11-01" });
  d.gun("2026-12-01");
  for (const h of ["A1", "A7"]) O[h].f = await d.fatura(O[h].C, "2026-12-01", 5, 300, T(3, "2026-12-20"));
  O.A2.f = await d.fatura(O.A2.C, "2026-12-01", 5, 200, T(2, "2027-01-20")); O.A3.f = await d.fatura(O.A3.C, "2026-12-01", 3, 300, T(3, "2026-12-15")); O.A4.f = await d.fatura(O.A4.C, "2026-12-01", 3, 300, T(3, "2026-12-15"));
  O.A5.f = await d.fatura(O.A5.C, "2026-12-01", 7, 100, { vade: "2026-12-25" }); O.A8.f = await d.fatura(O.A8.C, "2026-12-01", 2, 250, T(2, "2027-01-20"));
  O.A9.b = await d.kayit(O.A9.C, "debt", 700, "2026-12-01");
  d.gun("2026-12-05"); O.A5.K = await d.kart(O.A5.C, "2026-12-05", 700, 2, "2027-01-15");
  d.gun("2026-12-16"); await d.kayit(O.A4.C, "in", 300, "2026-12-16");
  d.gun("2026-12-20"); for (const h of ["A1", "A7"]) await d.kayit(O[h].C, "in", 500, "2026-12-20");
  const iadeler = async s => { for (const [h, n] of [["A1", 1], ["A7", 1], ["A2", 3], ["A5", 4]]) await s.iade(O[h].f, "2026-12-30", n); await s.iptal(O.A3.f.id); await s.iptal(O.A4.f.id);
    const e = O.A9.b.entry?.id || O.A9.b.entryId || O.A9.b.id; await s.ok("borç düzelt", "put", `accounts/${O.A9.C}/entries/${e}`, { kind: "debt", amount: "900", date: "2026-12-01", note: "debt 700" }); };
  const kendi = { ok: d.ok, iade: d.iade, iptal: id => d.ok("iptal", "post", `invoices/${id}/cancel`, { reason: "düzeltme", force: true, cashForce: true, stockForce: true }) };
  d.gun("2026-12-31"); if (!yenile) await iadeler(kendi);
  d.gun("2027-01-05"); await d.devir(); d.gun("2027-01-06");
  { const c = await d.cariOku(O.A7.C), K = c.plans[0].id, r = await d.karttan(K, 60, "2027-01-06"); if (r.status > 299) throw new Error(`karttan ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); await d.kayit(O.A7.C, "in", 40, "2027-01-06"); }
  const oku = async (g, ad) => { d.gun(g); const s = {}; for (const h in O) s[h] = await cariYaz(d, O[h].C); s.mizan = await mizan(d); s.mut = await d.mutabakat(); (S[ad] ??= {})[g] = s; };
  if (yenile) {
    const s = await duzeltmeOturumu(d); await iadeler(s);
    // A8: kartın notu (para dışı değişiklik)
    { const c = await d.cariOku(O.A8.C), K = c.plans[0].id, k = (await s.ok("kart oku", "get", `plans/${K}`)); await s.ok("kart notu", "put", `plans/${K}`, { name: k.name, note: "Aralık notu", registeredOn: k.registeredOn, total: String(k.totals.total) }).catch(e => { S.notHata = String(e.message).slice(0, 200); }); O.A8.K = K; }
    // Oturumda girilip silinen Ocak kayıtları: iz kalır, para kalmaz.
    if (!process.env.OCAKSIZ) {
    const x = await s.kasa("out", 10, "2027-01-05", "yanlış gider"); await s.kasaSil(x);
    try { const c = await s.ok("çek", "post", "cheques", { direction: "in", instrument: "cheque", serialNo: "YN-1", bank: "Deneme", drawer: "Deneme", accountId: O.A9.C, amount: "90", issueDate: "2027-01-05", dueDate: "2027-03-05", allowDuplicate: true }); await s.ok("çek sil", "delete", `cheques/${c.id || c.cheque?.id}`, {}); } catch (e) { S.cekHata = String(e.message).slice(0, 200); }
    try { const r = await s.ok("şüpheli", "post", `accounts/${O.A9.C}/doubtful`, { amount: "100", date: "2027-01-05", reason: "other" }); await s.ok("şüpheli sil", "delete", `accounts/${O.A9.C}/doubtful/${r.record?.id || r.id}`, {}); } catch (e) { S.supHata = String(e.message).slice(0, 200); }
    }
    S.b1 = await s.bitir(); if (S.b1.durum !== "done") await s.vazgec().catch(() => {});
    await oku("2027-01-06", "y1"); await oku("2027-01-25", "y1"); await oku("2027-02-25", "y1");
    const n = (await d.kartOku(O.A8.K)); S.not = n.note || "";
    if (S.b1.durum === "done") { const s2 = await duzeltmeOturumu(d); S.b2 = await s2.bitir(); await oku("2027-02-25", "y2"); }
    S.arsiv = (await d.ok("kasa", "get", "cash?from=2027-01-01&to=2027-12-31")).entries?.map(e => `${e.kind} ${e.amount} ${e.description || ""}`).join(" ; ") || "";
  } else for (const g of ["2027-01-06", "2027-01-25", "2027-02-25"]) await oku(g, "ikiz");
  await d.kapat();
}
let HATA = null; try { await Promise.all([kur(false), kur(true)]); } catch (e) { HATA = e; }
const al1 = f => () => { if (HATA) throw HATA; return f(); };
await D.hucre("Y01", "Bitir tamam: iadeler, iptaller, kart notu, oturumda girilip silinen Ocak gideri / çeki / şüphelisi birlikte", al1(() => ["done", `${S.b1.durum}${S.b1.durum === "done" ? "" : ` ${S.b1.kod} ${S.b1.metin.slice(0, 260)}`}`]));
await D.hucre("Y02", "ön koşul: oturumdaki ek adımların hepsi yapıldı (not, çek, şüpheli)", al1(() => ["", [S.notHata, S.cekHata, S.supHata].filter(Boolean).join(" | ")]));
const ELLE = { A1: ["bak 700 gec 0 | 1200/700 [12-20:200:0 01-20:500:200 02-20:500:500]", "bak 700 gec 200"], A2: ["bak 400 gec 0 | 400/400 [02-20:400:400]", "bak 400 gec 0"], A3: ["bak 0 gec 0 | kart yok", "bak 0 gec 0"], A5: ["bak 300 gec 0 | 300/300 [02-15:300:300]", "bak 300 gec 0"], A9: ["bak 900 gec 900 | kart yok", "bak 900 gec 900"] };
for (const h in KIM) {
  if (ELLE[h]) { await D.hucre(`${h}e`, `${KIM[h]}: elle sayı (06.01)`, al1(() => [ELLE[h][0], S.y1["2027-01-06"][h]])); await D.hucre(`${h}g`, `${KIM[h]}: 25.01'de gecikmiş elle`, al1(() => [ELLE[h][1], S.y1["2027-01-25"][h].split(" | ")[0]])); }
  for (const g of ["2027-01-06", "2027-01-25", "2027-02-25"]) await D.hucre(`${h}i${g.slice(5, 7)}${g.slice(8)}`, `${KIM[h]}: ikizle aynı (${g})`, al1(() => [S.ikiz[g][h], S.y1[g][h]]));
}
await D.hucre("A7e", "yeni yıl tahsilatları (60 + 40) duruyor: bakiye 600", al1(() => ["bak 600", S.y1["2027-01-06"].A7.split(" gec")[0]]));
await D.hucre("A8n", "kart notu yeni yıla geçti", al1(() => ["Aralık notu", S.not]));
await D.hucre("M1", "mizan ikizle aynı (25.02)", al1(() => [S.ikiz["2027-02-25"].mizan, S.y1["2027-02-25"].mizan]));
await D.hucre("M2", "Mutabakat Testi temiz (ikiz ve yenilenen)", al1(() => ["temiz temiz", `${S.ikiz["2027-02-25"].mut} ${S.y1["2027-02-25"].mut}`]));
await D.hucre("K1", "silinen Ocak gideri yeni yıl kasasında yok", al1(() => [false, /yanlış gider/.test(S.arsiv)]));
await D.hucre("Z1", "düzeltmesiz ikinci Devri Yenile tamam", al1(() => ["done", S.b2?.durum || "koşulmadı"]));
await D.hucre("Z2", "ikinci yenilemeden sonra bütün cariler ve mizan aynı", al1(() => [S.y1["2027-02-25"], S.y2?.["2027-02-25"] || "yok"]));
process.exit(D.bitir([]));
