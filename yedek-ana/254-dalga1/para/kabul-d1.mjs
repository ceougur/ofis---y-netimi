// D1 kabul: Şüpheli Alacaklar'a alınmış fatura devirli dosyada Açık Faturalar'da ve 'Kapatılacak Fatura'da (S-MSUX-1 = A). KURAL: devirli = devirsiz (S-KD3-3 = a).
// Aynı adımlar iki şirkette: DEVİRSİZ eş (31.12 kilitli) ve DEVİRLİ. Beklenen = elle hesap (EL); eş elle hesaptan ayrılırsa hücre HATA verir. Kullanım: KOK=<kök> node kabul-d1.mjs [--bugun]
import { ac, defter, say } from "./ortak.mjs";
const BUGUN_TUTMAZ = "S1a S1b S2a S2b S3a S3b S4a S4b S5a S5b S5c S6a S6b S7a S7b S7c S8a S8b S9a S9b S9ba S9bb S10a S10b S12a S12b S12c S13a S13b S13c S15a S15b S15c S14a S14b G1 G2 G3 G5".split(" ");
// X 3.600 (01.06, vade 01.07) · Y 2.400 (15.06, vade 01.08) · şüpheli kayıt 20.12.2026 · devir 05.01.2027 · okuma 20.01.2027
const g = "2027-01-10", XY = [["X", "2026-06-01", 3600, "2026-07-01"], ["Y", "2026-06-15", 2400, "2026-08-01"]], sup = (...t) => o => t.map(x => ["2026-12-20", d => d.supheli(o.C, x, "2026-12-20")]);
const H = {
  S1: { f: XY, s: sup(6000), ad: "iki faturanın tamamı şüpheli" },
  S2: { f: XY, s: sup(5000), ad: "Y'nin yalnız 1.400'ü şüpheli" },
  S3: { f: [["X", "2026-06-01", 500, "2026-07-01"], ["Y", "2026-06-01", 700, "2026-07-01"]], s: sup(1200), ad: "aynı vadeli iki fatura" },
  S4: { f: [["X", "2026-06-01", 1800, "2026-07-01"]], s: sup(1000, 800), ad: "tek fatura, iki şüpheli kayıt" },
  S5: { f: XY, s: sup(6000), sonra: o => [[g, d => d.kayit(o.C, "in", 1000, g, { invoiceId: o.hedef("Y") })]], ad: "Y'ye bağlı 1.000 tahsilat" },
  S6: { f: XY, s: sup(6000), sonra: o => [[g, d => d.kayit(o.C, "in", 1000, g)]], ad: "bağsız 1.000 tahsilat (S5'in ikizi)" },
  S7: { f: XY, s: sup(5000), sonra: o => [[g, d => d.kayit(o.C, "in", 2000, g, { invoiceId: o.hedef("Y") })]], ad: "kısmen şüpheli Y'ye bağlı 2.000" },
  S8: { f: XY, s: sup(6000), once: o => [["2027-01-04", d => d.kayit(o.C, "in", 1000, "2027-01-04", { invoiceId: o.Y.id })]], ad: "devirden ÖNCE Y'ye bağlı 1.000" },
  S9: { f: XY, s: sup(6000), sonra: o => [[g, d => d.iade(o.Y, g, 6)]], ad: "Y'ye 600 iade" },
  S9b: { f: XY, s: sup(6000), once: o => [["2027-01-04", d => d.iade(o.Y, "2027-01-04", 6)]], ad: "devirden ÖNCE Y'ye 600 iade" },
  S10: { f: [["X", "2026-06-15", 400, "2026-08-01"]], s: o => [["2026-06-01", d => d.kayit(o.C, "debt", 900, "2026-06-01")], ...sup(1300)(o)], ad: "Borç Yaz 900 + fatura 400, ikisi de şüpheli" },
  S11: { f: [], s: o => [["2026-06-01", async d => { o.k = await d.kart(o.C, "2026-06-01", 1000, 2, "2026-07-01", { coversBalance: false }); }], ...sup(1000)(o)], ad: "taksit kartı şüpheli" },
  S12: { f: XY, s: sup(6000), once: o => [["2027-01-04", async d => { o.A = await d.fatura(o.C, "2027-01-04", 1, 500, { kind: "purchase" }); }], ["2027-01-04", d => d.ok("Mahsup Et", "post", `invoices/${o.Y.id}/offsets`, { counterType: "invoice", counterId: o.A.id, amount: "500", date: "2027-01-04" })]], ad: "devirden ÖNCE Y'ye 500 Mahsup Et" },
  S13: { f: XY, s: sup(6000), sonra: o => [[g, async d => { o.A = await d.fatura(o.C, g, 1, 500, { kind: "purchase" }); }], [g, d => d.ok("Mahsup Et", "post", `invoices/${o.A.id}/offsets`, { counterType: o.devirli ? "entry" : "invoice", counterId: o.hedef("Y"), amount: "500", date: g })]], ad: "devirden sonra Y'ye 500 Mahsup Et" },
  S15: { f: [["X", "2026-06-15", 400, "2026-08-01"]], s: o => [["2026-06-01", async d => { o.k = await d.kart(o.C, "2026-06-01", 1000, 2, "2026-07-01", { coversBalance: false }); }], ...sup(1400)(o)], sonra: o => [[g, d => d.kayit(o.C, "in", 150, g, { invoiceId: o.hedef("X") })]], ad: "şüpheli kart 1.000 + şüpheli fatura 400; faturaya bağlı 150" },
  S14: { f: XY, s: sup(5000), sonra: o => [[g, d => d.iade(o.Y, g, 12)]], ad: "kısmen şüpheli Y'ye 1.200 iade" },
  D1: { f: XY, s: () => [], ad: "şüpheli kayıt YOK" },
  D2: { f: XY, s: () => [], sonra: o => [[g, d => d.kayit(o.C, "in", 1000, g, { invoiceId: o.hedef("Y") })]], ad: "şüpheli YOK, Y'ye bağlı 1.000" },
};
// EL: [Açık Faturalar satırları (Kalan), bakiye, gecikmiş (şüpheli hariç), şüpheli kuyruğu]
const EL = {
  S1: ["X 3600 · Y 2400", 6000, 0, 6000], S2: ["X 3600 · Y 2400", 6000, 1000, 5000], S3: ["X 500 · Y 700", 1200, 0, 1200], S4: ["X 1800", 1800, 0, 1800],
  S5: ["X 3600 · Y 1400", 5000, 0, 5000], S6: ["X 2600 · Y 2400", 5000, 0, 5000], S7: ["X 3600 · Y 400", 4000], S8: ["X 3600 · Y 1400", 5000, 0, 5000],
  S9: ["X 3600 · Y 1800", 5400, 0, 5400], S9b: ["X 3600 · Y 1800", 5400, 0, 5400], S10: ["X 400", 1300, 0, 1300], S11: ["", 1000, 0, 1000],
  S12: ["X 3600 · Y 1900", 5500], S13: ["X 3600 · Y 1900", 5500], S15: ["X 250", 1250, 0, 1250], S14: ["X 3600 · Y 1200", 4800], D1: ["X 3600 · Y 2400", 6000, 6000, 0], D2: ["X 3600 · Y 1400", 5000, 5000, 0],
};
async function kos(devirli) {
  const d = await ac("2026-01-02"), O = {}, sonuc = {}, hata = {};
  try {
    await d.sirket("Kabul Şirketi");
    const adim = []; const ekle = (h, l) => adim.push(...l.map(([gun, f]) => [gun, h, f]));
    for (const [h, t] of Object.entries(H)) {
      const o = (O[h] = { C: await d.cari(`Cari ${h}`), devirli }); o.hedef = ad => (devirli ? `devir-2026-kalem-inv:${o[ad].id}` : o[ad].id);
      ekle(h, t.f.map(([ad, gun, tutar, vade]) => [gun, async x => { o[ad] = await x.fatura(o.C, gun, tutar / 100, 100, { vade }); }])); ekle(h, t.s(o)); if (t.once) ekle(h, t.once(o));
    }
    const yur = async l => { for (const [gun, h, f] of l.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) { d.gun(gun); if (!hata[h]) try { await f(d); } catch (e) { hata[h] = e.message; } } };
    await yur(adim.splice(0)); d.gun("2027-01-05"); if (devirli) await d.devir(); else await d.kilit("2026-12-31");
    for (const [h, t] of Object.entries(H)) if (t.sonra) { if (devirli) for (const ad of ["X", "Y"]) if (O[h][ad]) O[h][ad].arsiv = `arsiv:2026:${O[h][ad].id}`; ekle(h, t.sonra(O[h])); }
    await yur(adim); d.gun("2027-01-20");
    const yas = await d.ok("Alacak Yaşlandırma", "get", "report-center/alacak-yaslandirma"), sayi = v => say(String(v).replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""));
    for (const h of Object.keys(H)) {
      if (hata[h]) { sonuc[h] = { hata: hata[h] }; continue; }
      const o = O[h], ad = no => ["X", "Y", "A"].find(x => o[x]?.no === no) || `?${no || "numarasız"}`;
      const diz = l => l.map(x => `${ad(x.no)} ${x.kalan}`).sort().join(" · "), af = (await d.acikFaturalar(o.C)).satir.filter(x => x.taraf === "Alacak (Satış)"), c = (await d.cariOku(o.C)).totals, y = yas.rows.find(r => r[0] === `Cari ${h}`);
      sonuc[h] = { af: diz(af), tutar: af.map(x => `${ad(x.no)} ${x.tutar} ${x.vade} ${x.gun}`).sort().join(" · "), sec: diz(await d.secici(o.C)), bak: c.balance, gec: c.overdueDebt, sup: c.doubtfulQueue, yas: y ? `90+ ${sayi(y[6])} faturasız ${sayi(y[7])} şüpheli ${sayi(y[8])} toplam ${sayi(y[10])}` : "satır yok" };
    }
    const ov = (await d.ok("Genel Bakış", "get", "overview")).invoices;
    sonuc.sirket = { h120: await d.hesap("120"), h128: await d.hesap("128"), ov: `${ov?.openSale}/${ov?.overdueSale}`, mut: await d.mutabakat(), ozet: (await d.acikFaturalar()).ozet[0][1] };
    if (!hata.S9) { const r = await d.ok("iade listesi", "get", `invoices?tab=all&status=issued&account=${O.S9b.C}&limit=50`); const i = (r.invoices || []).find(x => x.kind === "sale_return"), o = i ? await d.ok("iade oku", "get", `invoices/${i.id}`) : {}; sonuc.kunye = { v: `${o.originalNumber === O.S9b.Y.no ? "Y'nin numarası" : o.originalNumber || "yok"} ${o.originalDate || ""}`, ham: Object.entries(o).filter(([k]) => /orig|arch|ars/i.test(k)) }; }
    if (devirli && process.env.HAM) console.log(JSON.stringify(sonuc.kunye));
    if (process.env.HAM) console.log(devirli ? "DEVİRLİ" : "DEVİRSİZ", JSON.stringify(sonuc, null, 0).replace(/},/g, "},\n"));
  } catch (e) { sonuc.dur = e.message; } finally { await d.kapat(); }
  return sonuc;
}
const es = await kos(false), dv = await kos(true), D = defter();
const al = (r, h) => { if (r.dur) throw new Error(r.dur); if (r[h]?.hata) throw new Error(r[h].hata); return r[h]; };
for (const [h, t] of Object.entries(H)) {
  await D.hucre(`${h}a`, `Açık Faturalar — ${t.ad}`, () => { const e = al(es, h); if (e.af !== EL[h][0] || e.bak !== EL[h][1] || (EL[h][2] !== undefined && (e.gec !== EL[h][2] || e.sup !== EL[h][3]))) throw new Error(`devirsiz eş elle hesaptan ayrı: ${JSON.stringify(e)}`); return [EL[h][0], dv[h]?.hata ? `yapılamadı: ${dv[h].hata.slice(0, 120)}` : al(dv, h).af]; });
  await D.hucre(`${h}b`, `Kapatılacak Fatura — ${t.ad}`, () => [EL[h][0], dv[h]?.hata ? "yapılamadı" : al(dv, h).sec]);
  await D.hucre(`${h}c`, `bakiye / gecikmiş / şüpheli / yaşlandırma — ${t.ad}`, () => { const f = r => { const x = al(r, h); return `${x.bak}/${x.gec}/${x.sup} ${x.yas}`; }; const e = f(es); return [e, dv[h]?.hata ? "yapılamadı" : f(dv)]; });
}
const S = r => { if (r.dur) throw new Error(r.dur); return r.sirket; };
await D.hucre("G1", "bütün şirket: Açık Faturalar'ın Açık Alacak toplamı ve Genel Bakış açık / gecikmiş satış faturası", () => { const f = r => `${S(r).ozet} ${S(r).ov}`; return [f(es), f(dv)]; });
await D.hucre("G2", "bütün şirket: mizan 120 + 128 toplamı ve Mutabakat Testi", () => { const f = r => `${say(S(r).h120 + S(r).h128)} ${S(r).mut}`; return [f(es), f(dv)]; });
await D.hucre("G3", "bütün şirket: mizanda 120 / 128 ayrımı", () => { const f = r => `${S(r).h120} / ${S(r).h128}`; return [f(es), f(dv)]; });
await D.hucre("G4", "S9b: devirden önce yazılmış iadenin asıl fatura no / tarihi", () => ["Y'nin numarası 2026-06-15", S(dv) && dv.kunye.v]);
await D.hucre("G5", "S1: Fatura Tutarı, vade ve fatura tarihi sütunları", () => ["X 3600 01.07.2026 01.06.2026 · Y 2400 01.08.2026 15.06.2026", al(dv, "S1").tutar]);
process.exitCode = D.bitir(BUGUN_TUTMAZ);
