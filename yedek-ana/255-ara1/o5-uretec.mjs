// O5 üreteci: dosyayı v2.5.4'ün gerçek kodu yazar (rastgele, davalık müşteri ağırlıklı); aynı dosya iki yeni kodda açılır. Soru: 2.5.4'te Mutabakat'ı tutan cari yeni kodda kırmızı mı?
// Kullanım: node o5-uretec.mjs <tohum0> <tohum sayısı> <süre sn> <birleşik kod> <aday kod>
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [T0, N, SURE] = process.argv.slice(2, 5).map(Number);
const KODLAR = process.argv.slice(5);
const { bootVersion } = await import(`${KODLAR[0]}/test/guvenilirlik/surumler.mjs`);
const { saat } = await import(`${KODLAR[0]}/test/fixtures/para-254-ortak.mjs`);
const boots = [];
for (const kod of KODLAR) boots.push((await import(`${kod}/test/banka-210-ortak.mjs`)).boot);
const W = "/api/workspace";
const env = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gunEkle = (g, n) => new Date(Date.parse(`${g}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const satir = (t, ek = {}) => [{ name: "Mal", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek }];
const CARI = 20;
const basla = Date.now();
const say = {};
const ekle = ad => { say[ad] = (say[ad] || 0) + 1; };

const durum = async (api, ids) => {
  const m = (await api.get(`${W}/ledger/integrity`)).data;
  const bozuk = JSON.stringify(m.checks.filter(x => x.ok === false));
  const out = [];
  for (let i = 0; i < ids.length; i += 1) {
    const recs = (await api.get(`${W}/accounts/${ids[i]}/doubtful`)).data.records;
    const kalan = recs.reduce((t, x) => t + (x.status === "open" ? x.remainingMinor : 0), 0) / 100;
    const kirmizi = bozuk.includes(`Müşteri-${i}-`) || recs.some(x => bozuk.includes(x.id));
    out.push({ kalan, kirmizi });
  }
  return { ok: m.ok, kodlar: m.checks.filter(x => x.ok === false).map(x => x.code), out, bozuk };
};

let tohum = T0;
for (; tohum < T0 + N && Date.now() - basla < SURE * 1000; tohum += 1) {
  const R = rng(tohum * 7919 + 13);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const sec = a => a[Math.floor(R() * a.length)];
  const s = saat("2026-10-01");
  let bugun = "2026-10-01";
  const kok = mkdtempSync(path.join(tmpdir(), "o5u-"));
  const e = await bootVersion("v2.5.4", { dataDir: `${kok}/d`, backupDir: `${kok}/b`, now: s.now, env });
  const api = await e.login();
  const ids = [];
  const iz = Array.from({ length: CARI }, () => []);
  for (let i = 0; i < CARI; i += 1) ids.push((await api.post(`${W}/accounts`, { name: `Müşteri-${i}-`, type: "customer", registeredOn: "2026-09-01" })).data.id);
  const F = Array.from({ length: CARI }, () => []);
  const D = Array.from({ length: CARI }, () => []);
  let kilit = "";
  const is = async (i, ad, soz) => {
    const r = await soz;
    iz[i].push(`${bugun.slice(2)} ${ad}→${r.status === 200 ? "ok" : r.status}`);
    ekle(`istek ${r.status === 200 ? "kabul" : "ret"}`);
    return r.status === 200 ? r.data : null;
  };
  // Başlangıç (Ekim): borç + iadeli fatura + şüpheli kayıt; tutarlar ayırt edici.
  const B = [];
  const net = [];
  for (let i = 0; i < CARI; i += 1) {
    const C = ids[i];
    B[i] = R() < 0.9 ? ri(10, 60) * 10 : 0;
    if (B[i]) await is(i, `borç ${B[i]}`, api.post(`${W}/accounts/${C}/entries`, { kind: "debt", amount: String(B[i]), date: "2026-10-01", note: "b", similarOk: true }));
  }
  s.gun((bugun = "2026-10-02"));
  for (let i = 0; i < CARI; i += 1) {
    const C = ids[i];
    const tt = ri(40, 120) * 10;
    const f = await is(i, `fatura ${tt}`, api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: bugun, lines: satir(tt), payment: bos, force: true }));
    net[i] = tt;
    F[i].push({ id: f.id, t: tt, l: (await api.get(`${W}/invoices/${f.id}`)).data.lines[0].id });
    if (R() < 0.85) { const r = ri(1, Math.floor(tt / 10) - 1) * 10; if (await is(i, `iade ${r}`, api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, originalId: f.id, issueDate: bugun, lines: satir(r, { originLineId: F[i][0].l }), payment: bos, force: true }))) net[i] -= r; }
  }
  s.gun((bugun = "2026-10-06"));
  for (let i = 0; i < CARI; i += 1) {
    const top = B[i] + net[i];
    const ts = R() < 0.6 && B[i] ? B[i] : ri(1, Math.max(1, Math.floor(top / 10))) * 10;
    const r = await is(i, `şüpheli ${ts}`, api.post(`${W}/accounts/${ids[i]}/doubtful`, { amount: String(ts), date: bugun, reason: "other" }));
    if (r?.record) D[i].push(r.record.id);
  }
  // Ocak: her gün bir tur; kilit rastgele bir günde. Satır günü çoğu kez o gün, bazen geriye tarihli.
  const kilitGunu = sec(["2027-01-05", "2027-01-08", "2027-01-12", "2027-01-16", "2027-01-20", ""]);
  for (const g of ["2027-01-05", "2027-01-07", "2027-01-09", "2027-01-12", "2027-01-14", "2027-01-17", "2027-01-20", "2027-01-23"]) {
    bugun = g;
    s.gun(g);
    if (kilitGunu && !kilit && g >= kilitGunu) {
      const r = await api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true });
      if (r.status === 200) { kilit = "2026-12-31"; for (const z of iz) z.push(`${g.slice(2)} KİLİT 31.12`); }
    }
    for (let i = 0; i < CARI; i += 1) {
      if (R() < 0.45) continue;
      const C = ids[i];
      const x = R();
      let gun = R() < 0.65 ? g : gunEkle(g, -ri(1, 8));
      if (gun < "2027-01-01") gun = "2027-01-02";
      const f = F[i][0];
      if (x < 0.4) { const tut = R() < 0.65 ? net[i] + ri(1, Math.max(1, Math.floor((B[i] || 100) / 10))) * 10 : ri(1, Math.max(1, Math.floor(net[i] / 10))) * 10; await is(i, `bağlı ${tut} (${gun.slice(5)})`, api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: String(tut), date: gun, method: "cash", invoiceId: f.id, note: `t${g}`, similarOk: true })); }
      else if (x < 0.5) await is(i, `bağsız (${gun.slice(5)})`, api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: String(ri(3, 30) * 10), date: gun, method: "cash", note: `u${g}`, similarOk: true }));
      else if (x < 0.65 && D[i].length) await is(i, `çıkar (${gun.slice(5)})`, api.post(`${W}/accounts/${C}/doubtful/${sec(D[i])}/release`, { date: gun }));
      else if (x < 0.78 && D[i].length) await is(i, `değersiz (${gun.slice(5)})`, api.post(`${W}/accounts/${C}/doubtful/${sec(D[i])}/write-off`, { amount: String(ri(3, 40) * 10), date: gun }));
      else if (x < 0.88) { const r = await is(i, `şüpheli (${gun.slice(5)})`, api.post(`${W}/accounts/${C}/doubtful`, { amount: String(ri(5, 40) * 10), date: gun, reason: "other" })); if (r?.record) D[i].push(r.record.id); }
      else await is(i, `borç (${gun.slice(5)})`, api.post(`${W}/accounts/${C}/entries`, { kind: "debt", amount: String(ri(5, 40) * 10), date: gun, note: `b${g}`, similarOk: true }));
    }
  }
  const E = await durum(api, ids);
  await e.close();
  const Y = [];
  for (let k = 0; k < KODLAR.length; k += 1) {
    cpSync(`${kok}/d`, `${kok}/y${k}`, { recursive: true });
    const y = await boots[k]({ dataDir: `${kok}/y${k}`, backupDir: `${kok}/yb${k}`, now: s.now, env });
    Y.push(await durum(y.api, ids));
    await y.server.close();
  }
  for (let i = 0; i < CARI; i += 1) {
    ekle("müşteri");
    if (E.out[i].kirmizi) ekle("2.5.4 kırmızı");
    for (let k = 0; k < Y.length; k += 1) {
      const ad = k === 0 ? "birleşik" : "aday";
      const y = Y[k].out[i];
      const x = E.out[i];
      if (!x.kirmizi && y.kirmizi) { ekle(`${ad}: YEŞİL → KIRMIZI`); if (k === 1 || say[`${ad}: YEŞİL → KIRMIZI`] <= 3) console.log(`${ad} YEŞİL→KIRMIZI t${tohum} m${i} şüpheli ${x.kalan} → ${y.kalan}\n   ${iz[i].join(" · ")}\n   ${Y[k].bozuk.slice(0, 260)}`); }
      if (x.kirmizi && !y.kirmizi) ekle(`${ad}: kırmızı → yeşil`);
      if (x.kalan !== y.kalan) { ekle(`${ad}: şüpheli tutar değişti (2.5.4 ${x.kirmizi ? "kırmızıydı" : "yeşildi"})`); if (k === 1 && !x.kirmizi && say[`${ad}: şüpheli tutar değişti (2.5.4 yeşildi)`] <= 2) console.log(`aday TUTAR t${tohum} m${i} ${x.kalan} → ${y.kalan}\n   ${iz[i].join(" · ")}`); }
    }
  }
  if (E.ok !== Y.at(-1).ok) console.log(`t${tohum} genel Mutabakat: 2.5.4 ${E.ok ? "yeşil" : E.kodlar} · aday ${Y.at(-1).ok ? "yeşil" : Y.at(-1).kodlar}`);
  rmSync(kok, { recursive: true, force: true });
}
console.log(`tohum ${T0}..${tohum - 1}`, JSON.stringify(say));
process.exit(0);
