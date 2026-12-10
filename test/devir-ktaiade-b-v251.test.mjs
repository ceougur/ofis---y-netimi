// 2.5.2 KTA-IADE (b) — S-DKD2-3 = A, v2.5.1'in GERÇEK verisinde (BM-K4A-2 — kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ", 04.12.2026: "2.5.1 son sürüm").
// Fikstür test/fixtures/ktaiade-v251 — v2.5.1'in KENDİ koduyla, kendi API'siyle üretildi (üretici uret.mjs.txt; elle kayıt yok): 'İade Carisi Açık' (inv2 300 + inv1 3 × 500 + KDV = 1.800,
// 200 bağsız tahsilat, 16.12 1 Adet satıştan iade), 'İade Carisi Peşin' (480 nakit peşin), 'İade Tedarikçisi' (P1 3 × 200 + KDV = 720, 16.12 1 Adet alıştan iade), Aralık KDV mahsubu.
// Bu turun koduyla açılır (göç zinciri 54 → son), programın KENDİ devri (kuru koşu + takaslı devir + yeniden açılış); aynı fikstürden açılan DEVİRSİZ dosya (Dönem Kilidi K) kâhin.
// Devirden sonra (04.01.2027) üç iade: inv1'e 1 Adet (600), peşin faturaya 1 Adet (480), P1'e 1 Adet (240).
// TABANDA BEKLENEN KIRMIZI (t252-kta2-taban): devirli dosyada iade arama listesinde geçen yılın faturası yok.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Bağsız iade: X'te inv2 0 / inv1 700 (beklenen 100 / 600), S'de P1 240 yerine… (S'nin tek açık faturası var — tutar ayrımı X'te);
//   arşivdeki (v2.5.1'in yazdığı) iadeyi saymayan kod: kalan 2 yerine 3 — kırmızı; v2.5.1 verisinde göçün kalemleri yanlış kurması: kalem tutarları (1.200 / 100 / 480) ayrışır.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "ktaiade-v251");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const ID = OLD.kimlikler;
const YIL = K.slice(0, 4);
const IADE_GUNU = "2027-01-04";
const roots = [];
const sides = [];
after(async () => {
  for (const side of sides) await side.server.app.close().catch(() => {});
  for (const root of roots) removeTestDir(root);
});
async function open() {
  const root = mkdtempSync(path.join(tmpdir(), "ktaiade-v251-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
  sides.push(side);
  return side;
}
const tl = cell => String(cell || "");

describe("KTA-IADE (b) — v2.5.1'in gerçek verisinde devirden sonra geçen yılın faturasına iade (satıştan + alıştan; devirli = devirsiz)", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    assert.equal(OLD.kod, "v2.5.1");
    assert.equal(OLD.mutabakat, true);
    assert.deepEqual(OLD.bakiye, { X: 1300, Z: 0, S: -480 }, "v2.5.1'in kendi bakiyeleri");
    devirsiz = await open();
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    const side = await open();
    const dry = await applyDry(side.api);
    assert.equal(dry.job.state, "done", JSON.stringify(dry.job.nedenler || dry.job.error || {}).slice(0, 800));
    const done = await takas(side.api);
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 800));
    devirli = await restart({ server: side.server, api: side.api }, { now: NOW });
    sides.push(devirli);
  });

  it("devirli dosyada kalemler (v2.5.1 verisinden): inv1 1.200, inv2 100, P1 480; peşin fatura kalemsiz", async () => {
    const kalemler = devirli.server.app.store.all("SELECT id, amount FROM account_entries WHERE id LIKE 'devir-%-kalem-inv:%' ORDER BY id").map(row => [row.id.replace(/^devir-\d{4}-kalem-inv:/, ""), row.amount]);
    assert.deepEqual(kalemler.sort(), [[ID.inv1, 1200], [ID.inv2, 100], [ID.P1, 480]].sort());
  });

  it("iade penceresi + üç iade (04.01) + sonuç: bakiye, Açık Faturalar, kart künyesi, stok, Mutabakat — devirli = devirsiz", async () => {
    const r = {};
    for (const [ad, s] of [["devirsiz", devirsiz], ["devirli", devirli]]) {
      const pick = async (side, account, raw) => (await must("arama", s.api.get(`/api/workspace/invoices/returnable?side=${side}&account=${account}`))).invoices.find(row => row.id === raw || row.id === `arsiv:${YIL}:${raw}`);
      const h1 = await pick("sale", ID.X, ID.inv1);
      const hz = await pick("sale", ID.Z, ID.invZ);
      const hp = await pick("purchase", ID.S, ID.P1);
      assert.ok(h1 && hz && hp, `${ad}: arama listesinde geçen yılın faturaları`);
      const pencere = { inv1: h1.lines.map(line => line.left), z: hz.lines.map(line => line.left), p1: hp.lines.map(line => line.left), grup: [h1.group || "", hp.group || ""] };
      const yaz = async (kind, hit, line) => {
        const res = await s.api.post("/api/workspace/invoices", { kind, originalId: hit.id, issueDate: IADE_GUNU, lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true });
        assert.equal(res.status, 200, `${ad} ${kind}: ${JSON.stringify(res.data || res.error).slice(0, 400)}`);
        return res.data.id;
      };
      const rx = await yaz("sale_return", h1, ID.inv1Line);
      const rz = await yaz("sale_return", hz, ID.invZLine);
      const rp = await yaz("purchase_return", hp, ID.P1Line);
      const kart = async id => {
        const d = await must("iade kartı", s.api.get(`/api/workspace/invoices/${id}`));
        return [d.originalNumber, d.originalDate, d.tryPayable];
      };
      const liste = await must("Cari Listesi", s.api.get("/api/workspace/accounts?status=all"));
      const acik = await must("Açık Faturalar", s.api.get("/api/workspace/report-center/acik-faturalar"));
      const stok = (await must("stok", s.api.get("/api/workspace/stock"))).items;
      const integrity = await must("Mutabakat Testi", s.api.get("/api/workspace/ledger/integrity"));
      r[ad] = {
        pencere: { ...pencere, grup: undefined },
        kart: [await kart(rx), await kart(rz), await kart(rp)],
        bakiye: ["X", "Z", "S"].map(key => liste.accounts.find(row => row.id === ID[key])?.balance),
        acikOzet: acik.summary,
        acikSatir: (acik.rows || []).map(row => [tl(row[1]), tl(row[6])]).sort(),
        stok: [ID.U, ID.V].map(id => stok.find(item => item.id === id)?.qty ?? null),
        mutabakat: Boolean(integrity.ok),
        kirmizi: (integrity.checks || []).filter(check => !check.ok).map(check => check.code),
      };
      if (ad === "devirli") r.grup = pencere.grup;
    }
    console.log(`KTAIADE-V251 ${JSON.stringify({ tz: process.env.TZ || "", r })}`);
    assert.deepEqual(r.grup, [`${YIL} (Devredilmiş Yıl)`, `${YIL} (Devredilmiş Yıl)`]);
    delete r.grup;
    // Elle (kâhin): iade edilebilir inv1 3 − 1 (v2.5.1'in yazdığı Aralık iadesi) = 2, peşin 1, P1 3 − 1 = 2.
    assert.deepEqual(r.devirsiz.pencere, { inv1: [2], z: [1], p1: [2], grup: undefined });
    // X 1.300 − 600 = 700; Z 0 − 480 = −480; S −480 + 240 = −240. Stok U 10 − 3 + 1 + 1 = 9; V 3 − 1 − 1 = 1.
    assert.deepEqual(r.devirsiz.bakiye, [700, -480, -240]);
    assert.deepEqual(r.devirsiz.stok, [9, 1]);
    assert.deepEqual(r.devirsiz.kart, [[ID.inv1No, "2026-12-10", 600], [ID.invZNo, "2026-12-05", 480], [ID.P1No, "2026-12-10", 240]]);
    // Açık Faturalar: inv2 100 ve inv1 600 (iade ASIL faturayı kapatır), P1 240, peşin faturanın iadesi 480 (açık kalem).
    assert.deepEqual(r.devirsiz.acikSatir.map(row => row[1]).sort(), ["100,00 TL", "240,00 TL", "480,00 TL", "600,00 TL"]);
    assert.equal(r.devirsiz.mutabakat, true, `devirsiz Mutabakat ${r.devirsiz.kirmizi}`);
    assert.deepEqual(r.devirli, r.devirsiz, "devirli = devirsiz");
  });
});
