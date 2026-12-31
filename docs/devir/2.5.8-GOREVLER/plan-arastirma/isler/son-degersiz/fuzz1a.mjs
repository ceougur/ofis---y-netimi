// Ş1 / Ş2 / F1: aynı istekler 2.5.4 (E), yeni kod (Y) ve kilitsiz yeni kod (K) üzerinde adım adım. Kullanım: node fuzz1.mjs <tohum0> <tohumSayısı> <adım> <kilit 0|1>
import crypto from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const T = "/home/user/ofis---y-netimi/test/";
let nonce = "boot"; let k = 0;
const gercek = crypto.randomUUID;
crypto.randomUUID = () => { if (nonce === null) return gercek(); const h = crypto.createHash("sha256").update(`${nonce}:${k++}`).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`; };
syncBuiltinESMExports();
const { boot } = await import(T + "banka-210-ortak.mjs");
const { bootVersion } = await import(T + "guvenilirlik/surumler.mjs");
const { saat, kurus } = await import(T + "fixtures/para-254-ortak.mjs");
const W = "/api/workspace";
const [T0, N, ADIM, KILIT] = process.argv.slice(2).map(Number);
const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gunEkle = (g, n) => new Date(Date.parse(g + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const istat = {}; const say = a => { istat[a] = (istat[a] || 0) + 1; };
let farkSay = 0; const sinif = {};
const basla = Date.now();
for (let tohum = T0; tohum < T0 + N && Date.now() - basla < 265e3; tohum++) {
  const R = rng(tohum * 7919 + 13); const ri = (a, b) => a + Math.floor(R() * (b - a + 1)); const sec = a => a[Math.floor(R() * a.length)];
  const s = saat("2026-10-01"); let bugun = "2026-10-01";
  nonce = null;
  const env = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
  const kok = mkdtempSync(path.join(tmpdir(), "fz-"));
  const e = await bootVersion("v2.5.4", { dataDir: kok + "/e", backupDir: kok + "/eb", now: s.now, env });
  const E = { ad: "E", api: await e.login(), app: e.app, kapat: () => e.close() };
  const yap = async ad => { const b = await boot({ now: s.now, env }); return { ad, api: b.api, app: b.app, kapat: () => b.server.close() }; };
  const Y = await yap("Y"); const taraflar = [E, Y]; let K = null; if (KILIT) { K = await yap("K"); taraflar.push(K); }
  const q = (t, sql, ...a) => t.app.db.prepare(sql).all(...a).map(r => ({ ...r }));
  const cariSay = 7; const gecmis = [];
  const iste = async (t, no, m, url, body) => { nonce = `${tohum}:${no}`; k = 0; const r = await t.api[m](url, body); return { st: r.status, code: r.code ?? r.data?.code ?? "", err: String(r.error ?? r.data?.error ?? r.data?.message ?? "") , data: r.data }; };
  for (const t of taraflar) { t.C = []; for (let i = 0; i < cariSay; i++) { const r = await iste(t, "c" + i, "post", `${W}/accounts`, { name: "Müşteri " + i, type: "customer", registeredOn: "2026-09-01" }); t.C.push(r.data.id); } }
  let kilit = "";
  const L = {
    f: (t, C) => q(t, "SELECT id, status, issue_date FROM invoices WHERE account_id=? AND kind='sale' ORDER BY rowid", C),
    r: (t, C) => q(t, "SELECT id, status FROM invoices WHERE account_id=? AND kind='sale_return' ORDER BY rowid", C),
    p: (t, C) => q(t, "SELECT id, kind, amount, date, invoice_id FROM account_entries WHERE account_id=? AND source='' ORDER BY rowid", C),
    d: (t, C) => q(t, "SELECT id FROM doubtful_receivables WHERE account_id=? ORDER BY rowid", C),
    c: (t, C) => q(t, "SELECT id, status FROM cheques WHERE account_id=? AND deleted_at IS NULL ORDER BY rowid", C),
  };
  const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek }];
  const bos = { cash: [], cheques: [], endorse: [] };
  const oku = async (t, i) => {
    const C = t.C[i]; nonce = null;
    const cari = (await t.api.get(`${W}/accounts/${C}`)).data; const rec = (await t.api.get(`${W}/accounts/${C}/doubtful`)).data;
    const f = []; for (const { id } of L.f(t, C)) { const d = (await t.api.get(`${W}/invoices/${id}`)).data; f.push(`${d.status}:${kurus(d.open)}`); }
    const d = { 120: 0, 128: 0 }; for (const m of t.app.ledger.build()) for (const l of m.lines || []) if (l.party === C && l.account in d) d[l.account] += l.debit - l.credit;
    return { bakiye: kurus(cari.totals.balance), kuyruk: kurus(cari.totals.doubtfulQueue), kayit: (rec.records || []).map(r => `${r.status}:${r.amountMinor}:${r.remainingMinor}`).join("|"), f: f.join("|"), h120: d[120], h128: d[128] };
  };
  const mutabakat = async t => { nonce = null; const r = (await t.api.get(`${W}/ledger/integrity`)).data; return r.ok ? "" : (r.failures || r.checks.filter(c => c.ok === false)).map(c => `${c.code}:${c.difference ?? ""}${process.env.AYR ? " " + JSON.stringify(c.sample || c.hint || "") + " " + (c.hint || "") : ""}`).join(","); };
  const kirik = new Set(); let durdu = false;
  for (let no = 0; no < ADIM && !durdu; no++) {
    if (R() < 0.35) { const yeni = gunEkle(bugun, ri(1, no > ADIM * 0.5 ? 6 : 3)); if (yeni < "2027-03-01") { bugun = yeni; s.gun(bugun); } }
    const i = ri(0, cariSay - 1); const C = L.f(Y, Y.C[i]).length;
    const n = o => L[o](Y, Y.C[i]).length; const gerigun = (en = 25) => { const g = gunEkle(bugun, -(R() < 0.5 ? 0 : ri(1, en))); return g < "2026-09-20" ? "2026-09-20" : g; };
    const tut = () => R() < 0.8 ? ri(1, 24) * 50 : ri(1000, 90000) / 100; const x = R(); let is;
    if (C < 1 || x < 0.13) { const tt = ri(2, 20) * 50, g = bugun, pl = R() < 0.12; is = { ad: pl ? "taksitliFatura" : "fatura", tt, g, f: C => ["post", `${W}/invoices`, { kind: "sale", accountId: C, issueDate: g, lines: satir(tt), payment: { ...bos, rest: pl ? "installments" : "open", ...(pl ? { installments: { count: 2, firstDue: gunEkle(g, 30), everyMonths: 1 } } : {}) }, force: true, cashForce: true }] }; }
    else if (x < 0.21) { const tt = tut(), g = gerigun(); is = { ad: "borç", tt, g, f: C => ["post", `${W}/accounts/${C}/entries`, { kind: "debt", amount: String(tt), date: g, note: "b" + no, similarOk: true }] }; }
    else if (x < 0.36) { const tt = tut(), g = gerigun(), j = ri(0, C - 1), ek = R() < 0.12 ? { doubtfulSkip: true } : {}; is = { ad: "bağlıTahsilat", tt, g, j, ek, f: (C, t) => ["post", `${W}/accounts/${C}/entries`, { kind: "in", amount: String(tt), date: g, method: "cash", invoiceId: L.f(t, C)[j]?.id, note: "t" + no, similarOk: true, ...ek }] }; }
    else if (x < 0.42) { const tt = tut(), g = gerigun(), ek = R() < 0.3 ? { doubtfulSkip: true } : {}; is = { ad: "tahsilat", tt, g, ek, f: C => ["post", `${W}/accounts/${C}/entries`, { kind: "in", amount: String(tt), date: g, method: "cash", note: "t" + no, similarOk: true, ...ek }] }; }
    else if (x < 0.54) { const tam = R() < 0.4, tt0 = tut(), g = gerigun(35); is = { ad: "şüpheli", tt: tam ? "tam" : tt0, g, hz: async () => { const h = await oku(Y, i); is.v = String(tam ? Math.max(0, h.h120) / 100 : Math.min(tt0, Math.max(50, h.h120 / 100))); }, f: async (C, t) => { return ["post", `${W}/accounts/${C}/doubtful`, { amount: is.v, date: g, reason: "other" }]; const tt = tam ? Math.max(0, h.h120) / 100 : 0; } }; }
    else if (x < 0.60 && n("d")) { const j = R() < 0.6 ? n("d") - 1 : ri(0, n("d") - 1), tt = ri(1, 4) * 50, g = R() < 0.6 ? bugun : gerigun(10); is = { ad: "değersiz", tt, g, j, f: (C, t) => ["post", `${W}/accounts/${C}/doubtful/${L.d(t, C)[j]?.id}/write-off`, { amount: String(tt), date: g }] }; }
    else if (x < 0.63 && n("d")) { const j = ri(0, n("d") - 1); is = { ad: "şüpheliÇöz", j, g: bugun, f: (C, t) => ["post", `${W}/accounts/${C}/doubtful/${L.d(t, C)[j]?.id}/release`, { date: bugun }] }; }
    else if (x < 0.645 && n("d")) { const j = ri(0, n("d") - 1); is = { ad: "şüpheliSil", j, f: (C, t) => ["del", `${W}/accounts/${C}/doubtful/${L.d(t, C)[j]?.id}`] }; }
    else if (x < 0.72) { const j = ri(0, C - 1), or = sec([0.2, 0.4, 0.5, 1]), g = R() < 0.8 ? bugun : gerigun(); is = { ad: "iade", or, j, g, f: async (C, t) => { const f = L.f(t, C)[j]; nonce = null; const d = (await t.api.get(`${W}/invoices/${f?.id}`)).data; const l = d.lines[0]; const qty = Math.max(1, Math.round(l.qty * or)); return ["post", `${W}/invoices`, { kind: "sale_return", accountId: C, originalId: f.id, issueDate: g, lines: [{ originLineId: l.id, name: "Mal", qty, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }]; } }; }
    else if (x < 0.78 && n("p")) { const j = ri(0, n("p") - 1), tt = R() < 0.7 ? tut() : null, g = R() < 0.4 ? gerigun() : null, bag = R() < 0.2 ? (R() < 0.5 ? "" : ri(0, C - 1)) : null; is = { ad: "kayıtDüzelt", j, tt, g, bag, f: (C, t) => { const p = L.p(t, C)[j]; return ["put", `${W}/accounts/${C}/entries/${p?.id}`, { kind: p?.kind, amount: String(tt ?? p?.amount), date: g ?? p?.date, method: "cash", note: "d" + no, similarOk: true, ...(p?.kind === "in" ? { invoiceId: bag === null ? p.invoice_id : bag === "" ? "" : L.f(t, C)[bag]?.id } : {}) }]; } }; }
    else if (x < 0.82 && n("p")) { const j = ri(0, n("p") - 1); is = { ad: "kayıtSil", j, f: (C, t) => ["del", `${W}/accounts/${C}/entries/${L.p(t, C)[j]?.id}`] }; }
    else if (x < 0.86) { const z = R() < 0.6 ? 0 : ri(0, 3); is = { ad: "geriYükle", z, f: async (C, t) => { nonce = null; const r = q(t, "SELECT id FROM trash WHERE restored_at IS NULL ORDER BY rowid DESC"); return ["post", "/api/admin/trash/restore", { id: "trash:" + (r[z]?.id || "yok") }]; } }; }
    else if (x < 0.885) { const j = ri(0, C - 1); is = { ad: "iptal", j, f: (C, t) => ["post", `${W}/invoices/${L.f(t, C)[j]?.id}/cancel`, { reason: "v", force: true, cashForce: true, stockForce: true }] }; }
    else if (x < 0.895 && n("r")) { const j = ri(0, n("r") - 1); is = { ad: "iadeİptal", j, f: (C, t) => ["post", `${W}/invoices/${L.r(t, C)[j]?.id}/cancel`, { reason: "v", force: true, cashForce: true, stockForce: true }] }; }
    else if (x < 0.92) { const j = ri(0, C - 1), tt = ri(2, 20) * 50; if (process.env.NODUZ) continue; is = { ad: "faturaDüzenle", j, tt, f: (C, t) => { const f = L.f(t, C)[j]; return ["post", `${W}/invoices/${f?.id}/edit`, { kind: "sale", accountId: C, issueDate: f?.issue_date, lines: satir(tt), payment: { ...bos, rest: "open" }, force: true, cashForce: true }]; } }; }
    else if (x < 0.95) { const tt = tut(), j = R() < 0.7 ? ri(0, C - 1) : null, g = gerigun(); is = { ad: "çek", tt, j, g, f: (C, t) => ["post", `${W}/cheques`, { direction: "in", instrument: R() < 2 ? "cheque" : "", amount: String(tt), issueDate: g, dueDate: gunEkle(g, 60), accountId: C, serialNo: "C" + no, bankName: "X", ...(j === null ? {} : { invoiceId: L.f(t, C)[j]?.id }) }] }; }
    else if (x < 0.965 && n("c")) { const j = ri(0, n("c") - 1), a = sec(["bounce", "collect", "return"]); is = { ad: "çek" + a, j, f: (C, t) => ["post", `${W}/cheques/${L.c(t, C)[j]?.id}/actions`, { action: a, date: bugun, method: "cash", cashForce: true, similarOk: true }] }; }
    else if (KILIT) { const g = R() < 0.35 && kilit ? "" : bugun > "2026-12-31" && R() < 0.6 ? "2026-12-31" : gunEkle(bugun, -ri(0, 12)); is = { ad: "kilit", g, kilit: true, f: () => ["put", "/api/admin/period-lock", { lockedUntil: g, force: true }] }; }
    else continue;
    // F1: ara sıra tür değiştir / sil denemesi (yalnız Y; başarılıysa mizan yine tutmalı) ayrı betikte.
    const once = is.kilit ? await Promise.resolve().then(async () => { const o = []; for (let z = 0; z < cariSay; z++) o.push(await oku(Y, z)); return o; }) : null;
    if (is.hz) await is.hz(); const yan = {}; let onceI = null; if (is.ad === "bağlıTahsilat") onceI = await oku(Y, i);
    for (const t of taraflar) {
      if (t === K && (is.kilit || yan.Y.st !== 200)) { yan.K = null; continue; }
      const [m, u, b] = await is.f(t.C[i], t); yan[t.ad] = await iste(t, no, m, u, b); if (t === Y) is.govde = b;
    }
    if (is.kilit && yan.Y.st === 200) kilit = is.g;
    const tanim = `t${tohum} #${no} ${bugun} kilit=${kilit} cari${i} ${JSON.stringify({ ...is, govde: undefined })} E=${yan.E.st}/${yan.E.code} Y=${yan.Y.st}/${yan.Y.code}`; gecmis.push(tanim);
    say(`${is.ad}:${yan.Y.st === 200 ? "ok" : yan.Y.code || yan.Y.st}`);
    const fark = (tur, ay) => { const a = `${tur}${KILIT ? (kilit ? "[kilitli]" : "") : ""}`; sinif[a] = (sinif[a] || 0) + 1; if (sinif[a] <= 6) console.log(`FARK ${a}\n  ${tanim}\n  ${ay}`); if (sinif[a] <= 3) writeFileSync(`/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-degersiz/iz/iz-${tur}-${KILIT}-${tohum}.txt`, gecmis.join("\n") + "\n" + ay); farkSay++; };
    if (yan.E.st !== yan.Y.st || yan.E.code !== yan.Y.code) { fark("YANIT", `E: ${yan.E.err.slice(0, 400)}\n  Y: ${yan.Y.err.slice(0, 400)}`); durdu = true; }
    else if (yan.E.err !== yan.Y.err) fark("CÜMLE", `E: ${yan.E.err.slice(0, 500)}\n  Y: ${yan.Y.err.slice(0, 500)}`);
    if (yan.K && yan.K.st !== yan.Y.st) { fark("İKİZ-YANIT", `K: ${yan.K.st} ${yan.K.err.slice(0, 400)}`); durdu = true; }
    // Önerilen tutar gerçekten alınıyor mu
    const on = yan.Y.code === "doubtful-normal-exceeds" && is.ad === "bağlıTahsilat" && /Tutarı ([\d.,]+) TL'ye indirin/.exec(yan.Y.err);
    if (on) { const v = Number(on[1].replace(/\./g, "").replace(",", ".")); if (v > 0) { say("öneri denendi"); for (const t of [E, Y]) { const r = await iste(t, no + "o", "post", `${W}/accounts/${t.C[i]}/entries`, { ...is.govde, invoiceId: is.govde.invoiceId && L.f(t, t.C[i])[is.j]?.id, amount: String(v) }); yan["o" + t.ad] = r; } if (K) await iste(K, no + "o", "post", `${W}/accounts/${K.C[i]}/entries`, { ...is.govde, invoiceId: is.govde.invoiceId && L.f(K, K.C[i])[is.j]?.id, amount: String(v) }); gecmis.push(`   öneri ${v}: E=${yan.oE.st} Y=${yan.oY.st}`); if (yan.oY.st !== 200) fark(yan.oE.st === yan.oY.st ? "ÖNERİ-ALINMADI(2.5.4 de)" : "ÖNERİ-ALINMADI", `öneri ${v} · ${yan.oY.err}`); if (yan.oE.st !== yan.oY.st) durdu = true; } }
    const hangi = is.kilit || is.ad === "geriYükle" ? [...Array(cariSay).keys()] : [i];
    for (const z of hangi) {
      const [oe, oy] = [await oku(E, z), await oku(Y, z)];
      if (JSON.stringify(oe) !== JSON.stringify(oy) && !kirik.has(z)) { kirik.add(z); fark(JSON.stringify({ ...oe, f: 0 }) === JSON.stringify({ ...oy, f: 0 }) ? "DURUM-yalnız-fatura-sırası" : "DURUM", `cari${z}\n  E ${JSON.stringify(oe)}\n  Y ${JSON.stringify(oy)}${K ? `\n  K ${JSON.stringify(await oku(K, z))}` : ""}`); }
      if (K) { const ok = await oku(K, z); if (JSON.stringify(ok) !== JSON.stringify(oy) && !kirik.has("k" + z)) { kirik.add("k" + z); fark("İKİZ", `cari${z}\n  Y ${JSON.stringify(oy)}\n  K ${JSON.stringify(ok)}`); } }
      if (oy.h120 < 0 && oy.h128 > 0) { if (!kirik.has("n" + z)) { kirik.add("n" + z); fark(oe.h120 < 0 ? "120-EKSİ(2.5.4 de)" : "120-EKSİ", `cari${z} E ${JSON.stringify(oe)}\n  Y ${JSON.stringify(oy)}`); } }
      if (once && once[z].h128 !== oy.h128) fark("KİLİT-128-OYNADI", `cari${z} önce ${JSON.stringify(once[z])}\n  sonra ${JSON.stringify(oy)}\n  E ${JSON.stringify(oe)}`);
    }
    if (process.env.AYR || no % 4 === 0 || is.kilit || durdu) { const [me, my] = [await mutabakat(E), await mutabakat(Y)]; if (me !== my && !kirik.has("m")) { kirik.add("m"); fark("MUTABAKAT", `E: ${me || "yeşil"} · Y: ${my || "yeşil"}`); } else if (my && !kirik.has("m")) { kirik.add("m"); fark("MUTABAKAT-İKİSİ", my); } }
  }
  writeFileSync(process.env.IZ, gecmis.join("\n"));
  for (const t of taraflar) await t.kapat();
  console.log(`tohum ${tohum} bitti (${gecmis.length} adım, kırık ${[...kirik].join()})`);
}
console.log("SINIFLAR", JSON.stringify(sinif)); console.log("İSTATİSTİK", JSON.stringify(istat));
process.exit(0);
