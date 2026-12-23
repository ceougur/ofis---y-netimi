// 2.5.4 (test aracı): eski sürüm kodunun önbelleği (test/guvenilirlik/surumler.mjs). İki test süreci aynı etiketi AYNI ANDA ilk kez çıkarınca ikincisi, birincinin açtığı klasörü kullanım sırasında silip
// yenisini koyuyordu; birincinin modül yüklemesi düşüyordu (2.5.3 kâhin sürücüsünde bir kez görüldü). Klasör bir kez yerine konur, konmuş tam klasöre dokunulmaz.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const MODUL = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "guvenilirlik", "surumler.mjs")).href;
const { yerlestir } = await import(MODUL);

describe("eski sürüm kodunun önbelleği", () => {
  let kok;
  before(() => (kok = mkdtempSync(path.join(tmpdir(), "surum-onbellek-"))));
  after(() => rmSync(kok, { recursive: true, force: true }));
  const klasor = (ad, isaret, tam = true) => {
    const dir = path.join(kok, ad);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "isaret.txt"), isaret);
    if (tam) writeFileSync(path.join(dir, "package.json"), "{}");
    return dir;
  };
  const oku = dir => readFileSync(path.join(dir, "isaret.txt"), "utf8");

  it("yerinde klasör yoksa kopya yerine konur", () => {
    const temp = klasor("a.yaziliyor", "benim");
    const dir = path.join(kok, "a");
    yerlestir(temp, dir);
    assert.equal(oku(dir), "benim");
    assert.equal(existsSync(temp), false);
  });

  it("öbür süreç önce koyduysa onun klasörüne DOKUNULMAZ, bizim kopya silinir", () => {
    const dir = klasor("b", "öbür süreç");
    const temp = klasor("b.yaziliyor", "benim");
    yerlestir(temp, dir);
    assert.equal(oku(dir), "öbür süreç");
    assert.equal(existsSync(temp), false);
  });

  it("yarım kalmış klasör (package.json yok) yenisiyle değişir", () => {
    const dir = klasor("c", "yarım", false);
    const temp = klasor("c.yaziliyor", "benim");
    yerlestir(temp, dir);
    assert.equal(oku(dir), "benim");
  });

  it("altı süreç aynı anda yerleştirir ve hemen okur: hiçbiri dosya kaybetmez", async () => {
    const dir = path.join(kok, "d");
    const kod = `const { yerlestir } = await import(${JSON.stringify(MODUL)});
      const { mkdirSync, readFileSync, writeFileSync } = await import("node:fs");
      const dir = process.argv[1], temp = dir + ".yaziliyor-" + process.pid;
      mkdirSync(temp, { recursive: true });
      for (let i = 0; i < 150; i += 1) writeFileSync(temp + "/" + i + ".mjs", "x");
      writeFileSync(temp + "/package.json", "{}");
      yerlestir(temp, dir);
      for (let tur = 0; tur < 40; tur += 1) for (let i = 0; i < 150; i += 1) readFileSync(dir + "/" + i + ".mjs");`;
    const kos = () =>
      new Promise(resolve => {
        const cocuk = spawn(process.execPath, ["--no-warnings", "--input-type=module", "-e", kod, dir], { stdio: ["ignore", "ignore", "pipe"] });
        let hata = "";
        cocuk.stderr.on("data", parca => (hata += parca));
        cocuk.on("close", cikis => resolve({ cikis, hata: hata.slice(0, 400) }));
      });
    const sonuc = await Promise.all(Array.from({ length: 6 }, kos));
    assert.deepEqual(sonuc, Array.from({ length: 6 }, () => ({ cikis: 0, hata: "" })));
  });
});
