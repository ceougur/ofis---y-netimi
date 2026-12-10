// 2.5.2 G1 (BM-DKA1213-1, BM-G1-0; KULLANICI KARARI S-DKA611-1 = A'nın eksik uygulanan 'ikisi de içeride' alt sınıfı; öneri KTA-2 (c)): Kayıt Tarihi VE yükleme günü 2.5.0'dan önce (2.4.9
// kuralıyla) kilitlenmiş dönemin İÇİNDE olan Excel kartında "Excel'de ödenmiş" kısım cari tarafta da eski yerinde (yükleme gününde) kalır — kilitli dönemin Cari Mizanı = Hesap 120, Cari Ekstre'de
// satır 2.5.1'deki gibi 20.11'de; Ana Defter (yevmiye, Hesap Planı Mizanı, Kural Değişikliği Farkı) DEĞİŞMEZ. Dört sınıf BİRLİKTE (ders 59): (a) Kayıt Tarihi kilidin içinde, yükleme dışında (TUR 13
// O1); (b) 2.5.1'de kilitlenmiş (S-SUR7-2 = A — Kayıt Tarihi'nde); 'ikisi de içeride' (G1); kilitsiz dosya (S-SUR7-2 = A). Veri programın GERÇEK eski koduyla üretildi
// (fixtures/kta2-g1/uretim.json, fixtures/d4a13-dka611/uretim.json). KÂHİN: 'ikisi de içeride' ve (a) için v2.5.1'in GERÇEK kodunun okuması (cari tarafı); (b), kilitsiz ve bütün sınıfların Ana
// Defter'i için taban (t252-g1-taban) okuması (docs/kanit/2026-12-10/g1/matris-*.txt) — program bu ağaçta yazılmadan önce okundu.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
// - seçenek hiç verilmez (= taban): G1'de KIRMIZI (30.06 Cari Mizanı Alacak 600 ↔ 0; satır 15.06 ↔ 20.11).
// - seçenek Ana Defter çağrısına da verilir: cari sayıları, Ana Defter satırları, Mutabakat [Kural Değişikliği Farkı 2.400] ve fişin satırları GEÇER (donmuş dönem donmuş satırlardan;
//   hesap / yıl toplamları aynı) — yalnız Kural Farkı Düzeltme ön izlemesinin 'hangi kayıttan' listesi (kayıt başına dağılım) yakalar (mutasyon M1 bu iddia eklenmeden YAŞADI).
// - seçenek her kartta (bölge denetimi olmadan) eski yere koyar (2.5.1 davranışı): (b) ve kilitsizde KIRMIZI (Alacak 0 ↔ 600; satır 15.06 ↔ yükleme günü).
// - cari tarafı çağrılarından biri seçeneği almaz: ledgerPlansByAccount → Cari Mizanı / Cari Ekstre / Alacak Yaşlandırma okuması; ledgerPlansOf → harita eşdeğerliği; forAccount → cari kartı
//   açılış günü — her biri ayrı bir iddiada KIRMIZI.
// - kilit kaldırılıp 2.5.x kuralıyla yeniden konmuş G1 dosyası (eski kurallı bölge yok): yeni kural (S-SUR7-2 = A) — 'bölgeye bakmadan kilit var mı' kodu burada KIRMIZI.
// - 'GERÇEKTEN var' koşulu atlanır / 'hepsi' → 'biri': kilitli dönemde Kayıt Tarihi olan kart yüklenemez, silinemez, Silinenler'den dönemez (program reddeder — docs/kanit/2026-12-10/g1/sonda-UTC.txt);
//   donmuş defterde maddesi OLMAYAN 'içeride' kart API ile kurulamıyor → bu dosyalarda ayırt EDİLMEZ (raporda MUTANT TABLOSU: ulaşılamaz durum).
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW, previewOf, startApply } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { createAccountLines } from "../server/lib/account-lines.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const DEC = { time: "2026-12-05T10:00:00+03:00", fixed: true };
const NAME = "Haziran Öğrencisi";
const roots = [];
const sides = [];
const TL = n => `${n},00 TL`;

