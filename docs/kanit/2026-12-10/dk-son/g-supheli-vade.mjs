// dk-son (g): şüpheli devir satırına yazılan vade (7. adımın asıl günü) borç sırasının BÜTÜN okuyucularında devirli = devirsiz mi:
// cari kartı (bakiye / gecikmiş), Takvim (/dues), Vade Takip, Nakit Akış Projeksiyonu (gecikmiş dahil), Ödeme Hatırlatma alıcıları (WhatsApp targets), Alacak Yaşlandırma toplamları.
// Veri (birlesik-d-ktb-supheli ile aynı + ek): S1 faturasız Borç Yaz 1.000 (20.10) şüpheli 600; S2 fatura 1.000 vade 20.11 şüpheli 600; S3 iki kalem 1.000 (20.08) + 1.000 (20.11) şüpheli 1.500;
// S4 (ayırt edici): Borç Yaz 1.000 (20.12) vadesi 15.02.2027, şüpheli 400 — vade gelecekte, borcun 'günü' geçmişte.
// İki okuma günü: 05.01.2027 ve 20.02.2027 (S4'ün vadesinden sonra). Koşu: ROOT_KOD=<kök> node <bu dosya>
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.env.ROOT_KOD || process.cwd();
const imp = rel => import(pathToFileURL(path.join(R, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { NOW, boot, must, restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const tracked = [];
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
async function veri(api) {
  const ids = {};
  const cari = async name => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", phone: "05321234567" }))).id;
  ids.S1 = await cari("Şüpheli Faturasız");
  ids.S2 = await cari("Şüpheli Faturalı");
  ids.S3 = await cari("Şüpheli İki Kalem");
  ids.S4 = await cari("Şüpheli Vadeli");
  await must("S1", api.post(`/api/workspace/accounts/${ids.S1}/entries`, { kind: "debt", amount: "1000", date: "2026-10-20", note: "Borç Dekontu", similarOk: true }));
  await must("S2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.S2, issueDate: "2026-09-25", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { ...open, dueDate: "2026-11-20" }, force: true }));
  await must("S3a", api.post(`/api/workspace/accounts/${ids.S3}/entries`, { kind: "debt", amount: "1000", date: "2026-08-20", note: "Borç 1", similarOk: true }));
  await must("S3b", api.post(`/api/workspace/accounts/${ids.S3}/entries`, { kind: "debt", amount: "1000", date: "2026-11-20", note: "Borç 2", similarOk: true }));
  await must("S4", api.post(`/api/workspace/accounts/${ids.S4}/entries`, { kind: "debt", amount: "1000", date: "2026-12-20", dueDate: "2027-02-15", note: "Vadeli Borç", similarOk: true }));
  await must("S1 ş", api.post(`/api/workspace/accounts/${ids.S1}/doubtful`, { amount: "600", date: "2026-12-20", reason: "lawsuit", note: "Dava" }));
  await must("S2 ş", api.post(`/api/workspace/accounts/${ids.S2}/doubtful`, { amount: "600", date: "2026-12-15", reason: "lawsuit", note: "Dava" }));
  await must("S3 ş", api.post(`/api/workspace/accounts/${ids.S3}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await must("S4 ş", api.post(`/api/workspace/accounts/${ids.S4}/doubtful`, { amount: "400", date: "2026-12-22", reason: "lawsuit", note: "Dava" }));
  return ids;
}
const kurus = v => Math.round(Number(v || 0) * 100);
async function oku(side, ids, gun) {
  const api = side.api;
  const out = {};
  const ad = Object.fromEntries(Object.entries(ids).map(([k, v]) => [v, k]));
  for (const key of Object.keys(ids)) {
    const card = await must("kart", api.get(`/api/workspace/accounts/${ids[key]}`));
    out[`kart:${key}`] = [kurus(card.totals?.balance ?? card.balance), kurus(card.totals?.overdueDebt)];
  }
  const dues = (await api.get("/api/workspace/dues")).data || {};
  const items = (dues.items || []).filter(x => JSON.stringify(x).match(new RegExp([...Object.values(ids), "Şüpheli"].join("|"))));
  out.takvim = items.map(x => [ad[x.accountId] || x.party || x.title || x.label || "?", x.source || "", x.date || x.dueDate, kurus(x.amount), x.status || x.state || ""]).map(r => r.join(" ")).sort();
  const vt = (await api.get("/api/workspace/overview/vade-takip?preset=open")).data || {};
  out.vadeTakip = (vt.rows || []).filter(x => JSON.stringify(x).match(new RegExp([...Object.values(ids), "Şüpheli"].join("|")))).map(r => [r.party || r.label, r.date ?? r.dueDate, kurus(r.amount), r.direction].join(" ")).sort();
  const na = (await api.get(`/api/workspace/overview/nakit-akisi?from=${gun}&to=2027-03-31&overdue=1`)).data || {};
  const naRows = [...(na.rows || []), ...(na.overdue || [])].filter(x => x.source === "account" || JSON.stringify(x).match(new RegExp([...Object.values(ids), "Şüpheli"].join("|"))));
  out.nakitAkisi = naRows.map(r => [r.party || r.label, r.date, kurus(r.amount), r.direction].join(" ")).sort();
  const wa = await api.post("/api/workspace/whatsapp/targets", { kind: "message", ids: Object.values(ids), preset: "thisMonth" });
  out.odemeHatirlatma = wa.status === 200 ? (wa.data?.recipients || []).map(r => [ad[r.id] || r.name, r.eligible ?? r.ok ?? "", r.reason || r.skipReason || "", kurus(r.overdue ?? r.overdueDebt ?? r.amount)].join(" ")).sort() : [`HTTP ${wa.status}`, JSON.stringify(wa.data).slice(0, 200)];
  const ay = await must("AY", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const ix = c => ay.headers.indexOf(c);
  out.yaslandirmaToplam = ay.rows.filter(r => Object.keys(ids).some(k => r[0] && r[0].startsWith("Şüpheli"))).map(r => [r[0], r[ix("Toplam Gecikmiş")], r[ix("Toplam")], r[ix("Şüpheli Alacak (dilimlere dahil)")]].join(" | ")).sort();
  return out;
}
const out = { tz: process.env.TZ || "" };
try {
  for (const gun of ["2027-01-05", "2027-02-20"]) {
    const now = { time: `${gun}T10:00:00+03:00`, fixed: true };
    const s = await boot({ now: NOW }); tracked.push(s);
    const ids = await veri(s.api);
    await must("kilit", s.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const s2 = await restart(s, { now }); tracked.push(s2);
    out[`devirsiz@${gun}`] = await oku(s2, ids, gun);
    const f = await boot({ now: NOW }); tracked.push(f);
    const ids2 = await veri(f.api);
    const { job } = await takas(f.api, { option: "borc-alacak" });
    if (job.state !== "done") { out[`devirli@${gun}`] = { job: JSON.stringify(job).slice(0, 800) }; continue; }
    const d2 = await restart(f, { now }); tracked.push(d2);
    out[`devirli@${gun}`] = await oku(d2, ids2, gun);
    out[`devirliSupheliSatir@${gun}`] = d2.server.app.store.all("SELECT account_id AS c, date, due_date AS vade, amount FROM account_entries WHERE devir_run <> '' AND id LIKE 'devir-____-supheli-%' ORDER BY amount").map(r => [Object.keys(ids2).find(k => ids2[k] === r.c), r.date, r.vade, r.amount].join(" "));
    const a = out[`devirsiz@${gun}`], b = out[`devirli@${gun}`];
    out[`FARK@${gun}`] = Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  }
} catch (e) {
  out.hata = String(e?.stack || e).slice(0, 1500);
} finally {
  for (const s of tracked) await s.server.app.close().catch(() => {});
  for (const s of tracked) if (s.server.root) removeTestDir(s.server.root);
}
console.log(JSON.stringify(out, null, 1));
