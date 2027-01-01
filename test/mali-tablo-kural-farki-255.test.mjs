// 2.5.5 tablo-m 3.6/6–7 (M21 ve alt defter): Kural Değişikliği Farkı nedeninin iki eksiği. BEKLENENLER ELLE / karar metninden (S-C6ON-1 = A, BM-C6ON-1 (2)).
//   (a) KİLİTSİZ dosyada etkin Kural Farkı Düzeltme Fişi: düzeltecek fark yoktur, fişin tutarı tabloda fazladandır → iki tabloda neden, ayrıntı = fişin TERSİ, "Ters Kaydedin" cümlesi; tutar
//       değişmez. Durum eski sürüm verisinde olabilir (fiş yazılmış, sonra kilit kaldırılmış): v2.4.9'un GERÇEK koduyla üretilmiş fikstür (fixtures/c6h-v249) + fiş programın kendi ucuyla +
//       kilit eski sürümün yoluyla kalkar (fixtures/eski-kilit-yolu.mjs). Elle (kasa): 2025'in 1.000'lik 649 → 649.90 geçişi 681 B / 671 A çiftiyle, 5.000'lik açılış 500 → 519,
//       2026'nın 300'lük gideri 770 → 770.90; tersi aşağıda.
//   (b) ALT DEFTER: kalan fark alt defter (120) yüzünden kesin hesaplanamıyor ve dönemin kendi ham satırı yok → Gelir Tablosu nedeni kapsamın tamamının 6 / 7 satırlarıyla.
// DERS 59: eşleme yılı 0 kalırsa ayrıntı "Fazla Düzeltme" olur · fişin kendisi (tersi değil) yazılırsa işaretler döner · 6 / 7 süzgeci unutulursa ayrıntıya 120 girer.
// Eski kodda (t255-taban) kırmızı: iki durumda da neden yok.
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { apiOf, boot, must } from "./banka-210-ortak.mjs";
import { lockAndWait, waitForFreeze } from "./fixtures/donma-bekle.mjs";
import { eskiSurumKilidi } from "./fixtures/eski-kilit-yolu.mjs";
import { loginAdmin, removeTestDir, startTestServer } from "./helpers.mjs";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "c6h-v249");
const FS = "/api/workspace/financial-statements";
const CORRECTION = "/api/admin/ledger/rule-diff-correction";
const reasonOf = out => out.kesinDegil.find(row => row.kod === "kural-farki") || null;
const tl = minor => `${minor < 0 ? "−" : ""}${String(Math.floor(Math.abs(minor) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(Math.abs(minor) % 100).padStart(2, "0")} TL`;
const reversed = "Dönem Kilidi yokken Kural Farkı Düzeltme Fişi (Fiş 2026-000001) bu tarihte duruyordu; tutarı tabloda fazladan sayılıyor. Fiş 10.01.2027 tarihinde ters kaydedildi; o günden sonraki tablolarda yoktur.";
const sentence = "Dönem Kilidi yokken Kural Farkı Düzeltme Fişi (Fiş 2026-000001) duruyor; tutarı tabloda fazladan sayılıyor. Fişi Yönetim › Sistem › Kural Farkı Düzeltme'den Ters Kaydedin.";

async function correct(api) {
  const view = await must("fiş ön izlemesi", api.get(CORRECTION));
  assert.equal(view.disabled, false, `fiş yazılabilir (${view.code})`);
  const res = await must("fiş", api.post(CORRECTION, { requestId: "m255-istek-0000000000001", digest: view.digest, confirm: true }));
  return { view, voucher: res.voucher };
}