/** Dosyayı açar ve açılışın bekleyen 2.4.9 dondurmasının BİTMESİNİ bekler (BM-CI1161-1: Kural Değişikliği Farkı ancak dondurma bitince görünür). */
async function open(rel, now) {
  const root = mkdtempSync(path.join(tmpdir(), "kta2-g1-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(HERE, "fixtures", rel))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now, env: ENV });
  sides.push(side);
  await side.app.context.ledger.snapshots.runPending();
  return side;
}

/** Cari tarafı okuyucuları (Cari Mizanı, Cari Ekstre, cari kartı, plan kartı, Cari Listesi, Alacak Yaşlandırma) + Hesap 120 + Mutabakat. */
async function read(api) {
  const out = {};
  for (const to of ["2026-06-30", "2026-11-30", "2026-12-31"]) {
    const q = `from=2026-01-01&to=${to}`;
    const cari = (await must("Cari Mizanı", api.get(`/api/workspace/report-center/mizan?${q}`))).rows.find(row => row[1] === NAME);
    const hesap = (await must("Hesap Planı Mizanı", api.get(`/api/workspace/report-center/hesap-mizani?${q}`))).rows.find(row => row[0] === "120");
    out[to] = { cari: [cari[4], cari[5], cari[6]], hesap120: [hesap[3], hesap[4], hesap[5]] };
  }
  const account = (await must("cariler", api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === NAME);
  const ekstre = await must("Cari Ekstre", api.get(`/api/workspace/report-center/cari-ekstre?from=2026-01-01&to=2026-11-30&account=${account.id}`));
  out.ekstreAcilis = ekstre.rows.filter(row => /Açılış/.test(String(row[1]))).map(row => [row[0], row[1], row[4]]);
  const card = await must("cari kartı", api.get(`/api/workspace/accounts/${account.id}`));
  out.acilisGunu = (card.ledger || []).filter(line => line.kind === "plan-in").map(line => line.date);
  out.kartBakiye = card.totals?.balance;
  out.bakiye = account.balance;
  const plan = await must("plan kartı", api.get(`/api/workspace/plans/${card.plans[0].id}`));
  out.planKarti = plan.entries.map(entry => [entry.date, entry.kind, entry.amount]);
  out.cariListesi = (await must("Cari Listesi", api.get("/api/workspace/report-center/cari-listesi"))).rows.filter(row => row.includes(NAME)).map(row => row.slice(5, 8));
  out.yaslandirma = (await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"))).rows.filter(row => row.includes(NAME)).map(row => row.slice(2));
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  out.mutabakat = (integ.failures || []).map(item => [item.code, item.difference ?? null]);
  return out;
}

/** İki cari kart haritasının (bütün cariler / verilen cari) aynı kart için aynı nesneyi, aynı eski kural işaretiyle verdiği. Dönüş: kartın pinnedOld'u. */
function maps(side) {
  const store = side.app.store;
  const accountId = store.get("SELECT id FROM accounts WHERE name = ?", NAME).id;
  const lines = createAccountLines({ store });
  const all = lines.ledgerPlansByAccount().get(accountId);
  const one = lines.ledgerPlansOf([accountId]).get(accountId);
  assert.deepEqual(one, all, "ledgerPlansOf([cari]) = ledgerPlansByAccount'un o carisi (eski kural işareti dahil)");
  return all.map(plan => plan.pinnedOld ?? 0);
}

const ESKI_YER = { cari: [TL("2.400"), TL(0), TL("2.400")], hesap120: [TL("2.400"), TL(0), TL("2.400")] };
const ODENMIS = { cari: [TL("2.400"), TL(600), TL("1.800")], hesap120: [TL("2.400"), TL(600), TL("1.800")] };
const YENI_KURAL = { cari: [TL("2.400"), TL(600), TL("1.800")], hesap120: [TL("1.800"), TL(0), TL("1.800")] };
const ORTAK = { kartBakiye: 1800, bakiye: 1800, cariListesi: [[TL("2.400"), TL(600), TL("1.800")]], yaslandirma: [[TL(0), TL(0), TL(600), TL(600), TL(600), "", "", TL("1.800"), TL("1.800")]] };
const SATIR = gun => [[gun, "Açılış (devir) · 1. taksit", TL(600)]];
const SINIFLAR = [
  {
    ad: "'ikisi de içeride' (G1) — Kayıt Tarihi 15.06 VE yükleme 20.11 2.4.9 kilidinin (30.11) içinde: kilitli dönemde Cari Mizanı = Hesap 120, satır 20.11'de (2.5.1'deki gibi)",
    dosya: "kta2-g1/v249-g1-251.sqlite.gz",
    pinned: [1],
    beklenen: { "2026-06-30": ESKI_YER, "2026-11-30": ODENMIS, "2026-12-31": ODENMIS, ekstreAcilis: SATIR("20.11.2026"), acilisGunu: ["2026-11-20"], planKarti: [["2026-11-20", "in", 600]], ...ORTAK, mutabakat: [["ledger:rule-diff", 2400]] },
  },
  {
    ad: "sınıf (a) — Kayıt Tarihi kilidin içinde, yükleme (03.12) dışında: TUR 13 O1 AYNEN",
    dosya: "d4a13-dka611/v249-251.sqlite.gz",
    pinned: [1],
    beklenen: { "2026-06-30": ESKI_YER, "2026-11-30": ESKI_YER, "2026-12-31": ODENMIS, ekstreAcilis: [], acilisGunu: ["2026-12-03"], planKarti: [["2026-12-03", "in", 600]], ...ORTAK, mutabakat: [["ledger:rule-diff", 2400]] },
  },
  {
    ad: "sınıf (b) — 2.5.1'de kilitlenmiş: S-SUR7-2 = A AYNEN (açılış Kayıt Tarihi'nde)",
    dosya: "d4a13-dka611/v251.sqlite.gz",
    pinned: [0],
    beklenen: { "2026-06-30": YENI_KURAL, "2026-11-30": YENI_KURAL, "2026-12-31": YENI_KURAL, ekstreAcilis: SATIR("15.06.2026"), acilisGunu: ["2026-06-15"], planKarti: [["2026-12-03", "in", 600]], ...ORTAK, mutabakat: [] },
  },
  {
    ad: "kilitsiz dosya (v2.4.9'da aynı gün yüklenmiş, kilit yok): S-SUR7-2 = A AYNEN",
    dosya: "kta2-g1/v249-kilitsiz-251.sqlite.gz",
    pinned: [0],
    beklenen: { "2026-06-30": YENI_KURAL, "2026-11-30": YENI_KURAL, "2026-12-31": YENI_KURAL, ekstreAcilis: SATIR("15.06.2026"), acilisGunu: ["2026-06-15"], planKarti: [["2026-11-20", "in", 600]], ...ORTAK, mutabakat: [] },
  },
];

// G1 dosyasının Ana Defter'i (taban okuması — bu turun değişikliği Ana Defter'e DOKUNMAZ): Hesap Planı Mizanı'nın bütün satırları ve yevmiye.
const H120 = (a, b) => ["120", "Alıcılar (Müşteri Carileri)", TL(0), TL("2.400"), TL(a), TL(b), "Borç"];
const H602 = ["602", "Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları)", TL(0), TL(0), TL("2.400"), TL("2.400"), "Alacak"];
const H500 = ["500", "Sermaye", TL(0), TL(600), TL(0), TL(600), "Borç"];
const ANA_DEFTER = {
  "2026-06-30": [H120(0, "2.400"), H602],
  "2026-11-30": [H120(600, "1.800"), H500, H602],
  "2026-12-31": [H120(600, "1.800"), H500, H602],
  yevmiye: [
    ["15.06.2026", "Taksit kartı", "Taksitli satış / hizmet", "120", TL("2.400"), ""],
    ["15.06.2026", "Taksit kartı", "Taksitli satış / hizmet", "602", "", TL("2.400")],
    ["20.11.2026", "Taksit açılışı (devir)", "Excel'de ödenmiş (açılış)", "500", TL(600), ""],
    ["20.11.2026", "Taksit açılışı (devir)", "Excel'de ödenmiş (açılış)", "120", "", TL(600)],
  ],
};

after(async () => {
  for (const side of sides) await side?.server?.app?.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

describe("G1 — 2.4.9 kilidinin içindeki Excel kartı cari tarafta eski yerinde (S-DKA611-1 = A; dört sınıf birlikte — ders 59)", () => {
  for (const sinif of SINIFLAR) {
    it(sinif.ad, async () => {
      const side = await open(sinif.dosya, DEC);
      const got = await read(side.api);
      assert.deepEqual(got, sinif.beklenen, JSON.stringify(got));
      assert.deepEqual(maps(side), sinif.pinned);
    });
  }
  it("'ikisi de içeride' — Ana Defter (Hesap Planı Mizanı, yevmiye) tabanla AYNI: cari tarafı seçeneği Ana Defter'e girmez", async () => {
    const side = await open("kta2-g1/v249-g1-251.sqlite.gz", DEC);
    for (const to of ["2026-06-30", "2026-11-30", "2026-12-31"]) {
      const rows = (await must("Hesap Planı Mizanı", side.api.get(`/api/workspace/report-center/hesap-mizani?from=2026-01-01&to=${to}`))).rows;
      assert.deepEqual(rows, ANA_DEFTER[to], `${to} ${JSON.stringify(rows)}`);
    }
    const yevmiye = (await must("Yevmiye", side.api.get("/api/workspace/report-center/yevmiye?from=2026-01-01&to=2026-12-31"))).rows;
    assert.deepEqual(yevmiye, ANA_DEFTER.yevmiye, JSON.stringify(yevmiye));
    // Kural Farkı Düzeltme ön izlemesi (güncel türetme ↔ donmuş defter): fişin satırları VE 'hangi kayıttan' listesi. Mutabakat'ın toplamı (2.400) ve fişin hesap / yıl toplamları
    // Ana Defter çağrısına seçenek verilmesini YAKALAMAZ (aynı kalır) — güncel türetmenin kart yapısı yalnız kayıt başına dağılımda görünür (mutasyon M1: kart maddesi 120 −600 yerine
    // 519 −2.400, açılış satırı güncel türetmede de var). Beklenen: taban okuması (docs/kanit/2026-12-10/g1/m1-sonda-*.txt).
    const fark = await must("Kural Farkı Düzeltme", side.api.get("/api/admin/ledger/rule-diff-correction"));
    assert.deepEqual([fark.date, (fark.lines || []).map(line => [line.account, line.sub, line.debit, line.credit])], ["2026-12-01", [["500", "", 0, 60000], ["519", "", 0, 180000], ["602", "", 240000, 0]]]);
    assert.deepEqual(
      (fark.sources || []).map(row => [row.date, row.inFrozen, row.inLive, row.deltas.map(delta => [delta.account, delta.minor])]),
      [["2026-06-15", true, true, [["120", -60000], ["602", 240000], ["519", -180000]]], ["2026-11-20", true, false, [["500", -60000], ["120", 60000]]]],
    );
  });
  it("'ikisi de içeride' — kilit kaldırılıp 2.5.x kuralıyla yeniden konunca eski kurallı bölge kalmaz: kart yeni kuralla (S-SUR7-2 = A — sınıf (b) ile aynı)", async () => {
    const side = await open("kta2-g1/v249-g1-251.sqlite.gz", DEC);
    assert.equal((await side.api.put("/api/admin/period-lock", { lockedUntil: "" })).status, 200);
    assert.equal((await side.api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30" })).status, 200);
    await side.app.context.ledger.snapshots.runPending();
    const got = await read(side.api);
    assert.deepEqual(got, { ...SINIFLAR[2].beklenen, planKarti: [["2026-11-20", "in", 600]] }, JSON.stringify(got));
    assert.deepEqual(maps(side), [0]);
  });
  // Devirli hâl ((4)): 'ikisi de içeride' dosyasının devri Kural Değişikliği Farkı ile durur (sınıf (a) ile aynı; 2.5.1'de de Mutabakat'ta aynı uyarı — BM-CI1161-1) — ileti DEVİR NEDEN DURDU'nun
  // dört alanıyla; Kural Farkı Düzeltme Fişi yazılınca devir açılır ve cari tarafı devirli = devirsiz (programın KENDİ devri). (b) ve kilitsizde devir doğrudan.
  const view = async api => {
    const account = (await must("cariler", api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === NAME);
    const card = await must("cari kartı", api.get(`/api/workspace/accounts/${account.id}`));
    const mizan = (await must("Cari Mizanı", api.get("/api/workspace/report-center/mizan?from=2027-01-01&to=2027-01-31"))).rows.find(row => row[1] === NAME);
    const ekstre = await must("Cari Ekstre", api.get(`/api/workspace/report-center/cari-ekstre?from=2027-01-01&to=2027-01-31&account=${account.id}`));
    const yas = (await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"))).rows.find(row => row.includes(NAME));
    const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
    return { bakiye: account.balance, kart: card.totals?.balance, mizanBakiye: mizan?.[6], ekstreSonBakiye: ekstre.rows.at(-1)?.at(-1), yaslandirma: yas?.slice(2), mutabakat: integ.ok };
  };
  const fis = async api => {
    const preview = await must("Kural Farkı Düzeltme", api.get("/api/admin/ledger/rule-diff-correction"));
    assert.equal(preview.disabled, false, preview.reason);
    await must("Kural Farkı Düzeltme Fişi", api.post("/api/admin/ledger/rule-diff-correction", { confirm: true, digest: preview.digest, requestId: randomUUID() }));
  };
  for (const [dosya, ad] of [["kta2-g1/v249-g1-251.sqlite.gz", "'ikisi de içeride'"], ["d4a13-dka611/v251.sqlite.gz", "(b)"], ["kta2-g1/v249-kilitsiz-251.sqlite.gz", "kilitsiz"]]) {
    it(`devirli dosya — ${ad}: cari tarafı devirli = devirsiz`, async () => {
      const kaynak = await open(dosya, NOW);
      const devirsiz = await open(dosya, NOW);
      if (ad === "'ikisi de içeride'") {
        const preview = await previewOf(kaynak.api);
        assert.equal(preview.state, "done", JSON.stringify(preview.error || {}).slice(0, 400));
        const started = await startApply(kaynak.api, { previewId: preview.id });
        assert.equal(started.status, 409, "Kural Değişikliği Farkı düzeltilmeden devir durur");
        const neden = (started.data.ileti?.nedenler || []).map(item => item.kod);
        assert.deepEqual(neden, ["kural-farki"], JSON.stringify(started.data).slice(0, 600));
        const ileti = started.data.ileti.nedenler[0];
        assert.match(ileti.neOldu, /Kural Değişikliği Farkı var; Kural Farkı Düzeltme Fişi'nin yazacağı tutar 2\.400,00 TL/);
        assert.ok(ileti.neden && ileti.neYapmali.length && ileti.nereye?.ekran, "dört alan: ne oldu / neden / ne yapmalı / nereye");
        await fis(kaynak.api);
        await fis(devirsiz.api);
      }
      const dry = await applyDry(kaynak.api, { option: "borc-alacak" });
      assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 900));
      const done = await takas(kaynak.api);
      assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 900));
      const devirli = await restart(kaynak);
      sides.push(devirli);
      await devirli.app.context.ledger.snapshots.runPending();
      const a = await view(devirsiz.api);
      const b = await view(devirli.api);
      assert.deepEqual(b, a, `devirli ${JSON.stringify(b)} ↔ devirsiz ${JSON.stringify(a)}`);
      assert.equal(a.bakiye, 1800);
      assert.equal(a.mutabakat, true);
    });
  }
});
