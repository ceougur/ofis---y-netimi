// Yarıda kesilme: dondurma parça parça yavaşlatılır (kanca her parçada bekler; freezeBatchLines 4) → kilit yanıtı 5 sn'de döner, dondurma BEKLİYOR. Kâhin aynı zamanlamayla (aynı kanca).
import { existsSync, readdirSync, readFileSync, readlinkSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { DEPO, K, NOW, YIL, ac, acilislar, arsiv, arsivDosya, bitir, canli, dataDirOf, dondu, ekranlar, fark, karsilastir, kapat, kilitGor, kosular, liveOf, must, oturum, oturumda, read, restart, takas, veri, yaz, yenileBaslat, yurut, DEVIR_SOURCE_FILE } from "./ortak.mjs";
console.log("DEPO", DEPO, "TZ", process.env.TZ);
const kanca = { fn: null };
const yavas = () => { kanca.fn = f => (f === "batch" || f === "before-done" ? new Promise(r => setTimeout(r, 3200)) : undefined); };
const options = { __testFreezeHook: kanca, freezeBatchLines: 4 };
const uyku = ms => new Promise(r => setTimeout(r, ms));
export const kaynakDosya = side => { const bul = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? bul(path.join(d, e.name)) : e.name === "yenile-kaynak.sqlite" ? [path.join(d, e.name)] : [])); return bul(side.server.dataDir)[0] || ""; };
const fdler = () => readdirSync("/proc/self/fd").map(f => { try { return readlinkSync(`/proc/self/fd/${f}`); } catch { return ""; } }).filter(f => /yenile-(kaynak|taban)/.test(f));
const ozet = f => createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 16) + (existsSync(`${f}-wal`) ? `+wal${statSync(`${f}-wal`).size}` : "");
const kisa = f => kosular(f, false).runs.map(r => `${r.no}:${r.kind}/${r.state}/${r.t || "-"}/${r.l}`).join(" ");
const istek = (side, job, gun) => side.api.put(oturum("/api/admin/period-lock", side.company, job), { lockedUntil: gun });
const S = {
  async s1() {
    // dondurma sürerken kilit yeniden değişir; sonra hemen Bitir
    yavas(1200);
    const adim = [["kilit", "2026-10-31"], ["fiyat", "u1", 130], ["kilit", K], ["fiyat", "u1", 170], ["kilit", "2026-11-30"], ["gider", "2026-12-20"], ["fiyat", "u2", 61], ["kilit", K], ["fiyat", "u2", 77]];
    // iki tarafta da kilit beklenmez
    const kah = await ac(options), otu = await ac(options);
    kanca.fn = null; await veri(kah); await veri(otu);
    yavas(1200);
    const kd = await yurut(kah, adim, null, { bekle: false });
    console.log("  s1 kâhin son kilitten sonra bekleyen:", JSON.stringify((await kilitGor(kah)).freeze.pending));
    kanca.fn = null; await dondu(kah);
    const od = await takas(otu.api, { company: otu.company }); if (od.job.state !== "done") throw new Error("devir");
    const job = await yenileBaslat(otu.api, otu.company);
    yavas(1200);
    const os = await yurut(otu, adim, job, { bekle: false });
    const v = await kilitGor(otu, job); console.log("  s1 oturum Bitir'den hemen önce bekleyen:", JSON.stringify(v.freeze.pending));
    const kDosya = kosular(liveOf(kah, kah.company));
    const b = await bitir(otu.api, job); kanca.fn = null;
    const kt = await takas(kah.api, { company: kah.company });
    const kaynak = path.join(path.dirname(arsivDosya(otu)), DEVIR_SOURCE_FILE);
    console.log("  s1 kâhin koşuları", kisa(arsivDosya(kah)), "| oturum", kisa(kaynak));
    yaz("s1 dondurma sürerken kilit yeniden değişir + hemen Bitir", { kahinDevir: kt.job.state, oturumBitir: b.state, durumlar: os, nedenler: b.nedenler, farklar: { durum: fark(kd, os), kaynak: fark(kDosya, kosular(kaynak)), arsiv: fark(kosular(arsivDosya(kah)), kosular(arsivDosya(otu))), arsivEkran: fark(await ekranlar(kah, arsiv(kah)), await ekranlar(otu, arsiv(otu))), yeniEkran: fark(await ekranlar(kah, canli(kah), [K, "2027-01-05"]), await ekranlar(otu, canli(otu), [K, "2027-01-05"])), acilis: fark(acilislar(liveOf(kah, kah.company)), acilislar(liveOf(otu, otu.company))) } });
    console.log("  s1 açık dosya:", fdler().length);
  },
  async s2() {
    // aynı anda iki kilit; kilit + fiyat aynı anda; çift Bitir
    kanca.fn = null; const otu = await ac(options); await veri(otu); await takas(otu.api, { company: otu.company });
    const job = await yenileBaslat(otu.api, otu.company);
    yavas(300);
    await istek(otu, job, "2026-10-31");
    const iki = await Promise.all([istek(otu, job, K), istek(otu, job, "2026-11-30"), otu.api.put(oturum(`/api/workspace/stock/${otu.ids.u1}`, otu.company, job), { unitPrice: "155" })]);
    console.log("  s2 aynı anda K, 30.11, fiyat →", iki.map(r => `${r.status} ${r.data?.lockedUntil ?? r.data?.code ?? r.error ?? ""}`).join(" | "));
    const v = await dondu(otu, job); console.log("  s2 kilit", v.lockedUntil, "donmuş", v.frozenThrough, "bekleyen", v.freeze.pending, "|", kisa(kaynakDosya(otu)));
    const s = await must("integrity", otu.api.get(oturum("/api/workspace/ledger/integrity", otu.company, job))); console.log("  s2 oturumda Mutabakat:", s.ok, (s.failures || []).map(x => x.name || x.code).join(","));
    await istek(otu, job, K);
    const [b1, b2] = await Promise.all([1, 2].map(() => otu.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {})));
    console.log("  s2 çift Bitir:", b1.status, b2.status, b1.data?.code || b1.data?.state, b2.data?.code || b2.data?.state || b2.error);
    const { yenileBekle } = await import("./ortak.mjs"); const son = await yenileBekle(otu.api, job.id); console.log("  s2 sonuç", son.state, (son.nedenler || []).map(x => x.kod), "arşiv", kisa(arsivDosya(otu)), "açık dosya", fdler().length);
    kanca.fn = null; const ai = await must("arşiv integrity", otu.api.get(arsiv(otu)("/api/workspace/ledger/integrity"))); console.log("  s2 arşivde Mutabakat:", ai.ok);
  },
  async s3() {
    // dondurma sürerken Vazgeç; süre aşımı; sonra yeni oturum
    kanca.fn = null; const otu = await ac(options); await veri(otu); await takas(otu.api, { company: otu.company });
    const once = [ozet(arsivDosya(otu)), kisa(liveOf(otu, otu.company))];
    let job = await yenileBaslat(otu.api, otu.company); yavas(1200);
    await istek(otu, job, "2026-10-31"); const v = await istek(otu, job, K); console.log("  s3 bekleyen", JSON.stringify(v.data.freeze.pending), "fd", fdler().length);
    const t0 = Date.now(); const vz = await otu.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); console.log("  s3 Vazgeç", vz.status, vz.data.state, (vz.data.nedenler || []).map(x => x.kod), Date.now() - t0, "ms; kalan kopya:", kaynakDosya(otu) || "yok", "fd", fdler().length, "canlı aynı", vz.data.canli?.ayni ?? "-");
    const { __devirUygulamaTest } = await import(`${DEPO}/server/routes/devir.mjs`);
    __devirUygulamaTest.yenileSure = 9000;
    job = await yenileBaslat(otu.api, otu.company); await istek(otu, job, "2026-10-31"); await istek(otu, job, K);
    const { yenileBekle } = await import("./ortak.mjs"); const son = await yenileBekle(otu.api, job.id, x => !["running", "oturum"].includes(x.state)); __devirUygulamaTest.yenileSure = 0;
    console.log("  s3 süre aşımı", son.state, (son.nedenler || []).map(x => x.kod), "kalan", kaynakDosya(otu) || "yok", "fd", fdler().length);
    kanca.fn = null; console.log("  s3 arşiv + canlı koşular aynı:", JSON.stringify(once) === JSON.stringify([ozet(arsivDosya(otu)), kisa(liveOf(otu, otu.company))]));
    job = await yenileBaslat(otu.api, otu.company); await yurut(otu, [["kilit", "2026-10-31"], ["gider", "2026-11-05", 33], ["kilit", K]], job); const b = await bitir(otu.api, job); console.log("  s3 sonraki oturum Bitir:", b.state);
  },
  async s4() {
    // Bitir başka nedenle durur (oturumda Ocak satırı değişti); dondurma bekliyordu; yeniden açılan oturumda yazım yok; sürdür → kâhin
    kanca.fn = null; const kah = await ac(options), otu = await ac(options); await veri(kah); await veri(otu);
    const A = [["kilit", "2026-10-31"], ["fiyat", "u1", 130], ["kilit", K]], B = [["fiyat", "u1", 170], ["kilit", "2026-11-30"], ["gider", "2026-12-05", 21], ["fiyat", "u2", 66], ["kilit", K]];
    await yurut(kah, A); await yurut(kah, B); const kDosya = kosular(liveOf(kah, kah.company)); const kt = await takas(kah.api, { company: kah.company });
    await takas(otu.api, { company: otu.company }); const job = await yenileBaslat(otu.api, otu.company);
    yavas(1200); await yurut(otu, A, job, { bekle: false }); console.log("  s4 bekleyen", JSON.stringify((await kilitGor(otu, job)).freeze.pending));
    const { __devirUygulamaTest } = await import(`${DEPO}/server/routes/devir.mjs`); __devirUygulamaTest.boz = "yenile-kasa";
    const dur = await bitir(otu.api, job); console.log("  s4 1. Bitir:", dur.state, (dur.nedenler || []).map(x => x.kod));
    const f = kaynakDosya(otu); const k0 = kisa(f), o0 = ozet(f); await ekranlar(otu, oturumda(otu, job), [K]); await uyku(1500); console.log("  s4 yeniden açılan oturum:", k0, "| 1,5 sn okuma sonrası koşular aynı", k0 === kisa(f), "dosya", o0, ozet(f));
    __devirUygulamaTest.boz = "";
    kanca.fn = null; await yurut(otu, B, job); const b = await bitir(otu.api, job); console.log("  s4 2. Bitir:", b.state, (b.nedenler || []).map(x => `${x.kod} ${x.metin}`).join("; ").slice(0, 900)); const kaynak = path.join(path.dirname(arsivDosya(otu)), DEVIR_SOURCE_FILE);
    yaz("s4 durmuş Bitir → sürdür", { kahinDevir: kt.job.state, oturumBitir: b.state, durumlar: [], nedenler: b.nedenler, farklar: { kaynak: fark(kDosya, kosular(kaynak)), arsiv: fark(kosular(arsivDosya(kah)), kosular(arsivDosya(otu))), arsivEkran: fark(await ekranlar(kah, arsiv(kah)), await ekranlar(otu, arsiv(otu))), acilis: fark(acilislar(liveOf(kah, kah.company)), acilislar(liveOf(otu, otu.company))) } });
  },
  async s5() {
    // uçuştaki kilit isteği + hemen Bitir (kilit isteği süren dondurmanın durmasını beklerken oturum kapanır)
    kanca.fn = null; const otu = await ac(options); await veri(otu); await takas(otu.api, { company: otu.company });
    const job = await yenileBaslat(otu.api, otu.company); yavas(1200); await istek(otu, job, "2026-10-31"); await istek(otu, job, K);
    const ucus = istek(otu, job, "2026-11-30"); await uyku(60);
    const b = await bitir(otu.api, job); const u = await ucus; kanca.fn = null;
    console.log("  s5 uçuştaki kilit yanıtı:", u.status, JSON.stringify(u.data).slice(0, 300), "| Bitir", b.state, (b.nedenler || []).map(x => `${x.kod} ${x.metin}`).join("; ").slice(0, 600), "| fd", fdler().length);
    if (b.state === "done") { const ai = await must("arşiv integrity", otu.api.get(arsiv(otu)("/api/workspace/ledger/integrity"))); console.log("  s5 arşiv", kisa(arsivDosya(otu)), "Mutabakat", ai.ok); }
  },
  async s6() {
    // dondurma sürerken program kapanır; yeniden açılış
    kanca.fn = null; let otu = await ac(options); await veri(otu); await takas(otu.api, { company: otu.company });
    const once = [ozet(arsivDosya(otu)), kisa(liveOf(otu, otu.company))];
    const job = await yenileBaslat(otu.api, otu.company); yavas(1200); await istek(otu, job, "2026-10-31"); await istek(otu, job, K);
    const t0 = Date.now(); const yeni = await restart(otu, { whileClosed: () => console.log("  s6 kapandı", Date.now() - t0, "ms; fd", fdler().length) }); kanca.fn = null; await uyku(1500);
    const s2 = { ...otu, ...yeni, company: otu.company, ids: otu.ids, server: yeni.server };
    console.log("  s6 açıldı: kalan kopya", kaynakDosya(s2) || "yok", "| canlı + arşiv aynı", JSON.stringify(once) === JSON.stringify([ozet(arsivDosya(s2)), kisa(liveOf(s2, s2.company))]));
    const j2 = await yenileBaslat(s2.api, s2.company); await yurut(s2, [["kilit", "2026-10-31"], ["gider", "2026-11-05", 33], ["kilit", K]], j2); console.log("  s6 yeni oturum Bitir:", (await bitir(s2.api, j2)).state);
    await yeni.server.app.close();
  },
  async s7() {
    // kilit geri alındı, bayat satır TEMİZLİĞİ sürerken: (a) yeniden kilitle → 409 + neden; (b) hemen Bitir (temizlik yarıda; bekleyen koşu yok) → kâhin
    kanca.fn = null; const kah = await ac(options), otu = await ac(options); await veri(kah); await veri(otu);
    const A = [["kilit", "2026-05-31"], ["gider", "2026-08-05", 21], ["fiyat", "u1", 130]];
    await yurut(kah, A); await takas(kah.api, { company: kah.company });
    await takas(otu.api, { company: otu.company }); const job = await yenileBaslat(otu.api, otu.company);
    kanca.fn = f => (f === "purge" ? uyku(3500) : undefined);
    await yurut(otu, A, job, { bekle: false }); const v = await kilitGor(otu, job); console.log("  s7 temizlik", JSON.stringify(v.freeze.cleanup), "bekleyen", v.freeze.pending);
    const r = await istek(otu, job, "2026-10-31"); console.log("  s7 temizlik sürerken yeniden kilit:", r.status, r.data?.code || r.data?.lockedUntil, r.data?.error || "");
    const v2 = await kilitGor(otu, job); console.log("  s7 Bitir öncesi temizlik", JSON.stringify(v2.freeze.cleanup), "kilit", v2.lockedUntil); if (v2.lockedUntil !== "2026-05-31") await istek(otu, job, "2026-05-31");
    const b = await bitir(otu.api, job); kanca.fn = null; console.log("  s7 Bitir", b.state, (b.nedenler || []).map(x => `${x.kod} ${x.metin}`).join(";").slice(0, 600), "fd", fdler().length);
    console.log("  s7 fark:", JSON.stringify({ arsivSatir: fark(kosular(arsivDosya(kah)).satir.map(x => ({ ...x, run: 0 })), kosular(arsivDosya(otu)).satir.map(x => ({ ...x, run: 0 }))), arsivEkran: fark(await ekranlar(kah, arsiv(kah)), await ekranlar(otu, arsiv(otu))), acilis: fark(acilislar(liveOf(kah, kah.company)), acilislar(liveOf(otu, otu.company))) }).slice(0, 900));
  },
  async s8() {
    // kilit geri alındı, bayat satır TEMİZLİĞİ sürerken: hemen Bitir (temizlik yarıda; bekleyen koşu yok) → kâhin
    kanca.fn = null; const kah = await ac(options), otu = await ac(options); await veri(kah); await veri(otu);
    const A = [["kilit", "2026-05-31"], ["gider", "2026-08-05", 21], ["fiyat", "u1", 130]];
    await yurut(kah, A); await takas(kah.api, { company: kah.company });
    await takas(otu.api, { company: otu.company }); const job = await yenileBaslat(otu.api, otu.company);
    kanca.fn = f => (f === "purge" ? uyku(3500) : undefined);
    await yurut(otu, A, job, { bekle: false }); const v = await kilitGor(otu, job); console.log("  s8 temizlik", JSON.stringify(v.freeze.cleanup), "bekleyen", v.freeze.pending);
    const b = await bitir(otu.api, job); kanca.fn = null; console.log("  s8 Bitir", b.state, (b.nedenler || []).map(x => `${x.kod} ${x.metin}`).join(";").slice(0, 600), "fd", fdler().length);
    console.log("  s8 fark:", JSON.stringify({ arsivSatir: fark(kosular(arsivDosya(kah)).satir.map(x => ({ ...x, run: 0 })), kosular(arsivDosya(otu)).satir.map(x => ({ ...x, run: 0 }))), arsivEkran: fark(await ekranlar(kah, arsiv(kah)), await ekranlar(otu, arsiv(otu))), acilis: fark(acilislar(liveOf(kah, kah.company)), acilislar(liveOf(otu, otu.company))) }).slice(0, 900));
  },
};
for (const ad of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S)) { console.log(`\n== ${ad}`); try { await S[ad](); } catch (e) { console.log(`  ${ad} HATA`, e.stack.slice(0, 1200)); } kanca.fn = null; }
await kapat();
process.exit(0);
