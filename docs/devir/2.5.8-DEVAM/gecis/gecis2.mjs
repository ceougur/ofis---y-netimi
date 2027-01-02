// gecis.mjs uret  <ağaç> <tohum> <cari> <boy> <klasör>   : sıfırdan rastgele iş (2.5.7'nin ya da yeni sürümün koduyla); veri klasörü + kararlar + okuma yazılır
// gecis.mjs devam <ağaç> <klasör>                        : o klasörün verisi bu sürümle açılır (güncelleme), okunur, yeni yılın işleri yapılır, yeniden okunur
// gecis.mjs tekrar <ağaç> <klasör>                       : aynı (eski sürümün kabul ettiği) işler baştan bu sürümle yapılır, aynı iki günde okunur
// IADE=1: iade ve stok iadesi de · ALIS=1: alış ve ödeme de. Sonuç: <klasör>/{dizi,durum,devam,tekrar}.json
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [, , is, agac, ...args] = process.argv;
const { startTestServer, loginAdmin } = await import(`${agac}/test/helpers.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { gorunum } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const { apiOf } = await import(`${agac}/test/banka-210-ortak.mjs`);
const klasor = is === "uret" ? args[3] : args[0];
const GECIS = process.env.GECIS || "2026-12-28", SON = "2027-02-20";
const gun = n => new Date(Date.parse("2026-09-05T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const oku = ad => JSON.parse(readFileSync(path.join(klasor, `${ad}.json`), "utf8"));
const yaz = (ad, v) => writeFileSync(path.join(klasor, `${process.env.YALNIZ ? "y-" : ""}${ad}.json`), JSON.stringify(v));

function uret(tohum, cari, boy) {
  let t = Number(tohum) * 7919 + 17;
  const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
  const sec = list => list[Math.floor(r() * list.length)];
  const kat = (alt, ust) => 50 * Math.round((alt + r() * (ust - alt)) / 50);
  const diziler = [];
  for (let c = 0; c < cari; c += 1) {
    const ops = [], borc = [], kart = [], para = [], kartPara = [], fat = [];
    let n = 0, acik = 0;
    const secenek = ["borc", "borc", "fatura", "mevcut", "mevcut", "mevcut", "taksitli", "yeniKart", "para", "para", "alacak", "karttan", "karttan", "kartIade", "paraSil", "kartParaSil", "borcDuzelt", "borcDuzelt", "fatDuzelt", "supheli", "borcSil", "borcGeri",
      ...(process.env.IADE ? ["iade", "iade", "stokIade"] : []), ...(process.env.ALIS ? ["alis", "odeme", "odeme"] : [])];
    for (let k = 0; k < boy; k += 1) {
      n += Math.floor(r() * (k < boy - 3 ? 9 : 30));
      if (gun(n) > "2027-02-10") break;
      const tip = k === 0 ? "borc" : k === 1 ? sec(["borc", "fatura"]) : sec(secenek), g = gun(n), tutar = kat(200, 1000), vade = gun(n + Math.floor(r() * 90));
      const op = { gun: g, tip, k };
      if (["borc", "fatura", "alis"].includes(tip)) { Object.assign(op, { tutar, vade }); if (tip === "borc") borc.push(k); else if (tip === "fatura") fat.push(k); if (tip !== "alis") acik += tutar; }
      else if (tip === "mevcut") {
        const son = ops.filter(o => ["borc", "fatura"].includes(o.tip)).slice(-3);
        const toplam = r() < 0.4 ? sec(son).tutar : r() < 0.6 ? son.slice(-2).reduce((s, o) => s + o.tutar, 0) : kat(200, Math.max(200, acik));
        const adet = sec([1, 2, 2, 3]), bolunen = r() < 0.75 ? toplam : 50 * Math.floor((toplam * 0.6) / 50), pay = 50 * Math.floor(bolunen / adet / 50);
        if (pay < 50) continue;
        op.toplam = toplam; op.taksitler = Array.from({ length: adet }, (_, i) => [gun(n + 10 + 30 * i + Math.floor(r() * 10)), i === adet - 1 ? bolunen - pay * (adet - 1) : pay]); kart.push(k);
      } else if (tip === "taksitli" || tip === "yeniKart") { Object.assign(op, { tutar, adet: sec([2, 3]), vade }); kart.push(k); if (tip === "taksitli") fat.push(k); acik += tutar; }
      else if (["para", "alacak", "supheli", "stokIade", "odeme"].includes(tip)) { op.tutar = kat(50, 700); if (tip === "para" || tip === "alacak") para.push(k); acik -= tip === "supheli" || tip === "odeme" ? 0 : op.tutar; }
      else if (tip === "karttan" || tip === "kartIade") { if (!kart.length) continue; op.hedef = sec(kart); op.tutar = kat(50, 500); if (tip === "karttan") kartPara.push(k); }
      else if (tip === "paraSil") { if (!para.length) continue; op.hedef = sec(para); }
      else if (tip === "kartParaSil") { if (!kartPara.length) continue; op.hedef = sec(kartPara); }
      else if (tip === "borcDuzelt") { op.hedef = sec(borc); op.tutar = tutar; }
      else if (tip === "fatDuzelt" || tip === "iade") { if (!fat.length) continue; op.hedef = sec(fat); op.tutar = tip === "iade" ? kat(50, 400) : tutar; }
      else if (tip === "borcSil" || tip === "borcGeri") op.hedef = sec(borc);
      ops.push(op);
    }
    diziler.push(ops);
  }
  return diziler;
}

const P = p => ({ post: (u, b) => p.api.post(p.w(u), b), put: (u, b) => p.api.put(p.w(u), b), del: u => p.api.del(p.w(u)), get: u => p.api.get(p.w(u)) });
const ok = (ad, r) => { if (!(r.status >= 200 && r.status < 300)) throw Object.assign(new Error(`${ad}: ${r.status} ${String(r.data?.code || "")} ${String(r.data?.error || "").slice(0, 160)}`), { ret: r.status < 500 }); return r.data; };
const cop = (p, url) => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
/** Bir işi yapar; kimlikler o.id[k]'de durur. */
async function yap(p, o, op) {
  const q = P(p), id = o.id, C = o.C, { gun: date, tutar, hedef } = op;
  const h = hedef === undefined ? null : id[hedef];
  if (hedef !== undefined && !h) throw Object.assign(new Error("hedef yok"), { ret: true });
  const kayit = async (kind, ek = {}) => ({ id: ok(kind, await q.post(`accounts/${C}/entries`, { kind, amount: String(tutar), date, note: `${kind} ${tutar}`, method: "cash", similarOk: true, cashForce: true, force: true, ...ek })).entryId, date, ...ek });
  const kartYaz = async (plan, body) => { const once = new Set((ok("kart", await q.get(`plans/${plan}`)).entries || []).map(e => e.id)); ok(`kart ${body.kind}`, await q.post(`plans/${plan}/entries`, { method: "cash", cashForce: true, similarOk: true, date, amount: String(tutar), ...body })); return { plan, id: (ok("kart", await q.get(`plans/${plan}`)).entries || []).find(e => !once.has(e.id))?.id }; };
  switch (op.tip) {
    case "borc": id[op.k] = await kayit("debt", { dueDate: op.vade }); break;
    case "para": id[op.k] = await kayit("in"); break;
    case "odeme": id[op.k] = await kayit("out"); break;
    case "alacak": id[op.k] = await kayit("credit"); break;
    case "fatura": case "alis": { const f = await p.fatura(C, date, tutar / 10, { rest: "open" }, { fiyat: 10, vade: op.vade, kind: op.tip === "alis" ? "purchase" : "sale" }); id[op.k] = f; o.f.push(f); break; }
    case "taksitli": { const f = await p.fatura(C, date, tutar / 10, { rest: "installments", installments: { count: op.adet, firstDue: op.vade, everyMonths: 1 } }, { fiyat: 10 }); const plan = ok("fatura", await q.get(`invoices/${f.id}`)).planId; id[op.k] = { ...f, plan }; o.f.push(f); o.k.push(plan); break; }
    case "yeniKart": { const plan = await p.kart(C, date, tutar, op.adet, op.vade); id[op.k] = { plan }; o.k.push(plan); break; }
    case "mevcut": { const { id: plan } = ok("mevcut kart", await q.post("plans", { name: "Kart", registeredOn: date, total: String(op.toplam), accountId: C, mode: "manual", coversBalance: true })); o.k.push(plan); id[op.k] = { plan }; for (const [dueDate, amount] of op.taksitler) ok("taksit", await q.post(`plans/${plan}/items`, { dueDate, amount: String(amount) })); break; }
    case "karttan": id[op.k] = await kartYaz(h.plan, { kind: "in" }); break;
    case "kartIade": id[op.k] = await kartYaz(h.plan, { kind: "out" }); break;
    case "paraSil": ok("sil", await q.del(`accounts/${C}/entries/${h.id}?cashForce=1`)); delete id[hedef]; break;
    case "kartParaSil": ok("sil", await q.del(`plans/${h.plan}/entries/${h.id}?cashForce=1`)); delete id[hedef]; break;
    case "borcDuzelt": ok("düzelt", await q.put(`accounts/${C}/entries/${h.id}`, { kind: "debt", amount: String(tutar), date: h.date, dueDate: h.dueDate, cashForce: true, similarOk: true })); break;
    case "borcSil": ok("sil", await q.del(`accounts/${C}/entries/${h.id}?cashForce=1`)); break;
    case "borcGeri": { const row = ok("Silinenler", await p.api.get(cop(p, ""))).find(x => x.ref === h.id); if (!row) throw Object.assign(new Error("silinmemiş"), { ret: true }); ok("geri", await p.api.post(cop(p, "/restore"), { id: row.id, force: true, cashForce: true })); break; }
    case "fatDuzelt": { const d = ok("fatura", await q.get(`invoices/${h.id}`)); ok("düzenle", await q.post(`invoices/${h.id}/edit`, { kind: d.kind, accountId: C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: h.plan ? "installments" : "open", ...(h.plan ? { installments: { count: 2, firstDue: date, everyMonths: 1 } } : { dueDate: d.dueDate }) }, force: true, cashForce: true })); h.line = ok("fatura", await q.get(`invoices/${h.id}`)).lines[0].id; break; }
    case "iade": await p.iade(C, h, date, tutar / 10); break;
    case "stokIade": { o.p.urun ||= ok("ürün", await q.post("stock", { name: "İade Ürünü", unit: "Adet", openingQty: "1000", unitPrice: "10", openingCash: false })).id; ok("stoktan iade", await q.post(`stock/${o.p.urun}/moves`, { kind: "in", reason: "return", qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: C, date })); break; }
    case "supheli": ok("şüpheli", await q.post(`accounts/${C}/doubtful`, { amount: String(tutar), date, reason: "other" })); break;
    default: throw new Error(op.tip);
  }
}
/** Dizilerin [ilk, son] aralığındaki işleri gün gün; red: o.red[k]. yalniz: eski sürümün kabul ettikleri. */
async function yurut(p, O, diziler, s, bas, son, yalniz = null) {
  const gunler = [...new Set(diziler.flat().map(op => op.gun))].filter(g => g > bas && g <= son).sort();
  for (const g of gunler) {
    s.gun(g);
    for (const [c, ops] of diziler.entries()) if (!process.env.YALNIZ || process.env.YALNIZ === String(c)) for (const op of ops) if (op.gun === g) {
      const o = O[c];
      if (yalniz && !yalniz[c].yapilan.includes(op.k)) continue;
      try { await yap(p, o, op); o.yapilan.push(op.k); } catch (e) { (o.red ||= {})[op.k] = e.message; if (!/: 4\d\d |hedef yok|silinmemiş/.test(e.message)) o.kusur = `${op.tip} ${e.message}`.slice(0, 300); }
    }
  }
}
const ayrinti = async (p, o, ad) => { const f = []; for (const x of o.f) { const v = (await p.api.get(p.w(`invoices/${x.id}`))).data; f.push(`${v.number} ${Object.entries(v).filter(([k, x]) => typeof x === "number" && x && /open|paid|doubt|plan|cover|held|total|left|remain/i.test(k)).map(e => e.join("=")).join(",")} ${v.payState}`); } const k = []; for (const id of o.k) { const v = (await p.api.get(p.w(`plans/${id}`))).data; k.push(`${v.totals.total}/${v.totals.remaining} ${v.status || ""}`); } console.log(ad, "|", f.join(" ; "), "|", k.join(" ; ")); };
const bak = async (p, O) => { const out = {}; for (const [no, o] of Object.entries(O)) { if (process.env.YALNIZ === no) await ayrinti(p, o, is); try { Object.assign(out, await gorunum(p, { [no]: o }, { raporlu: false })); } catch (e) { out[no] = { HATA: e.message.slice(0, 300) }; } } return out; };
const ac = async (dataDir, s) => { const srv = await startTestServer({ dataDir, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); return { srv, api: apiOf(await loginAdmin(srv)) }; };
const temiz = O => Object.fromEntries(Object.entries(O).map(([c, { p: _, ...o }]) => [c, o]));

if (is === "uret") {
  const diziler = process.env.DIZI ? JSON.parse(readFileSync(process.env.DIZI, "utf8")) : uret(args[0], Number(args[1]), Number(args[2]));
  if (existsSync(klasor)) rmSync(klasor, { recursive: true });
  mkdirSync(klasor, { recursive: true });
  const s = saat("2026-09-01"), D = await ac(path.join(klasor, "data"), s);
  const company = ok("şirket", await D.api.post("/api/companies", { name: "Geçiş" })).company.id, p = islemler(D.api, company), ortak = {}, O = {};
  for (const c of diziler.keys()) O[c] = { ad: `Cari ${c}`, k: [], f: [], id: {}, yapilan: [], p: ortak, C: await p.cari(`Cari ${c}`) };
  await yurut(p, O, diziler, s, "", GECIS);
  s.gun(GECIS);
  const okuma = await bak(p, O);
  yaz("dizi", diziler); yaz("durum", { company, urun: ortak.urun, O: temiz(O), okuma });
  await D.srv.close();
  console.log(`[uret ${agac.split("/").at(-1)}] tohum ${args[0]}: cari ${diziler.length} · yapılan ${Object.values(O).reduce((a, o) => a + o.yapilan.length, 0)} / ${diziler.flat().filter(op => op.gun <= GECIS).length} · kusur ${Object.values(O).filter(o => o.kusur).map(o => o.kusur).slice(0, 2).join(" | ") || "yok"}`);
} else if (is === "devam") {
  const d = oku("durum"), diziler = oku("dizi"), s = saat(GECIS), kopya = path.join(klasor, "data2");
  if (existsSync(kopya)) rmSync(kopya, { recursive: true });
  cpSync(path.join(klasor, "data"), kopya, { recursive: true });
  const D = await ac(kopya, s), p = islemler(D.api, d.company), ortak = { urun: d.urun };
  const O = Object.fromEntries(Object.entries(d.O).map(([c, o]) => [c, { ...o, p: ortak }]));
  const ilk = await D.api.get(p.w("accounts"));
  if (ilk.status !== 200) { console.log(`AÇILMADI ${ilk.status} ${JSON.stringify(ilk.data).slice(0, 260)}`); yaz("devam", { acilmadi: ilk.data }); } else {
    const r1 = await bak(p, O);
    await yurut(p, O, diziler, s, GECIS, SON);
    s.gun(SON);
    const r2 = await bak(p, O);
    let mutabakat = "tamam"; try { await p.mutabakat("geçiş"); } catch (e) { mutabakat = e.message.slice(0, 200); }
    yaz("devam", { O: temiz(O), r1, r2, mutabakat });
    console.log(`[devam ${agac.split("/").at(-1)}] açıldı · mutabakat ${mutabakat} · kusur ${Object.values(O).filter(o => o.kusur).map(o => o.kusur).slice(0, 2).join(" | ") || "yok"}`);
  }
  await D.srv.close();
  rmSync(kopya, { recursive: true });
} else if (is === "tekrar") {
  const d = oku("durum"), diziler = oku("dizi"), v = oku("devam"), s = saat("2026-09-01"), veri = path.join(klasor, "data3");
  if (existsSync(veri)) rmSync(veri, { recursive: true });
  const D = await ac(veri, s), company = ok("şirket", await D.api.post("/api/companies", { name: "Geçiş" })).company.id, p = islemler(D.api, company), ortak = {}, O = {};
  for (const c of diziler.keys()) O[c] = { ad: `Cari ${c}`, k: [], f: [], id: {}, yapilan: [], p: ortak, C: await p.cari(`Cari ${c}`) };
  const yapilan = (v.O || d.O);
  await yurut(p, O, diziler, s, "", GECIS, yapilan);
  s.gun(GECIS);
  const r1 = await bak(p, O);
  await yurut(p, O, diziler, s, GECIS, SON, yapilan);
  s.gun(SON);
  const r2 = await bak(p, O);
  yaz("tekrar", { O: temiz(O), r1, r2 });
  await D.srv.close();
  rmSync(veri, { recursive: true });
  // Karşılaştırma: güncellenen dosya ↔ baştan yeni sürüm. Yeni sürümün reddettiği işi olan cari ayrı sayılır.
  const ozet = x => x?.HATA ? { HATA: x.HATA } : { gecikmis: x.gecikmis / 100, bakiye: x.bakiye / 100, liste: [x.liste.gecikmis / 100, x.liste.bakiye / 100], kartlar: x.kartlar.map(k => `${k.toplam / 100}/${k.kalan / 100}/${k.satirlar.map(a => a.replace(/^.*?(\d{4}-\d\d-\d\d|\d\d\.\d\d\.\d{4})/, "$1")).join(" ")}`), fatura: x.acikFaturalar.map(f => f.kalan / 100) };
  let ayni = 0, redli = 0; const farkli = [];
  for (const c of diziler.keys()) {
    if (Object.keys(O[c].red || {}).length) { redli += 1; farkli.push({ c, red: O[c].red }); continue; }
    const a1 = ozet(v.r1?.[c]), b1 = ozet(r1[c]), a2 = ozet(v.r2?.[c]), b2 = ozet(r2[c]);
    if (JSON.stringify([a1, a2]) === JSON.stringify([b1, b2])) ayni += 1; else farkli.push({ c, a1, b1, a2, b2, eski: ozet(d.okuma[c]), ops: diziler[c].filter(op => yapilan[c].yapilan.includes(op.k)) });
  }
  yaz("fark", farkli);
  console.log(`[tekrar] aynı ${ayni} · farklı ${farkli.length - redli} · yeni sürümün reddettiği ${redli}: ${farkli.slice(0, 6).map(x => `#${x.c}${x.red ? `(${Object.values(x.red)[0].slice(0, 60)})` : ""}`).join(" ")}`);
}
process.exit(0);
