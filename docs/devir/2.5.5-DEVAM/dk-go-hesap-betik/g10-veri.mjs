// eski verinin üretimi (GİRDİ: YER, SURUM) — programın kendi API'si; sahte saat sabit
import { cpSync, mkdirSync } from "node:fs";
import { sar, not, A, I, saat, son } from "./ort.mjs";
const S = await import(`${process.env.TREE}/test/guvenilirlik/surumler.mjs`);
const yer = { dataDir: process.env.VERI + "/data", backupDir: process.env.VERI + "/backups" }; mkdirSync(yer.dataDir, { recursive: true });
const s = saat("2026-11-05"); const v = await S.bootVersion(process.env.SURUM, { ...yer, now: s.now }); const api = await v.login();
const g = sar({ api, app: v.app, store: v.app.store }, s); let t = 77; const r = () => (t = (t * 48271) % 2147483647) / 2147483647; const sec = l => l[Math.floor(r() * l.length)];
const gun = () => new Date(Date.UTC(2026, 0, 5) + Math.floor(r() * 300) * 864e5).toISOString().slice(0, 10);
const bank = (await api.post("/api/workspace/bank/accounts", { kind: "demand", bankName: "Akbank", name: "Vadesiz", currency: "TRY", openingDate: "2026-01-01", openingBalance: "100000" })); not("banka", bank.status, JSON.stringify(bank.data).slice(0, 200));
const say = {}; const cs = []; for (let i = 0; i < 24; i++) cs.push({ id: await g.cari(`G${i}`, ["customer", "supplier", "other"][i % 3]), t: i % 3 });
for (let i = 0; i < 420; i++) { const c = sec(cs), z = r(), m = Math.round(r() * 300000) / 100 + 1; let y, ad;
  if (z < 0.2) { ad = "debt"; y = await g.ham(c.id, { kind: "debt", amount: m, date: gun(), note: "b" + i }); } else if (z < 0.4) { ad = "credit"; y = await g.ham(c.id, { kind: "credit", amount: m, date: gun() }); } else if (z < 0.6) { ad = "out"; y = await g.ham(c.id, { kind: "out", amount: m, date: gun() }); } else if (z < 0.75) { ad = "in"; y = await g.ham(c.id, { kind: "in", amount: m, date: gun() }); }
  else if (z < 0.87) { ad = c.t === 0 ? "satış" : "alış"; y = await g.fatura(c.t === 0 ? "sale" : "purchase", c.id, m, gun(), { kdv: 20, code: sec(["rent", "marketing", "other", "asset"]) }).then(() => ({ status: 200 }), e => ({ status: 409, data: e.message })); }
  else if (z < 0.92 && c.t) { ad = "çek"; y = await g.cek(c.id, m, gun()).then(() => ({ status: 200 }), e => ({ status: 409, data: e.message })); }
  else { const e = g.store.all("SELECT id FROM account_entries WHERE account_id=? AND source='' AND kind IN ('out','credit')", c.id); if (!e.length) continue; const x = sec(e).id; if (z < 0.96) { ad = "düzelt"; y = await g.duz(c.id, x, { amount: String(m) }); } else { ad = "sil"; y = await g.sil(c.id, x); if (y.status === 200 && r() < 0.5) await g.geri(x); } }
  const k = ad + y.status; say[k] = (say[k] || 0) + 1; }
const mus = cs.filter(x => x.t === 0)[0].id; await g.yaz(mus, "debt", 90000, "2026-10-01"); await g.ok("şüpheli", api.post(`${A}/${mus}/doubtful`, { amount: "3000", date: "2026-10-02", reason: "other" })); const rec = (await api.get(`${A}/${mus}/doubtful`)).data.records[0]; await api.post(`${A}/${mus}/doubtful/${rec.id}/write-off`, { amount: "1000", date: "2026-10-03" });
if (process.env.KILIT) { const k = await g.kilit(process.env.KILIT); await new Promise(q => setTimeout(q, 4000)); }
not(JSON.stringify(say)); await v.close(); for (const x of ["yeni", "eski"]) cpSync(process.env.VERI, `${process.env.VERI}-${x}`, { recursive: true }); not("SONUÇ: veri hazır"); process.exit(0);
