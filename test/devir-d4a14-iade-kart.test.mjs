// 2.5.2 D4a TUR 14 — İş 2 (BM-K4B4-1 (4) 'BM-K4B4-DEVIR'; tasarım docs/devir/2.5.2-DEVAM/d4a14-tasarim.md §b): K'den önce kesilmiş TAKSİTLİ faturaya K'den SONRA (devirden önce)
// bağlı iade yazılmışsa devir durmaz; devirden sonra kartın tahsilatı düzenlenince kart ve bakiye DEVİRSİZ eşiyle aynıdır.
// Kök neden (taban): iade asıl faturayı açık kalem anahtarı yapınca devir, taksit kartının fatura bağını (plans.invoice_id) da `devir-<yıl>-kalem-inv:<F>` kalemine yöneltiyordu;
// yeni yıl Mutabakat 'Fatura ↔ taksit kartı bağı' kalemi fatura olarak bulamayıp devri durduruyordu. Düzeltme: kartın fatura bağı arşiv başvurusu olur (iadesiz / ≤K iadedeki gibi).
// Veri: (1) programın KENDİ API'siyle üç cari (iade 03.01.2027 / iade 20.12.2026 / iadesiz — sondanın üç verisi tek dosyada); (2) v2.5.1'in GERÇEK koduyla üretilmiş aynı üç cari
// (test/fixtures/d4a14-v251-iade; üretici uret.mjs.txt — BM-K4A-2; şema 54 → güncel zincirleme göç).
// KÂHİN (ders 5): aynı veri, devir YAPILMADAN Dönem Kilidi 31.12 ile aynı düzenleme — programın kendi devirsiz yolu (sayı elle yazılmaz; bakiye 150 / 150 / 450 ayrıca sondanın
// devirsiz koşusuyla ve elle hesapla (900 − 300 tahsilat − 300 iade − 150) aynı).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Bağı kaleme bırakan kod: devir 'stopped' → kırmızı. Bütün bağları (iade → asıl fatura dahil) arşive gönderen kod: iade yeni yılda kartı
// düşürmez → 'İade Ocak' kartı 900 / bakiye 450 ≠ 600 / 150 → kırmızı. Kartı hiç taşımayan / tahsilatı karta değil cariye yazan kod: kart kalemleri ya da bakiye devirsizden farklı → kırmızı.
// Üç cari aynı dosyada: iadesiz ve ≤K iade (bağ zaten arşivdeydi) düzeltmeden etkilenmemeli — gerileme bekçisi.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "d4a14-v251-iade");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const KEYS = ["ocak", "aralik", "yok"];
const roots = [];
const servers = [];
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const root of roots) removeTestDir(root);
});
const track = side => {
  servers.push(side.server);
  return side;
};

/** Boş ya da v2.5.1 fikstürlü klasörle açılış. */
async function ac(fixture) {
  const root = mkdtempSync(path.join(tmpdir(), "d4a14-iade-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  if (fixture) writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
  return track(await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV }));
}

/** Sondanın üç verisi (programın kendi API'siyle; saat sabit 05.01.2027, satırlar geçmiş tarihli). */
async function kur(api) {
  const ids = {};
  const names = { ocak: "İade Ocak Carisi", aralik: "İade Aralık Carisi", yok: "İadesiz Kart Carisi" };
  for (const key of KEYS) {
    const C = (await must(names[key], api.post("/api/workspace/accounts", { name: names[key], type: "customer", registeredOn: "2026-10-01" }))).id;
    const f = await must(`fatura ${key}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const P = f.planId || f.plan?.id;
    const line = f.lines?.[0]?.id || (await must("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
    await must(`tahsilat ${key}`, api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    ids[key] = { C, F: f.id, P, line };
  }
  for (const [key, day] of [["aralik", "2026-12-20"], ["ocak", "2027-01-03"]]) {
    ids[key].R = (await must(`iade ${key}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids[key].C, originalId: ids[key].F, issueDate: day, lines: [{ originLineId: ids[key].line, qty: 1 }], payment: {}, force: true }))).id;
  }
  return ids;
}

const kirmizi = async api => ((await must("Mutabakat", api.get("/api/workspace/ledger/integrity"))).checks || []).filter(check => !check.ok).map(check => `${check.code}:${check.count ?? ""}`);

