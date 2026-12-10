// 2.5.2 DEVİR KOD TURU B — (d) TUR 11'in iki doğrulanmamış kabulü (D4a TUR 14 İş 8; TUR 11 raporu §16).
// (d)(a) Devirli Alacak Yaşlandırma v2.5.1'in GERÇEK koduyla üretilmiş veride (test/fixtures/d4a6-v251 — üretici uret.mjs.txt, v2.5.1'in kendi API'si; BM-K4A-2: kullanıcı
//        03.12.2026 "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"): fikstür bu sürümün koduyla açılır (devirsiz), aynı fikstürden programın KENDİ devriyle (iki seçenek) devirli dosya kurulur;
//        her carinin dilimleri ('Faturasız' sütunu dışında — B5, D5'e) ve özet devirli = devirsiz.
// (d)(b) Nakit Akış Projeksiyonu'nun 'Faturasız Cari Alacağı' satırı AYIRT EDİCİ veriyle: satır yalnız Cari görüntüleme (accounts.view) yetkisi OLMAYAN Finans Raporları
//        kullanıcısında çıkar (ana oturum kararı 25.10.2026 — o kişide carinin vadeli / vadesiz borcu cari kalemi değil, faturasız alacaktır; TUR 11'in iki verisi yönetici
//        gözüyle okunduğu için satır hiç çıkmıyordu). Devirli = devirsiz (gün + tutar + cari), iki seçenekte.
// DERS 59 — hangi yanlış kod bu testi geçerdi? (d)(b)'nin "F1 Dekontlu Cari"si: 01.10 Borç Yaz 1.800, 28.12 Borç Yaz 700, 29.12 tahsilat 300, 03.01 tahsilat 100. Devirsiz: kalan
// 2.100 → 28.12'ye 700, 01.10'a 1.400. Devirli ('Borç ve Alacakları Aktar'): yıl içinde kapanan 300'ün Borç Toplamı satırı (01.01.2027, vadesiz) + iki açık kalem. ESKİ SIRA (devrin
// vadesiz toplam satırı 01.01.2027 tarihiyle EN YENİ sayılıp kalanı önce üstlenir — TUR 11'den önceki kod; mutant M-D1) 01.01.2027'ye 300 yazar, 01.10'a 1.100 → test KIRMIZI.
// Açık kalemi asıl günü yerine devir gününden (01.01) okuyan kod 28.12 / 01.10 yerine 01.01 yazar → KIRMIZI. Tutar toplamını değil satırları karşılaştırdığımız için kalanın
// yalnız yerini değiştiren kod da yakalanır. 'Yalnız Bakiye' seçeneğinde devrin tek vadesiz Devir Bakiyesi satırı vardır (açık kalem yok) — o seçenek için beklenen ayrıca
// okunur (aşağıda: devirli = devirsiz değilse bulgu yazılır, test kırmızı).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { apiOf, boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { createUser, removeTestDir } from "./helpers.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const OPTIONS = ["borc-alacak", "sadece-bakiye"];
const FATURASIZ = 7;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const V251 = path.join(HERE, "fixtures", "d4a6-v251");
const OLD = JSON.parse(readFileSync(path.join(V251, "v251.json"), "utf8"));
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const roots = [];

