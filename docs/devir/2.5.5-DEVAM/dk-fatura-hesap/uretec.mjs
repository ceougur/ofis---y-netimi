// DK bağımsız üreteç: node uretec.mjs <ilk tohum> <adet> [yil]
const ROOT = process.env.KOK || "/home/user/ofis---y-netimi/.claude/worktrees/agent-ae9c29b0a710f2400";
const { dosyaAc, kurus, hucre } = await import(`${ROOT}/test/fixtures/fatura-255-ortak.mjs`);
const { removeTestDir } = await import(`${ROOT}/test/helpers.mjs`);
const [ilk, adet, mod = "yil"] = process.argv.slice(2);
const rnd = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const plus = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const ayEkle = (m, n) => { let [y, a] = m.split("-").map(Number); a += n; while (a > 12) { a -= 12; y++; } while (a < 1) { a += 12; y--; } return `${y}-${String(a).padStart(2, "0")}`; };
const aySon = m => plus(`${ayEkle(m, 1)}-01`, -1);
const J = JSON.stringify;
const PARA = new Set(["100", "101", "102", "103", "108", "120", "121", "320", "321", "127", "159", "340"]);
let hata = 0; const say = {};
const bulgu = (t, ad, ...x) => { hata++; if (hata < 60) console.log(`BULGU [tohum ${t}] ${ad}`, ...x.map(v => (typeof v === "string" ? v : J(v)).slice(0, 700))); };
const fark = (a, b) => { const out = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((a[k] || 0) !== (b[k] || 0)) out[k] = [a[k] || 0, b[k] || 0]; return out; };
const temiz = o => J(o, (k, v) => (/generatedAt|at$|elapsed|today/i.test(k) && typeof v === "string" ? undefined : v));