/** Her kartta 04.01 tahsilatı (100) yazılır, sonra 150'ye düzenlenir (sondanın düzenleme adımı). */
async function duzenle(api, ids) {
  for (const key of KEYS) {
    const id = (await must(`04.01 ${key}`, api.post(`/api/workspace/plans/${ids[key].P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-04", cashForce: true }))).entryId;
    assert.ok(id, `04.01 tahsilatının kimliği (${key})`);
    await must(`düzenle ${key}`, api.put(`/api/workspace/plans/${ids[key].P}/entries/${id}`, { kind: "in", amount: "150", method: "cash", date: "2027-01-04", note: "düzenlendi", cashForce: true }));
  }
}

/** Kart (veri tabanı + API) ve cari bakiyesi. */
async function oku(side, ids) {
  const store = side.app.store;
  const out = {};
  for (const key of KEYS) {
    const plan = await side.api.get(`/api/workspace/plans/${ids[key].P}`);
    const acc = await must(`cari ${key}`, side.api.get(`/api/workspace/accounts/${ids[key].C}`));
    out[key] = {
      kartGet: plan.status,
      toplam: store.get("SELECT total FROM plans WHERE id = ?", ids[key].P)?.total,
      kalemler: store.all("SELECT due_date AS d, amount AS a FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids[key].P).map(row => `${row.d}:${row.a}`),
      bakiye: (acc.data ?? acc).totals?.balance,
      // Tek borç sırasının gördüğü (mutant M2b / M2c: iade ↔ asıl fatura bağı kaleme değil arşive giderse iade bağsız ödeme, kalem açık kalır — kart / bakiye aynı kalsa da bu
      // alanlar ayrışır). debit / credit / collected devirde yapı gereği farklı (devrin net satırı; ≤K tahsilat arşivde) → karşılaştırılmaz.
      sira: Object.fromEntries(["overdue", "overdueCount", "overdueInstallments", "overdueDebt", "overdueDebtCount", "overdueSince", "planTotal", "planRemaining"].map(field => [field, (acc.data ?? acc).totals?.[field]])),
    };
  }
  const af = await must("Açık Faturalar", side.api.get("/api/workspace/report-center/acik-faturalar"));
  const yas = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  out.acikFaturalar = { satir: (af.rows || []).length, ozet: af.summary };
  out.yaslandirma = { satir: yas.rows, ozet: yas.summary };
  return out;
}

/** İşin içindeki tutmayan denetimler (ok / kabul false olan her düğüm; kırmızının NEDENİ okunsun — ders 38). */
function tutmayan(node, out = []) {
  if (Array.isArray(node)) for (const item of node) tutmayan(item, out);
  else if (node && typeof node === "object") {
    if (node.ok === false || node.kabul === false) out.push({ kod: node.kod || node.code, ad: node.ad || node.label, ayrinti: node.ayrinti || node.count || node.rows });
    for (const value of Object.values(node)) tutmayan(value, out);
  }
  return out;
}

async function devirsiz(fixture) {
  const side = await ac(fixture);
  const ids = fixture ? OLD.kimlikler : await kur(side.api);
  await must("Dönem Kilidi 31.12", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await duzenle(side.api, ids);
  return { son: await oku(side, ids), kirmizi: await kirmizi(side.api) };
}

async function devirli(fixture) {
  let side = await ac(fixture);
  const ids = fixture ? OLD.kimlikler : await kur(side.api);
  const { job } = await takas(side.api);
  assert.equal(job.state, "done", `devir durmamalı (K'den sonra yazılmış iade) — tutmayan: ${JSON.stringify(tutmayan(job)).slice(0, 1500)}`);
  side = await restart(side, { now: NOW });
  servers.push(side.server);
  const sonrasi = await kirmizi(side.api);
  await duzenle(side.api, ids);
  return { son: await oku(side, ids), sonrasi, kirmizi: await kirmizi(side.api) };
}

for (const [ad, fixture] of [["programın kendi verisi (sondanın üç verisi)", false], ["v2.5.1'in gerçek koduyla üretilmiş veri", true]]) {
  describe(`D4a TUR 14 — K'den sonra iadesi olan taksitli fatura: ${ad}`, () => {
    it("devir 'done', Mutabakat yeşil; düzenlemeden sonra kart ve bakiye devirli = devirsiz", async () => {
      if (fixture) assert.equal(OLD.surum, 54, "fikstür v2.5.1 şeması (54)");
      const a = await devirsiz(fixture);
      const b = await devirli(fixture);
      assert.deepEqual(a.kirmizi, [], "devirsiz Mutabakat");
      assert.deepEqual(b.sonrasi, [], "devirden hemen sonra yeni yıl Mutabakat");
      assert.deepEqual(b.kirmizi, [], "devirli düzenleme sonrası Mutabakat");
      assert.deepEqual(b.son, a.son, "kart / bakiye devirli = devirsiz");
      // Elle hesap (kâhinden bağımsız ikinci denetim): 900 − 300 tahsilat − 300 iade − 150 = 150; iadesiz 450.
      assert.equal(a.son.ocak.bakiye, 150);
      assert.equal(a.son.aralik.bakiye, 150);
      assert.equal(a.son.yok.bakiye, 450);
      assert.equal(a.son.ocak.kartGet, 200);
    });
  });
}