describe("2.5.5 3.6/6 — kilitsiz dosyada etkin Kural Farkı Düzeltme Fişi (v2.4.9'un gerçek verisi)", () => {
  for (const [sinif, literal] of [["kasa", ["500: −5.000,00 TL", "519: 5.000,00 TL", "671: 1.000,00 TL", "681: −1.000,00 TL", "770: 300,00 TL", "770 (770.90): −300,00 TL"]], ["satis-fatura", null], ["banka", null]]) {
    it(`${sinif}: Bilanço'da fişin tersi, Gelir Tablosu'nda onun 6 / 7 ve 153 kısmı; tutar ve fişten önceki gün aynı`, { timeout: 300_000 }, async () => {
      const root = mkdtempSync(path.join(tmpdir(), `m255-${sinif}-`));
      const dataDir = path.join(root, "data");
      mkdirSync(dataDir, { recursive: true });
      writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, `${sinif}-kilitli.sqlite.gz`))));
      copyFileSync(path.join(DIR, `${sinif}-kilitli.sirketler.json`), path.join(dataDir, "sirketler.json"));
      const now = JSON.parse(readFileSync(path.join(DIR, "v249.json"), "utf8")).now;
      const server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: { time: now, fixed: true } });
      try {
        await server.app.ledger.snapshots.runPending();
        const api = apiOf(await loginAdmin(server));
        const { voucher } = await correct(api);
        await eskiSurumKilidi(server.app, "");
        await waitForFreeze(api.client);
        assert.equal(server.app.ledger.snapshots.state().coverage, "", "ön koşul: kapsam yok");
        // Beklenen: fişin veri tabanındaki satırlarının tersi (hesap × alt hesap).
        const sums = new Map();
        for (const line of server.app.db.prepare("SELECT account, sub, debit_minor AS debit, credit_minor AS credit FROM ledger_voucher_lines WHERE voucher_id = ? ORDER BY seq").all(voucher.id)) {
          const key = `${line.account}${line.sub ? ` (${line.sub})` : ""}`;
          sums.set(key, (sums.get(key) || 0) + Number(line.credit) - Number(line.debit));
        }
        const expected = [...sums].filter(([, minor]) => minor).map(([key, minor]) => `${key}: ${tl(minor)}`).sort();
        assert.ok(expected.length, "ön koşul: fişin satırı var");
        if (literal) assert.deepEqual(expected, [...literal].sort(), "elle");
        const sheet = await must("bilanço", api.get(`${FS}/balance-sheet?date=2026-10-20`));
        assert.deepEqual([...(reasonOf(sheet)?.ayrinti || [])].sort(), expected);
        assert.equal(reasonOf(sheet).aciklama, sentence);
        assert.equal(sheet.toplamlar.farkMinor, 0, "Aktif = Pasif");
        const profit = await must("gelir tablosu", api.get(`${FS}/income-statement?from=2026-01-01&to=2026-10-20`));
        const own = expected.filter(text => /^([67]|153)/.test(text));
        if (own.length) assert.deepEqual([[...reasonOf(profit).ayrinti].sort(), reasonOf(profit).aciklama], [own, sentence]);
        else assert.equal(reasonOf(profit), null, "fişin bu tabloya düşen satırı yok");
        // Fişten önceki gün ve fişi içermeyen dönem: neden yok.
        const before = await must("fişten önce", api.get(`${FS}/balance-sheet?date=2026-06-30`));
        const first = await must("ilk yarı", api.get(`${FS}/income-statement?from=2026-01-01&to=2026-06-30`));
        assert.deepEqual([reasonOf(before), reasonOf(first)], [null, null]);
      } finally {
        await server.close();
        removeTestDir(root);
      }
    });
  }
});

