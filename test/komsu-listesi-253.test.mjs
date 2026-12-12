// 2.5.3 P00 B 218: komşu listesi üreticisi YALNIZ var olan test/**/*.test.mjs alır.
//
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//  - 10.12 süzgeci `^test/.*\.mjs$`: test/helpers.mjs, test/guvenilirlik/uretici.mjs, test/mutabakat/motor.mjs listeye girer →
//    "beklenen liste" karşılaştırması 2 yerine 5+ yol görür, düşer.
//  - Yalnız `.test.mjs` SONEKİNE bakan (dizine bakmayan) süzgeç: docs/x.test.mjs ve tools/y.test.mjs girer → düşer.
//  - Var olmayan dosyayı tutan süzgeç: test/silinmis.test.mjs girer → düşer (ve elenen nedeni "dosya yok" beklenir).
//  - `.test.mjs.bak`, `test.mjs` (noktasız), node_modules içi, CRLF'li satır, ters bölülü Windows yolu ayrı ayrı denenir.
//  - Boş liste "komşu yok" sayan araç: aday yoksa çıkış 2 beklenir.
import { strict as assert } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARAC = path.join(ROOT, "tools", "komsu-listesi.mjs");
const { komsuSuz, adaySatirlari, NEDEN } = await import(pathToFileURL(ARAC).href);

// Testin kendi git'i: dışarıdan gelen GIT_* yer değişkenleri geçici depoyu ana depoya bağlamasın (ders 54).
const ownEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
const HUKUK = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };

const VAR = new Set(["test/a.test.mjs", "test/alt/b.test.mjs", "test/helpers.mjs", "test/guvenilirlik/uretici.mjs", "test/mutabakat/motor.mjs"]);
const ADAYLAR = [
  "test/a.test.mjs",
  "test/alt/b.test.mjs\r",
  "test\\alt\\b.test.mjs",
  "./test/a.test.mjs",
  "test/helpers.mjs",
  "test/guvenilirlik/uretici.mjs",
  "test/mutabakat/motor.mjs",
  "test/silinmis.test.mjs",
  "test/a.test.mjs.bak",
  "test/atest.mjs",
  "test/node_modules/x/y.test.mjs",
  "docs/x.test.mjs",
  "tools/y.test.mjs",
  "",
  "   ",
];

describe("B 218 — komşu listesi yalnız *.test.mjs alır", () => {
  it("süzgeç: yalnız var olan test/**/*.test.mjs; geri kalan her aday nedeniyle elenir", () => {
    const { liste, elenen } = komsuSuz(ADAYLAR, { varMi: yol => VAR.has(yol) });
    assert.deepEqual(liste, ["test/a.test.mjs", "test/alt/b.test.mjs"]);
    const neden = Object.fromEntries(elenen.map(({ yol, neden: n }) => [yol, n]));
    assert.deepEqual(neden, {
      "test/helpers.mjs": NEDEN.modul,
      "test/guvenilirlik/uretici.mjs": NEDEN.modul,
      "test/mutabakat/motor.mjs": NEDEN.modul,
      "test/silinmis.test.mjs": NEDEN.yok,
      "test/a.test.mjs.bak": NEDEN.mjsDegil,
      "test/atest.mjs": NEDEN.modul,
      "test/node_modules/x/y.test.mjs": NEDEN.nodeModules,
      "docs/x.test.mjs": NEDEN.testDisi,
      "tools/y.test.mjs": NEDEN.testDisi,
    });
  });

  it("aday dosyası CRLF ile de bölünür (ders 27)", () => {
    assert.deepEqual(adaySatirlari("test/a.test.mjs\r\ntest/b.test.mjs\n"), ["test/a.test.mjs", "test/b.test.mjs", ""]);
  });

  it("komut satırı: aday dosyası + git grep deseni; stdout yalnız liste, elenenler dosyada; aday yoksa çıkış 2", t => {
    const kok = mkdtempSync(path.join(os.tmpdir(), "p00-komsu-"));
    t.after(() => rmSync(kok, { recursive: true, force: true }));
    const yaz = (yol, metin) => { mkdirSync(path.dirname(path.join(kok, yol)), { recursive: true }); writeFileSync(path.join(kok, yol), metin); };
    yaz("test/a.test.mjs", "import './helpers.mjs';\n");
    yaz("test/helpers.mjs", "export const ORTAK = 1;\n");
    yaz("test/surucu.mjs", "import './helpers.mjs';\n");
    yaz("test/b.test.mjs", "// ORTAK\n");
    yaz("aday.txt", "test/b.test.mjs\r\ntest/surucu.mjs\r\ntest/silinmis.test.mjs\r\n");
    const git = (...args) => execFileSync("git", args, { cwd: kok, env: ownEnv, stdio: "ignore" });
    git("init", "-q");
    git("add", ".");

    const kos = (...args) => spawnSync(process.execPath, [ARAC, "--kok", kok, ...args], { encoding: "utf8", env: { ...ownEnv, ...HUKUK } });
    const r = kos("--aday", "aday.txt", "--desen", "helpers\\.mjs", "--elenen", "elenen.txt");
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "test/a.test.mjs\ntest/b.test.mjs\n");
    assert.match(r.stderr, /2 test dosyası, 2 elendi/);
    assert.equal(
      readFileSync(path.join(kok, "elenen.txt"), "utf8"),
      `test/surucu.mjs\t${NEDEN.modul}\ntest/silinmis.test.mjs\t${NEDEN.yok}\n`,
    );

    const bos = kos("--desen", "BOYLE_BIR_SEY_YOK");
    assert.equal(bos.status, 2, "aday yoksa boş liste başarı sayılmaz");
    assert.equal(bos.stdout, "");

    const hatali = kos("--bilinmeyen", "x");
    assert.equal(hatali.status, 1);
    assert.match(hatali.stderr, /bilinmeyen ya da değersiz seçenek/);
  });

  it("deponun kendisinde: helpers.mjs'i kullananlardan üretilen listede *.test.mjs olmayan yol yok", () => {
    const r = spawnSync(process.execPath, [ARAC, "--kok", ROOT, "--desen", "helpers\\.mjs"], { encoding: "utf8", env: { ...ownEnv, ...HUKUK } });
    if (r.status === 1 && /git grep başarısız/.test(r.stderr)) return; // git'siz kopya: tarama yapılamaz
    assert.equal(r.status, 0, r.stderr);
    const liste = r.stdout.split(/\r?\n/).filter(Boolean);
    assert.ok(liste.length > 100, `liste beklenenden kısa: ${liste.length}`);
    assert.deepEqual(liste.filter(yol => !/^test\/(?:[^/]+\/)*[^/]+\.test\.mjs$/.test(yol)), []);
    // helpers.mjs'i içe aktaran sürücü / çocuk süreç betikleri (ör. kesinti çocukları, kâhin sürücüleri) listeye girmez, nedeniyle elenir.
    assert.ok(r.stderr.split(/\r?\n/).some(satir => satir.startsWith("[komsu-listesi] elendi: test/") && satir.endsWith(`\t${NEDEN.modul}`)), r.stderr.slice(-2000));
  });
});
