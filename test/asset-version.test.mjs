// 2.5.6 (yapım tasarımı T11): sayfalardaki bütün betik ve stil adresleri package.json sürümünü taşır; yoksa güncellemeden sonra tarayıcının Geri düğmesi yeni sayfayı eski
// betiklerle açar. Sürüm yükseltilip "node tools/asset-version.mjs" unutulursa burada kırılır.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { updateIndex } from "../tools/patch-bundle.mjs";
import { PAGES, assetVersionProblems, stampAssets, staleAssets } from "../tools/asset-version.mjs";

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const { version } = JSON.parse(read("package.json"));

describe("betik ve stil adreslerinde sürüm", () => {
  for (const page of PAGES) {
    it(`${page}: her /assets adresi ?v=${version} taşır`, () => {
      const addresses = [...read(page).matchAll(/(?:href|src)="(\/assets\/[^"]+\.(?:css|js)[^"]*)"/g)].map(match => match[1]);
      assert.ok(addresses.length > 10, `adres bulunamadı: ${addresses.length}`);
      assert.deepEqual(addresses.filter(url => !url.endsWith(`?v=${version}`)), []);
    });
  }
  it("denetim eski, eksik ve başka sürümü yakalar; damga ikinci kez aynı sonucu verir", () => {
    assert.deepEqual(assetVersionProblems(), []);
    const html = '<link href="/assets/a.css" /><script src="/assets/b.js?v=1.0.0"></script><img src="/assets/brand/x.svg">';
    assert.equal(staleAssets(html, "9.9.9").length, 2);
    const stamped = stampAssets(html, "9.9.9");
    assert.equal(stamped, '<link href="/assets/a.css?v=9.9.9" /><script src="/assets/b.js?v=9.9.9"></script><img src="/assets/brand/x.svg">');
    assert.equal(stampAssets(stamped, "9.9.9"), stamped);
  });
  it("paket yamalama aracı sürümlü index.html'de paketin adını değiştirir, sürümü korur", () => {
    const next = updateIndex(read("client/index.html"), { scriptName: "app-0000000000.js", styleName: "app-1111111111.css", version });
    assert.ok(next.includes('content="/assets/app-0000000000.js"') && next.includes(`href="/assets/app-1111111111.css?v=${version}"`));
    assert.equal(next.match(/\/assets\/app-[0-9a-f]{10}\./g).length, 2);
    assert.deepEqual(staleAssets(next, version), []);
  });
  it("yeni ana ekranın betiği hof-core.js'ten hemen sonra, stili son sırada yüklenir (T4)", () => {
    const html = read("client/index.html");
    const scripts = [...html.matchAll(/<script defer src="\/assets\/([^"?]+)/g)].map(match => match[1]);
    const styles = [...html.matchAll(/<link rel="stylesheet" href="\/assets\/([^"?]+)/g)].map(match => match[1]);
    assert.deepEqual(scripts.slice(0, 2), ["hof-core.js", "hof-home.js"]);
    assert.equal(styles.at(-1), "hof-home.css");
  });
});
