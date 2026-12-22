// Ana oturum, 22.12.2026 — P1 (kart iki kez küçülür): kullanıcının çıkış yolları. Üç hâl × iki yol (kartı düzenle: toplam; kartı sil + yeni kart). node cikis-yolu.mjs <kök>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const W = "/api/workspace", OPEN = { cash: [], cheques: [], endorse: [], rest: "open" };
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "cy-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login();
const ham = async pr => { const r = await pr; await new Promise(x => setTimeout(x, 8)); return r; };
const ok = async (n, pr) => { const r = await ham(pr); if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
const fatura = async (C, g) => { const f = await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: g, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: OPEN, force: true, cashForce: true })); return ok("f", api.get(`${W}/invoices/${f.id}`)); };
const kart = async (C, g, v) => { const k = await ok("kart", api.post(`${W}/plans`, { name: "K", registeredOn: g, total: "900", accountId: C, mode: "auto", count: "3", firstDue: v, coversBalance: true })); return k.id ?? k.plan?.id; };
const iade = (C, f) => ok("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2027-01-25", lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }));
const kilit = d => ham(api.put("/api/admin/period-lock", { lockedUntil: d, force: true }));
const oku = async (ad, C, K) => { const s = []; for (const [i, id] of K.entries()) { const r = await ham(api.get(`${W}/plans/${id}`)); if (r.status > 299) { s.push(`K${i + 1} yok`); continue; } const p = r.data?.data ?? r.data, t = p.totals; s.push(`K${i + 1} Toplam ${t.total} Tahsil ${t.paid} Kalan ${t.queueRemaining ?? t.remaining} sınır ${t.collectLeft ?? t.ownRemaining} [${(p.items || p.installments || []).map(x => `${x.amount}/${x.remaining ?? x.left ?? ""}`).join(" ")}]`); } const c = (await ok("c", api.get(`${W}/accounts/${C}`))).totals; console.log(`   ${ad}: ${s.join(" · ")} · bakiye ${c.balance} gecikmiş ${c.overdueDebt}`); };
const HAL = {
  "tek kart 900, Ocak satışı iade edildi, karttan tahsilat YOK": { tahsilat: 0, iki: false },
  "tek kart 900, Ocak satışı iade edildi, karttan 100 tahsilat VAR": { tahsilat: 100, iki: false },
  "iki kart 900 + 900, iki iade": { tahsilat: 0, iki: true },
  "iki kart 900 + 900, iki iade, ilk karttan 100 tahsilat VAR": { tahsilat: 100, iki: true },
};
const kur = async (ad, h) => { const o = { C: (await ok("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id, K: [] }; o.f1 = await fatura(o.C, "2026-12-03"); o.K.push(await kart(o.C, "2026-12-03", "2027-02-01")); if (h.iki) { o.f2 = await fatura(o.C, "2026-12-03"); o.K.push(await kart(o.C, "2026-12-04", "2027-05-01")); } if (h.tahsilat) await ok("tahsilat", api.post(`${W}/plans/${o.K[0]}/entries`, { kind: "in", amount: String(h.tahsilat), method: "cash", date: "2027-01-10", cashForce: true, similarOk: true })); if (!h.iki) o.f2 = await fatura(o.C, "2027-01-20"); return o; };
const olay = async (o, h) => { await iade(o.C, o.f1); if (h.iki) await iade(o.C, o.f2); else await ok("iptal", api.post(`${W}/invoices/${o.f2.id}/cancel`, { reason: "vazgeçti", force: true, cashForce: true, stockForce: true })); };
try {
  const hepsi = {}; let n = 0;
  for (const [ad, h] of Object.entries(HAL)) for (const yol of ["dogru", "duzenle", "sil", "ekkart", "kapat"]) hepsi[`${ad}|${yol}`] = await kur(`H${++n}`, h);
  for (const [ad, h] of Object.entries(HAL)) await olay(hepsi[`${ad}|dogru`], h);
  await kilit("2026-12-31");
  for (const [ad, h] of Object.entries(HAL)) for (const yol of ["duzenle", "sil", "ekkart", "kapat"]) await olay(hepsi[`${ad}|${yol}`], h);
  await kilit("");
  for (const [ad, h] of Object.entries(HAL)) {
    console.log(`\n== ${ad}`); const d = hepsi[`${ad}|dogru`], e = hepsi[`${ad}|duzenle`], s = hepsi[`${ad}|sil`];
    await oku("DOĞRU (hiç kilitsiz)", d.C, d.K); await oku("KUSURLU (kilit kalktı)", e.C, e.K);
    const p = await ok("p", api.get(`${W}/plans/${e.K[0]}`)), kart0 = p.plan ?? p;
    const r = await ham(api.put(`${W}/plans/${e.K[0]}`, { total: "600", version: kart0.version ?? kart0.rowVersion, rowVersion: kart0.rowVersion ?? kart0.version, updatedAt: kart0.updatedAt })); console.log(`   YOL 1 kartın toplamını 600 yap: ${r.status} ${JSON.stringify(r.data?.error ?? "").slice(0, 260)}`); await oku("  sonuç", e.C, e.K);
    const x = await ham((api.delete || api.del).call(api, `${W}/plans/${s.K[0]}`)); console.log(`   YOL 2 kartı sil: ${x.status} ${JSON.stringify(x.data?.error ?? "").slice(0, 260)}`);
    if (x.status < 300) { await oku("  silindikten sonra", s.C, s.K); const kalan = 600 - h.tahsilat; const y = await ham(api.post(`${W}/plans`, { name: "Yeni", registeredOn: "2027-02-15", total: String(kalan), accountId: s.C, mode: "auto", count: "3", firstDue: "2027-03-01", coversBalance: true })); console.log(`   yeni Mevcut Borç kartı ${kalan}: ${y.status} ${JSON.stringify(y.data?.error ?? "").slice(0, 260)}`); const id = y.data?.id ?? y.data?.data?.id ?? y.data?.plan?.id; if (id) { s.K[0] = id; await oku("  sonuç", s.C, s.K); } }
    // YOL 3: kart olduğu gibi kalır, eksik kalan kısım için ikinci bir Mevcut Borç kartı açılır.
    { const o = hepsi[`${ad}|ekkart`]; const kt = []; for (const id of o.K) { const p2 = await ok("p", api.get(`${W}/plans/${id}`)); kt.push(p2.totals.total); } const bak = (await ok("c", api.get(`${W}/accounts/${o.C}`))).totals.balance; const eksik = bak + h.tahsilat - kt.reduce((x, y2) => x + y2, 0);
      for (const tutar of [...new Set([eksik, 300, 600])]) { const y = await ham(api.post(`${W}/plans`, { name: "Ek", registeredOn: "2027-02-15", total: String(tutar), accountId: o.C, mode: "auto", count: "3", firstDue: "2027-03-01", coversBalance: true })); console.log(`   YOL 3 eksik kısım için ek kart ${tutar}: ${y.status} ${JSON.stringify(y.data?.error ?? "").slice(0, 260)}`); const id = y.data?.id ?? y.data?.data?.id ?? y.data?.plan?.id; if (id) { o.K.push(id); await oku("  sonuç", o.C, o.K); break; } } }
    // YOL 4: Kartı Kapat, sonra kalan borç için yeni kart.
    { const o = hepsi[`${ad}|kapat`]; const p4 = await ok("p", api.get(`${W}/plans/${o.K[0]}`)), k4 = p4.plan ?? p4; const r4 = await ham(api.put(`${W}/plans/${o.K[0]}`, { status: "closed", version: k4.version ?? k4.rowVersion, rowVersion: k4.rowVersion ?? k4.version, updatedAt: k4.updatedAt })); console.log(`   YOL 4 Kartı Kapat: ${r4.status} ${JSON.stringify(r4.data?.error ?? "").slice(0, 260)}`); await oku("  kapatıldıktan sonra", o.C, o.K);
      const y = await ham(api.post(`${W}/plans`, { name: "Yeni", registeredOn: "2027-02-15", total: String(600 - h.tahsilat), accountId: o.C, mode: "auto", count: "3", firstDue: "2027-03-01", coversBalance: true })); console.log(`   yeni Mevcut Borç kartı ${600 - h.tahsilat}: ${y.status} ${JSON.stringify(y.data?.error ?? "").slice(0, 260)}`); const id = y.data?.id ?? y.data?.data?.id ?? y.data?.plan?.id; if (id) { o.K.push(id); await oku("  sonuç", o.C, o.K); } }
  }
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
