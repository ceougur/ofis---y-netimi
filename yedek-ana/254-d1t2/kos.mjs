// kullanım: node kos.mjs <kök> <devirli 0|1> <tohum> <cari sayısı> <çıktı> [ikinci devir 0|1]
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [kok, devirliS, tohumS, nS, cikti, ikinciS = "0"] = process.argv.slice(2);
const devirli = devirliS === "1", tohum = Number(tohumS), N = Number(nS);
const al = p => import(pathToFileURL(path.join(kok, p)).href);
const { boot } = await al("test/banka-210-ortak.mjs");
const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs");
const { waitJob } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { liveOf } = await al("test/fixtures/devir-d4c1-ortak.mjs");
const { islemler, saat } = await import("/root/destek-ortam/ana-yk/birlesik6-254/test/fixtures/para-254-ortak.mjs");
const { DatabaseSync } = await import("node:sqlite");
const { cpSync, mkdtempSync, rmSync } = await import("node:fs");
const SURUM = process.env.SURUM || "";
const { bitir, yenileBaslat } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const { bootVersion } = SURUM ? await import("/root/destek-ortam/ana-yk/birlesik6-254/test/guvenilirlik/surumler.mjs") : {};
let st = tohum * 7919 + 17;
const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return st / 2147483648; };
const r = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const sec = a => a[r(0, a.length - 1)];
const pad = n => String(n).padStart(2, "0");
const gunler2026 = () => `2026-${pad(r(2, 11))}-${pad(r(1, 28))}`;
const DEVIR = "2027-01-05";
// İşlem üretimi — tohumdan; iki dosyada aynı.
const isler = [];
for (let i = 0; i < N; i++) {
  const c = `C${i}`;
  const ekle = (gun, tur, ek = {}) => isler.push({ c, gun, tur, ...ek });
  const nf = r(1, 3); let toplam = 0;
  const tarihler = [];
  for (let k = 0; k < nf; k++) {
    const gun = gunler2026(), qty = r(2, 12), vade = rnd() < 0.3 ? gun : rnd() < 0.3 ? "2026-12-15" : `2026-12-${pad(r(1, 31))}`;
    const v = vade < gun ? gun : (rnd() < 0.4 ? sec(["2026-08-01", "2026-10-01", "2027-02-01"].filter(x => x >= gun).concat(["2027-03-01"])) : vade);
    ekle(gun, "fatura", { ad: `F${k}`, qty, vade: v, pesin: rnd() < 0.2 ? r(1, qty - 1) * 100 : 0 });
    toplam += qty * 100; tarihler.push(gun);
  }
  if (rnd() < 0.4) { const t = r(1, 9) * 100; ekle(gunler2026(), "borc", { t, vade: rnd() < 0.5 ? sec(["2026-08-01", "2026-10-01", "2026-12-15", "2027-02-01"]) : "" }); toplam += t; }
  if (rnd() < 0.35) { const t = r(2, 9) * 100; ekle(gunler2026(), "kart", { t, n: r(1, 3), ilk: sec(["2026-08-01", "2026-10-01", "2026-12-15", "2027-02-01"]) }); toplam += t; }
  if (rnd() < 0.12) ekle("2026-12-05", "mevcut", { n: r(1, 3), ilk: sec(["2026-12-15", "2027-02-01"]) });
  if (rnd() < 0.3) ekle(gunler2026(), "alis", { qty: r(1, 6), ad: "A0" });
  if (rnd() < 0.35) { ekle("2026-12-02", "tahsilat", { t: r(1, 5) * 100, hedef: rnd() < 0.5 ? `F${r(0, nf - 1)}` : "" }); }
  if (rnd() < 0.15) ekle("2026-12-03", "iade", { hedef: `F${r(0, nf - 1)}`, qty: 1 });
  if (rnd() < 0.15) ekle("2026-12-04", "mahsup", { hedef: `F${r(0, nf - 1)}`, t: 100 });
  // şüpheli: 0.15 yok; tam / kısmi / iki kayıt. Tutar: bakiyenin oranı (çalışırken okunur).
  const s = rnd();
  if (s > 0.12) { ekle("2026-12-20", "supheli", { oran: s > 0.55 ? 1 : r(1, 9) / 10, gun2: 1 }); if (rnd() < 0.25) ekle("2026-12-22", "supheli", { oran: r(3, 10) / 10 }); }
  if (rnd() < 0.12) ekle("2026-12-23", "degersiz", { t: 100 });
  if (rnd() < 0.12) ekle("2026-12-24", "tahsilat", { t: r(1, 4) * 100, hedef: rnd() < 0.6 ? `F${r(0, nf - 1)}` : "" });
  if (rnd() < 0.12) ekle("2026-12-26", "fatura", { ad: "G0", qty: r(1, 5), vade: sec(["2026-12-26", "2027-02-01"]), pesin: 0 });
  // Ocak, devirden önce
  if (rnd() < 0.25) ekle("2027-01-03", "tahsilat", { t: r(1, 6) * 100, hedef: rnd() < 0.7 ? `F${r(0, nf - 1)}` : "" });
  if (rnd() < 0.12) ekle("2027-01-03", "iade", { hedef: `F${r(0, nf - 1)}`, qty: 1 });
  if (rnd() < 0.12) { ekle("2027-01-03", "alis", { qty: r(1, 4), ad: "A1" }); ekle("2027-01-04", "mahsup", { hedef: `F${r(0, nf - 1)}`, t: 100, alis: "A1" }); }
  // OCAK=1 (ek üretim; OCAK verilmezse eski tohumların verisi AYNEN): yeni yılda, devirden önce şüpheliye alma + bağlı tahsilat / çek / havale
  if (process.env.OCAK === "1") {
    if (rnd() < 0.55) ekle("2027-01-02", "supheli", { oran: rnd() < 0.5 ? 1 : r(2, 9) / 10 });
    const kez = r(0, 2);
    for (let k = 0; k < kez; k++) { const x = rnd(); ekle("2027-01-04", x < 0.12 ? "cek" : x < 0.24 ? "havale" : "tahsilat", { t: r(1, 9) * 100, hedef: rnd() < 0.75 ? `F${r(0, nf - 1)}` : "" }); }
  }
  // Devirden sonra
  const m = r(1, 5);
  for (let k = 0; k < m; k++) {
    const gun = `2027-01-${pad(8 + k * 2)}`; const x = rnd(); const hedef = `F${r(0, nf - 1)}`;
    if (x < 0.22) ekle(gun, "tahsilat", { t: r(1, 9) * 100, hedef });
    else if (x < 0.36) ekle(gun, "tahsilat", { t: r(1, 9) * 100, hedef: "" });
    else if (x < 0.46) ekle(gun, "iade", { hedef, qty: r(1, 2) });
    else if (x < 0.56) { ekle(gun, "alis", { qty: r(1, 5), ad: `B${k}` }); ekle(gun, "mahsup", { hedef, t: r(1, 4) * 100, alis: `B${k}` }); }
    else if (x < 0.66) ekle(gun, "degersiz", { t: r(1, 5) * 100 });
    else if (x < 0.74) ekle(gun, "supheli", { oran: r(2, 10) / 10 });
    else if (x < 0.82) ekle(gun, "cikar", {});
    else if (x < 0.90) ekle(gun, "fatura", { ad: `H${k}`, qty: r(1, 6), vade: sec([gun, "2027-02-01"]), pesin: 0 });
    else if (x < 0.95) ekle(gun, "karttan", { t: r(1, 3) * 100 });
    else ekle(gun, "borc", { t: r(1, 5) * 100, vade: "" });
  }
}
if (process.env.DOK) { console.log(JSON.stringify(isler.filter(x => x.c === process.env.DOK))); process.exit(0); }
if (process.env.ISLER) { isler.length = 0; isler.push(...JSON.parse(process.env.ISLER)); }
// ALISSIZ=1: 31.12'ye kadar alış ve onun mahsubu yok (yıl sonunda alış ↔ satış netleşmesi kararlaştırılmış tasarımdır; karşılaştırmada gürültü).
if (process.env.ALISSIZ === "1") { const kalan = isler.filter(x => !((x.tur === "alis" || x.tur === "mahsup") && x.gun <= "2026-12-31")); isler.length = 0; isler.push(...kalan); }
const atla = new Set((process.env.ATLA || '').split(',').filter(Boolean));
const sirali = isler.map((x, i) => ({ ...x, i })).filter(x => !atla.has(x.c)).sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : a.i - b.i));
const s = saat("2026-01-02");
const kokD = SURUM ? mkdtempSync(path.join(process.env.TMPDIR, "surum-")) : "";
const dz = k => ({ dataDir: path.join(kokD, k, "data"), backupDir: path.join(kokD, k, "backups") });
let eskiSide = null;
if (SURUM) { const ev = await bootVersion(SURUM, { ...dz("a"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); eskiSide = { ev, api: await ev.login() }; }
let side = SURUM ? { api: eskiSide.api, server: { close: () => {} } } : await boot({ now: s.now });
const sonuc = { adim: {}, oku: {}, genel: {}, devir: null };
try {
  let api = side.api;
  const company = (await api.post("/api/companies", { name: "DK D1" })).data.company.id;
  let p = islemler(api, company);
  const O = {};
  for (let i = 0; i < N; i++) O[`C${i}`] = { C: await p.cari(`Cari C${i}`) };
  let devredildi = false;
  let banka = "";
  if (isler.some(x => x.tur === "havale")) { s.gun("2026-01-02"); await api.post(p.w("bank/setup/dismiss"), {}); const b = await p.ok("banka", api.post(p.w("bank/accounts"), { bankName: "Banka", name: "Hesap", kind: "demand", currency: "TRY", opening: { date: "2026-01-01", amount: "0", confirmed: true } })); banka = b.account?.id || b.id || b.accountId || ""; }
  const bos = { cash: [], cheques: [], endorse: [] };
  const hedefId = (o, ad) => (o[ad] ? (devredildi && !o[ad].yeni ? `devir-2026-kalem-inv:${o[ad].id}` : o[ad].id) : "yok");
  // EKRAN=1: bağ / mahsup yalnız ekranın sunduğu (açığı olan) faturaya; sunulmuyorsa tahsilat bağsız, mahsup atlanır. EKRAN=2: tutar da en çok o açık kadar (fazla ödeme yok).
  const EKRAN = Number(process.env.EKRAN || 0);
  const yap = async x0 => {
    const x = { ...x0 };
    const o = O[x.c];
    if (EKRAN && x.hedef && ["tahsilat", "cek", "havale", "mahsup"].includes(x.tur)) {
      const f = o[x.hedef]; const id = f && hedefId(o, x.hedef);
      const acik = f ? (await p.secici(o.C)).find(z => z.id === id)?.kalan || 0 : 0;
      if (!(acik > 0)) { if (x.tur === "mahsup") return "ekranda yok"; x.hedef = ""; } else if (EKRAN === 2) x.t = Math.min(x.t, acik / 100);
    }
    if (x.tur === "fatura") {
      const odeme = { cash: x.pesin ? [{ method: "cash", amount: x.pesin }] : [], rest: "open" };
      o[x.ad] = { ...(await p.fatura(o.C, x.gun, x.qty, odeme, { fiyat: 100, vade: x.vade })), yeni: devredildi }; return "ok";
    }
    if (x.tur === "alis") { o[x.ad] = { ...(await p.fatura(o.C, x.gun, x.qty, { rest: "open" }, { fiyat: 100, kind: "purchase" })), yeni: devredildi }; return "ok"; }
    if (x.tur === "borc") { await p.kayit(o.C, "debt", x.t, x.gun, x.vade && x.vade >= x.gun ? { dueDate: x.vade } : {}); return "ok"; }
    if (x.tur === "kart") { await p.kart(o.C, x.gun, x.t, x.n, x.ilk < x.gun ? x.gun : x.ilk); return "ok"; }
    if (x.tur === "mevcut") {
      const b = (await p.oku(o.C)).bakiye; if (b <= 0) return "bakiye yok";
      await p.ok("mevcut borç", api.post(p.w("plans"), { name: "Mevcut", registeredOn: x.gun, total: String(b / 100), accountId: o.C, mode: "auto", count: String(x.n), firstDue: x.ilk, coversBalance: true })); return "ok";
    }
    if (x.tur === "tahsilat") { await p.kayit(o.C, "in", x.t, x.gun, x.hedef ? { invoiceId: hedefId(o, x.hedef) } : {}); return "ok"; }
    if (x.tur === "cek") {
      await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(x.t), accountId: o.C, serialNo: `C${x.i}`, bankName: "B", issueDate: x.gun, receivedDate: x.gun, date: x.gun, dueDate: x.vade || "2027-04-01", ...(x.hedef ? { invoiceId: hedefId(o, x.hedef) } : {}), allowDuplicate: true })); return "ok";
    }
    if (x.tur === "havale") { await p.kayit(o.C, "in", x.t, x.gun, { method: "bank", bankAccountId: banka, ...(x.hedef ? { invoiceId: hedefId(o, x.hedef) } : {}) }); return "ok"; }
    if (x.tur === "karttan") { await p.karttan(o.C, x.t, x.gun); return "ok"; }
    if (x.tur === "iade") { const f = o[x.hedef]; await p.iade(o.C, { ...f, ...(devredildi && !f.yeni ? { arsiv: `arsiv:2026:${f.id}` } : {}) }, x.gun, x.qty); return "ok"; }
    if (x.tur === "mahsup") {
      const a = o[x.alis || "A0"]; if (!a) return "alış yok";
      const f = o[x.hedef];
      // devirden sonra: yaşayan belge ↔ devir kalemi
      if (devredildi && !f.yeni) await p.mahsup(a.id, "entry", hedefId(o, x.hedef), x.t, x.gun); else await p.mahsup(devredildi ? a.id : f.id, "invoice", devredildi ? f.id : a.id, x.t, x.gun);
      return "ok";
    }
    if (x.tur === "supheli") {
      const d = await p.oku(o.C); const l = await p.ok("ş", api.get(p.w(`accounts/${o.C}/doubtful`)));
      const acik = l.records.filter(q => q.status === "open").reduce((n, q) => n + (q.remainingMinor ?? Math.round((q.remaining || 0) * 100)), 0);
      const t = Math.floor((d.bakiye - acik) * x.oran / 10000) * 100; if (t <= 0) return "tutar yok";
      await p.supheli(o.C, t, x.gun); return `ok ${t}`;
    }
    if (x.tur === "degersiz") { await p.degersiz(o.C, x.t, x.gun); return "ok"; }
    if (x.tur === "cikar") {
      const l = await p.ok("ş", api.get(p.w(`accounts/${o.C}/doubtful`))); const k = l.records.find(q => q.status === "open"); if (!k) return "kayıt yok";
      await p.ok("çıkar", api.post(p.w(`accounts/${o.C}/doubtful/${k.id}/release`), { date: x.gun, reason: "dk", note: "dk" })); return "ok";
    }
  };
  const yuru = async liste => { for (const x of liste) { s.gun(x.gun); try { sonuc.adim[`${x.c}#${x.i} ${x.gun} ${x.tur}`] = await yap(x); } catch (e) { sonuc.adim[`${x.c}#${x.i} ${x.gun} ${x.tur}`] = `RED ${e.message.replace(/[a-z]+-[0-9a-f-]{30,}/g, "ID").slice(0, 260)}`; } } };
  const devret = async cutoff => {
    const preview = await previewOf(api, { company, cutoff });
    if (preview.state !== "done") return { hata: preview.error || preview };
    const st2 = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
    if (st2.status !== 200) return { red: st2.data, durdurur: preview.result?.onDenetim?.durdurur };
    const job = await waitJob(api, st2.data.id);
    return { state: job.state, nedenler: job.nedenler, sayilar: preview.result.plan.sayilar };
  };
  await yuru(sirali.filter(x => x.gun < DEVIR));
  s.gun(DEVIR);
  const oku = async (gun, etiket) => {
    s.gun(gun);
    const ad = O2 => O2;
    const g = {};
    const rap = async (id, q) => { try { const d = await p.rapor(id, q); return { rows: d.rows.map(row => row.map(String)), summary: d.summary, footer: d.footer, notes: d.notes || [] }; } catch (e) { return { hata: e.message.slice(0, 200) }; } };
    const yas = await rap("alacak-yaslandirma"), sup = await rap("supheli-alacaklar"), cl = await rap("cari-listesi"), gec = await rap("geciken-taksitler"), tv = await rap("taksit-vadeleri"), har = await rap("cari-hareketleri", "preset=all"), grp = await rap("grup-tahsilat-gecikme");
    const vt = await p.ok("vade takip", api.get(p.w("overview/vade-takip"))), na = await p.ok("nakit akış", api.get(p.w("overview/nakit-akisi"))), ov = await p.ok("ov", api.get(p.w("overview")));
    const liste = await p.ok("liste", api.get(p.w("accounts?limit=500")));
    const dues = await p.ok("dues", api.get(p.w("dues")));
    const saf = z => JSON.parse(JSON.stringify(z, (k, v) => (["id", "entryId", "ref", "accountId", "key", "version", "invoiceId", "phone", "createdAt", "planId", "caseKey"].includes(k) ? undefined : v)));
    const satir = (R, n) => (R.rows || [R]).filter(row => Array.isArray(row) && row.includes(n));
    for (const c in O) {
      const n = `Cari ${c}`;
      const af = await p.acikFaturalar(O[c].C);
      const o = { ...(await p.oku(O[c].C)), af: af.satirlar.map(z => [z.vade, z.no, z.gun, z.tutar, z.kalan].join("|")).sort(), afK: af.satirlar.map(z => [z.vade, z.kalan].join("|")).sort(), notlar: af.notlar,
        secici: (await p.secici(O[c].C)).map(z => [z.no, z.kalan].join("|")).sort(), seciciAlis: (await p.secici(O[c].C, "purchase")).map(z => [z.no, z.kalan].join("|")).sort(),
        yas: satir(yas, n), sup: satir(sup, n).map(z => z), cl: satir(cl, n), gec: satir(gec, n), tv: satir(tv, n),
        vt: vt.rows.filter(z => z.party === n).map(z => [z.date, z.state, z.days, z.label, z.amount, z.direction].join("|")).sort(),
        vtS: vt.rows.filter(z => z.party === n).map(z => [z.date, z.state, z.amount, z.direction].join("|")).sort(),
        dues: (dues.items || []).filter(z => z.person === n || z.accountName === n).map(z => [z.due, z.dueDate, z.state, z.amount, z.direction].join("|")).sort(),
        sifir: har.rows.filter(z => z.includes(n) && !z[4] && !z[5]).length, sifirKart: (await p.hareketler(O[c].C)).filter(([, , a, b]) => !a && !b).length,
        liste: saf((liste.accounts || liste.rows || []).find(z => z.name === n) || {}) };
      const l = await p.ok("ş", api.get(p.w(`accounts/${O[c].C}/doubtful`)));
      o.supKayit = l.records.map(q => [q.date, q.amountMinor, q.remainingMinor, q.collectedMinor, q.writtenOffMinor, q.status].join("|"));
      g[c] = o;
    }
    sonuc.oku[etiket] = g;
    { const h = har.rows.filter(z => /^Devir: /.test(z[3]) && !z[4] && !z[5]).length; let kk = 0; for (const c in O) kk += (await p.hareketler(O[c].C)).filter(([, n, a, b]) => /^Devir: /.test(n) && !a && !b).length; sonuc.bosSatir = { ...(sonuc.bosSatir || {}), [etiket]: [h, kk] }; }
    const miz = (await p.ok("mizan", api.get(p.w("ledger")))).trial.accounts.map(z => [z.code, z.balance].join("|"));
    const kontrol = await p.ok("Mutabakat", api.get(p.w("ledger/integrity")));
    sonuc.genel[etiket] = { af: (await p.acikFaturalar()).acikAlacak, ov: saf(ov.invoices), hesaplar: miz.filter(z => /^(120|128|129|320|100)/.test(z)), yasOzet: yas.summary, clOzet: cl.summary, vtT: vt.totals && saf(vt.totals), na: saf(na.totals || na.summary || {}), grp: grp.rows, mutabakat: kontrol.ok, bozuk: kontrol.checks.filter(z => z.ok === false) };
  };
  if (devirli) { sonuc.devir = await devret("2026-12-31"); if (sonuc.devir.state !== "done") throw Object.assign(new Error("DEVİR YOK"), { devir: 1 }); devredildi = true;
    if (SURUM) { await eskiSide.ev.close(); s.gun("2027-01-06"); side = await boot({ ...dz("a"), now: s.now }); api = side.api; p = islemler(api, company); } } else if (process.env.KILITSIZ !== "1") await p.kilit("2026-12-31");
  if (process.env.IC === "1") { const { ic } = await import(process.env.ICD || "./ic.mjs"); sonuc.ic = {}; for (const c in O) sonuc.ic[c] = await ic(kok, liveOf(side, company), O[c].C); }
  await oku("2027-01-06", "once");
  if (devirli) { const db = new DatabaseSync(liveOf(side, company), { readOnly: true }); sonuc.satirlar = db.prepare("SELECT a.name AS cari, e.id, e.kind, e.amount, e.date, e.due_date AS vade, e.note FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> ''").all().map(z => ({ ...z })); db.close(); }
  if (process.env.YENILE === "1" && devirli) {
    s.gun("2027-01-06");
    try { const is = await yenileBaslat(api, company); const son = await bitir(api, is); sonuc.yenile = { state: son.state, nedenler: son.nedenler }; } catch (e) { sonuc.yenile = { hata: e.message.slice(0, 900) }; }
    if (sonuc.yenile.state === "done") await oku("2027-01-06", "yenilenmis");
  } else if (process.env.YENILE === "1") await oku("2027-01-06", "yenilenmis");
  await yuru(sirali.filter(x => x.gun >= DEVIR && x.gun < "2028-01-01"));
  await oku("2027-01-25", "sonra");
  if (ikinciS === "1") { await yuru(sirali.filter(x => x.gun >= "2028-01-01" && x.gun < "2028-01-05")); if (devirli) { s.gun("2028-01-05"); sonuc.devir2 = await devret("2027-12-31"); if (sonuc.devir2.state !== "done") throw Object.assign(new Error("DEVİR2 YOK"), { devir: 1 }); } else { s.gun("2028-01-05"); if (process.env.KILITSIZ !== "1") await p.kilit("2027-12-31"); } await yuru(sirali.filter(x => x.gun >= "2028-01-05")); await oku("2028-01-20", "ikinci"); }
} catch (e) { sonuc.hata = e.stack.slice(0, 900); } finally { try { await side.server.close(); } catch {} if (kokD) rmSync(kokD, { recursive: true, force: true }); }
writeFileSync(cikti, JSON.stringify(sonuc));
console.log(cikti, sonuc.hata || "tamam", JSON.stringify(sonuc.devir?.state || sonuc.devir || "").slice(0, 700), JSON.stringify(sonuc.yenile || ""));
process.exit(0);
