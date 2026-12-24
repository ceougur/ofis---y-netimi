// DK: iptalli dosya ↔ iptal edilen belgeleri hiç görmemiş ikiz; devir, Devri Yenile (iptal oturumda), ikinci devir. node devir.mjs <ilk> <adet> <yeni|eski>
const ROOT = "/home/user/ofis---y-netimi/.claude/worktrees/agent-ae9c29b0a710f2400"; const T = `${ROOT}/test`;
const { dosyaAc, islemler, klasor, kurus } = await import(`${T}/fixtures/fatura-255-ortak.mjs`);
const { previewOf } = await import(`${T}/fixtures/devir-d4b1-ortak.mjs`); const { at, readAll, waitJob } = await import(`${T}/fixtures/devir-d4b2-ortak.mjs`);
const { liveOf } = await import(`${T}/fixtures/devir-d4c1-ortak.mjs`); const { acilislar, bitir, oturum, yenileBaslat } = await import(`${T}/fixtures/d4c2-yenile-ortak.mjs`); const { removeTestDir } = await import(`${T}/helpers.mjs`);
const [ilk, adet, surum = "yeni"] = process.argv.slice(2); const J = JSON.stringify; let hata = 0; const say = {};
const rnd = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const plus = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const ayEkle = (m, n) => { let [y, a] = m.split("-").map(Number); a += n; while (a > 12) { a -= 12; y++; } return `${y}-${String(a).padStart(2, "0")}`; };
const bulgu = (t, ad, ...x) => { hata++; console.log(`BULGU [tohum ${t}] ${ad}`, ...x.map(v => (typeof v === "string" ? v : J(v)).slice(0, 1500))); };
const fark = (a, b) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((a[k] || 0) !== (b[k] || 0)) o[k] = [a[k] || 0, b[k] || 0]; return o; };
const vergi = m => { const o = { ...m }; let x = 0; for (const k of ["190", "191", "391", "360"]) { x += kurus(o[k]); delete o[k]; } o.V = x / 100; return o; };
async function kos(t) {
  const r = rnd(t * 104729 + 7), pick = a => a[Math.floor(r() * a.length)], int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const yer = klasor(); let D = await dosyaAc("2026-10-05", { yer, maxCompanies: 3, fxEnabled: true, ...(surum === "eski" ? { surum: "v2.5.4" } : {}) });
  const cid = []; const dosya = c => { const adr = url => at(url, c); const p = Object.assign(islemler(D.srv.app, D.api, { adres: adr }), { c, live: () => liveOf({ server: { app: D.srv.app }, api: D.api }, c) }); return p; };
  try {
    for (const ad of ["Iptalli", "Ikiz"]) { D.tik(); cid.push((await D.ok("şirket", D.api.post("/api/companies", { name: ad, select: false }))).company.id); }
    let [A, B] = cid.map(dosya); const X = {}; for (const p of [A, B]) { const c = []; for (const a of ["Ali", "Veli"]) c.push(await p.cari(a)); for (const a of ["Sat1", "Sat2"]) c.push(await p.cari(a, "supplier")); X[p.c] = { c, u: [await p.urun("Defter"), await p.urun("Kalem")] }; }
    let gun = "2026-10-05"; const belge = [];
    const kes = async (b, p) => { const x = X[p.c]; const { stoklu, ayri, odeme, donem, g, ...ek } = b; const body = { ...ek, lines: b.lines.map(l => ({ ...l, ...(stoklu ? { itemId: x.u[l.u] } : {}), u: undefined })), ...(donem ? { vatPeriod: ayEkle(g.slice(0, 7), donem) } : {}), stockForce: true, payment: odeme === "pesin" ? { cash: [{ amount: 5, method: "cash" }] } : odeme === "taksit" ? { rest: "installments", installments: { count: 3, firstDue: plus(g, 30), everyMonths: 1 } } : {} }; delete body.cari; delete body.iptal; return p.fatura(x.c[b.cari], g, body); };
    for (let i = 0; i < 2; i++) { const b = { kind: "purchase", scenario: "goods_purchase", stoklu: true, cari: 2, g: gun, odeme: "acik", lines: [{ u: i, name: "Mal", unit: "Adet", qty: 100, unitPrice: 20 + i, discountRate: 0, vatRate: 20 }] }; for (const p of [A, B]) await kes(b, p); }
    const uret = g => { const kind = pick(["sale", "sale", "purchase", "purchase", "smm"]); const stoklu = kind !== "smm" && r() < 0.4; const cari = kind === "purchase" ? int(2, 3) : int(0, 1);
      const lines = Array.from({ length: int(1, 2) }, () => ({ ...(stoklu ? { u: int(0, 1), name: "Mal", unit: "Adet" } : { name: "Hizmet" }), qty: int(1, 5), unitPrice: int(1000, 90000) / 100, discountRate: 0, vatRate: pick([1, 10, 20]), ...(kind === "purchase" && !stoklu ? { expenseCode: pick(["finance", "rent", "asset", ""]) } : {}) }));
      if (!stoklu && kind !== "smm" && r() < 0.35) for (const l of lines) if (l.vatRate === 20) l.withholdingCode = "612";
      return { kind, stoklu, cari, g, lines, scenario: kind === "purchase" ? (stoklu ? "goods_purchase" : "expense_purchase") : kind === "smm" ? undefined : stoklu ? "goods_sale" : "service_sale", ...(kind === "smm" ? { stoppageRate: 20 } : {}), ...(kind === "purchase" && !stoklu && r() < 0.3 ? { stoppageRate: 20 } : {}), ...(kind === "purchase" && r() < 0.35 ? { donem: int(1, 3) } : {}), ...(r() < 0.2 ? { currency: "USD", rate: 41.2345 } : {}), odeme: pick(["acik", "acik", "acik", "pesin", kind === "purchase" ? "acik" : "taksit"]) }; };
    const ekle = async () => { const b = uret(gun); if (b.currency) b.odeme = "acik"; b.iptal = r() < 0.5 ? pick(["hemen", "hemen", "ocak", "oturum"]) : ""; const id = await kes(b, A); const id2 = b.iptal ? "" : await kes(b, B); belge.push({ b, id, id2 }); say[`kes ${b.iptal || "kalir"}`] = (say[`kes ${b.iptal || "kalir"}`] || 0) + 1; };
    const tahsil = async () => { const i = int(0, 3); const tut = int(1000, 30000) / 100; const x = i < 2 ? "in" : "out"; for (const p of [A, B]) await p.kayit(X[p.c].c[i], x, tut, gun); };
    const mahsup = async (p, ay) => { const q = await p.dene("tax/vat-offset", { month: ay }); if (q.status !== 200 && !/KDV hareketi/.test(q.error || "") && !/zaten mahsup/.test(q.error || "")) bulgu(t, `mahsup ${ay}`, q.error); };
    while (gun < "2026-12-28") { gun = plus(gun, int(3, 9)); if (gun > "2026-12-31") gun = "2026-12-31"; D.gun(gun); await ekle(); if (r() < 0.6) await ekle(); if (r() < 0.4) await tahsil();
      for (const x of belge) if (x.b.iptal === "hemen" && !x.yapildi && r() < 0.5) { await A.iptal(x.id); x.yapildi = 1; }
      if (r() < 0.4 && surum !== "eski") for (let m = "2026-10"; m < gun.slice(0, 7); m = ayEkle(m, 1)) for (const p of [A, B]) await mahsup(p, m); }
    D.gun("2027-01-03"); for (const x of belge) if ((x.b.iptal === "hemen" || x.b.iptal === "ocak") && !x.yapildi) { const q = await A.iptalDene(x.id); if (q.status !== 200) bulgu(t, "Ocak'ta iptal reddi", q.error); }
    const oturumluk = belge.filter(x => x.b.iptal === "oturum");
    for (const p of [A, B]) for (const m of ["2026-10", "2026-11", "2026-12"]) await mahsup(p, m);
    const devret = async (p, K) => { const v = await previewOf(D.api, { company: p.c, cutoff: K }); if (v.state !== "done") { bulgu(t, `ön izleme ${K}`, v); return false; } const s = await D.api.post("/api/admin/devir/uygula", { company: p.c, cutoff: K, option: "borc-alacak", previewId: v.id }); if (s.status !== 200) { bulgu(t, `DEVİR DURDU ${K} ${p.c === cid[0] ? "iptalli" : "ikiz"}`, v.result?.onDenetim?.durdurur || s.data); return false; } const j = await waitJob(D.api, s.data.id); if (j.state !== "done") { bulgu(t, `DEVİR ${K}`, j.nedenler || j.error || j); return false; } return true; };
    const karsilastir = async (ad, K, { acilis = true } = {}) => {
      const a = acilislar(A.live()), b = acilislar(B.live()); if (acilis) for (const k of ["cari", "kasa", "stok", "fis"]) { const s = x => J(k === "fis" ? x[k].filter(f => !["190", "191", "391", "360"].includes(f.hesap)) : x[k]); if (s(a) !== s(b)) { const sa = a[k].map(J), sb = b[k].map(J); bulgu(t, `${ad}: açılış ${k}`, sa.filter(x => !sb.includes(x)), sb.filter(x => !sa.includes(x))); } }
      const f = fark(vergi(await A.mizan()), vergi(await B.mizan())); if (Object.keys(f).length) bulgu(t, `${ad}: mizan`, f); for (const p of [A, B]) { try { await p.mutabakat(ad); } catch (e) { bulgu(t, `${ad} mutabakat ${p.c === cid[0] ? "iptalli" : "ikiz"}`, e.message); } }
      const st = async p => J((await Promise.all(X[p.c].u.map(u => p.stok(u)))).map(x => x.at(-1)?.split("→")[1])); const [x, y] = [await st(A), await st(B)]; if (x !== y) bulgu(t, `${ad}: stok`, x, y);
      for (let i = 0; i < 4; i++) { const [x, y] = [(await A.oku(`accounts/${X[A.c].c[i]}`)).totals.balance, (await B.oku(`accounts/${X[B.c].c[i]}`)).totals.balance]; if (x !== y) bulgu(t, `${ad}: cari ${i}`, x, y); }
    };
    // ikizde olmayan 'oturum' belgeleri: A'da duruyor → ilk devirde ikizle karşılaştırma yalnız bunlar yoksa
    const okA = await devret(A, "2026-12-31"), okB = await devret(B, "2026-12-31"); if (!okA || !okB) return; say.devir = (say.devir || 0) + 1;
    D.gun("2027-01-05"); if (!oturumluk.length) await karsilastir("ilk devir");
    if (surum === "eski") { await D.close(); D = await dosyaAc("2027-01-05", { yer, maxCompanies: 3, fxEnabled: true }); A = dosya(cid[0]); B = dosya(cid[1]); if (!oturumluk.length) await karsilastir("ilk devir (yeni kodda)"); }
    D.gun("2027-01-06");
    if (oturumluk.length) {
      const job = await yenileBaslat(D.api, A.c); const o = islemler(D.srv.app, D.api, { adres: url => oturum(url, A.c, job) }); const ilkRet = await o.iptalDene(oturumluk[0].id); if (ilkRet.code !== "invoice-cancel-year-closed") bulgu(t, "oturumda ret beklenirdi", ilkRet.status, ilkRet.error);
      await o.fisGeriAl("2026-12"); for (const x of oturumluk) { const q = await o.iptalDene(x.id); if (q.status !== 200) bulgu(t, "oturumda iptal", q.error, x.b); }
      await mahsup(o, "2026-12"); const s = await bitir(D.api, job); if (s.state !== "done") { bulgu(t, "BİTİR DURDU", s.nedenler || s.error || s); return; } say.yenile = (say.yenile || 0) + 1; await karsilastir("Devri Yenile");
    }
    // 2027: dönemi ileri alışlar mahsup, yeni belgeler, iptal, ikinci devir
    belge.length = 0; gun = "2027-01-10"; for (let i = 0; i < 4; i++) { D.gun(gun); await ekle(); gun = plus(gun, int(5, 25)); }
    D.gun("2028-01-04"); for (const x of belge) if (x.b.iptal) await A.iptal(x.id); for (const p of [A, B]) for (let m = "2027-01"; m <= "2027-12"; m = ayEkle(m, 1)) await mahsup(p, m);
    await karsilastir("2027 sonu", 0, { acilis: false }); if ((await devret(A, "2027-12-31")) && (await devret(B, "2027-12-31"))) { D.gun("2028-01-06"); await karsilastir("ikinci devir"); say.ikinci = (say.ikinci || 0) + 1; }
  } finally { await D.close(); removeTestDir(yer.root); }
}
for (let t = Number(ilk); t < Number(ilk) + Number(adet); t++) { const s = Date.now(); try { await kos(t); } catch (e) { bulgu(t, "KOPTU", e.message, String(e.stack).split("\n").slice(1, 6).join(" | ")); } console.log(`tohum ${t} bitti ${Date.now() - s} ms, hata ${hata}`); }
console.log(J(say)); console.log(`SONUC hata ${hata}`); process.exit(hata ? 1 : 0);