// 2.5.5 tablo-2 H2: kilitsiz dosyada ayrıntı fişin KENDİ satırlarının tersidir; tablonun yılına göre yeniden eşlenmez. BEKLENENLER ELLE: stok sınıfında fiş 600 −400 / 600.90 +400 /
// 610 +100 / 610.90 −100 ALACAK-BORÇ yönüyle yazılmıştır (test/c6on-bulgu1 KAHIN); kasa sınıfı yukarıdaki listede. DERS 59: yıla göre eşleyen kod ertesi yılın Bilanço'sunda 671 −500 / 681 +500
// (kasada 770 satırları düşer) · dönem dışındaki fişi de listeleyen kod Ocak Gelir Tablosu'nda iki fiş adı yazar. Eski kodda (1a52d95f9) kırmızı: 15.01.2027 satırları ve Ocak'ın fiş listesi.
describe("2.5.5 tablo-2 H2 — kilitsiz dosyada düzeltme fişinin ayrıntısı ertesi yılın tablosunda da fişin kendi satırları", () => {
  const LINES = {
    stok: ["600: −400,00 TL", "600 (600.90): 400,00 TL", "610: 100,00 TL", "610 (610.90): −100,00 TL"],
    kasa: ["500: −5.000,00 TL", "519: 5.000,00 TL", "671: 1.000,00 TL", "681: −1.000,00 TL", "770: 300,00 TL", "770 (770.90): −300,00 TL"],
  };
  const sheetReason = async (api, day) => reasonOf(await must(`bilanço ${day}`, api.get(`${FS}/balance-sheet?date=${day}`)));
  const profitReason = async (api, from, to) => reasonOf(await must(`gelir tablosu ${from}`, api.get(`${FS}/income-statement?from=${from}&to=${to}`)));
  for (const sinif of Object.keys(LINES)) {
    it(`${sinif}: 31.12.2026 ve 15.01.2027 aynı satırlar; Ocak'ta neden yok; 2027'nin ikinci fişi yalnız kendi dönemine girer; ters kaydedilince neden kalkar`, { timeout: 300_000 }, async () => {
      const root = mkdtempSync(path.join(tmpdir(), `t2-h2-${sinif}-`));
      const dataDir = path.join(root, "data");
      mkdirSync(dataDir, { recursive: true });
      writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, `${sinif}-kilitli.sqlite.gz`))));
      copyFileSync(path.join(DIR, `${sinif}-kilitli.sirketler.json`), path.join(dataDir, "sirketler.json"));
      const now = JSON.parse(readFileSync(path.join(DIR, "v249.json"), "utf8")).now;
      const server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: { time: now, fixed: true } });
      try {
        await server.app.ledger.snapshots.runPending();
        const api = apiOf(await loginAdmin(server));
        const { voucher } = await correct(api);
        await eskiSurumKilidi(server.app, "");
        await waitForFreeze(api.client);
        assert.equal(server.app.ledger.snapshots.state().coverage, "", "ön koşul: kapsam yok");
        server.clock.set("2027-01-20T10:00:00+03:00");
        for (const day of ["2026-12-31", "2027-01-15"]) {
          const reason = await sheetReason(api, day);
          assert.deepEqual([reason?.ayrinti, reason?.aciklama], [LINES[sinif], sentence], day);
        }
        const own = LINES[sinif].filter(text => /^[67]/.test(text));
        assert.deepEqual((await profitReason(api, "2026-01-01", "2026-12-31"))?.ayrinti, own);
        assert.equal(await profitReason(api, "2027-01-01", "2027-01-15"), null, "fiş Ocak döneminin dışında");
        // İkinci etkin fiş 2027'de (programın fiş servisiyle): 31.12.2026 yalnız ilkini, Ocak yalnız ikincisini, 15.01.2027 Bilanço'su ikisini de yazar.
        const user = server.app.store.get("SELECT id, username, display_name, role FROM users LIMIT 1");
        const second = server.app.ledger.vouchers.post(user, { type: "rule-diff-correction", date: "2027-01-05", description: "İkinci düzeltme", source: "Kural Farkı Düzeltme", requestKey: "t2-h2-ikinci-00000001", lines: [{ account: "602", debit: 5000 }, { account: "602", sub: "602.90", credit: 5000 }] });
        const extra = ["602: −50,00 TL", "602 (602.90): 50,00 TL"];
        const both = sentence.replace("Fiş 2026-000001", "Fiş 2026-000001, Fiş 2027-000001");
        const at = async day => {
          const reason = await sheetReason(api, day);
          return [[...(reason?.ayrinti || [])].sort(), reason?.aciklama];
        };
        assert.deepEqual(await at("2026-12-31"), [[...LINES[sinif]].sort(), sentence], "yalnız 2026'nın fişi");
        assert.deepEqual(await at("2027-01-15"), [[...LINES[sinif], ...extra].sort(), both]);
        const january = await profitReason(api, "2027-01-01", "2027-01-15");
        assert.deepEqual([january?.ayrinti, january?.aciklama], [extra, sentence.replace("2026-000001", "2027-000001")], "Ocak: yalnız kendi fişi");
        const ters = (index, id) => must("ters kayıt", api.post(`/api/admin/ledger/vouchers/${id}/reverse`, { requestId: `t2-h2-ters-0000000${index}`, date: "2027-01-10" }));
        await ters(0, voucher.id);
        assert.deepEqual(await at("2027-01-07"), [[...LINES[sinif], ...extra].sort(), both], "iki fişten yalnız biri ters kaydedildi: öbürü için iş sürer");
        await ters(1, second.id);
        assert.deepEqual([(await profitReason(api, "2026-01-01", "2026-12-31"))?.ayrinti, (await profitReason(api, "2026-01-01", "2026-12-31"))?.aciklama], [own, reversed], "Gelir Tablosu da günü yazar");
        assert.deepEqual([await sheetReason(api, "2027-01-15"), await profitReason(api, "2027-01-01", "2027-01-15")], [null, null], "ters kaydedilmiş: neden yok");
        assert.deepEqual(await at("2026-12-31"), [[...LINES[sinif]].sort(), reversed], "ters kayıttan önceki günün tablosu fişi hâlâ taşır; yapılacak iş yok, günü yazılır (S-258-38 = A)");
      } finally {
        await server.close();
        removeTestDir(root);
      }
    });
  }
});

