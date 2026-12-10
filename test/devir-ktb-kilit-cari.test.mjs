// 2.5.2 DEVİR KOD TURU B — (b) Mutabakat 'party:accounts-at-lock' (D4a TUR 14 İş 7; BM-D4A13-1 (4); TUR 13 O1 değerlendirmesi): kilit varken her carinin KİLİT GÜNÜNDEKİ cari
// defteri bakiyesi (Cari Mizanı / Cari Ekstresi'nin okuduğu satırlar, gün ≤ kilit) = Ana Defter'in kilit günündeki bakiyesi (karma yevmiye — kilitli dönem donmuş defterden). Var olan
// 'party:accounts' TARİHSİZ toplamı karşılaştırır; O1'in farkı TUTAR değil YER olduğu için onu kaçırır. Yeni satır YALNIZ tam taramada ve YALNIZ ayrışınca görünür (sağlıklı kilitli
// şirketin denetim listesi değişmez). Veri programın GERÇEK eski koduyla üretildi (test/fixtures/d4a13-dka611 — sınıf (a): v2.4.9'da yüklenip kilitlenmiş, v2.5.1'den geçmiş dosya).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//  - Denetimi hiç olmayan kod (taban): 2. test kırmızı (satır yok).
//  - Kilit günü yerine BUGÜNÜ alan denetim: 2. testte bugün iki taraf da 600'ü içerir (cari 15.06, defter 03.12) → fark yok → kırmızı.
//  - Yalnız toplamı karşılaştıran denetim (yeri kaçıran — 'party:accounts' gibi): 2. testte toplamlar eşit → kırmızı.
//  - Sağlıklı dosyada da kırmızı veren (yanlış alarm) denetim: 1. test kırmızı (sınıf (a)'da Kural Değişikliği Farkı dışında, sınıf (b)'de hiç başarısız denetim beklenmez).
// 2. testin gerilemesi süreç içinde yapay olarak kurulur: carinin satır okuyucusu (accounts.allLedgers) O1'in sınıf (a) hatasını (TUR 13 öncesi kod: 'Excel'de ödenmiş' 600 cari tarafta
// Kayıt Tarihi'nde, 15.06) taklit edecek biçimde sarılır — Ana Defter'e dokunulmaz; veri tabanına yazılmaz.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { partyBalances } from "../server/lib/general-ledger.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "d4a13-dka611");
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const DEC = { time: "2026-12-05T10:00:00+03:00", fixed: true };
const NAME = "Haziran Öğrencisi";
const CODE = "party:accounts-at-lock";
const HINT = "Kilitli dönemde carinin defteri ile cari ekstresi ayrıştı";
const roots = [];
const sides = [];

async function open(file) {
  const root = mkdtempSync(path.join(tmpdir(), "ktb-kilit-cari-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, file))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: DEC, env: ENV });
  sides.push(side);
  // Açılışın bekleyen dondurması bitsin (test/devir-d4a13-o1.test.mjs settle — BM-CI1161-1).
  await side.app.context.ledger.snapshots.runPending();
  return side;
}

after(async () => {
  for (const side of sides) await side?.server?.app?.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

describe("KTB (b) — Mutabakat: kilit günündeki cari bakiyeleri (Ana Defter = Cari Ekstresi)", () => {
  for (const [file, label, expected] of [["v249-251.sqlite.gz", "(a)", [["ledger:rule-diff", 2400]]], ["v251.sqlite.gz", "(b)", []]]) {
    it(`sağlıklı kilitli dosya — sınıf ${label}: yeni satır görünmez, başarısız denetimler aynı (yanlış alarm yok)`, async () => {
      const side = await open(file);
      assert.equal(side.app.context.period.lockedUntil(), "2026-11-30", "ön koşul: dosya 30.11.2026'ya kilitli");
      const integ = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
      assert.deepEqual((integ.failures || []).map(item => [item.code, item.difference ?? null]), expected);
      assert.equal((integ.checks || []).some(item => item.code === CODE), false, "sağlıklıyken satır listede yok");
      // Eşdeğerlik (ders 47): denetimin donmuş toplu SQL toplamı = karma yevmiyenin (book) kilit günündeki cari bakiyeleri.
      const context = side.app.context;
      const lock = context.period.lockedUntil();
      assert.ok(context.ledger.snapshots.coverage() >= lock, "ön koşul: kilit günü donmuş kapsamda");
      const viaBook = new Map([...partyBalances(context.ledger.book({ to: lock, live: context.ledger.build() }).filter(entry => entry.date <= lock))].filter(([, value]) => value));
      const viaSql = new Map(side.store.all("SELECT party, SUM(debit_minor - credit_minor) AS net FROM ledger_snapshots WHERE date <= ? AND party <> '' GROUP BY party", lock).map(row => [row.party, Number(row.net)]).filter(([, value]) => value));
      assert.ok(viaBook.size > 0);
      assert.deepEqual(viaSql, viaBook);
    });
  }
  it("O1 sınıf (a)'nın gerilemesi (cari tarafı 600'ü Kayıt Tarihi'ne taşır): yeni satır KIRMIZI, eski 'party:accounts' yeşil kalır", async () => {
    const side = await open("v249-251.sqlite.gz");
    const context = side.app.context;
    const account = (await must("cariler", side.api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === NAME);
    assert.ok(account, "ön koşul: cari var");
    const original = context.accounts.allLedgers;
    let moved = 0;
    context.accounts.allLedgers = (...args) => {
      const out = original(...args);
      const lines = new Map(out.lines);
      const own = lines.get(account.id);
      if (own) {
        lines.set(account.id, own.map(line => {
          if (line.kind !== "plan-in" || line.date !== "2026-12-03") return line;
          moved += 1;
          return { ...line, date: "2026-06-15" };
        }));
      }
      return { ...out, lines };
    };
    try {
      context.accounts.allLedgers();
      assert.equal(moved, 1, "ön koşul: sarıcı Excel açılışının 03.12 satırını taşıyor");
      const result = context.integrity.run();
      const at = result.checks.find(item => item.code === CODE);
      assert.ok(at, `satır yok: ${JSON.stringify(result.failures.map(item => item.code))}`);
      assert.equal(at.ok, false);
      assert.equal(at.count, 1);
      assert.equal(at.difference, 600, "defter (2.400) − cari ekstresi (1.800), kilit günü 30.11.2026");
      assert.match(at.sample.join(" "), new RegExp(NAME));
      assert.match(at.hint, new RegExp(HINT));
      assert.match(at.hint, /30\.11\.2026/);
      assert.equal(at.name, "Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi)");
      const party = result.checks.find(item => item.code === "party:accounts");
      assert.equal(party?.ok, true, "tarihsiz toplam eşit — eski denetim yeri kaçırır");
    } finally {
      context.accounts.allLedgers = original;
    }
    // Sarıcı kalkınca satır yine görünmez (denetim veriye yazmaz).
    const clean = context.integrity.run();
    assert.equal(clean.checks.some(item => item.code === CODE), false);
  });
});