async function kos(t) {
  const r = rnd(t * 7919 + 13), pick = a => a[Math.floor(r() * a.length)], int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const bas = mod === "gecis" ? "2026-10-20" : "2026-01-05";
  const son = mod === "gecis" ? "2027-02-20" : "2026-05-20";
  const D = await dosyaAc(bas, { fxEnabled: true });
  const gunluk = []; // ikiz için
  const C = [], S = [], P = [];
  try {
    for (const a of ["Ali", "Veli"]) C.push(await D.cari(a)); for (const a of ["Sat1", "Sat2"]) S.push(await D.cari(a, "supplier"));
    for (const a of ["Defter", "Kalem"]) P.push(await D.urun(a));
    const belgeler = [], mahsuplu = new Map(); let gun = bas, kilit = "";
    const kdvEtki = id => { const b = D.satirlar("SELECT kind, try_vat AS v, try_withheld AS w, issue_date AS d, vat_period AS p, number FROM invoices WHERE id=?", id)[0]; const v = kurus(b.v), w = kurus(b.w); return { ay: b.p || b.d.slice(0, 7), net: b.kind === "sale" || b.kind === "smm" ? v - w : b.kind === "sale_return" ? -(v - w) : b.kind === "purchase" ? -v : v }; };
    const netler = () => { const n = new Map(); const ek = (m, x) => n.set(m, (n.get(m) || 0) + x); for (const b of belgeler) { if (b.silindi) continue; const e = b.etki; ek(e.ay, e.net); if (b.iptal) { const m = b.iptal.slice(0, 7); ek(e.ay > m ? e.ay : m, -e.net); } } return n; };
    const kalem = (stoklu, gider, ek = {}) => { const o = pick([0, 1, 10, 20]); const fiyat = int(100, 99999) / 100; return stoklu ? { itemId: pick(P), name: "Mal", unit: "Adet", qty: int(1, 9), unitPrice: fiyat, discountRate: pick([0, 0, 7.5]), vatRate: o, ...ek } : { name: "Hizmet", qty: int(1, 3), unitPrice: fiyat, discountRate: pick([0, 0, 12.5]), vatRate: o, ...(o === 0 ? { exemptionCode: "351" } : {}), ...(gider ? { expenseCode: pick(["rent", "marketing", "finance", "asset", "other", ""]) } : {}), ...ek }; };
    const govde = () => {
      const tur = pick(["sale", "sale", "sale", "purchase", "purchase", "purchase", "smm", "ihracat"]);
      const stoklu = r() < 0.45 && tur !== "smm" && tur !== "ihracat";
      const lines = Array.from({ length: int(1, 3) }, () => kalem(stoklu, tur === "purchase"));
      const b = { lines, tur, stoklu };
      if (tur === "ihracat") { b.kind = "sale"; b.scenario = "service_sale"; for (const l of lines) { l.vatRate = 0; l.exemptionCode = "301"; } }
      else b.kind = tur;
      if (tur === "smm") { b.stoppageRate = pick([0, 20]); }
      if (stoklu) b.scenario = tur === "sale" ? "goods_sale" : "goods_purchase"; else if (tur === "purchase") b.scenario = "expense_purchase";
      if (!stoklu && ["sale", "purchase"].includes(tur) && r() < 0.35) for (const l of lines) if (l.vatRate === 20) l.withholdingCode = pick(["612", "616", "624"]);
      if (!stoklu && tur === "purchase" && r() < 0.25) b.stoppageRate = 20;
      if (r() < 0.25 && tur !== "smm") { b.currency = pick(["USD", "EUR"]); b.rate = int(300000, 500000) / 10000; for (const l of lines) l.unitPrice = Math.max(0.33, Math.round(l.unitPrice / 40 * 100) / 100); }
      if (r() < 0.25) b.pricesIncludeVat = true;
      if (tur === "purchase" && r() < 0.3) b.donem = int(1, 3);
      const p = r();
      b.odeme = p < 0.6 || b.currency || lines.reduce((x, l) => x + l.qty * l.unitPrice * (1 - l.discountRate / 100), 0) < 150 ? "acik" : p < 0.75 ? "pesin" : p < 0.88 && tur !== "purchase" ? "taksit" : "cek";
      return b;
    };
    const kes = async g => {
      const { tur, stoklu, donem, odeme, ...b } = g;
      const cari = b.kind === "purchase" ? S[g.c] : C[g.c];
      const payment = odeme === "pesin" ? { cash: [{ amount: 50, method: "cash" }] } : odeme === "cek" ? { cheques: [{ instrument: "cheque", amount: 60, dueDate: plus(g.gun, 40), serialNo: String(int(1, 1e6)), bank: "Ziraat" }] } : odeme === "taksit" ? { rest: "installments", installments: { count: 2, firstDue: plus(g.gun, 30), everyMonths: 1 } } : {};
      return D.fatura(cari, g.gun, { ...b, ...(donem ? { vatPeriod: ayEkle(g.gun.slice(0, 7), donem) } : {}), payment, stockForce: true });
    };
    const oku = async gunler => { const o = {}; for (const g of gunler) { const y = g.slice(0, 4); const gt = await D.oku(`financial-statements/income-statement?from=${y}-01-01&to=${g}`); const bl = await D.oku(`financial-statements/balance-sheet?date=${g}`); o[g] = { m: await D.mizan(g), gt: { kar: gt.subtotals, smm: gt.smm, kd: gt.kesinDegil }, bl: { fark: bl.fark, t: bl.totals ?? bl.subtotals, kd: bl.kesinDegil } }; } return o; };
    const kdvAy = async m => { const k = await D.kdv(`${m}-01`, aySon(m)); return { s: k.satirlar.slice().sort(), o: k.ozet }; };
    // açılış stoku
    for (const p of P) { const g = { kind: "purchase", tur: "purchase", stoklu: true, scenario: "goods_purchase", c: 0, gun, odeme: "acik", lines: [{ itemId: p, name: "Mal", unit: "Adet", qty: 400, unitPrice: 12.5, discountRate: 0, vatRate: 20 }] }; const id = await kes(g); belgeler.push({ id, g, etki: kdvEtki(id), sabit: true }); }
    while (gun < son) {
      gun = plus(gun, int(1, 5)); D.gun(gun);
      const n = int(1, 3);
      for (let k = 0; k < n; k++) {
        const z = r(); const acikAy = b => !mahsuplu.has(b.etki.ay) && !mahsuplu.has(b.g.gun.slice(0, 7)); const canli = belgeler.filter(b => !b.iptal && !b.silindi && !b.sabit);
        if (z < 0.45 || !canli.length) {
          const g = govde(); g.c = int(0, 1); g.gun = g.kind !== "purchase" || r() < 0.7 ? gun : plus(gun, -int(1, 9)); if (g.gun < bas || mahsuplu.has(g.gun.slice(0, 7)) || (kilit && g.gun <= kilit)) g.gun = gun;
          if (mahsuplu.has(g.gun.slice(0, 7))) continue;
          const id = await kes(g); belgeler.push({ id, g, etki: kdvEtki(id) }); say[`kes ${g.tur}`] = (say[`kes ${g.tur}`] || 0) + 1;
        } else if (z < 0.52) { // iade
          const b = pick(canli.filter(b => ["sale", "purchase"].includes(b.g.kind) && !b.iade && !b.kaynak && b.g.odeme !== "taksit" && b.g.tur !== "ihracat")); if (!b || (kilit && gun <= kilit)) continue;
          const l0 = (await D.oku(`invoices/${b.id}`)).lines[0]; const o = b.g.lines[0]; const satis = b.g.kind === "sale";
          const res = await D.dene("invoices", { kind: satis ? "sale_return" : "purchase_return", accountId: satis ? C[b.g.c] : S[b.g.c], issueDate: gun, originalId: b.id, number: `IA${int(1, 1e8)}`, ...(b.g.currency ? { currency: b.g.currency, rate: b.g.rate } : {}), ...(b.g.pricesIncludeVat ? { pricesIncludeVat: true } : {}), lines: [{ ...o, originLineId: l0.id, qty: 1 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true, stockForce: true });
          if (res.status !== 200 && res.status !== 201) { say[`iade ret ${res.error}`.slice(0, 90)] = 1; continue; }
          belgeler.push({ id: res.data.id, g: { kind: satis ? "sale_return" : "purchase_return", tur: "iade", gun, odeme: "acik", c: b.g.c }, etki: kdvEtki(res.data.id), kaynak: b }); b.iade = (b.iade || 0) + 1; say.iade = (say.iade || 0) + 1;
        } else if (z < 0.60) { // düzenle
          const b = pick(canli.filter(b => acikAy(b) && !b.iade && !b.kaynak && (!kilit || b.g.gun > kilit))); if (!b) continue;
          await D.duzenle(b.id, r() < 0.5 ? { note: `n${k}` } : { lines: [{ ...b.g.lines[0], unitPrice: Math.round((b.g.lines[0].unitPrice + 1.11) * 100) / 100 }, ...b.g.lines.slice(1)] }); b.g.lines = D.bodies.get(b.id).lines; b.etki = kdvEtki(b.id); say.duzenle = (say.duzenle || 0) + 1;
        } else if (z < 0.64) { const b = pick(canli.filter(b => !b.iade && !b.kaynak && acikAy(b) && (!kilit || b.g.gun > kilit))); if (!b) continue; const x = await D.sil(b.id); if (x.status === 200) { b.silindi = true; say.sil = (say.sil || 0) + 1; } else bulgu(t, "Sil reddi beklenmiyordu", x.error); 
        } else { // iptal
          const b = pick(canli.filter(b => !b.iade)); if (!b) continue;
          const ayni = b.g.gun.slice(0, 4) === gun.slice(0, 4); const cd = ayni ? (gun > b.g.gun ? gun : b.g.gun) : `${b.g.gun.slice(0, 4)}-12-31`;
          const adaylar = new Set([b.g.gun, plus(cd, -1), aySon(b.g.gun.slice(0, 7))]); for (let i = 0; i < 1; i++) adaylar.add(plus(cd, -int(1, 90)));
          const gunler = [...adaylar].filter(g => g >= bas && g < cd); const aylar = []; for (let m = bas.slice(0, 7); m <= ayEkle(gun.slice(0, 7), 1); m = ayEkle(m, 1)) if (m !== cd.slice(0, 7)) aylar.push(m);
          const once = await oku(gunler), kO = {}; for (const m of aylar) kO[m] = await kdvAy(m); const fO = J((await D.fisler()).map(f => [f.month, f.status, f.stale])); const mO = await D.mizan(gun);
          const res = await D.iptalDene(b.id);
          const kilitli = kilit && b.g.gun <= kilit, yilRet = cd.endsWith("12-31") && mahsuplu.has(cd.slice(0, 7));
          if (kilitli || yilRet) { if (res.status !== 409) bulgu(t, "ret bekleniyordu", b.g.gun, gun, res.status); else say[`ret ${res.code}`] = (say[`ret ${res.code}`] || 0) + 1; if (J(await D.mizan(gun)) !== J(mO)) bulgu(t, "ret mizanı değiştirdi"); continue; }
          if (res.status !== 200) { bulgu(t, `iptal reddi ${b.g.tur} ${b.g.gun}->${gun}`, res.status, res.error); continue; }
          b.iptal = cd; b.iptalGun = gun; if (b.kaynak) b.kaynak.iade--; say[`iptal ${b.g.tur}/${b.g.odeme}`] = (say[`iptal ${b.g.tur}/${b.g.odeme}`] || 0) + 1;
          const gercek = D.satirlar("SELECT cancel_date AS d FROM invoices WHERE id=?", b.id)[0].d; if (gercek !== cd) bulgu(t, "iptal günü", gercek, cd);
          const sonra = await oku(gunler); const para = b.g.odeme === "pesin" || b.g.odeme === "cek";
          for (const g of gunler) { const f = fark(once[g].m, sonra[g].m); const kalan = Object.fromEntries(Object.entries(f).filter(([k]) => !(para && PARA.has(k.slice(0, 3))))); if (Object.keys(kalan).length) bulgu(t, `MİZAN ${g} değişti; ${b.g.tur}/${b.g.odeme} ${b.g.gun} iptal ${cd}`, f); if (temiz(once[g].gt) !== temiz(sonra[g].gt)) bulgu(t, `GELİR TABLOSU ${g} değişti; ${b.g.tur}${b.g.stoklu ? " stoklu" : ""}${b.g.currency || ""} ${b.g.gun} iptal ${cd}`, once[g].gt, sonra[g].gt); if (!para && temiz(once[g].bl) !== temiz(sonra[g].bl)) bulgu(t, `BİLANÇO ${g} değişti; ${b.g.tur} ${b.g.gun} iptal ${cd}`, once[g].bl, sonra[g].bl); }
          const ozel = b.etki.ay > cd.slice(0, 7) ? b.etki.ay : "";
          for (const m of aylar) { const y = await kdvAy(m); const a = kO[m]; if (m === ozel) continue; const h = o => [o["Hesaplanan KDV (391) (İadeler Düşülmüş)"], o["İndirilecek KDV (191) (İadeler Düşülmüş)"]]; if (J(a.s) !== J(y.s) || J(h(a.o)) !== J(h(y.o)) || (m < cd.slice(0, 7) && J(a.o) !== J(y.o))) bulgu(t, `KDV ÖZETİ ${m} değişti; ${b.g.tur} ${b.g.gun} dönem ${b.etki.ay} iptal ${cd}`, a, y); }
          const fS = J((await D.fisler()).map(f => [f.month, f.status, f.stale])); if (fO !== fS) bulgu(t, "FİŞ GÜNCELLİĞİ", fO, fS, b.g.gun, b.etki.ay, cd);
        }
      }
      // mahsup: geçmiş ay sonlarını sırayla
      if (r() < 0.35) {
        const n2 = netler();
        for (let m = bas.slice(0, 7); aySon(m) <= gun && m < gun.slice(0, 7); m = ayEkle(m, 1)) {
          if (mahsuplu.has(m)) continue;
          const once = ayEkle(m, -1); const res = await D.dene("tax/vat-offset", { month: m });
          const devreden = mahsuplu.size ? [...mahsuplu.entries()].sort().at(-1)[1].sonraki : 0; const pos = (n2.get(m) || 0) - devreden;
          if (res.status !== 200) { if (pos !== 0 || devreden) bulgu(t, `mahsup ${m} reddi`, res.error, n2.get(m), devreden); say["mahsup boş"] = (say["mahsup boş"] || 0) + 1; mahsuplu.set(m, { sonraki: devreden, bos: true }); continue; }
          const f = (await D.fisler()).find(x => x.month === m && x.status === "active"); if (f.payableMinor !== Math.max(0, pos) || f.carryOutMinor !== Math.max(0, -pos)) bulgu(t, `ZİNCİR ${m}`, { payable: f.payableMinor, carry: f.carryOutMinor }, { pos, net: n2.get(m), devreden });
          mahsuplu.set(m, { sonraki: Math.max(0, -pos) }); say.mahsup = (say.mahsup || 0) + 1; const mz = await D.mizan(aySon(m));
          const o = (await kdvAy(m)).o; if (kurus(o["Ödenecek KDV"] ?? 0) !== Math.max(0, pos) || kurus(o["Sonraki Döneme Devreden KDV"] ?? 0) !== Math.max(0, -pos)) bulgu(t, `ÖZET ≠ zincir ${m}`, o, pos);
          if (r() < 0.2) { await D.fisGeriAl(m); mahsuplu.delete(m); say.geri = (say.geri || 0) + 1; break; }
        }
      } else if (r() < 0.05) { kilit = plus(gun, -int(20, 60)); if (kilit > bas) await D.kilit(kilit); else kilit = ""; } else if (kilit && r() < 0.3) { await D.kilit(""); kilit = ""; }
      const n3 = netler(); for (const f of await D.fisler()) if (f.status === "active" && f.stale) bulgu(t, `fiş güncel değil ${f.month} (${gun})`, f);
    }
    if (kilit) { await D.kilit(""); }
    // son: her ayın özeti = model; mutabakat
    const n = netler(); for (const [m, x] of [...n].sort()) { const o = (await kdvAy(m)).o; const g = kurus(o["Hesaplanan KDV (391) (İadeler Düşülmüş)"]) - kurus(o["İndirilecek KDV (191) (İadeler Düşülmüş)"]); if (g !== x) bulgu(t, `AY NETİ ${m}`, { ozet: g, model: x }, o); }
    try { await D.mutabakat("son"); } catch (e) { bulgu(t, "MUTABAKAT", e.message); }
    const tally = D.app.integrity?.stats?.().tally; if (tally?.bulgu) bulgu(t, "hızlı kapı bulgu", tally);
    // iptal edilen her belgenin asıl + ters maddesi 0
    const es = new Map(D.app.ledger.build().map(e => [e.id, e])); for (const b of belgeler) { const a = es.get(`invoice:${b.id}`), c = es.get(`invoice-cancel:${b.id}`); if (b.silindi ? a || c : b.iptal ? !a || !c || c.date !== b.iptal : !a || c) bulgu(t, "madde kümesi", b, !!a, !!c); }
    // ikiz: iptal edilmiş / silinmiş belgeler hiç kesilmeden
    const D2 = await dosyaAc(bas, { fxEnabled: true });
    try {
      const map = new Map(); const c2 = [], s2 = [], p2 = []; for (const a of ["Ali", "Veli"]) c2.push(await D2.cari(a)); for (const a of ["Sat1", "Sat2"]) s2.push(await D2.cari(a, "supplier")); for (const a of ["Defter", "Kalem"]) p2.push(await D2.urun(a));
      const cev = l => ({ ...l, ...(l.itemId ? { itemId: p2[P.indexOf(l.itemId)] } : {}) }); D2.gun(gun);
      for (const b of belgeler) { if (b.iptal || b.silindi) continue; const { tur, stoklu, donem, odeme, c, gun: gg, ...g } = b.g; if (b.kaynak) { const o = b.kaynak; const l0 = (await D2.oku(`invoices/${map.get(o.id)}`)).lines[0]; map.set(b.id, await D2.fatura(b.g.kind === "sale_return" ? c2[c] : s2[c], gg, { kind: b.g.kind, originalId: map.get(o.id), number: `X${map.size}`, ...(o.g.currency ? { currency: o.g.currency, rate: o.g.rate } : {}), ...(o.g.pricesIncludeVat ? { pricesIncludeVat: true } : {}), lines: [{ ...cev(o.g.lines[0]), originLineId: l0.id, qty: 1 }], stockForce: true })); continue; }
        const payment = D.bodies.get(b.id).payment; map.set(b.id, await D2.fatura(b.g.kind === "purchase" ? s2[c] : c2[c], gg, { ...g, lines: g.lines.map(cev), ...(donem ? { vatPeriod: ayEkle(gg.slice(0, 7), donem) } : {}), payment, stockForce: true })); }
      const vergi = m => { const o = { ...m }; let x = 0; for (const k of ["190", "191", "391", "360"]) { x += kurus(o[k]); delete o[k]; } o.V = x / 100; return o; };
      for (const g of [gun, ...(mod === "gecis" ? ["2026-12-31"] : [])]) {
        const iptalSonra = belgeler.some(b => b.iptal && b.iptal > g && b.g.gun <= g); if (iptalSonra) { say["ikiz atlandı"] = 1; continue; }
        const f = fark(vergi(await D.mizan(g)), vergi(await D2.mizan(g))); if (Object.keys(f).length) bulgu(t, `İKİZ mizan ${g}`, f);
        const q = async d => { const x = await d.oku(`financial-statements/income-statement?from=${g.slice(0, 4)}-01-01&to=${g}`); return J([x.subtotals, x.smm.minor, x.smm.differenceMinor]); }; const [a, b] = [await q(D), await q(D2)]; if (a !== b) bulgu(t, `İKİZ gelir tablosu ${g}`, a, b); say.ikiz = (say.ikiz || 0) + 1;
      }
    } finally { await D2.close(); removeTestDir(D2.yer.root); }
  } finally { await D.close(); removeTestDir(D.yer.root); }
}
for (let t = Number(ilk); t < Number(ilk) + Number(adet); t++) { const s = Date.now(); try { await kos(t); } catch (e) { bulgu(t, "KOPTU", e.message, String(e.stack).split("\n").slice(1, 8).join(" | ")); } console.log(`tohum ${t} bitti ${Date.now() - s} ms, hata ${hata}`); }
console.log(J(say, null, 1)); console.log(`SONUC hata ${hata}`); process.exit(hata ? 1 : 0);
