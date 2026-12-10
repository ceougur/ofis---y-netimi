// dk-s7 (d)/(m): DEVİRDEN SONRA GEÇEN YILIN FATURASINA İADE — Düzenle (miktar 1 → 2 → 1) ve İptal; satıştan + alıştan; devirli = devirsiz (K kilitli eş)?
// Testlerde yalnız YAZIM var (devir-ktaiade-b-*); Düzenle / İptal yolları burada. Fikstür: test/fixtures/ktaiade-v251 (v2.5.1'in gerçek verisi).
// Koşu: ROOT=<kod kökü> TZ=<dilim> node d-arsiv-iade-duzenle.mjs
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { applyDry, K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const DIR = path.join(ROOT, "test/fixtures/ktaiade-v251");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
const ID = OLD.kimlikler;
const roots = [];
const sides = [];
async function open() {
  const root = mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/dk-s7/tmp", "d-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  sides.push(side);
  return side;
}
const tl = cell => String(cell ?? "");
const out = { tz: process.env.TZ || "" };
try {
  const devirsiz = await open();
  await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  const side = await open();
  out.kuru = (await applyDry(side.api)).job.state;
  out.takas = (await takas(side.api)).job.state;
  const devirli = await restart({ server: side.server, api: side.api }, { now: NOW });
  sides.push(devirli);
  for (const [ad, s] of [["devirsiz", devirsiz], ["devirli", devirli]]) {
    const r = (out[ad] = { adim: [] });
    const durum = async etiket => {
      const liste = await must("Cari Listesi", s.api.get("/api/workspace/accounts?status=all"));
      const acik = await must("Açık Faturalar", s.api.get("/api/workspace/report-center/acik-faturalar"));
      const integrity = await must("Mutabakat", s.api.get("/api/workspace/ledger/integrity"));
      const stok = (await must("stok", s.api.get("/api/workspace/stock"))).items;
      const hs = await s.api.get(`/api/workspace/invoices/returnable?side=sale&account=${ID.X}`);
      const hp = await s.api.get(`/api/workspace/invoices/returnable?side=purchase&account=${ID.S}`);
      const left = (res, raw) => (res.data?.invoices || []).find(row => row.id === raw || row.id === `arsiv:2026:${raw}`)?.lines?.map(line => line.left) ?? "yok";
      r.adim.push({
        etiket,
        bakiye: ["X", "S"].map(key => liste.accounts.find(row => row.id === ID[key])?.balance),
        acikOzet: acik.summary,
        acikSatir: (acik.rows || []).map(row => tl(row[6])).sort(),
        stok: [ID.U, ID.V].map(id => stok.find(item => item.id === id)?.qty ?? null),
        iadeEdilebilir: { inv1: left(hs, ID.inv1), P1: left(hp, ID.P1) },
        mutabakat: Boolean(integrity.ok),
        kirmizi: (integrity.checks || []).filter(check => !check.ok).map(check => check.code),
      });
    };
    const pick = async (sd, account, raw) => (await must("arama", s.api.get(`/api/workspace/invoices/returnable?side=${sd}&account=${account}`))).invoices.find(row => row.id === raw || row.id === `arsiv:2026:${raw}`);
    const h1 = await pick("sale", ID.X, ID.inv1);
    const hp = await pick("purchase", ID.S, ID.P1);
    const yaz = async (kind, hit, line, qty) => {
      const res = await s.api.post("/api/workspace/invoices", { kind, originalId: hit.id, issueDate: "2027-01-04", lines: [{ originLineId: line, qty }], payment: {}, force: true });
      r.adim.push({ yaz: kind, status: res.status, hata: res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 300) });
      return res.data?.id;
    };
    const rx = await yaz("sale_return", h1, ID.inv1Line, 1);
    const rp = await yaz("purchase_return", hp, ID.P1Line, 1);
    await durum("iade 1 + 1");
    const duzenle = async (id, kind, line, qty) => {
      const d = await s.api.get(`/api/workspace/invoices/${id}`);
      const res = await s.api.post(`/api/workspace/invoices/${id}/edit`, { kind, originalId: d.data?.originalId, issueDate: "2027-01-04", lines: [{ originLineId: line, qty }], payment: {}, force: true });
      r.adim.push({ duzenle: `${kind} → ${qty}`, kartOriginalId: String(d.data?.originalId || "").replace(/[0-9a-f-]{36}/g, "<id>"), status: res.status, hata: res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 300) });
    };
    await duzenle(rx, "sale_return", ID.inv1Line, 2);
    await duzenle(rp, "purchase_return", ID.P1Line, 2);
    await durum("Düzenle 2 + 2");
    await duzenle(rx, "sale_return", ID.inv1Line, 3);
    await durum("Düzenle satış 3 (kalan 2'yi aşar — ret beklenir)");
    for (const id of [rx, rp]) {
      const res = await s.api.post(`/api/workspace/invoices/${id}/cancel`, { reason: "deneme" });
      r.adim.push({ iptal: id === rx ? "satış iadesi" : "alış iadesi", status: res.status, hata: res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 300) });
    }
    await durum("iki iade iptal");
  }
  // devirli = devirsiz karşılaştırması (adım adım)
  out.esit = out.devirsiz.adim.map((a, i) => JSON.stringify(a) === JSON.stringify(out.devirli.adim[i]));
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 800);
} finally {
  for (const s of sides) await s.server.app.close().catch(() => {});
  for (const r of roots) removeTestDir(r);
}
console.log(JSON.stringify(out, null, 1));