describe("2.5.5 3.6/7 — alt defter farkı yüzünden kesin hesaplanamayan kalan", () => {
  it("dönemin kendi ham satırı yok → neden kapsamın 6 / 7 satırlarıyla (120 yazılmaz); fiş ve alt defter farkı yokken eskisi gibi", async () => {
    const rule = { step: 0 };
    const swap = (entry, account, change) => ({ ...entry, lines: entry.lines.map(line => (line.account === account ? change(line) : line)) });
    rule.fn = entries => entries.map(entry => {
      if (entry.date !== "2025-05-01" && entry.date !== "2025-06-01") return entry;
      // 1. kural değişikliği: Kasa girişinin 649.90'ı 649'a; 2.: Borç Yaz'ın 120 ve 602.90'ı 100 TL artar (alt defter hesabı).
      if (rule.step >= 1 && entry.date === "2025-05-01") return swap(entry, "649", line => ({ ...line, sub: "" }));
      if (rule.step >= 2 && entry.date === "2025-06-01") return swap(swap(entry, "120", line => ({ ...line, debit: line.debit + 10000 })), "602", line => ({ ...line, credit: line.credit + 10000 }));
      return entry;
    });
    const ctx = await boot({ now: { time: "2026-10-08T12:00:00+03:00", fixed: true }, __testLedgerRule: rule });
    try {
      const { api } = ctx;
      const id = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Deniz Yapı", type: "customer", registeredOn: "2025-05-01" }))).id;
      await must("kasa", api.post("/api/workspace/cash", { kind: "in", amount: "1000", method: "cash", date: "2025-05-01", description: "Danışmanlık" }));
      await must("borç", api.post(`/api/workspace/accounts/${id}/entries`, { kind: "debt", amount: "500", date: "2025-06-01", note: "Hizmet" }));
      await lockAndWait(api.client, "2026-06-30");
      rule.step = 1;
      await correct(api);
      const read = () => ctx.app.context.financialStatements.inline({ kind: "income", from: "2026-01-01", to: "2026-10-08" });
      assert.equal(reasonOf(read()), null, "yalnız düzeltilmiş fark: neden yok");
      rule.step = 2;
      const out = reasonOf(read());
      assert.deepEqual(out?.ayrinti, ["2025 · 602 (602.90): −100,00 TL", "2025 · 649: −1.000,00 TL", "2025 · 649 (649.90): 1.000,00 TL"]);
      assert.equal(out.aciklama, "Kilitli dönemin defteri güncel kuraldan farklı ve düzeltme fişi bu dönemin içinde; kalan fark alt defter hesapları yüzünden kesin hesaplanamıyor. Aşağıda farkın bu tablonun hesaplarına düşen kısmı var.");
    } finally {
      await ctx.server.close();
    }
  });
});
