// Rastgele düzeltme oturumları. node fuz.mjs <ilk tohum> <adet>
import { ac, acEski, devret, kapat, vadeli, oturumAc, vazgec, hal, icTutarlilik, canli, arsiv, fark, read, Y, K, iletiDenetimi } from "./ortak.mjs";
import { appendFileSync } from "node:fs";
const [ilk, adet] = [Number(process.argv[2] || 1), Number(process.argv[3] || 1)];
const CIKTI = process.env.CIKTI || "/root/destek-ortam/dk-yenile/fuz.log";
const yaz = s => { console.log(s); appendFileSync(CIKTI, s + "\n"); };
const rng = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const say = { oturum: 0, gecti: 0, durdu: 0, gerial: 0, uyusmaz: 0, hata: 0 };
const kodlar = {};
// D: bir kurulumun kimlikleri. Hücre türleri: F (taksitli fatura), B (açık fatura + borç kartı), M (elle kart), G (borç kaydı).
async function taban(p, plan) {
  const { api, ok, w } = p; const D = { h: [], x: {} };
  await ok("kasa", api.post(w("cash/opening"), { amount: "50000", date: "2026-01-01" }));
  await ok("bk", api.post(w("bank/setup/dismiss"), {}));
  D.banka = (await ok("banka", api.post(w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Ziraat", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "1000", confirmed: true } }))).id;
  D.pos = (await ok("POS", api.post(w("bank/pos"), { name: "Uzun", bankAccountId: D.banka, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 15, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }))).pos.id;
  D.urun = (await ok("ürün", api.post(w("stock"), { name: "Ürün", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
  await ok("giriş", api.post(w(`stock/${D.urun}/moves`), { pay: "none", note: "giriş", kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01" }));
  for (const [i, c] of plan.entries()) {
    const h = { ad: `${c.t}${i} Carisi`, t: c.t }; h.C = await p.cari(h.ad);
    if (c.t === "F") { h.f = await p.fatura(h.C, "2026-12-01", c.qty, vadeli(c.n, c.vade), { fiyat: 100 }); h.plan = await p.kartOf(h.C); }
    if (c.t === "B") { h.f = await p.fatura(h.C, "2026-12-01", c.qty, { cash: [], rest: "open" }, { fiyat: 100, vade: "2026-12-01" }); h.plan = await p.borcKarti(h.C, "2026-12-02", c.qty * 100, c.n, c.vade); }
    if (c.t === "M") h.plan = await p.kart(h.C, "2026-12-03", c.qty * 100, c.n, c.vade);
    if (c.t === "G") h.borc = (await p.kayit(h.C, "debt", c.qty * 100, "2026-12-05")).entryId;
    if (c.tah) h.tah = await p.tahsilat(h.C, c.tah, "2026-12-20", {});
    if (c.ocak && h.plan) await p.kartTahsilat(h.plan, c.ocak, "2027-01-02");
    D.h.push(h);
  }
  for (const h of D.h) if (h.t === "M") h.cek = await p.cek(h.C, 77, "2026-12-10", "2027-03-05", `T${h.ad}`);
  D.ocakGider = await p.gider(25, "2027-01-05");
  return D;
}
const bul = (it, a) => { const i = a.seq === undefined ? it[a.k % it.length] : it.find(x => x.seq === a.seq); if (!i) throw new Error("taksit yok"); a.seq = i.seq; return i; };
// Adımlar: uygula(p, D, a) → geri alma (ya da null = geri alınamaz).
const ADIM = {
  iade: async (p, D, a) => { const h = D.h[a.c]; const id = await p.iade(h.C, h.f, a.gun, a.qty); return () => p.iptal(id); },
  yiade: async (p, D, a) => { const h = D.h[a.c]; await p.iade(h.C, { ...h.f, arsiv: `arsiv:2026:${h.f.id}` }, a.gun, a.qty); return null; },
  iptal: async (p, D, a) => { await p.iptal(D.h[a.c].f.id); return null; },
  kartAd: async (p, D, a) => { const h = D.h[a.c]; const k = await p.kartHam(h.plan); await p.kartYaz(h.plan, { [a.alan]: a.deger }); return () => p.kartYaz(h.plan, { [a.alan]: k[a.alan] }); },
  vade: async (p, D, a) => { const h = D.h[a.c]; const it = (await p.items(h.plan)); const i = bul(it, a); await p.taksitYaz(h.plan, i, { dueDate: a.gun }); return async () => p.taksitYaz(h.plan, (await p.items(h.plan)).find(x => x.id === i.id), { dueDate: i.dueDate }); },
  taksitNot: async (p, D, a) => { const h = D.h[a.c]; const it = (await p.items(h.plan)); const i = bul(it, a); await p.taksitYaz(h.plan, i, { note: a.deger }); return async () => p.taksitYaz(h.plan, (await p.items(h.plan)).find(x => x.id === i.id), { note: i.note }); },
  vadeGitGel: async (p, D, a) => { const h = D.h[a.c]; const it = (await p.items(h.plan)); const i = bul(it, a); await p.taksitYaz(h.plan, i, { dueDate: "2027-06-06" }); await p.taksitYaz(h.plan, (await p.items(h.plan)).find(x => x.id === i.id), { dueDate: i.dueDate }); return async () => {}; },
  dagit: async (p, D, a) => { await p.dagit(D.h[a.c].plan, a.n, a.gun); return null; },
  bol: async (p, D, a) => { const h = D.h[a.c]; const it = (await p.items(h.plan)); const i = bul(it, a); const y = Math.floor(i.amount / 2); if (y < 1) return async () => {}; await p.taksitYaz(h.plan, i, { amount: String(Math.round((i.amount - y) * 100) / 100) }); await p.taksitEkle(h.plan, a.gun, y); return null; },
  tahSil: async (p, D, a) => { const h = D.h[a.c]; await p.kayitSil(h.C, h.tah); h.tah = ""; return null; },
  tahDuz: async (p, D, a) => { const h = D.h[a.c]; await p.kayitDuzelt(h.C, h.tah, "in", a.tutar, "2026-12-20"); return null; },
  tahsil: async (p, D, a) => { const h = D.h[a.c]; const id = await p.tahsilat(h.C, a.tutar, a.gun, a.ek || {}); return () => p.kayitSil(h.C, id); },
  kartTah: async (p, D, a) => { const h = D.h[a.c]; const it = a.k === undefined ? null : (await p.items(h.plan)); await p.kartTahsilat(h.plan, a.tutar, a.gun, it ? bul(it, a).id : ""); return null; },
  borcDuz: async (p, D, a) => { const h = D.h[a.c]; await p.kayitDuzelt(h.C, h.borc, "debt", a.tutar, "2026-12-05"); return null; },
  borc: async (p, D, a) => { const h = D.h[a.c]; const id = (await p.kayit(h.C, "debt", a.tutar, a.gun)).entryId; return () => p.kayitSil(h.C, id); },
  gider: async (p, D, a) => { const id = await p.gider(a.tutar, a.gun); return () => p.giderSil(id); },
  giderGitGel: async (p, D, a) => { await p.giderSil(await p.gider(a.tutar, a.gun)); return async () => {}; },
  giderAralikOcakSil: async (p, D, a) => { const id = await p.gider(a.tutar, K); await p.giderDuzelt(id, a.tutar, "2027-01-04"); await p.giderSil(id); return async () => {}; },
  cekGitGel: async (p, D, a) => { await p.cekSil(await p.cek(D.h[a.c].C, 120, a.gun, "2027-03-01", a.no)); return async () => {}; },
  cek: async (p, D, a) => { const id = await p.cek(D.h[a.c].C, 120, a.gun, "2027-03-01", a.no); return () => p.cekSil(id); },
  posGitGel: async (p, D, a) => { const h = D.h[a.c]; await p.kayitSil(h.C, await p.tahsilat(h.C, 90, a.gun, { method: "card", posId: D.pos, posInstallments: 1 })); return async () => {}; },
  pos: async (p, D, a) => { const h = D.h[a.c]; const id = await p.tahsilat(h.C, 90, a.gun, { method: "card", posId: D.pos, posInstallments: 1 }); return () => p.kayitSil(h.C, id); },
  bankaTah: async (p, D, a) => { const h = D.h[a.c]; const id = await p.tahsilat(h.C, a.tutar, a.gun, { method: "bank", bankAccountId: D.banka }); return () => p.kayitSil(h.C, id); },
  supheliGitGel: async (p, D, a) => { const h = D.h[a.c]; const s = await p.supheli(h.C, 10, a.gun); await p.ok("şs", p.api.del(p.w(`accounts/${h.C}/doubtful/${s.record.id}`))); return async () => {}; },
  cariYaz: async (p, D, a) => { const h = D.h[a.c]; const c = await p.ok("cari", p.api.get(p.w(`accounts/${h.C}`))); await p.cariYaz(h.C, { [a.alan]: a.deger }); return () => p.cariYaz(h.C, { [a.alan]: c[a.alan] || "" }); },
  yeniCari: async (p, D, a) => { const h = { ad: a.ad, t: "F" }; h.C = await p.cari(a.ad); h.f = await p.fatura(h.C, a.gun, a.qty, vadeli(a.n, a.vade), { fiyat: 100 }); h.plan = await p.kartOf(h.C); D.h[a.c] = h; return null; },
  faturaDuz: async (p, D, a) => { const h = D.h[a.c]; await p.ok("fatura düzenle", p.api.post(p.w(`invoices/${h.f.id}/edit`), { kind: "sale", accountId: h.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: a.qty, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cheques: [], endorse: [], ...vadeli(a.n, a.vade) }, force: true, cashForce: true })); return null; },
  stok: async (p, D, a) => { await p.ok("stok", p.api.post(p.w(`stock/${D.urun}/moves`), { pay: "none", note: "ç", kind: "out", qty: "1", date: a.gun })); return null; },
  urunAd: async (p, D, a) => { const u = await p.ok("ü", p.api.get(p.w(`stock/${D.urun}`))); const q = u.item || u; const yz = ek => p.ok("ürün yaz", p.api.put(p.w(`stock/${D.urun}`), { name: q.name, unit: q.unit, minQty: q.minQty ?? "", unitPrice: q.unitPrice ?? "", note: q.note || "", ...ek })); await yz({ note: a.deger }); return () => yz({ note: q.note || "" }); },
  cekNot: async (p, D, a) => { const h = D.h[a.c]; const c = await p.ok("ç", p.api.get(p.w(`cheques/${h.cek}`))); const q = c.cheque || c; const yz = note => p.ok("çek yaz", p.api.put(p.w(`cheques/${h.cek}`), { direction: q.direction, instrument: q.instrument, accountId: q.accountId, amount: String(q.amount), issueDate: q.issueDate, dueDate: q.dueDate, serialNo: q.serialNo, bank: q.bank, note })); await yz(a.deger); return () => yz(q.note || ""); },
  kartKapat: async (p, D, a) => { await p.kartYaz(D.h[a.c].plan, { status: "closed" }); return () => p.kartYaz(D.h[a.c].plan, { status: "active" }); },
};
const KART = new Set(["iade", "iptal", "kartAd", "vade", "taksitNot", "dagit", "bol", "kartKapat", "faturaDuz"]);
async function tohum(seed) {
  const r = rng(seed); const sec = a => a[Math.floor(r() * a.length)]; const tam = (a, b) => a + Math.floor(r() * (b - a + 1));
  const plan = Array.from({ length: 10 }, (_, i) => { const t = i < 5 ? "F" : i < 7 ? "B" : i < 9 ? "M" : "G"; const qty = tam(4, 14); return { t, qty, n: tam(2, 4), vade: sec(["2026-12-15", "2027-01-15", "2027-02-10"]), tah: t !== "G" && r() < 0.35 ? tam(1, qty - 1) * 50 : 0, ocak: t !== "G" && r() < 0.2 ? 40 : 0 }; });
  const ESKI = process.env.ESKI || "";
  const s = ESKI ? await acEski(ESKI) : await ac(); const D = await taban(s.p, plan);
  const KILIT = process.env.KILIT === "1"; const ac30 = (pp) => pp.ok("kilit aç", pp.api.put(pp.kilitYolu || Y.oturum("/api/admin/period-lock", s.company, pp.job), { lockedUntil: "2026-11-30", force: true }));
  if (KILIT) await s.p.kilit(K);
  await devret(s); if (ESKI) await s.yukselt(); const p = s.p;
  const log = { aralik: [], ocak: [] }; let no = 0;
  const aralik = c => {
    const h = D.h[c]; const t = h.t; const gun = sec([K, "2026-12-20", "2026-12-28"]);
    const s = ["cariYaz", "tahsil", "giderGitGel", "giderAralikOcakSil", "posGitGel", "cekGitGel", "bankaTah", "supheliGitGel", "gider"];
    if (h.plan) s.push("kartAd", "kartAd", "vade", "vade", "dagit", "bol", "taksitNot", "vadeGitGel", "kartTah");
    s.push("urunAd"); if (h.plan) s.push("kartKapat"); if (h.cek) s.push("cekNot");
    if (h.f) s.push("iade", "iade", "iade", "iade", "iade", "iptal", "faturaDuz");
    if (t === "G") s.push("borcDuz", "borcDuz", "borc", "stok");
    if (h.tah) s.push("tahSil", "tahDuz");
    if (r() < 0.05) return { t: sec(["pos", "cek"]), c, gun, no: `C${seed}-${++no}` };
    if (r() < 0.12) return { t: "yeniCari", c: D.h.length, ad: `Yeni${++no} Carisi`, gun: K, qty: tam(3, 9), n: tam(2, 4), vade: sec(["2027-01-15", "2027-02-20"]) };
    const a = { t: sec(s), c, gun, k: tam(0, 3), qty: tam(1, plan[c]?.qty || 4), n: tam(2, 5), vade: "2027-01-20", tutar: tam(1, 8) * 25, no: `C${seed}-${++no}` };
    if (["giderGitGel", "posGitGel", "cekGitGel", "supheliGitGel"].includes(a.t) && r() < 0.8) a.gun = "2027-01-04";
    if (a.t === "gider" && r() < 0.3) a.gun = "2027-01-04";
    if (["vade", "dagit", "bol"].includes(a.t)) a.gun = sec(["2027-02-25", "2027-04-05", "2026-12-29", "2027-01-25"]);
    if (a.t === "kartAd") { a.alan = sec(["name", "note", "phone"]); a.deger = a.alan === "phone" ? "05321112233" : `Aralık ${no}`; }
    if (a.t === "cariYaz") { a.alan = sec(["note", "phone"]); a.deger = a.alan === "phone" ? "05329998877" : `Not ${no}`; }
    if (["taksitNot", "urunAd", "cekNot"].includes(a.t)) a.deger = `tn${no}`;
    if (a.t === "kartTah" ) delete a.k;
    return a;
  };
  const ocakta = c => {
    const h = D.h[c]; const s = ["cariYaz", "tahsil", "gider", "urunAd"]; if (h.plan) s.push("vade", "dagit", "bol", "taksitNot", "kartAd", "kartKapat", "kartTah", "kartTahK", "kartTahK", "vadeGitGel", "vadeGitGel");
    if (h.f) s.push("yiade", "yiade", "yiade"); let t = sec(s); const a = { qty: tam(1, 2), t: t === "kartTahK" ? "kartTah" : t, c, gun: sec(["2027-01-03", "2027-01-05"]), k: tam(0, 3), n: tam(2, 5), tutar: tam(1, 5) * 10 };
    if (["vade", "dagit", "bol"].includes(t)) a.gun = sec(["2027-03-03", "2027-05-05"]);
    if (t === "kartTah") delete a.k;
    if (t === "kartAd") { a.alan = sec(["name", "note", "phone"]); a.deger = a.alan === "phone" ? "05320000001" : `Ocak ${++no}`; }
    if (t === "cariYaz") { a.alan = sec(["note", "phone"]); a.deger = a.alan === "phone" ? "05320000002" : `ONot ${++no}`; }
    if (["taksitNot", "urunAd"].includes(t)) a.deger = `on${++no}`;
    return a;
  };
  const ocakTur = async n => { for (let i = 0; i < n; i++) { const a = ocakta(tam(0, D.h.length - 1)); try { await ADIM[a.t](p, D, a); log.ocak.push(a); } catch (e) { if (process.env.AYRINTI) yaz(`   ocak ret ${JSON.stringify(a)} ${e.message.slice(0, 160)}`); } } };
  for (let tur = 0; tur < 4; tur++) {
    await ocakTur(tur === 0 ? 4 : 2);
    const once = await hal(s, D.h);
    const yedek = JSON.stringify(D);
    const { job, o } = await oturumAc(s); say.oturum++; if (KILIT) { o.job = job; await ac30(o); }
    const yapilan = []; const geri = [];
    const kullanilan = new Set();
    for (let i = 0, n = tam(1, 5); i < n; i++) {
      let c = tam(0, D.h.length - 1); if (r() < 0.85 && kullanilan.has(c)) c = (c + 1) % D.h.length; kullanilan.add(c);
      const a = aralik(c); try { geri.push(await ADIM[a.t](o, D, a)); yapilan.push(a); } catch (e) { if (process.env.AYRINTI) yaz(`   aralık ret ${JSON.stringify(a)} ${e.message.slice(0, 200)}`); if (/ 5\d\d /.test(e.message)) yaz(`!! ${seed}/${tur} 5xx ${JSON.stringify(a)} ${e.message}`); if (["faturaDuz", "bol", "giderAralikOcakSil"].includes(a.t)) geri.push(null), yapilan.push({ ...a, yarim: true }); }
    }
    let done = await Y.bitir(s.api, job);
    if (done.state === "oturum") {
      say.durdu++;
      const ks = done.nedenler.map(n => n.kod); for (const k of ks) kodlar[k] = (kodlar[k] || 0) + 1;
      yaz(`${seed}/${tur} DURDU [${ks}] ${yapilan.map(a => `${a.t}(${D.h[a.c]?.ad})`).join(", ")} | yeni yıl: ${log.ocak.filter(a => yapilan.some(b => b.c === a.c)).map(a => `${a.t}(${D.h[a.c]?.ad})`).join(", ")}`);
      for (const n of done.nedenler) { yaz(`     » ${n.neOldu}`); const d = iletiDenetimi(n); if (d.length) yaz(`!!    ileti denetimi ${JSON.stringify(d)}`); }
      if (geri.every(Boolean)) {
        if (KILIT) await ac30(o);
        for (const g of geri.reverse()) await g();
        done = await Y.bitir(s.api, job);
        if (done.state !== "done") { yaz(`!! ${seed}/${tur} GERİ ALINCA DA DURDU [${done.nedenler.map(n => n.kod)}] ${JSON.stringify(yapilan)} » ${done.nedenler.map(n => n.neOldu + " // " + n.neYapmali.join(" · ")).join(" || ")}`); say.uyusmaz++; await vazgec(s, job); }
        else { say.gerial++; const f = fark(await hal(s, D.h), once).filter(x => !/^(fin|kunye)/.test(x)); if (f.length) { say.uyusmaz++; yaz(`!! ${seed}/${tur} geri alındı ama yeni yıl değişti: ${f.join(" ;; ")} :: ${JSON.stringify(yapilan)}`); } }
      } else await vazgec(s, job);
      const es = JSON.parse(yedek); D.h = es.h;
      continue;
    }
    if (done.state !== "done") { yaz(`!! ${seed}/${tur} durum ${done.state} ${JSON.stringify(done.nedenler).slice(0, 800)}`); say.hata++; break; }
    say.gecti++; log.aralik.push(...yapilan.map(a => ({ ...a, tur, ocakSayi: log.ocak.length })));
    for (const a of yapilan) if (["iade", "iptal", "faturaDuz"].includes(a.t)) { const top = log.ocak.filter(b => b.c === a.c && b.t === "yiade").reduce((x, b) => x + b.qty, 0); if (top) yaz(`? ${seed}/${tur} yeni yıl iadeli faturaya oturumda ${a.t} GEÇTİ (yeni yıl iade ${top}) ${JSON.stringify(a)}`); }
    const cak = yapilan.filter(a => KART.has(a.t) && log.ocak.some(b => b.c === a.c && KART.has(b.t)));
    if (cak.length) yaz(`? ${seed}/${tur} yeni yılda değişmiş karta dokunan oturum GEÇTİ: ${JSON.stringify(cak)} | ${JSON.stringify(log.ocak.filter(b => cak.some(a => a.c === b.c)))}`);
    try { await p.mutabakat(`${seed}/${tur}`); } catch (e) { say.uyusmaz++; yaz(`!! ${seed}/${tur} ${e.message.slice(0, 900)}`); }
    const it = icTutarlilik(canli(s)); if (it.length) yaz(`? ${seed}/${tur} iç: ${it.join("; ")} :: ${JSON.stringify(yapilan)}`);
  }
  { const once = await hal(s, D.h); const { job } = await oturumAc(s); const son = await Y.bitir(s.api, job);
    if (son.state !== "done") { say.uyusmaz++; yaz(`!! ${seed} düzeltmesiz son yenileme durdu ${son.nedenler.map(n => n.neOldu).join(" || ")}`); await vazgec(s, job); }
    else { const f = fark(await hal(s, D.h), once); if (f.length) { say.uyusmaz++; yaz(`!! ${seed} düzeltmesiz son yenileme sayıyı değiştirdi ${f.join(" ;; ")}`); } } }
  // İkiz: bütün Aralık düzeltmeleri devirden önce, sonra yeni yılın değişiklikleri.
  const z = await ac(); const q = z.p; const E = await taban(q, plan); let sonTur = -1; if (KILIT) await q.kilit(K);
  for (const a of log.aralik) { if (KILIT && a.tur !== sonTur) { if (sonTur >= 0) await q.kilit(K); await q.kilit("2026-11-30"); } sonTur = a.tur; try { await ADIM[a.t](q, E, a); } catch (e) { if (!a.yarim) { yaz(`? ${seed} ikizde ret (aralık) ${JSON.stringify(a)} ${e.message.slice(0, 300)}`); } } }
  if (KILIT) await q.kilit(K);
  let ikizDevir = true; try { await devret(z); } catch (e) { ikizDevir = false; yaz(`? ${seed} İKİZİN DEVRİ DURDU ${e.message.slice(0, 600)}`); }
  if (ikizDevir) {
    for (const a of log.ocak) { try { await ADIM[a.t](q, E, a); } catch (e) { yaz(`? ${seed} ikizde ret (ocak) ${JSON.stringify(a)} ${e.message.slice(0, 300)}`); } }
    const f = fark(await hal(s, D.h), await hal(z, E.h));
    if (f.length) { say.uyusmaz++; yaz(`!! ${seed} İKİZLE FARK\n     ${f.join("\n     ").slice(0, 3500)}\n     aralık: ${JSON.stringify(log.aralik)}\n     ocak: ${JSON.stringify(log.ocak)}\n     taban: ${JSON.stringify(plan)}`); }
  }
}
for (let i = ilk; i < ilk + adet; i++) { try { await tohum(i); } catch (e) { say.hata++; yaz(`!! ${i} HATA ${e.stack.slice(0, 700)}`); } await kapat(); }
yaz(`ÖZET ${ilk}+${adet} ${JSON.stringify(say)} ${JSON.stringify(kodlar)}`);
