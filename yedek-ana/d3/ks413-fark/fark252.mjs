// fark252 (22.12.2026; ana oturum) — KS41-3 GERİ ALMASININ RASTGELE FARK TESTİ: aynı tohumdan üretilen AYNI işlem dizisi üç gerçek kodda koşulur ve her adımdan sonra karşılaştırılır:
//   yeni  = geri alınmış kod (bu ağacın kendisi) · v252 = yayındaki 2.5.2'nin gerçek kodu (etiket v2.5.2) · aday = geri almadan önceki son aday (544a68ffb).
// BEKLENEN (koşudan ÖNCE yazıldı):
//   KİP N (Dönem Kilidi hiç yok): yeni = v252, HER alan, HER adım (istisna yok). 'aday ≠ v252' sayılır — testin dişi: 0 çıkarsa üretici KS41-3 sınıfına hiç girmemiştir, koşu kanıt sayılmaz.
//   KİP K (kilit konur / kalkar / ilerler): 2.5.3'ün ÖBÜR kararları (kilitli iadenin kestiği taksit kaydı, KS41-2 / KS42 sınırı, KS41-1 …) 2.5.2'den farklıdır; geri alma onlara dokunmamalı →
//     her alanda yeni ∈ {v252, aday}; v252 = aday ise yeni de aynı. İkisinden de farklı değer = BULGU.
// BEKLENTİ DÜZELTMESİ (04:35 UTC, iki tohumluk duman koşusundan SONRA; programa uydurma değil, atlanmış iki KARAR — ders 40): iki alanı KS41-3'ten bağımsız 2.5.3 kararları belirler, 2.5.2 ölçü değildir:
//     hatirlatma = kart pencerelerinin Geciken toplamı (S-P1-FREN = A: 'WhatsApp / Ödeme Hatırlatma ekranlardaki gecikmiş hesabını kullanır'); iadeAcik = 0 (S-D82-1 = A, KS41-1 = B: iadenin artanı carinin avansı).
//     İki kipte de bu ölçüyle denetlenir. 'Testin dişi' yalnız ÖBÜR alanlarda sayılır (bu ikisi 2.5.2'den zaten ayrıdır, KS41-3 sınıfına girildiğini göstermez).
//   İşlem sonucu (2xx ya da kod) için de aynı iki kural. Sonuçlar üç kodda ayrışırsa (kabul / ret) o cari o adımdan sonra karşılaştırılmaz (geçmişi artık farklı), 'ayrıştı' sayılır.
// Ortam: FARK_TOHUMLAR "1-20", FARK_KIP N|K, FARK_AGAC (yeni kodun ağacı), FARK_ADIM (14), FARK_OUT (jsonl).
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const AGAC = process.env.FARK_AGAC;
const { CURRENT, bootVersion, checkoutTag } = await import(pathToFileURL(path.join(AGAC, "test", "guvenilirlik", "surumler.mjs")).href);
const SURUM = [["yeni", CURRENT], ["v252", "v2.5.2"], ["aday", process.env.FARK_ADAY || "544a68ffb"]];
if (process.argv[2] === "hazirla") { for (const [, s] of SURUM) if (s !== CURRENT) console.log(s, checkoutTag(s).commit.slice(0, 9)); process.exit(0); }
const aralik = s => s.split(",").filter(Boolean).flatMap(p => { const [a, b] = p.split("-").map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i); });
const KIP = process.env.FARK_KIP || "N", ADIM = Number(process.env.FARK_ADIM || 14), CARI = 3, OUT = process.env.FARK_OUT;
const kurus = v => Math.round((Number(v) || 0) * 100);
const gunEkle = (g, n) => { const d = new Date(`${g}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function uret(tohum) {
  const r = mulberry32(tohum * 7919 + (KIP === "K" ? 5 : 11));
  const sec = arr => arr[Math.floor(r() * arr.length)];
  const agir = pairs => { let x = r() * pairs.reduce((s, [, w]) => s + w, 0); for (const [v, w] of pairs) if ((x -= w) < 0) return v; return pairs.at(-1)[0]; };
  const cariler = Array.from({ length: CARI }, () => ({ eski: agir([[0, 2], [200, 2], [1000, 3]]), adet: sec([2, 3, 4]), birim: sec([300, 250]), taksit: sec([2, 3]), ilkVade: sec(["2027-01-15", "2027-02-01"]),
    bagsiz: agir([[0, 1], [150, 1], [300, 3], [450, 1]]), bagsizTur: agir([["nakit", 3], ["cek", 2]]), sonraBorc: agir([[0, 2], [200, 2], [1000, 2]]), kart: agir([[0, 5], [100, 1], [300, 1]]) }));
  const say = () => Array(CARI).fill(0), iade = say(), bagsiz = cariler.map(c => (c.bagsiz ? 1 : 0)), tahsil = cariler.map(c => (c.kart ? 1 : 0)), adimlar = [];
  let gun = "2027-01-05";
  const agirlik = [["iade", 5], ["iptal", 1.5], ["bagsiz", 2.5], ["bagsizSil", 3], ["borc", 1], ["mevcut", 1.2], ["tahsil", 1.2], ["tahsilSil", 0.6], ...(KIP === "K" ? [["kilit", 3]] : [])];
  for (let k = 0; k < ADIM; k++) {
    gun = gunEkle(gun, Math.floor(r() * 6));
    const c = Math.floor(r() * CARI), tur = agir(agirlik), tarih = r() < 0.8 ? gun : gunEkle(gun, -Math.floor(r() * 25));
    if (tur === "iade") adimlar.push({ tur, c, gun, tarih: gun, adet: agir([[1, 4], [2, 2], [3, 2], [4, 1]]), no: iade[c]++ });
    else if (tur === "iptal") adimlar.push({ tur, c, gun, hedef: iade[c] ? Math.floor(r() * iade[c]) : -1 });
    else if (tur === "bagsiz") adimlar.push({ tur, c, gun, tarih, tutar: agir([[100, 2], [300, 3], [450, 1], [900, 1]]), arac: agir([["nakit", 3], ["cek", 1]]), no: bagsiz[c]++ });
    else if (tur === "bagsizSil") adimlar.push({ tur, c, gun, hedef: bagsiz[c] ? Math.floor(r() * bagsiz[c]) : -1 });
    else if (tur === "borc") adimlar.push({ tur, c, gun, tarih, tutar: agir([[200, 2], [700, 1]]) });
    else if (tur === "mevcut") adimlar.push({ tur, c, gun, olcu: agir([["tam", 4], ["eksik", 1], ["fazla", 1]]) });
    else if (tur === "tahsil") adimlar.push({ tur, c, gun, tarih, tutar: agir([[100, 1], [300, 3], [600, 1]]), fazla: r() < 0.3, no: tahsil[c]++ });
    else if (tur === "tahsilSil") adimlar.push({ tur, c, gun, hedef: tahsil[c] ? Math.floor(r() * tahsil[c]) : -1 });
    else adimlar.push({ tur, gun, kilit: agir([["", 4], ["2026-12-31", 4], ["2026-11-30", 1], ["2027-01-10", 1]]) });
  }
  return { cariler, ilkKilit: KIP === "K" && r() < 0.7 ? "2026-12-31" : "", adimlar };
}
const opAd = o => o.tur === "kilit" ? `kilit ${o.kilit || "kaldır"}` : `c${o.c} ${o.tur}${o.no !== undefined ? `#${o.no}` : o.hedef !== undefined ? ` #${o.hedef}` : ""} ${o.adet ? `${o.adet} adet` : o.tutar || o.olcu || ""}${o.arac === "cek" ? " çek" : ""}${o.fazla ? " fazla" : ""} (${o.gun}${o.tarih && o.tarih !== o.gun ? `, tarih ${o.tarih}` : ""})`;
const iyi = res => res.status >= 200 && res.status < 300;
const ok = async (label, promise) => { const res = await promise; if (!iyi(res)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`); return res.data; };
const sonucOf = res => (iyi(res) ? "2xx" : `${res.status}:${(res.data && typeof res.data === "object" && res.data.code) || ""}`);
const W = p => `/api/workspace/${p}`;
async function kos(surum, plan, kok) {
  const saat = { gun: "2026-11-01", n: 0 };
  const now = () => new Date(Date.parse(`${saat.gun}T09:00:00+03:00`) + (saat.n += 7));
  const s = await bootVersion(surum, { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), now, integrityScan: false });
  const kayit = [];
  try {
    const api = await s.login(); const X = []; let sira = 0;
    const defter = async x => (await ok("cari", api.get(W(`accounts/${x.C}`))));
    const kartGirdi = async x => { const p = await ok("kart", api.get(W(`plans/${x.P}`))); return (p.entries || p.plan?.entries || []).map(e => e.id); };
    const bagsizYaz = async (x, tutar, arac, tarih) => {
      const not = `bagsiz-${(sira += 1)}`;
      if (arac === "cek") { const r = await api.post(W("cheques"), { direction: "in", instrument: "cheque", amount: String(tutar), accountId: x.C, issueDate: tarih, dueDate: gunEkle(tarih, 10), serialNo: not, bank: "Akbank", drawer: "Fark" }); return { r, k: iyi(r) ? { cek: r.data.id } : null }; }
      const r = await api.post(W(`accounts/${x.C}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: tarih, note: not, cashForce: true });
      if (!iyi(r)) return { r, k: null };
      const l = (await defter(x)).ledger.find(e => (e.note || "").includes(not)); return { r, k: l ? { giris: l.entryId || l.id } : null };
    };
    const tahsilYaz = async (x, tutar, tarih, fazla) => { const once = new Set(await kartGirdi(x)); const r = await api.post(W(`plans/${x.P}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: tarih, cashForce: true, ...(fazla ? { overpay: true } : {}) }); return { r, id: iyi(r) ? (await kartGirdi(x)).find(e => !once.has(e)) || null : null }; };
    const borcYaz = (x, tutar, tarih) => api.post(W(`accounts/${x.C}/entries`), { kind: "debt", amount: String(tutar), date: tarih, note: `borc-${(sira += 1)}` });
    const kilitle = g => api.put("/api/admin/period-lock", { lockedUntil: g, force: true });
    const durum = async () => {
      const wa = (await ok("wa", api.post(W("whatsapp/targets"), { kind: "message", all: true, status: "all" }))).recipients || [];
      const out = [];
      for (const x of X) {
        const a = await defter(x), kartlar = [];
        for (const id of [x.P, ...x.mevcut]) { const p = await ok("kart", api.get(W(`plans/${id}`))); const t = p.totals || p.plan?.totals || {}; const it = p.items || p.plan?.items || [];
          kartlar.push({ toplam: kurus(t.total), odenen: kurus(t.paid), kalan: kurus(t.remaining), geciken: kurus(t.overdue), acik: it.filter(i => kurus(i.remaining) > 0).map(i => `${i.dueDate}:${kurus(i.remaining)}`).join(" ") }); }
        const acik = async id => { const v = await ok("fatura", api.get(W(`invoices/${id}`))); return kurus("ownOpen" in v ? v.ownOpen : v.open); };
        const iadeAcik = []; for (const i of x.iade) iadeAcik.push(i ? await acik(i) : null);
        out.push({ bakiye: kurus(a.totals.balance), gecikmis: kurus(a.totals.overdueDebt), fAcik: await acik(x.F), iadeAcik: JSON.stringify(iadeAcik), hatirlatma: kurus(wa.find(q => q.id === x.C)?.overdue?.amount), kartlar });
      }
      return out;
    };
    saat.gun = "2026-11-01";
    for (const [i, c] of plan.cariler.entries()) { const x = { iade: [], bagsiz: [], tahsil: [], mevcut: [] }; x.C = (await ok("cari aç", api.post(W("accounts"), { name: `Fark ${i + 1}`, type: "customer" }))).id; if (c.eski) await ok("eski borç", borcYaz(x, c.eski, "2026-11-01")); X.push(x); }
    saat.gun = "2026-12-01";
    for (const [i, c] of plan.cariler.entries()) { const x = X[i]; const f = await ok("F", api.post(W("invoices"), { kind: "sale", accountId: x.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: c.adet, unitPrice: c.birim, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: c.taksit, firstDue: c.ilkVade, everyMonths: 1 } }, force: true, cashForce: true })); x.F = f.id; const v = await ok("F oku", api.get(W(`invoices/${x.F}`))); x.P = v.planId || v.plan?.id || f.planId; x.kalem = v.lines[0].id; }
    saat.gun = "2026-12-10";
    for (const [i, c] of plan.cariler.entries()) { const x = X[i]; if (c.bagsiz) x.bagsiz.push((await bagsizYaz(x, c.bagsiz, c.bagsizTur, saat.gun)).k); if (c.kart) x.tahsil.push((await tahsilYaz(x, c.kart, saat.gun, false)).id); }
    saat.gun = "2026-12-11";
    for (const [i, c] of plan.cariler.entries()) if (c.sonraBorc) await ok("sonraki borç", borcYaz(X[i], c.sonraBorc, saat.gun));
    saat.gun = "2027-01-04"; if (plan.ilkKilit) await ok("ilk kilit", kilitle(plan.ilkKilit));
    kayit.push({ ad: "kurulum", durum: await durum() });
    for (const o of plan.adimlar) {
      saat.gun = o.gun; let sonuc = "atlandı"; const x = X[o.c];
      if (o.tur === "kilit") sonuc = sonucOf(await kilitle(o.kilit));
      else if (o.tur === "iade") { const r = await api.post(W("invoices"), { kind: "sale_return", accountId: x.C, originalId: x.F, issueDate: o.tarih, lines: [{ originLineId: x.kalem, qty: o.adet }], payment: { rest: "open" }, force: true, cashForce: true }); sonuc = sonucOf(r); x.iade[o.no] = iyi(r) ? r.data.id : null; }
      else if (o.tur === "iptal") { const id = o.hedef >= 0 ? x.iade[o.hedef] : null; if (id) sonuc = sonucOf(await api.post(W(`invoices/${id}/cancel`), { reason: "fark252", cashForce: true })); }
      else if (o.tur === "bagsiz") { const y = await bagsizYaz(x, o.tutar, o.arac, o.tarih); sonuc = sonucOf(y.r); x.bagsiz[o.no] = y.k; }
      else if (o.tur === "bagsizSil") { const k = o.hedef >= 0 ? x.bagsiz[o.hedef] : null; if (k?.cek) sonuc = sonucOf(await api.post(W(`cheques/${k.cek}/actions`), { action: "bounce", date: o.gun })); else if (k?.giris) sonuc = sonucOf(await api.del(W(`accounts/${x.C}/entries/${k.giris}?cashForce=1`))); }
      else if (o.tur === "borc") sonuc = sonucOf(await borcYaz(x, o.tutar, o.tarih));
      else if (o.tur === "mevcut") { const b = kurus((await defter(x)).totals.balance); const t = b + (o.olcu === "eksik" ? -10000 : o.olcu === "fazla" ? 1 : 0); if (t > 0 && x.mevcut.length < 2) { const r = await api.post(W("plans"), { accountId: x.C, name: "Kalan borç", total: (t / 100).toFixed(2).replace(".", ","), count: 2, firstDue: gunEkle(o.gun, 20), registeredOn: o.gun, coversBalance: true }); sonuc = sonucOf(r); if (iyi(r)) x.mevcut.push(r.data.id || r.data.plan?.id); } }
      else if (o.tur === "tahsil") { const y = await tahsilYaz(x, o.tutar, o.tarih, o.fazla); sonuc = sonucOf(y.r); x.tahsil[o.no] = y.id; }
      else { const e = o.hedef >= 0 ? x.tahsil[o.hedef] : null; if (e) sonuc = sonucOf(await api.del(W(`plans/${x.P}/entries/${e}?cashForce=1`))); }
      kayit.push({ ad: opAd(o), c: o.c, sonuc, durum: await durum() });
    }
    for (const g of ["2027-03-15", "2027-05-15"]) { saat.gun = g; kayit.push({ ad: `bakış ${g}`, durum: await durum() }); }
  } finally { await s.close(); }
  return kayit;
}
const duz = d => { const o = { bakiye: d.bakiye, gecikmis: d.gecikmis, fAcik: d.fAcik, iadeAcik: d.iadeAcik, hatirlatma: d.hatirlatma, kartSayisi: d.kartlar.length }; d.kartlar.forEach((k, i) => { for (const [a, v] of Object.entries(k)) o[`kart${i}.${a}`] = v; }); return o; };
let gecti = 0, kaldi = 0, alanSay = 0, dis = 0, ayristi = 0; const sonuclar = {}, disTohum = new Set();
for (const tohum of aralik(process.env.FARK_TOHUMLAR || "1-2")) {
  const plan = uret(tohum), kok = mkdtempSync(path.join(tmpdir(), `fark252-${KIP}-${tohum}-`)), K = {}, bulgu = [];
  try {
    for (const [ad, s] of SURUM) K[ad] = await kos(s, plan, path.join(kok, ad));
    const kopuk = new Set();
    const bak = (yer, alan, y, v, a, d) => {
      alanSay++;
      if (alan === "hatirlatma" || alan === "iadeAcik") { // başka kararların alanı: ölçü kararın kendisi
        const b = alan === "hatirlatma" ? d.kartlar.reduce((s, k) => s + k.geciken, 0) : 0, g = alan === "hatirlatma" ? [y] : JSON.parse(y).map(q => q || 0);
        if (g.some(q => q !== b)) bulgu.push({ ...yer, alan, yeni: y, karar: b, v252: v, aday: a });
        return;
      }
      if (a !== v) { dis++; disTohum.add(tohum); }
      if (!(KIP === "N" ? y === v : y === v || y === a)) bulgu.push({ ...yer, alan, yeni: y, v252: v, aday: a });
    };
    for (let k = 0; k < K.yeni.length; k++) {
      const [y, v, a] = [K.yeni[k], K.v252[k], K.aday[k]], yer = { tohum, adim: k, op: y.ad };
      if (y.sonuc !== undefined && !(y.c !== undefined && kopuk.has(y.c))) { sonuclar[y.sonuc] = (sonuclar[y.sonuc] || 0) + 1; bak(yer, "sonuç", y.sonuc, v.sonuc, a.sonuc); }
      for (let i = 0; i < CARI; i++) { if (kopuk.has(i)) continue; const [dy, dv, da] = [duz(y.durum[i]), duz(v.durum[i]), duz(a.durum[i])]; for (const alan of new Set([...Object.keys(dy), ...Object.keys(dv)])) bak({ ...yer, cari: i }, alan, dy[alan], dv[alan], da[alan], y.durum[i]); }
      if (y.sonuc !== undefined && y.c !== undefined && (y.sonuc !== v.sonuc || y.sonuc !== a.sonuc) && !kopuk.has(y.c)) { kopuk.add(y.c); ayristi++; }
    }
  } catch (e) { bulgu.push({ tohum, hata: String(e.stack || e).slice(0, 500) }); } finally { rmSync(kok, { recursive: true, force: true }); }
  if (bulgu.length) { kaldi++; console.log(`KALDI tohum ${tohum}: ${bulgu.length} fark — ${JSON.stringify(bulgu.slice(0, 3))}`); } else gecti++;
  if (OUT) appendFileSync(OUT, JSON.stringify({ tohum, kip: KIP, bulgu: bulgu.slice(0, 60), plan, K: bulgu.length ? K : undefined }) + "\n");
}
console.log(`KİP ${KIP} TZ ${process.env.TZ || ""}: ${alanSay} alan karşılaştırıldı; aday ≠ 2.5.2 olan ${dis} alan, ${disTohum.size} tohumda (testin dişi); işlem sonuçları ${JSON.stringify(sonuclar)}; ayrışan cari ${ayristi}`);
console.log(`${gecti} geçti, ${kaldi} kaldı`);
process.exit(kaldi ? 1 : 0);