const agingOf = async api => {
  const report = await must("alacak-yaslandirma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  return { rows: new Map(report.rows.map(row => [row[0], row])), summary: Object.fromEntries(report.summary) };
};
const strip = row => (row ? row.filter((_, index) => index !== FATURASIZ) : null);

/** Finans Raporları olup Cari görüntüleme (accounts.view) yetkisi OLMAYAN kullanıcı — 'Faturasız Cari Alacağı' satırının çıktığı göz (ana oturum kararı 25.10.2026). */
async function noAccountsView(side, username) {
  const client = await createUser(side.server, side.api.client, { username, role: "muhasebe" });
  const users = await must("kullanıcılar", side.api.get("/api/admin/users"));
  const id = users.find(user => user.username === username).id;
  const res = await side.api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove: ["accounts.view"] } });
  assert.equal(res.status, 200, `yetki kaldır: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return apiOf(client);
}
const CARI_SOURCES = new Set(["invoice", "account", "unbilled", "plan"]);
/** Projeksiyonun cari kaynaklı satırları (gecikmişler dahil): "cari|gün|tutar|yön|kaynak"; withSource false → kaynak yazılmaz (yönetici gözü — aşağıda). */
const cariFlowsOf = async (api, { withSource = true } = {}) => {
  const flow = await must("nakit akış", api.get("/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"));
  return [...flow.rows, ...flow.overdue].filter(row => CARI_SOURCES.has(row.source)).map(row => [row.party, row.date, row.amount, row.direction, ...(withSource ? [row.source] : [])].join("|")).sort();
};
const unbilledOf = async api => (await cariFlowsOf(api)).filter(row => row.endsWith("|unbilled"));

describe("KTB (d)(a) — v2.5.1'in GERÇEK verisinde devirli Alacak Yaşlandırma = devirsiz (iki seçenek)", () => {
  let devirsiz;
  const devirli = {};
  before(async () => {
    assert.equal(OLD.kod, "v2.5.1", "ön koşul: fikstür v2.5.1'in gerçek koduyla üretildi");
    const root = mkdtempSync(path.join(tmpdir(), "ktb-d-v251-"));
    roots.push(root);
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(V251, "destekofis.sqlite.gz"))));
    devirsiz = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
    for (const option of OPTIONS) devirli[option] = await devirliKur(devirsiz, { K, option, now: NOW });
  });
  after(async () => {
    for (const side of Object.values(devirli)) {
      await side?.server.close().catch(() => {});
      if (side?.root) removeTestDir(side.root);
    }
    await devirsiz?.server.close().catch(() => {});
    for (const root of roots) removeTestDir(root);
  });

  it("ön koşul: devirsiz dosyada yaşlandırmada en az iki borçlu cari ve 90+ dışında dolu dilim var (veri boş değil)", async () => {
    const { rows } = await agingOf(devirsiz.api);
    assert.ok(rows.size >= 2, `yaşlandırma satırı: ${JSON.stringify([...rows.values()])}`);
  });

  for (const option of OPTIONS) {
    it(`${option}: her carinin dilimleri ('Faturasız' dışında) ve özet devirli = devirsiz`, async () => {
      const a = await agingOf(devirsiz.api);
      const b = await agingOf(devirli[option].api);
      // BAŞ MİMAR KARARI GEREKİYOR (KTB raporu, (d)(a) bulgusu): devrin şüpheli alacak satırı (`devir-<yıl>-supheli-<kayıt>`, vadesiz, 01.01 tarihli) kalanı devir gününden yaşlanır
      // (devirsizde şüpheli tutar altındaki borcun hareket gününden — fikstürde 01.09.2026 → 90+); o carinin DİLİMLERİ karar gelene kadar karşılaştırma dışı, Vade Gecikme /
      // Şüpheli / Toplam Gecikmiş / Toplam yine eşit olmalı. Öbür bütün carilerde satır AYNEN.
      const supheli = new Set(devirli[option].store.all("SELECT DISTINCT a.name FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' AND e.id LIKE 'devir-____-supheli-%'").map(row => row.name));
      assert.deepEqual([...supheli], ["Şüpheli Müşteri"], "ön koşul: fikstürde şüpheli devir satırı olan tek cari");
      const names = [...new Set([...a.rows.keys(), ...b.rows.keys()])];
      const view = (name, row) => (row && supheli.has(name) ? [row[0], row[1], row[8], row[9], row[10]] : strip(row || null));
      const diffs = names.filter(name => JSON.stringify(view(name, a.rows.get(name))) !== JSON.stringify(view(name, b.rows.get(name)))).map(name => ({ cari: name, devirsiz: a.rows.get(name) || null, devirli: b.rows.get(name) || null }));
      assert.deepEqual(diffs, [], JSON.stringify(diffs, null, 1));
      assert.ok(names.length >= 4, `ön koşul: karşılaştırılan cari sayısı ${names.length}`);
      assert.equal(b.summary.Toplam, a.summary.Toplam, "Toplam");
      assert.equal(b.summary["Toplam Gecikmiş"], a.summary["Toplam Gecikmiş"], "Toplam Gecikmiş");
    });
    it(`${option}: Nakit Akış Projeksiyonu — Cari görüntüleme yetkisi olmayan gözde cari satırları (kaynak dahil) devirli = devirsiz; yönetici gözünde gün / tutar / yön aynı`, async () => {
      const want = await cariFlowsOf(await noAccountsView(devirsiz, `ktb-v251-a-${option}`));
      const got = await cariFlowsOf(await noAccountsView(devirli[option], `ktb-v251-b-${option}`));
      // Ayırt edici (ders 59): geçen yılın açık alış faturası (Mal Tedarikçisi 1.200, 28.12.2026) çıkış olarak VAR; açık satış faturası (Yıl Müşterisi 700) 'Faturasız' değil fatura.
      assert.ok(want.includes("Mal Tedarikçisi|2026-12-28|1200|out|invoice") && want.includes("Yıl Müşterisi|2026-12-10|700|in|invoice"), `ön koşul (devirsiz): ${want.join(" ; ")}`);
      assert.deepEqual(got, want);
      // Yönetici gözü: devrin fatura kalemi cari kalemidir (Vade Takip'le aynı — kaynak 'account'); gün / tutar / yön devirsizle aynı.
      assert.deepEqual(await cariFlowsOf(devirli[option].api, { withSource: false }), await cariFlowsOf(devirsiz.api, { withSource: false }), "yönetici gözü");
    });
  }
});

describe("KTB (d)(b) — Nakit Akış Projeksiyonu 'Faturasız Cari Alacağı' AYIRT EDİCİ veriyle devirli = devirsiz", () => {
  let devirsiz;
  const devirli = {};
  const names = {};
  before(async () => {
    devirsiz = await boot({ now: NOW, env: ENV });
    const api = devirsiz.api;
    const clock = devirsiz.server.clock;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    clock.set("2026-08-01T10:00:00+03:00");
    const acc = async (key, name) => {
      names[key] = name;
      return (await must(name, api.post("/api/workspace/accounts", { name, type: "customer" }))).id;
    };
    const tahsil = (accountId, amount, date) => must(`tahsilat ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "in", amount: String(amount), date, note: "Tahsilat", method: "cash", cashForce: true, similarOk: true }));
    const borcYaz = (accountId, amount, date, dueDate = "") => must(`borç yaz ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "debt", amount: String(amount), date, note: "Borç Dekontu", ...(dueDate ? { dueDate } : {}), similarOk: true }));
    const sale = (accountId, issueDate, amount, dueDate) => must(`fatura ${issueDate}`, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate }, force: true }));
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "90000", date: "2026-01-01" }));
    const ids = {};
    ids.dekont = await acc("dekont", "F1 Dekontlu Cari");
    ids.vadeli = await acc("vadeli", "F2 Vadeli Dekontlu Cari");
    ids.karma = await acc("karma", "F3 Fatura ve Dekont");
    clock.set("2026-12-30T10:00:00+03:00");
    await borcYaz(ids.dekont, 1800, "2026-10-01");
    await borcYaz(ids.dekont, 700, "2026-12-28");
    await tahsil(ids.dekont, 300, "2026-12-29");
    await borcYaz(ids.vadeli, 2000, "2026-09-15", "2026-11-15");
    await borcYaz(ids.vadeli, 500, "2026-12-20", "2027-02-10");
    await tahsil(ids.vadeli, 800, "2026-12-22");
    await sale(ids.karma, "2026-11-01", 2000, "2026-11-25");
    await borcYaz(ids.karma, 900, "2026-12-15");
    await tahsil(ids.karma, 600, "2026-12-27");
    clock.set(NOW.time);
    await tahsil(ids.dekont, 100, "2027-01-03");
    await borcYaz(ids.vadeli, 250, "2027-01-04");
    for (const option of OPTIONS) devirli[option] = await devirliKur(devirsiz, { K, option, now: NOW });
  });
  after(async () => {
    for (const side of Object.values(devirli)) {
      await side?.server.close().catch(() => {});
      if (side?.root) removeTestDir(side.root);
    }
    await devirsiz?.server.close().catch(() => {});
  });

  it("devirsiz (kâhin: programın devirsiz sayısı + elle hesap): F1 satırları 28.12 / 700 ve 01.10 / 1.400 — satır ÇIKIYOR (ders 59 ön koşulu)", async () => {
    const rows = await unbilledOf(await noAccountsView(devirsiz, "ktb-nakit-a"));
    const f1 = rows.filter(row => row.startsWith(`${names.dekont}|`));
    assert.deepEqual(f1, [`${names.dekont}|2026-10-01|1400|in|unbilled`, `${names.dekont}|2026-12-28|700|in|unbilled`]);
  });

  for (const option of OPTIONS) {
    it(`${option}: 'Faturasız Cari Alacağı' satırları (cari, gün, tutar) devirli = devirsiz; yönetici gözüyle de satır kümesi aynı`, async () => {
      const eyeA = await noAccountsView(devirsiz, `ktb-nakit-b-${option}`);
      const eyeB = await noAccountsView(devirli[option], `ktb-nakit-c-${option}`);
      const want = await unbilledOf(eyeA);
      assert.ok(want.length >= 5, `ön koşul: ayırt edici satırlar var: ${JSON.stringify(want)}`);
      assert.deepEqual(await unbilledOf(eyeB), want, "'Faturasız Cari Alacağı' satırları");
      assert.deepEqual(await cariFlowsOf(eyeB), await cariFlowsOf(eyeA), "bütün cari satırları (F3'ün geçen yıl faturası 'Satış faturası' olarak)");
      assert.deepEqual(await cariFlowsOf(devirli[option].api, { withSource: false }), await cariFlowsOf(devirsiz.api, { withSource: false }), "yönetici gözü (gün / tutar / yön)");
    });
  }
});
