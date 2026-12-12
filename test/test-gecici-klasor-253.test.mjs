// 2.5.3 P00 — B 195 (S-DISK-3, 04.12.2026): testler geçici klasörlerini ('destekofis-test-…') koşu sonunda kaldırmıyordu (~10.090 klasör, ~7,5 GB).
// Neden: sunucuyu `close()` yerine yalnız `app.close()` ile kapatan (onlarca test + kâhin sürücüleri) ya da kapatmadan biten / düşen süreçlerde klasör kalıyordu.
// Artık test/helpers.mjs süreç biterken o süreçte açılıp hâlâ duran her test klasörünü siler; HOF_TEST_KLASOR_BIRAK=basarisiz | hep ile inceleme için bırakılır;
// temizlik hatası çıkış kodunu değiştirmez (ders 21), Windows'ta kilitli dosya yeniden denemeden sonra uyarıyla bırakılır (ders 48).
// Gerçek süreçle sınanır: her durum ayrı bir node sürecinde startTestServer → (yalnız app.close() / hiç kapatmadan) → çıkış; klasör sonra dışarıdan okunur.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız close()'da silen (eski) kod: 'app.close()' ve 'kapatmadan' durumlarında klasör kalır → kırmızı.
// Bırakma seçeneğini yok sayan kod: 'basarisiz + çıkış 1' durumunda klasörü siler → kırmızı. Bırakma seçeneğini çıkış kodundan bağımsız uygulayan kod:
// 'basarisiz + çıkış 0' durumunda bırakır → kırmızı. Temizlik hatasını yükselten kod: çıkış kodu 0 değil / birim testte istisna → kırmızı.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const HELPERS = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "helpers.mjs")).href;
const childEnv = extra => ({ ...Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== "NODE_TEST_CONTEXT" && key !== "HOF_TEST_KLASOR_BIRAK")), HUKUK_LICENSE_URL: "http://127.0.0.1:9", ...extra });

/** Ayrı süreçte bir test sunucusu açar; `kapanis`: "close" (yardımcının kapanışı) | "app" (yalnız app.close() — klasöre dokunmaz); `cikis`: sürecin çıkış kodu;
 *  `kilit`: klasörde açık dosya tutar. (Sunucu açık kalırsa süreç bitmez; bu yüzden her durumda en az app.close() çağrılır.) */
function child({ kapanis, cikis = 0, kilit = false, env = {} }) {
  const code = `const h = await import(${JSON.stringify(HELPERS)});
const fs = await import("node:fs"); const path = await import("node:path");
const s = await h.startTestServer();
console.log("KOK=" + s.root);
${kilit ? 'globalThis.__fd = fs.openSync(path.join(s.root, "kilitli.txt"), "w"); fs.writeSync(globalThis.__fd, "x");' : ""}
${kapanis === "close" ? "await s.close();" : "await s.app.close();"}
process.exitCode = ${Number(cikis)};`;
  const result = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", "--input-type=module", "-e", code], { encoding: "utf8", env: childEnv(env), timeout: 120_000 });
  const root = (result.stdout.match(/^KOK=(.+)$/m) || [])[1]?.trim();
  assert.ok(root, `alt süreç klasörü yazmadı: ${result.stdout}\n${result.stderr}`);
  assert.match(path.basename(root), /^destekofis-test-/);
  return { ...result, root };
}
const cleanup = dir => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });

describe("B 195 — test sunucusunun geçici klasörü süreç biterken silinir", () => {
  it("yalnız app.close() ile kapatılan sunucunun klasörü süreç bitince yok (eski kodda kalıyordu)", () => {
    const r = child({ kapanis: "app" });
    try {
      assert.equal(r.status, 0, r.stderr);
      assert.equal(existsSync(r.root), false, `klasör kaldı: ${r.root}`);
    } finally {
      cleanup(r.root);
    }
  });
  it("close() ile kapatılan sunucunun klasörü yine silinir (eski davranış aynen)", () => {
    const r = child({ kapanis: "close" });
    try {
      assert.equal(r.status, 0, r.stderr);
      assert.equal(existsSync(r.root), false);
    } finally {
      cleanup(r.root);
    }
  });
  it("başarısız süreç (çıkış 1): klasör yine silinir, çıkış kodu 1 kalır", () => {
    const r = child({ kapanis: "app", cikis: 1 });
    try {
      assert.equal(r.status, 1);
      assert.equal(existsSync(r.root), false);
    } finally {
      cleanup(r.root);
    }
  });
  it("HOF_TEST_KLASOR_BIRAK=basarisiz: başarısız süreçte klasör inceleme için kalır ve yolu yazılır; başarılı süreçte silinir", () => {
    const failed = child({ kapanis: "app", cikis: 1, env: { HOF_TEST_KLASOR_BIRAK: "basarisiz" } });
    const passed = child({ kapanis: "app", cikis: 0, env: { HOF_TEST_KLASOR_BIRAK: "basarisiz" } });
    try {
      assert.equal(failed.status, 1);
      assert.equal(existsSync(failed.root), true, "başarısız koşunun klasörü bırakılmadı");
      assert.ok(failed.stderr.includes(`inceleme için bırakıldı (HOF_TEST_KLASOR_BIRAK=basarisiz): ${failed.root}`), failed.stderr);
      assert.equal(passed.status, 0);
      assert.equal(existsSync(passed.root), false, "başarılı koşunun klasörü kaldı");
    } finally {
      cleanup(failed.root);
      cleanup(passed.root);
    }
  });
  it("HOF_TEST_KLASOR_BIRAK=hep: başarılı süreçte de kalır", () => {
    const r = child({ kapanis: "app", env: { HOF_TEST_KLASOR_BIRAK: "hep" } });
    try {
      assert.equal(r.status, 0);
      assert.equal(existsSync(r.root), true);
    } finally {
      cleanup(r.root);
    }
  });
  it("klasörde açık (kilitli) dosya: çıkış kodu değişmez; silinemezse (Windows) uyarı yazılır", () => {
    const r = child({ kapanis: "app", kilit: true });
    try {
      assert.equal(r.status, 0, r.stderr);
      assert.ok(!existsSync(r.root) || /geçici klasör silinemedi/.test(r.stderr), `klasör kaldı ve uyarı yok: ${r.stderr}`);
    } finally {
      cleanup(r.root);
    }
  });
});

const { cleanupTestDirs } = await import(HELPERS);
describe("B 195 — cleanupTestDirs (birim)", () => {
  it("silme hatası yükselmez: her klasör denenir, hata uyarıyla bildirilir", () => {
    const dirs = new Set(["a", "b"]);
    const warnings = [];
    const tried = [];
    const result = cleanupTestDirs({ dirs, exitCode: 0, keep: "", remove: dir => { tried.push(dir); if (dir === "a") throw Object.assign(new Error("EPERM"), { code: "EPERM" }); return true; }, warn: text => warnings.push(text) });
    assert.deepEqual(tried, ["a", "b"]);
    assert.deepEqual(result, { silinen: ["b"], birakilan: ["a"] });
    assert.deepEqual([...dirs], ["a"]);
    assert.match(warnings[0], /silinemedi \(EPERM\), bırakıldı: a/);
  });
  it("gerçek klasör: silinir; bilinmeyen bırakma değeri silmeyi engellemez", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "destekofis-test-birim-"));
    const result = cleanupTestDirs({ dirs: new Set([dir]), exitCode: 1, keep: "evet", warn: () => {} });
    assert.deepEqual(result.silinen, [dir]);
    assert.equal(existsSync(dir), false);
  });
});
