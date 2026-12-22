// D2 — oturumda geriye alınan Dönem Kilidi (Y12, Y13), kilit isteği ↔ Bitir yarışı (Y15), program kapanırken oturum dosyası (Y16).
// Kâhin: 'kilidi oturumda ELLE geri koyup Bitir' ikizi ile aynı sayılar. Kilit devirden önce 31.12'ye konmuş (müşterinin gerçek düzeni).
import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
import { defter } from "./ortak.mjs"; import { T, ac, cariYaz, duzeltmeOturumu, mizan } from "./ortak-y.mjs";
const D = defter(), S = {};
const dene = async (ad, f) => { try { S[ad] = await f(); } catch (e) { S[ad] = { HATA: String(e?.message || e).slice(0, 420) }; } };
const al1 = (ad, f) => () => { for (const a of [ad].flat()) if (S[a]?.HATA) throw new Error(`${a}: ${S[a].HATA}`); return f(...[ad].flat().map(a => S[a])); };
const bul = (dir, ad, L = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) bul(p, ad, L); else if (e.name === ad) L.push(p); } return L; };
const veriDizini = d => d.s.dataDir || d.s.app?.config?.dataDir || d.s.config?.dataDir;
const KAYNAK = "devir-kaynagi.sqlite";
const kilitOku = f => { const db = new DatabaseSync(f, { readOnly: true }); try { const r = db.prepare("SELECT value, updated_at FROM settings WHERE key = 'ledger.lockedUntil'").get(); return r ? `${r.value} @${r.updated_at}` : "kilit satırı yok"; } finally { db.close(); } };
async function kur(ad, { kilit = "2026-12-31" } = {}) {
  const d = await ac("2026-01-02"), O = {}; await d.sirket(ad); d.gun("2026-11-01");
  for (const h of ["Bir", "İki", "Üç"]) O[h] = { C: await d.cari(`Cari ${h}`) };
  await d.ok("kasa açılışı", "post", "cash/opening", { amount: "5000", date: "2026-11-01" });
  d.gun("2026-12-10"); O.Bir.b = await d.kayit(O.Bir.C, "debt", 640, "2026-12-10", { dueDate: "2026-12-20" });
  O["İki"].f = await d.fatura(O["İki"].C, "2026-12-10", 6, 200, T(3, "2026-12-20")); await d.kayit(O["İki"].C, "in", 250, "2026-12-10");
  O["Üç"].f = await d.fatura(O["Üç"].C, "2026-12-10", 4, 150, { vade: "2026-12-28" });
  d.gun("2027-01-05"); if (kilit) await d.kilit(kilit); d.gun("2027-01-08"); await d.devir(); return { d, O };
}
const oku = async (d, O) => { const L = []; for (const h of ["Bir", "İki", "Üç"]) L.push(`${h}: ${await cariYaz(d, O[h].C)}`); L.push(await mizan(d)); L.push(await d.mutabakat()); const c = await d.cariOku(O["İki"].C); L.push(`hareket ${(c.entries || []).map(e => `${e.kind}:${e.amount}:${e.date}`).join(",")}`); return L.join(" ## "); };
const elleKilit = (s, g) => s.ok("oturum kilidi", "put", "/api/admin/period-lock", { lockedUntil: g, force: true });
/** elle = kilit Bitir'den önce elle geri konur (kâhin); değilse program koyar. iade: 10.12 tarihli iade de girilir. */
async function geriAlinmis(ad, elle, iade) {
  const { d, O } = await kur(ad), s = await duzeltmeOturumu(d); await elleKilit(s, "2026-11-30");
  const e = O.Bir.b.entry?.id || O.Bir.b.entryId || (await d.cariOku(O.Bir.C)).entries?.find(x => Number(x.amount) === 640)?.id;
  const kart = await s.ok("cari", "get", `accounts/${O.Bir.C}`), kid = (kart.entries || []).find(x => Number(x.amount) === 640)?.id || e;
  await s.ok("borç düzelt", "put", `accounts/${O.Bir.C}/entries/${kid}`, { kind: "debt", amount: "715", date: "2026-12-10", note: "debt 640", dueDate: "2026-12-20" });
  if (iade) { await s.iade(O["İki"].f, "2026-12-10", 2); await s.iade(O["Üç"].f, "2026-12-10", 1); }
  if (elle) await elleKilit(s, "2026-12-31");
  const b = await s.bitir(); if (b.durum !== "done") await s.vazgec().catch(() => {});
  const L = []; for (const g of ["2027-01-08", "2027-01-25", "2027-03-01"]) { d.gun(g); L.push(await oku(d, O)); }
  const dosya = bul(veriDizini(d), KAYNAK); let kilit = ""; try { kilit = dosya.map(kilitOku).join(" | "); } catch (x) { kilit = `okunamadı ${x.message}`; }
  d.gun("2027-01-08"); let b2 = null; try { const s2 = await duzeltmeOturumu(d); b2 = await s2.bitir(); } catch (x) { b2 = { durum: String(x.message).slice(0, 200) }; }
  const L2 = await oku(d, O); await d.kapat(); return { b, L, kilit, dosya: dosya.map(x => path.basename(x)), b2, L2 };
}
await Promise.all([
  dene("aElle", () => geriAlinmis("Kilit", true, false)), dene("aProg", () => geriAlinmis("Kilit", false, false)),
  dene("bElle", () => geriAlinmis("Kilit", true, true)), dene("bProg", () => geriAlinmis("Kilit", false, true)),
  // Y13: kilide dokunulmamış oturum — ayar satırının damgası değişmez
  dene("dokunma", async () => { const { d } = await kur("Dokunma"); const s = await duzeltmeOturumu(d); const once = bul(veriDizini(d), "yenile-taban.sqlite").map(kilitOku).join(" | "); if (!once) throw new Error("ön koşul: oturumun taban dosyası bulunamadı"); const b = await s.bitir(); const sonra = bul(veriDizini(d), KAYNAK).map(kilitOku).join(" | "); await d.kapat(); return { b, once, sonra }; }),
  // Y15: kilit isteği ile Bitir aynı anda (beş deneme)
  dene("yaris", async () => {
    const { d } = await kur("Yarış"), K = []; const bekle = ms => new Promise(r => setTimeout(r, ms));
    // Kilit isteği Bitir'den ÖNCE yola çıkar (oturum kapanırken beklemede yakalansın), bir istek de Bitir'le aynı anda; ara her turda büyür.
    for (let i = 0; i < 7; i++) {
      const s = await duzeltmeOturumu(d);
      const iste = g => s.ham("put", "/api/admin/period-lock", { lockedUntil: g, force: true }).then(r => `${r.status}${r.status > 299 ? `:${r.data?.code || ""}:${r.data?.error || r.error || ""}` : `=${r.data?.lockedUntil}`}`, e => `kopuk:${e.message}`);
      const ilk = iste("2026-11-30"); await bekle(i * 9);
      const b = s.bitir(), ikinci = iste("2026-10-31");
      K.push(`#${i}`, await ilk, await ikinci); const x = await b; K.push(`bitir:${x.durum}${x.kod ? `:${x.kod}` : ""}`); if (x.durum !== "done") await s.vazgec().catch(() => {});
      const kilit = bul(veriDizini(d), KAYNAK).map(kilitOku).join(" | ").split(" @")[0]; K.push(`kilit:${kilit}`);
    }
    await d.kapat(); return { K };
  }),
  // Bitir durduktan sonra oturum açık kalır: kilit yeniden değiştirilebilir, engel kaldırılınca Bitir tamamlanır.
  dene("durunca", async () => {
    const { d, O } = await kur("Durunca"), s = await duzeltmeOturumu(d); await elleKilit(s, "2026-11-30");
    await s.ok("ocak kaydı", "post", `accounts/${O.Bir.C}/entries`, { kind: "in", amount: "40", date: "2027-01-04", method: "cash", cashForce: true, similarOk: true });
    const b1 = await s.bitir(); const r = await s.ham("put", "/api/admin/period-lock", { lockedUntil: "2026-11-30", force: true });
    const c = await s.ok("cari", "get", `accounts/${O.Bir.C}`), e = (c.entries || []).find(x => Number(x.amount) === 40 && x.date === "2027-01-04");
    const sil = await s.ham("del", `/api/workspace/accounts/${O.Bir.C}/entries/${e?.id}?cashForce=1`, {}); const b2 = await s.bitir(); if (b2.durum !== "done") await s.vazgec().catch(() => {});
    await d.kapat(); return { b1, r: `${r.status} ${r.data?.lockedUntil || r.data?.error || ""}`, sil: `${sil.status}${sil.status > 299 ? ` ${JSON.stringify(sil.data).slice(0, 200)}` : ""}`, b2 };
  }),
  // Y16: oturum açıkken program kapanır → oturum dosyasına açık tutamak kalmaz
  dene("kapanis", async () => { const { d } = await kur("Kapanış"); const veriYolu = fs.realpathSync(veriDizini(d)); const s = await duzeltmeOturumu(d); await s.ok("kasa oku", "get", "cash?from=2026-12-01&to=2026-12-31"); const fd = () => fs.readdirSync("/proc/self/fd").map(n => { try { return fs.readlinkSync(`/proc/self/fd/${n}`); } catch { return ""; } }).filter(x => x.includes("yenile-kaynak") && x.startsWith(veriYolu)); const once = fd().length; await d.kapat(); await new Promise(r => setTimeout(r, 300)); return { once, sonra: fd().length }; }),
]);
const kod = b => (b ? (b.durum === "done" ? "tamam" : `${b.durum} ${b.kod || ""} ${(b.metin || "").slice(0, 200)}`) : "koşulmadı");
await D.hucre("K1", "kilit 30.11'e alınıp 10.12 borcu 715 yapıldı, kilit geri konmadan Bitir: tamam", al1("aProg", s => ["tamam", kod(s.b)]));
for (const [i, g] of ["08.01", "25.01", "01.03"].entries()) await D.hucre(`K2.${i + 1}`, `(a) sayılar 'elle geri koyup Bitir' ile aynı (${g})`, al1(["aElle", "aProg"], (e, p) => [e.L[i], p.L[i]]));
await D.hucre("K3", "(a) elle sayı: Cari Bir 715 borçlu", al1("aProg", s => [true, /Bir: bak 715 /.test(s.L[0])]));
await D.hucre("K4", "(b) 10.12 tarihli iadelerle: tamam", al1("bProg", s => ["tamam", kod(s.b)]));
for (const [i, g] of ["08.01", "25.01", "01.03"].entries()) await D.hucre(`K5.${i + 1}`, `(b) sayılar elle ile aynı (${g})`, al1(["bElle", "bProg"], (e, p) => [e.L[i], p.L[i]]));
await D.hucre("K6", "(b) elle sayı: Cari İki 1.200 − 250 − 400 = 550, Cari Üç 600 − 150 = 450", al1("bProg", s => ["true true", `${/İki: bak 550 /.test(s.L[0])} ${/Üç: bak 450 /.test(s.L[0])}`]));
await D.hucre("K7", "saklanan oturum kaynağının kilidi 31.12 (elle ve program aynı)", al1(["bElle", "bProg"], (e, p) => ["2026-12-31 2026-12-31", `${e.kilit.split(" @")[0]} ${p.kilit.split(" @")[0]}`]));
await D.hucre("K8", "ardından düzeltmesiz ikinci Devri Yenile tamam, sayılar aynı", al1("bProg", s => [`tamam ${s.L[0]}`, `${kod(s.b2)} ${s.L2}`]));
await D.hucre("N1", "kilide dokunulmamış oturum: Bitir tamam, kilit satırı bayt bayt aynı", al1("dokunma", s => [`tamam ${s.once}`, `${kod(s.b)} ${s.sonra}`]));
await D.hucre("R1", "kilit isteği ↔ Bitir: 500 yok, kopuk bağlantı yok", al1("yaris", s => ["", s.K.filter(x => /^5\d\d|kopuk/.test(x)).join(" ; ")]));
await D.hucre("R2", "reddedilen kilit isteğinin açık cümlesi var", al1("yaris", s => ["", s.K.filter(x => /^4\d\d/.test(x) && !/[çğıöşüÇĞİÖŞÜ]/.test(x)).join(" ; ")]));
await D.hucre("R3", "Bitir'den sonra saklanan kaynağın kilidi hep 31.12", al1("yaris", s => ["", s.K.filter(x => /^kilit:/.test(x) && x !== "kilit:2026-12-31").join(" ; ")]));
await D.hucre("R4", "Bitir durunca oturumda kilit yine değiştirilebilir", al1("durunca", s => ["oturum k-sonrasi · 200 2026-11-30", `${s.b1.durum} ${String(s.b1.kod || "").replace("yenile:", "")} · ${s.r}`]));
await D.hucre("R5", "engel kaldırılınca Bitir tamam", al1("durunca", s => ["200 tamam", `${s.sil} ${kod(s.b2)}`]));
await D.hucre("F1", "ön koşul: oturum açıkken dosya açık", al1("kapanis", s => [true, s.once > 0]));
await D.hucre("F2", "program kapanınca oturum dosyasına açık tutamak yok", al1("kapanis", s => [0, s.sonra]));
for (const k in S) if (S[k]?.K) console.log(`  yarış: ${S[k].K.map(x => x.slice(0, 170)).join(" ; ")}`);
if (S.bProg?.kilit) console.log(`  kilit satırı: ${S.bProg.dosya.join(",")} ${S.bProg.kilit.slice(0, 300)}`);
process.exit(D.bitir([]));
