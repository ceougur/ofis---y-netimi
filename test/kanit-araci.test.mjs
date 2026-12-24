// Kanıt kaydı aracı (tools/kanit.mjs, 10.10.2026): "geçti" yalnız gerçek çıkış kodu + tanınan özet + 0 başarısız ile verilir.
// Geçmiş hatalar: yalnız Linux'ta geçen testler "geçti" sayıldı; reddedilen istekler "✓" sayıldı; boş günlükten başarı tablosu
// üretildi. Bu test aracın o yanlışları yapmadığını sınar (CLAUDE.md → "Geçmiş test hatalarından dersler" 2, 4, 16).
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOOL = path.join(ROOT, "tools", "kanit.mjs");
const { parseSummary, verdict, resolveCommand, parcaDosyalari, listeOzeti, parseShard } = await import(pathToFileURL(TOOL).href);
const { testDosyalari, testBayraklari, parcaOku } = await import(pathToFileURL(path.join(ROOT, "tools", "test-parca.mjs")).href);
const TOOL_IN = root => path.join(root, "tools", "kanit.mjs");

describe("kanıt aracı: özet satırları", () => {
  it("node:test TAP ve spec biçimleri; son özet alınır", () => {
    const tap = "# tests 99\n# pass 99\n# fail 0\nara çıktı\n# tests 12\n# suites 2\n# pass 10\n# fail 1\n# cancelled 1\n# skipped 0\n# todo 0\n";
    assert.deepEqual(parseSummary(tap), { bicim: "node:test", toplam: 12, gecen: 10, basarisiz: 1, iptal: 1, atlanan: 0 });
    const spec = "\x1b[34mℹ tests 4\x1b[39m\nℹ pass 3\nℹ fail 0\nℹ cancelled 0\nℹ skipped 1\nℹ todo 0\n";
    assert.deepEqual(parseSummary(spec), { bicim: "node:test", toplam: 4, gecen: 3, basarisiz: 0, iptal: 0, atlanan: 1 });
  });
  it("projedeki arayüz senaryosu biçimleri", () => {
    assert.equal(parseSummary("Senaryo 2.0.22: 56 geçti, 0 kaldı. Ekranlar: x").basarisiz, 0);
    assert.equal(parseSummary("BAŞARISIZ: 50 denetim geçti, 3 başarısız.").basarisiz, 3);
    assert.deepEqual(parseSummary("\n57/60 denetim geçti. Ekran görüntüleri: x"), { bicim: "senaryo", toplam: 60, gecen: 57, basarisiz: 3, iptal: 0, atlanan: 0 });
    assert.equal(parseSummary("12 / 12 kontrol geçti.").toplam, 12);
    assert.equal(parseSummary("\n50 adım başarılı.").gecen, 50);
    assert.equal(parseSummary("410/410 dosya sözdizimi denetiminden geçti.").basarisiz, 0);
  });
  it("mutabakat ve güvenilirlik koşucuları; yarıda kalan tohum iptal sayılır", () => {
    const mut = "Tohum 1: 5000 işlem\n  ✓ Her işlemden sonra Kasa …\nTohum 2: 5000 işlem\n  ✗ UYUŞMAZLIK (2):\nTohum 3: 10 işlem\n";
    assert.deepEqual(parseSummary(mut), { bicim: "mutabakat", toplam: 3, gecen: 1, basarisiz: 1, iptal: 1, atlanan: 0 });
    const guv = "\n✓ Tohum 1 · taban bos: 1000 işlem\n\n✗ değişmez kural bozuldu\n";
    assert.deepEqual(parseSummary(guv), { bicim: "guvenilirlik", toplam: 2, gecen: 1, basarisiz: 1, iptal: 0, atlanan: 0 });
  });
  it("defter kâhini (test:kahin-defter): fark, atlanan/reddedilen olay ve yakalanmayan mutasyon başarısız sayılır", () => {
    const ozet = (fark, atlanan, red, kacan) => `147/147 denetim tuttu.\n  mutasyon 1 (x): tam senaryoda YAKALANDI\n\nÖZET: 147 denetim, ${fark} fark, ${atlanan} atlanan olay, ${red} reddedilen olay, ${kacan} yakalanmayan mutasyon. Ham çıktı: /tmp/x\n`;
    assert.deepEqual(parseSummary(ozet(0, 0, 0, 0)), { bicim: "kahin-defter", toplam: 147, gecen: 147, basarisiz: 0, iptal: 0, atlanan: 0 });
    assert.equal(verdict({ exitCode: 0, summary: parseSummary(ozet(0, 0, 0, 0)) }).hukum, "GEÇTİ");
    assert.equal(parseSummary(ozet(2, 0, 0, 0)).gecen, 145);
    for (const [fark, atlanan, red, kacan] of [[2, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]) {
      const summary = parseSummary(ozet(fark, atlanan, red, kacan));
      assert.ok(summary.basarisiz > 0, `${fark}/${atlanan}/${red}/${kacan}`);
      assert.equal(verdict({ exitCode: 1, summary }).hukum, "BAŞARISIZ");
    }
  });
  it("tanınmayan ya da boş çıktı özet sayılmaz", () => {
    assert.equal(parseSummary(""), null);
    assert.equal(parseSummary("her şey yolunda ✓"), null);
  });
});

describe("kanıt aracı: hüküm", () => {
  const sum = (over = {}) => ({ bicim: "node:test", toplam: 10, gecen: 10, basarisiz: 0, iptal: 0, atlanan: 0, ...over });
  it("GEÇTİ yalnız çıkış 0 + özet temiz + en az bir test", () => {
    assert.equal(verdict({ exitCode: 0, summary: sum() }).hukum, "GEÇTİ");
    assert.equal(verdict({ exitCode: 0, summary: sum({ toplam: 0, gecen: 0 }) }).hukum, "BELİRSİZ");
    assert.equal(verdict({ exitCode: 0, summary: null }).hukum, "BELİRSİZ");
  });
  it("çıkış kodu ile özet çelişirse ÇELİŞKİ (geçmedi)", () => {
    assert.equal(verdict({ exitCode: 0, summary: sum({ basarisiz: 1, gecen: 9 }) }).hukum, "ÇELİŞKİ");
    assert.equal(verdict({ exitCode: 0, summary: sum({ iptal: 1, gecen: 9 }) }).hukum, "ÇELİŞKİ");
    assert.equal(verdict({ exitCode: 1, summary: sum() }).hukum, "ÇELİŞKİ");
  });
  it("başarısız, yarıda, başlatılamayan", () => {
    assert.equal(verdict({ exitCode: 1, summary: sum({ basarisiz: 2, gecen: 8 }) }).hukum, "BAŞARISIZ");
    assert.equal(verdict({ exitCode: 1, summary: null }).hukum, "BAŞARISIZ");
    assert.equal(verdict({ exitCode: null, summary: null }).hukum, "BAŞARISIZ");
    assert.equal(verdict({ exitCode: null, signal: "SIGKILL", summary: sum() }).hukum, "YARIDA");
    assert.equal(verdict({ exitCode: null, timedOut: true, summary: null }).hukum, "YARIDA");
  });
});

describe("kanıt aracı: komut kabuksuz çalışır (Windows'ta argüman bölünmez)", () => {
  it("Linux/macOS: komut olduğu gibi", () => assert.deepEqual(resolveCommand(["npm", "test"], { platform: "linux" }), { file: "npm", args: ["test"] }));
  it("Windows: node → bu Node; npm/npx → bu Node'un npm-cli.js/npx-cli.js'i; .cmd/.bat reddedilir", () => {
    const execPath = "C:\\node\\node.exe";
    const cli = "C:\\node\\node_modules\\npm\\bin\\npm-cli.js";
    const opts = { platform: "win32", execPath, env: {}, exists: file => file === cli || file.endsWith("npx-cli.js") };
    assert.deepEqual(resolveCommand(["node", "-e", "console.log('a b')"], opts), { file: execPath, args: ["-e", "console.log('a b')"] });
    assert.deepEqual(resolveCommand(["npm", "run", "test:e2e"], opts), { file: execPath, args: [cli, "run", "test:e2e"] });
    assert.equal(resolveCommand(["npx", "playwright"], opts).args[0].endsWith("npx-cli.js"), true);
    assert.deepEqual(resolveCommand(["npm", "test"], { ...opts, env: { npm_execpath: "D:\\npm\\bin\\npm-cli.js" }, exists: () => true }).args[0], "D:\\npm\\bin\\npm-cli.js");
    assert.match(resolveCommand(["npm", "test"], { ...opts, exists: () => false }).error, /bulunamadı/);
    assert.match(resolveCommand(["araç.cmd", "x"], opts).error, /kabuksuz/);
    assert.deepEqual(resolveCommand(["git", "status"], opts), { file: "git", args: ["status"] });
  });
  it("gerçek: bu platformda npm aracın içinden çalışır (çıkış 0; özet olmadığı için BELİRSİZ)", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-"));
    try {
      const result = spawnSync(process.execPath, [TOOL, "kos", "npm-surum", "npm", "--version"], { env: { ...process.env, KANIT_DIR: dir }, encoding: "utf8" });
      const day = readdirSync(dir)[0];
      const record = JSON.parse(readFileSync(path.join(dir, day, "npm-surum.json"), "utf8"));
      assert.equal(record.cikis_kodu, 0, result.stdout + result.stderr);
      assert.equal(record.hukum, "BELİRSİZ");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("kanıt aracı: gerçek koşu kaydı", () => {
  const runTool = (dir, name, script) =>
    spawnSync(process.execPath, [TOOL, "kos", name, "--", process.execPath, "-e", script], { env: { ...process.env, KANIT_DIR: dir }, encoding: "utf8" });
  const recordOf = (dir, name) => {
    const day = readdirSync(dir)[0];
    return JSON.parse(readFileSync(path.join(dir, day, `${name}.json`), "utf8"));
  };

  // 22.10.2026 (madde 30): adı alt klasör içeren kayıtta (ör. 244-m30/test-senaryo) klasör yoksa komut koşup bitiyor, kayıt ENOENT ile yazılamıyordu
  // (sonuç kayboluyordu); araç alt klasörü komuttan önce açar.
  it("alt klasörlü ad: klasör yoksa açılır, kayıt ve ham çıktı alt klasöre yazılır", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-"));
    try {
      const result = runTool(dir, "alt-klasor/iyi", "console.log('# tests 1\\n# pass 1\\n# fail 0\\n# cancelled 0')");
      assert.equal(result.status, 0, result.stdout + result.stderr);
      const record = recordOf(dir, "alt-klasor/iyi");
      assert.equal(record.hukum, "GEÇTİ");
      assert.equal(record.ad, "alt-klasor/iyi");
      assert.match(record.ham_cikti, /alt-klasor\/iyi\.log$/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("geçen komut: çıkış 0, kayıt GEÇTİ, ham çıktı ve sha256 yazılır", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-"));
    try {
      const result = runTool(dir, "iyi", "console.log('# tests 3\\n# pass 3\\n# fail 0\\n# cancelled 0')");
      assert.equal(result.status, 0, result.stdout + result.stderr);
      const record = recordOf(dir, "iyi");
      assert.equal(record.hukum, "GEÇTİ");
      assert.equal(record.cikis_kodu, 0);
      assert.equal(record.ozet.toplam, 3);
      assert.match(record.ham_cikti_sha256, /^[0-9a-f]{64}$/);
      assert.ok(record.commit === null || /^[0-9a-f]{40}$/.test(record.commit));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("özetinde başarısız olan ama 0 ile çıkan komut GEÇMEZ (çelişki), araç 1 döner", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-"));
    try {
      const result = runTool(dir, "celiski", "console.log('# tests 3\\n# pass 2\\n# fail 1\\n# cancelled 0')");
      assert.equal(result.status, 1);
      assert.equal(recordOf(dir, "celiski").hukum, "ÇELİŞKİ");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("özetsiz 0 çıkış BELİRSİZ; 3 ile çıkan komut BAŞARISIZ ve gerçek kodu kaydedilir", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-"));
    try {
      assert.equal(runTool(dir, "sessiz", "console.log('tamam')").status, 1);
      assert.equal(recordOf(dir, "sessiz").hukum, "BELİRSİZ");
      assert.equal(runTool(dir, "dusen", "console.log('1 / 2 kontrol geçti.'); process.exit(3)").status, 1);
      const record = recordOf(dir, "dusen");
      assert.equal(record.hukum, "BAŞARISIZ");
      assert.equal(record.cikis_kodu, 3);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("kapı kanıt klasöründeki kayıt olmayan JSON'u (kâhin fark/ham çıktısı) yok sayar, çökmez (Uzun Doğrulama 19.10.2026)", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-"));
    try {
      assert.equal(runTool(dir, "kahin-ornek", "console.log('# tests 1'); console.log('# pass 1'); console.log('# fail 0')").status, 0);
      const extra = path.join(dir, "kahin-ebelge");
      mkdirSync(path.join(extra, "ham"), { recursive: true });
      writeFileSync(path.join(extra, "fark-ebelge-t1-i300.json"), JSON.stringify({ ad: "ebelge-t1-i300", tohum: 1, farkSayisi: 0 }));
      writeFileSync(path.join(extra, "ham", "adimlar.json"), JSON.stringify([{ islem: "kaydet" }]));
      // Kapının yalnız kayıt okumasını sına: kayıt temiz ağaçta koşmuş sayılır (yerel geliştirme ağacı kirli olabilir).
      const day = readdirSync(dir).find(name => /^\d{4}-/.test(name));
      const file = path.join(dir, day, "kahin-ornek.json");
      const record = { ...JSON.parse(readFileSync(file, "utf8")), kirli: 0, izlenmeyen: 0 };
      writeFileSync(file, JSON.stringify(record));
      const sha = record.commit || "";
      const result = spawnSync(process.execPath, [TOOL, "kapi", dir, "--commit", sha, "--beklenen", "kahin-ornek"], { env: { ...process.env, NEEDS_JSON: "{}" }, encoding: "utf8" });
      assert.equal(result.status, 0, result.stdout + result.stderr);
      assert.match(result.stdout, /\| kahin-ornek \| GEÇTİ/);
      assert.doesNotMatch(result.stdout, /ebelge-t1-i300/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ---- Doğrulama kapısı (10.10.2026; kullanıcı: "yapmadığı işi yapılmış, doğrulamadığı sonucu doğrulanmış gösteremeyen süreç") ----
const { ciState, gateVerdict, machineState, hookDecision, releaseGate, GATE_JOB, BELGE_YOLLARI, yalnizBelge, belgeDeseni, jobMinutes, longJobs } = await import(pathToFileURL(TOOL).href);
const SHA = "a".repeat(40);
const fakeGit = (over = {}) => (...args) => {
  const key = args.join(" ");
  if (key in over) return over[key];
  if (key === `rev-parse ${SHA}` || key === "rev-parse HEAD") return SHA;
  if (key === "remote get-url origin") return "https://github.com/ceougur/ofis---y-netimi";
  if (key === "status --porcelain") return "";
  if (key === "rev-parse --abbrev-ref --symbolic-full-name @{u}") return "origin/dal";
  if (key === "rev-list --count @{u}..HEAD") return "0";
  return null;
};
const job = (name, status = "completed", conclusion = "success") => ({ name, status, conclusion });
const fakeGh = runs => args => {
  const url = args[0];
  if (url.includes("/actions/runs?head_sha=")) return { workflow_runs: runs.map((run, index) => ({ id: index + 1, path: ".github/workflows/ci.yml", name: "CI", run_number: 500 + index, event: "push", html_url: "u", status: "completed", conclusion: "success", ...run })) };
  const id = Number(url.match(/runs\/(\d+)\/jobs/)[1]);
  return { jobs: runs[id - 1].jobs };
};
const ALL = [job("Test (ubuntu-latest, Node 22)"), job("Test (windows-latest, Node 22)"), job("Uçtan uca (Chromium)"), job(GATE_JOB), job("Dağıtım paketi")];

describe("yalnız belge değişen commit (ci.yml paths-ignore, kullanıcı kararı 13.10.2026)", () => {
  const PARENT = "b".repeat(40);
  const GRAND = "c".repeat(40);
  const ghFor = byCommit => args => {
    const url = args[0];
    if (url.includes("/actions/runs?head_sha=")) {
      const sha = url.match(/head_sha=([0-9a-f]+)/)[1];
      return { workflow_runs: (byCommit[sha] || []).map((run, index) => ({ id: sha.charCodeAt(0) * 10 + index + 1, path: ".github/workflows/ci.yml", name: "CI", run_number: 700, event: "push", html_url: "u", status: "completed", conclusion: "success", ...run })) };
    }
    const id = Number(url.match(/runs\/(\d+)\/jobs/)[1]);
    const sha = Object.keys(byCommit).find(key => key.charCodeAt(0) === Math.floor((id - 1) / 10));
    return { jobs: byCommit[sha][(id - 1) % 10].jobs };
  };
  const gitWith = files => fakeGit({ [`rev-parse ${SHA}^`]: PARENT, [`rev-parse ${PARENT}^`]: GRAND, [`diff-tree --no-commit-id --name-only -r --root ${SHA}`]: files.self, [`diff-tree --no-commit-id --name-only -r --root ${PARENT}`]: files.parent ?? "server/app.mjs" });
  it("yalnız CLAUDE.md değişen commit: hüküm koşusu olan ata commit'ten (YEŞİL)", () => {
    const result = ciState(SHA, { gh: ghFor({ [PARENT]: [{ jobs: ALL }] }), gitFn: gitWith({ self: "CLAUDE.md\ndocs/devir/DEVIR-MODULU.md" }) });
    assert.equal(result.result, "YEŞİL");
    assert.match(result.reason, /yalnız belge/);
  });
  it("ata commit kırmızıysa yalnız belge commit'i de KIRMIZI", () => {
    const jobs = ALL.map(item => (item.name.includes("windows") ? job(item.name, "completed", "failure") : item));
    assert.equal(ciState(SHA, { gh: ghFor({ [PARENT]: [{ jobs, conclusion: "failure" }] }), gitFn: gitWith({ self: "CLAUDE.md" }) }).result, "KIRMIZI");
  });
  it("kod değişen commit'in koşusu yoksa ata kullanılmaz (BELİRSİZ)", () => {
    assert.equal(ciState(SHA, { gh: ghFor({ [PARENT]: [{ jobs: ALL }] }), gitFn: gitWith({ self: "server/app.mjs\nCLAUDE.md" }) }).result, "BELİRSİZ");
  });
  it("testlerin okuduğu plan/kanıt belgesi yalnız belge sayılmaz", () => {
    assert.equal(yalnizBelge(["docs/BANKA-MODULU-PLAN.md"]), false);
    assert.equal(yalnizBelge(["docs/kanit/2026-10-13/x.json"]), false);
    assert.equal(yalnizBelge(["docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html"]), false);
    assert.equal(yalnizBelge([]), false);
    assert.equal(yalnizBelge(["docs/fatura/E-BELGE-EDM.md", "CLAUDE.md"]), true);
    assert.equal(yalnizBelge(["docs/2.4.4-IS-LISTESI.md", "docs/erp/ERP-YOL-HARITASI.md"]), true);
    assert.equal(yalnizBelge(["docs/2.4.5-IS-LISTESI.md"]), true); // 2.4.5 madde 0a
    assert.equal(yalnizBelge(["docs/2.4.6-IS-LISTESI.md"]), true); // 2.4.6 madde 0a
    assert.equal(yalnizBelge(["docs/2.4.7-IS-LISTESI.md"]), true); // 2.4.7 madde 0a
    assert.equal(yalnizBelge(["docs/2.4.8-IS-LISTESI.md"]), true); // 2.4.8 madde 0a
    assert.equal(yalnizBelge(["docs/2.4.9-IS-LISTESI.md"]), true); // 2.4.9 madde 0a
    assert.equal(yalnizBelge(["docs/2.5.0-IS-LISTESI.md"]), true); // 2.5.0 madde 0a
    assert.equal(yalnizBelge(["docs/2.5.0-IS-LISTESI-KAYIT.md"]), true); // 2.5.0 TOKEN TASARRUFU (iş listesi E ayrı dosyada)
    assert.equal(yalnizBelge(["docs/2.5.1-IS-LISTESI.md"]), true); // 2.5.1 madde 0a
    assert.equal(yalnizBelge(["docs/2.5.1-IS-LISTESI-KAYIT.md"]), true); // 2.5.1 madde 0a (kayıt ayrı dosyada)
    assert.equal(yalnizBelge(["docs/2.5.2-IS-LISTESI.md"]), true); // 2.5.2 madde 0a
    assert.equal(yalnizBelge(["docs/2.5.2-IS-LISTESI-KAYIT.md"]), true); // 2.5.2 madde 0a (kayıt ayrı dosyada)
    // 2.5.3 P00 (BAŞ MİMAR KARARI 12.12.2026): sürüm iş listeleri genel desenle — yeni sürüm kod değişikliği istemez.
    assert.equal(yalnizBelge(["docs/2.5.3-IS-LISTESI.md"]), true);
    assert.equal(yalnizBelge(["docs/2.5.3-IS-LISTESI-KAYIT.md"]), true);
    assert.equal(yalnizBelge(["docs/2.6.0-IS-LISTESI.md", "docs/2.10.12-IS-LISTESI-KAYIT.md"]), true);
  });
  it("sürüm iş listesi deseni YANLIŞ dosyayı kapsamaz (testlerin okuduğu belge, kanıt, eski kopya, büyük/küçük harf)", () => {
    for (const file of [
      "docs/2.5.3-IS-LISTESI-ESKI.md", // ad iş listesi gibi başlıyor ama sürüm iş listesi değil
      "docs/2.5.3-IS-LISTESI-KAYIT-ESKI.md",
      "docs/kanit/2.5.3-IS-LISTESI.md", // `*` bölüyü geçmez
      "docs/kanit/2026-12-12/p00-2.5.3-IS-LISTESI.md",
      "docs/IS-LISTESI.md", // sürüm yok
      "docs/v2.5.3-IS-LISTESI.md", // rakamla başlamıyor
      "docs/2.5.3-IS-LISTESI.md.bak",
      "docs/2.5.3-IS-LISTESIXmd", // nokta harfi harfine
      "docs/2.5.3-is-listesi.md",
      "test/2.5.3-IS-LISTESI.md",
      "2.5.3-IS-LISTESI.md",
      "docs/devir", // klasörün kendisi değil, içi
      "docs/BANKA-MODULU-PLAN.md",
    ]) assert.equal(yalnizBelge([file]), false, file);
    // Belge ile kod birlikte: yalnız belge değil.
    assert.equal(yalnizBelge(["docs/2.5.3-IS-LISTESI.md", "tools/kanit.mjs"]), false);
  });
  it("desen yalnız GitHub'ın aynı anlama geldiği alt kümeyi kullanır (`?`, `+`, `!` başka anlam — reddedilir)", () => {
    for (const pattern of BELGE_YOLLARI) assert.doesNotThrow(() => belgeDeseni(pattern), pattern);
    for (const pattern of ["docs/2.5.?-IS-LISTESI.md", "docs/[0-9]+-IS-LISTESI.md", "!docs/x.md", "docs/[0-9-IS.md", "docs/[.]x.md"]) assert.throws(() => belgeDeseni(pattern), /desteklenmiyor/, pattern);
    assert.equal(belgeDeseni("docs/devir/**").test("docs/devir/2.5.3-DEVAM/p00-rapor.md"), true);
    assert.equal(belgeDeseni("docs/[0-9]*-IS-LISTESI.md").test("docs/2.5.3-DEVAM/x-IS-LISTESI.md"), false);
  });
  it("ci.yml push paths-ignore listesi BELGE_YOLLARI ile aynı; pull_request süzgeçsiz", () => {
    const yml = readFileSync(path.join(ROOT, ".github", "workflows", "ci.yml"), "utf8");
    const block = yml.split(/\r?\n  pull_request:/)[0].split("paths-ignore:")[1] || "";
    const listed = [...block.matchAll(/- "([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(listed, BELGE_YOLLARI);
    assert.match(yml, /\n  pull_request:\r?\n\r?\njobs:|\n  pull_request:\r?\n(?! {4}paths)/);
  });
});

describe("doğrulama kapısı: CI okuma (yalnız ci.yml, kapı işi şart)", () => {
  const state = runs => ciState(SHA, { gh: fakeGh(runs), gitFn: fakeGit() });
  it("bütün işler başarılı ve kapı işi var → YEŞİL", () => assert.equal(state([{ jobs: ALL }]).result, "YEŞİL"));
  it("Windows işi kırmızı → KIRMIZI (Linux yeşili yetmez)", () => {
    const jobs = ALL.map(item => (item.name.includes("windows") ? job(item.name, "completed", "failure") : item));
    assert.equal(state([{ jobs, conclusion: "failure" }]).result, "KIRMIZI");
  });
  it("atlanan iş yeşil sayılmaz", () => assert.equal(state([{ jobs: ALL.map(item => (item.name === "Dağıtım paketi" ? job(item.name, "completed", "skipped") : item)) }]).result, "KIRMIZI"));
  it("kapı işi olmayan (eski) commit YEŞİL değil", () => {
    const result = state([{ jobs: ALL.filter(item => item.name !== GATE_JOB) }]);
    assert.equal(result.result, "KIRMIZI");
    assert.match(result.reason, /işi yok/);
  });
  it("koşu sürüyorsa, listedeki işler yeşil olsa da BEKLİYOR", () => assert.equal(state([{ status: "in_progress", conclusion: null, jobs: ALL.slice(0, 3) }]).result, "BEKLİYOR"));
  it("aynı commit'in ikinci koşusu kırmızıysa YEŞİL değil", () => assert.equal(state([{ jobs: ALL }, { jobs: [job("Test (windows-latest, Node 24)", "completed", "failure")] }]).result, "KIRMIZI"));
  it("başka iş akışlarının koşuları (ör. yayın) hükme girmez", () => {
    const gh = args => (args[0].includes("head_sha") ? { workflow_runs: [{ id: 1, path: ".github/workflows/ci.yml", name: "CI", status: "completed", conclusion: "success" }, { id: 2, path: ".github/workflows/release.yml", name: "R", status: "in_progress" }] } : { jobs: args[0].includes("runs/1/") ? ALL : [job("x", "in_progress", null)] });
    assert.equal(ciState(SHA, { gh, gitFn: fakeGit() }).result, "YEŞİL");
  });
  // İŞ SÜRESİ SINIRI (kullanıcı 22.12.2026): GitHub'da iş başına sınır 360 dakika; 240'ı aşan iş adıyla ve süresiyle okunur, hüküm değişmez.
  it("240 dakikayı aşan iş adı ve süresiyle uyarılır, hüküm değişmez; süresi okunamayan iş 'yok' sayılmaz, süresiz kalır", () => {
    const sureli = (name, dakika) => ({ ...job(name), started_at: "2026-12-23T01:00:00Z", completed_at: new Date(Date.parse("2026-12-23T01:00:00Z") + dakika * 60_000).toISOString() });
    const jobs = [sureli("Test (windows-latest, Node 24)", 241), sureli("Test (windows-latest, Node 22)", 240), sureli("Uçtan uca (Chromium)", 148), job("Test (ubuntu-latest, Node 22)"), job(GATE_JOB)];
    const result = state([{ jobs }]);
    assert.equal(result.result, "YEŞİL");
    assert.deepEqual(longJobs(result), [{ run: 500, name: "Test (windows-latest, Node 24)", minutes: 241 }]);
    assert.deepEqual(result.runs[0].jobs.map(item => item.minutes), [241, 240, 148, null, null]);
    assert.equal(jobMinutes({ status: "in_progress", started_at: "2026-12-23T01:00:00Z" }, Date.parse("2026-12-23T05:10:00Z")), 250, "süren işte geçen süre");
  });
  it("GitHub okunamazsa ya da koşu yoksa BELİRSİZ (asla YEŞİL değil)", () => {
    assert.equal(ciState(SHA, { gh: () => { throw new Error("403"); }, gitFn: fakeGit() }).result, "BELİRSİZ");
    assert.equal(state([]).result, "BELİRSİZ");
  });
});

describe("doğrulama kapısı: CI'deki kapı işinin hükmü", () => {
  const rec = (ad, over = {}) => ({ ad, hukum: "GEÇTİ", commit: SHA, kirli: 0, izlenmeyen: 0, ozet: { toplam: 1538, gecen: 1538, basarisiz: 0, iptal: 0, atlanan: 0 }, ...over });
  const four = ["ubuntu-latest-node22", "ubuntu-latest-node24", "windows-latest-node22", "windows-latest-node24"].map(name => rec(`npm-test-${name}`));
  const expected = four.map(item => item.ad).concat("e2e-e2e");
  const verdictOf = (records, needs = { test: { result: "success" }, e2e: { result: "success" } }) => gateVerdict({ records, commit: SHA, expected, sameCount: ["npm-test-"], noSkip: ["npm-test-"], needs });
  const e2e = rec("e2e-e2e", { ozet: { toplam: 50, gecen: 50, basarisiz: 0, iptal: 0, atlanan: 0 } });
  it("dört platform + e2e, aynı sayı, bu commit → geçer", () => assert.deepEqual(verdictOf([...four, e2e]), { ok: true, problems: [] }));
  it("Windows kaydı yoksa geçmez", () => assert.match(verdictOf([...four.slice(0, 3), e2e]).problems.join(), /windows-latest-node24: kayıt yok/));
  it("çelişkili kayıt (çıkış 0, özette başarısız) geçmez", () => assert.equal(verdictOf([...four.slice(1), rec("npm-test-ubuntu-latest-node22", { hukum: "ÇELİŞKİ" }), e2e]).ok, false));
  it("Windows Linux'tan az test koştuysa geçmez", () => {
    const fewer = rec("npm-test-windows-latest-node22", { ozet: { toplam: 1500, gecen: 1500, basarisiz: 0, iptal: 0, atlanan: 0 } });
    assert.match(verdictOf([...four.filter(item => item.ad !== fewer.ad), fewer, e2e]).problems.join(), /farklı sayıda test/);
  });
  it("atlanan test varsa geçmez (o platformda doğrulanmadı)", () => {
    const skipped = rec("npm-test-windows-latest-node24", { ozet: { toplam: 1538, gecen: 1530, basarisiz: 0, iptal: 0, atlanan: 8 } });
    assert.match(verdictOf([...four.filter(item => item.ad !== skipped.ad), skipped, e2e]).problems.join(), /8 test atlandı/);
  });
  it("başka commit'te ya da değişmiş ağaçta koşan kayıt geçmez", () => {
    assert.equal(verdictOf([...four.slice(1), rec("npm-test-ubuntu-latest-node22", { commit: "b".repeat(40) }), e2e]).ok, false);
    assert.equal(verdictOf([...four.slice(1), rec("npm-test-ubuntu-latest-node22", { kirli: 2 }), e2e]).ok, false);
  });
  it("işin kendisi kırmızıysa (needs) kayıtlar temiz olsa da geçmez", () => assert.equal(verdictOf([...four, e2e], { test: { result: "failure" }, e2e: { result: "success" } }).ok, false));
  it("aynı adla iki kayıt (biri eski) geçmez", () => assert.match(verdictOf([...four, four[0], e2e]).problems.join(), /iki kayıt/));
});

// 2.5.5: Windows test işi 226 dakikaya çıktı (GitHub'ın iş başına sınırı 360). npm test her platformda iki işe bölünür; kapı GEVŞEMEZ: her platformda iki parça da
// koşmuş olacak, iki parça birlikte depodaki BÜTÜN test dosyalarını bir kez koşmuş olacak. Kapı dosya listesini kendi çıkarır; koşan işin yazdığı sayıya güvenmez.
describe("doğrulama kapısı: parçalı npm test (2.5.5)", () => {
  const files = ["test/c.test.mjs", "test/a.test.mjs", "test/b.test.mjs", "test/alt/klasor/a.test.mjs", "test/d.test.mjs"];
  const platforms = ["ubuntu-latest-node22", "ubuntu-latest-node24", "windows-latest-node22", "windows-latest-node24"];
  const toplam = { 1: 900, 2: 638 };
  const parca = (no, over = {}, list = files) => {
    const own = parcaDosyalari(list, no, 2);
    return { no, toplam: 2, dosya: own.length, depo: list.length, ozet: listeOzeti(own), ...over };
  };
  const rec = (no, platform, over = {}) => ({ ad: `npm-test-p${no}-${platform}`, hukum: "GEÇTİ", commit: SHA, kirli: 0, izlenmeyen: 0, ozet: { toplam: toplam[no], gecen: toplam[no], basarisiz: 0, iptal: 0, atlanan: 0 }, parca: parca(no), ...over });
  const all = () => [1, 2].flatMap(no => platforms.map(platform => rec(no, platform)));
  const expected = all().map(item => item.ad);
  const verdictOf = (records, shards = { prefix: "npm-test-p", total: 2, files }, beklenen = expected) => gateVerdict({ records, commit: SHA, expected: beklenen, sameCount: ["npm-test-p1-", "npm-test-p2-"], noSkip: ["npm-test-"], shards });
  const swap = record => all().map(item => (item.ad === record.ad ? record : item));

  it("bölme: her dosya tek parçada; sıra dosya sisteminin verdiği sıraya bağlı değil; yeni dosya kendiliğinden girer", () => {
    assert.deepEqual(parcaDosyalari(files, 1, 2), ["test/a.test.mjs", "test/b.test.mjs", "test/d.test.mjs"]);
    assert.deepEqual(parcaDosyalari(files, 2, 2), ["test/alt/klasor/a.test.mjs", "test/c.test.mjs"]);
    assert.deepEqual(parcaDosyalari([...files].reverse(), 1, 2), parcaDosyalari(files, 1, 2));
    const more = [...files, "test/yeni.test.mjs"];
    assert.deepEqual([...parcaDosyalari(more, 1, 2), ...parcaDosyalari(more, 2, 2)].sort(), [...more].sort());
  });
  it("dört platformun ikişer parçası, bütün dosyalar → geçer (iki parçanın test sayısı farklı olabilir)", () => assert.deepEqual(verdictOf(all()), { ok: true, problems: [] }));
  it("depoda olup hiçbir parçada koşmamış dosya varsa geçmez (listeden bilerek düşürülen dosya)", () => {
    const eksik = files.filter(file => file !== "test/d.test.mjs");
    // Koşan işlerin hepsi aynı eksik listeyle koştu: kendi aralarında tutarlılar, yalnız kapının listesi yakalar.
    const records = [1, 2].flatMap(no => platforms.map(platform => rec(no, platform, { parca: parca(no, {}, eksik) })));
    const result = verdictOf(records);
    assert.equal(result.ok, false);
    assert.equal(result.problems.length, 8);
    assert.match(result.problems[0], /depoda 5 test dosyası var, koşan iş 4 gördü/);
    // Sayı doğru yazılıp liste yanlış koşulsa da geçmez.
    const baska = verdictOf(swap(rec(1, platforms[2], { parca: parca(1, { ozet: listeOzeti(["test/a.test.mjs", "test/b.test.mjs", "test/c.test.mjs"]) }) })));
    assert.deepEqual(baska.problems, ["npm-test-p1-windows-latest-node22: koşan dosyalar bu parçanın dosyaları değil (3 koştu, 3 beklenir)"]);
    assert.match(verdictOf(swap(rec(2, platforms[0], { parca: parca(2, { dosya: 1 }) }))).problems.join(), /1 koştu, 2 beklenir/);
  });
  it("parça bilgisi olmayan, başka parçayı ya da başka bölmeyi koşan kayıt geçmez", () => {
    assert.match(verdictOf(swap(rec(1, platforms[0], { parca: undefined }))).problems.join(), /kayıtta parça bilgisi yok/);
    assert.match(verdictOf(swap(rec(2, platforms[3], { parca: parca(1) }))).problems.join(), /windows-latest-node24: 1\/2 parçasını koştu/);
    assert.match(verdictOf(swap(rec(2, platforms[3], { parca: { ...parca(2), toplam: 3 } }))).problems.join(), /2\/3 parçasını koştu/);
  });
  it("bir platformun parçası eksikse geçmez — beklenen listesi o kaydı unutsa bile", () => {
    const records = all().filter(item => item.ad !== "npm-test-p2-windows-latest-node24");
    assert.match(verdictOf(records).problems.join(), /npm-test-p2-windows-latest-node24: kayıt yok/);
    assert.deepEqual(verdictOf(records, undefined, records.map(item => item.ad)).problems, ["windows-latest-node24: 2/2 parçası koşmadı"]);
    assert.match(verdictOf([], undefined, []).problems.join(), /hiç parça kaydı yok/);
  });
  it("dosya listesi ya da parça sayısı okunamazsa geçmez", () => {
    assert.match(verdictOf(all(), { prefix: "npm-test-p", total: 2, files: [] }).problems.join(), /tamlık denetlenemedi/);
    assert.match(verdictOf(all(), { prefix: "npm-test-p", total: NaN, files }).problems.join(), /parça sayısı okunamadı/);
  });
  it("aynı parçada Windows Linux'tan az test koştuysa geçmez", () => {
    const az = rec(1, "windows-latest-node22", { ozet: { toplam: 899, gecen: 899, basarisiz: 0, iptal: 0, atlanan: 0 } });
    assert.match(verdictOf(swap(az)).problems.join(), /npm-test-p1-\*: platformlar farklı sayıda test/);
  });
  it("kayda giren satır koşan aracın İLK satırıdır; bozuk ya da eksik satır parça sayılmaz", () => {
    const line = `[parca] ${JSON.stringify(parca(1))}`;
    assert.deepEqual(parseShard(`${line}\r\nℹ tests 3\n[parca] ${JSON.stringify(parca(2))}\n`), parca(1));
    assert.equal(parseShard("ℹ tests 3\n"), null);
    assert.equal(parseShard('[parca] {"no":1,"toplam":2}\n'), null);
    assert.equal(parseShard("[parca] {bozuk}\n"), null);
  });

  // Uçtan uca: küçük bir depoda gerçek araç (tools/test-parca.mjs) iki parçayı koşar, gerçek kapı komutu kayıtları ve git'in dosya listesini okur.
  it("gerçek araçlarla: iki parça koşar, kapı geçer; koşudan sonra depoya eklenen test dosyası kapıyı kırmızı yapar", { timeout: 240_000 }, () => {
    const repo = mkdtempSync(path.join(os.tmpdir(), "parca-depo-"));
    const out = mkdtempSync(path.join(os.tmpdir(), "parca-kanit-"));
    const git = (...args) => {
      const result = spawnSync("git", ["-c", "user.name=Deneme", "-c", "user.email=deneme@example.com", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", ...args], { cwd: repo, encoding: "utf8" });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout.trim();
    };
    const env = { ...process.env, KANIT_DIR: out, GITHUB_STEP_SUMMARY: "", NEEDS_JSON: "" };
    delete env.NODE_TEST_CONTEXT;
    const kos = (...args) => spawnSync(process.execPath, args, { cwd: repo, env, encoding: "utf8", timeout: 100_000 });
    try {
      mkdirSync(path.join(repo, "tools"), { recursive: true });
      mkdirSync(path.join(repo, "test", "alt"), { recursive: true });
      for (const name of ["kanit.mjs", "test-parca.mjs"]) writeFileSync(path.join(repo, "tools", name), readFileSync(path.join(ROOT, "tools", name)));
      writeFileSync(path.join(repo, "package.json"), JSON.stringify({ type: "module", scripts: { test: JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts.test } }));
      const testFile = count => `import { it } from "node:test";\n${Array.from({ length: count }, (_, i) => `it("d${i}", () => {});\n`).join("")}`;
      for (const [name, count] of [["bir", 1], ["iki", 2], ["alt/uc", 4]]) writeFileSync(path.join(repo, "test", `${name}.test.mjs`), testFile(count));
      git("init", "-q");
      git("add", "-A");
      git("commit", "-q", "-m", "bir");
      const parcaKos = sha => [1, 2].map(no => {
        const run = kos(TOOL_IN(repo), "kos", `npm-test-p${no}-yerel`, process.execPath, path.join(repo, "tools", "test-parca.mjs"), `${no}/2`);
        assert.equal(run.status, 0, run.stdout + run.stderr);
        const day = readdirSync(out).sort().at(-1);
        const record = JSON.parse(readFileSync(path.join(out, day, `npm-test-p${no}-yerel.json`), "utf8"));
        assert.equal(record.commit, sha);
        return record;
      });
      const kapi = sha => kos(TOOL_IN(repo), "kapi", out, "--commit", sha, "--beklenen", "npm-test-p1-yerel,npm-test-p2-yerel", "--ayni-sayi", "npm-test-p1-,npm-test-p2-", "--atlanan-yok", "npm-test-", "--parca", "npm-test-p:2");
      const first = git("rev-parse", "HEAD");
      const records = parcaKos(first);
      // Sıra: test/alt/uc, test/bir, test/iki → 1. parça alt/uc + iki (4 + 2 test), 2. parça bir (1 test).
      assert.deepEqual(records.map(item => [item.ozet.toplam, item.parca.no, item.parca.dosya, item.parca.depo]), [[6, 1, 2, 3], [1, 2, 1, 3]]);
      const yesil = kapi(first);
      assert.equal(yesil.status, 0, yesil.stdout + yesil.stderr);
      assert.match(yesil.stdout, /Test dosyası \(depoda\): 3 · parça sayısı: 2/);
      // Hiçbir parçada koşmamış dosya: kayıtlar aynı commit'e aitmiş gibi okunsa da kapı kendi listesinden görür.
      writeFileSync(path.join(repo, "test", "zz-yeni.test.mjs"), testFile(1));
      git("add", "test/zz-yeni.test.mjs");
      const kirmizi = kapi(first);
      assert.equal(kirmizi.status, 1, kirmizi.stdout);
      assert.match(kirmizi.stdout, /npm-test-p1-yerel: depoda 4 test dosyası var, koşan iş 3 gördü/);
      // Kırmızı test: aracın kendi çıkış kodu 1'dir (yalnız özetten değil, koddan da okunur) ve kayıt BAŞARISIZ olur.
      writeFileSync(path.join(repo, "test", "zz-yeni.test.mjs"), 'import { it } from "node:test";\nit("düşen", () => { throw new Error("bilerek"); });\n');
      assert.equal(kos(path.join(repo, "tools", "test-parca.mjs"), "2/2").status, 1, "parça aracının çıkış kodu");
      assert.equal(kos(TOOL_IN(repo), "kos", "dusen-parca", process.execPath, path.join(repo, "tools", "test-parca.mjs"), "2/2").status, 1);
      const dusen = JSON.parse(readFileSync(path.join(out, readdirSync(out).sort().at(-1), "dusen-parca.json"), "utf8"));
      assert.deepEqual([dusen.hukum, dusen.cikis_kodu, dusen.ozet.basarisiz, dusen.parca.dosya], ["BAŞARISIZ", 1, 1, 2]);
    } finally {
      for (const dir of [repo, out]) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  });
});

describe("doğrulama kapısı: npm test'in parçasını koşan araç (tools/test-parca.mjs)", () => {
  it("dosya listesi npm test'in deseniyle aynı kümedir ve iki parça onu bir kez böler", () => {
    const own = testDosyalari(ROOT).sort();
    const pattern = globSync("test/**/*.test.mjs", { cwd: ROOT }).map(file => file.split(path.sep).join("/")).sort();
    assert.deepEqual(own, pattern);
    assert.ok(own.length > 900, `test dosyası sayısı ${own.length}`);
    const parts = [1, 2].map(no => parcaDosyalari(own, no, 2));
    assert.ok(Math.abs(parts[0].length - parts[1].length) <= 1);
    assert.deepEqual(parts.flat().sort(), own);
    // Windows'ta komut satırı sınırı 32.767 karakter; araç 30.000'de durur. Bölünmüş liste rahatça sığar.
    for (const part of parts) assert.ok(part.join(" ").length < 25_000, `komut satırı ${part.join(" ").length}`);
  });
  it("bayraklar package.json'daki npm test'ten alınır; betik değişirse araç durur", () => {
    const { scripts } = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
    assert.deepEqual(testBayraklari(scripts.test), ["--disable-warning=ExperimentalWarning", "--test", "--test-concurrency=1"]);
    assert.throws(() => testBayraklari('node --test "test/*.test.mjs"'), /tanınmadı/);
    assert.throws(() => testBayraklari('node --test "test/**/*.test.mjs" && echo'), /tanınmadı/);
    assert.throws(() => testBayraklari(undefined), /tanınmadı/);
  });
  it("parça adresi: 1/2 ve 2/2 geçerli, öbürleri hata", () => {
    assert.deepEqual([parcaOku("1/2"), parcaOku("2/2")], [{ no: 1, toplam: 2 }, { no: 2, toplam: 2 }]);
    for (const text of ["0/2", "3/2", "2", "", undefined, "1/2/3"]) assert.throws(() => parcaOku(text), /kullanım/, String(text));
  });
});

describe("doğrulama kapısı: Stop kancası ve imzalı paket kapısı", () => {
  const ci = result => () => ({ commit: SHA, result, reason: result === "YEŞİL" ? "" : "x", runs: [{ jobs: [job("Test (windows-latest, Node 22)", "in_progress", null)] }] });
  it("her şey yeşilse kanca durdurmaz", () => assert.equal(hookDecision({}, machineState({ gitFn: fakeGit(), ciFn: ci("YEŞİL") })).code, 0));
  it("CI sürerken/kırmızıyken kanca yanıtı BİR KEZ durdurur ve gerçek durumu verir", () => {
    for (const result of ["BEKLİYOR", "KIRMIZI", "BELİRSİZ"]) {
      const decision = hookDecision({ stop_hook_active: false }, machineState({ gitFn: fakeGit(), ciFn: ci(result) }));
      assert.equal(decision.code, 2, result);
      assert.match(decision.message, new RegExp(`CI ${result}`));
      assert.match(decision.message, /windows-latest, Node 22\): sürüyor/);
      assert.equal(hookDecision({ stop_hook_active: true }, machineState({ gitFn: fakeGit(), ciFn: ci(result) })).code, 0, "ikinci denemede döngü yok");
    }
  });
  it("CI yeşil ama gönderilmemiş commit ya da değişmiş dosya varsa kanca durdurur", () => {
    assert.equal(hookDecision({}, machineState({ gitFn: fakeGit({ "rev-list --count @{u}..HEAD": "2" }), ciFn: ci("YEŞİL") })).code, 2);
    assert.equal(hookDecision({}, machineState({ gitFn: fakeGit({ "status --porcelain": " M server/app.mjs" }), ciFn: ci("YEŞİL") })).code, 2);
    assert.equal(hookDecision({}, machineState({ gitFn: fakeGit({ "rev-parse --abbrev-ref --symbolic-full-name @{u}": null }), ciFn: ci("YEŞİL") })).code, 2);
  });
  it("imzalı paket kapısı: değişmiş/izlenmeyen dosya ya da yeşil olmayan CI → ret; temiz + YEŞİL → izin", () => {
    assert.equal(releaseGate({ gitFn: fakeGit({ "status --porcelain": "?? yeni.mjs" }), ciFn: ci("YEŞİL") }).ok, false);
    for (const result of ["BEKLİYOR", "KIRMIZI", "BELİRSİZ"]) assert.equal(releaseGate({ gitFn: fakeGit(), ciFn: ci(result) }).ok, false, result);
    assert.equal(releaseGate({ gitFn: fakeGit({ "status --porcelain": null }), ciFn: ci("YEŞİL") }).ok, false);
    assert.equal(releaseGate({ gitFn: fakeGit(), ciFn: ci("YEŞİL") }).ok, true);
  });
  it("tools/release.mjs CI/git okunamayınca anahtarı okumadan reddeder (atlatma seçeneği yok)", () => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^path$/i.test(key)));
    env.PATH = "";
    const result = spawnSync(process.execPath, [path.join(ROOT, "tools", "release.mjs"), "--anahtar", path.join(ROOT, "yok-boyle-bir-anahtar.pem")], { cwd: ROOT, env, encoding: "utf8" });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /Doğrulanmamış commit'ten imzalı paket üretilmez/);
    assert.doesNotMatch(result.stderr, /ENOENT|anahtar/i, "kapı anahtardan önce");
  });
});

describe("doğrulama kapısı: kanca komutu (Stop / SubagentStop)", () => {
  const hook = input => spawnSync(process.execPath, [TOOL, "durum", "--hook"], { input: JSON.stringify(input), encoding: "utf8", timeout: 90_000 });
  it("kancayı tetikleyen klasör (ajanın worktree'si) git deposu değilse durdurur ve nedenini yazar; ikinci denemede bırakır", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanca-"));
    try {
      const first = hook({ stop_hook_active: false, cwd: dir });
      assert.equal(first.status, 2, first.stderr);
      assert.match(first.stderr, /KANIT KAPISI/);
      assert.match(first.stderr, /git durumu okunamadı/);
      assert.match(first.stderr, /CI BELİRSİZ/);
      assert.equal(hook({ stop_hook_active: true, cwd: dir }).status, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("depodaki .claude/settings.json Stop ve SubagentStop kancasını bu komuta bağlar", () => {
    const settings = JSON.parse(readFileSync(path.join(ROOT, ".claude", "settings.json"), "utf8"));
    for (const event of ["Stop", "SubagentStop"]) {
      const commands = (settings.hooks?.[event] || []).flatMap(group => group.hooks.map(item => item.command));
      assert.ok(commands.some(command => /tools\/kanit\.mjs" durum --hook$/.test(command)), `${event}: ${commands.join(", ")}`);
    }
  });
});

describe("kanıt aracı: çağrıldığı klasörde koşar (başka worktree'den çağrılınca ana depo değil)", () => {
  it("komut ve commit, aracın deposu değil çağrılan klasörün deposu", () => {
    const repo = mkdtempSync(path.join(os.tmpdir(), "kanit-depo-"));
    const out = mkdtempSync(path.join(os.tmpdir(), "kanit-"));
    try {
      const sh = (...args) => spawnSync("git", args, { cwd: repo, encoding: "utf8" });
      sh("init", "-q");
      sh("-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--allow-empty", "-m", "deneme");
      const head = sh("rev-parse", "HEAD").stdout.trim();
      assert.match(head, /^[0-9a-f]{40}$/);
      const script = "console.log('klasor=' + process.cwd()); console.log('# tests 1\\n# pass 1\\n# fail 0\\n# cancelled 0')";
      const result = spawnSync(process.execPath, [TOOL, "kos", "yer", process.execPath, "-e", script], { cwd: repo, env: { ...process.env, KANIT_DIR: out }, encoding: "utf8" });
      assert.equal(result.status, 0, result.stdout + result.stderr);
      const record = JSON.parse(readFileSync(path.join(out, readdirSync(out)[0], "yer.json"), "utf8"));
      assert.equal(record.commit, head, "kayıttaki commit çağrılan deponun HEAD'i");
      assert.notEqual(record.commit, spawnSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).stdout.trim());
      assert.match(result.stdout, new RegExp(`klasor=${repo.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}`), "komut çağrılan klasörde koştu");
    } finally {
      rmSync(repo, { recursive: true, force: true });
      rmSync(out, { recursive: true, force: true });
    }
  });
});

// ---- Başarısız testlerin adları (10.10.2026): CI günlüğünün yalnız son 5.000 satırı okunabiliyor; TAP'ta başarısız test ortada kalınca
// hangi testin düştüğü bilinemedi (CI 514, Windows Node 22, 1/1770). Liste çıktının sonuna, kayda ve kapı özetine yazılır. ----
const { failedTests, shouldWait } = await import(pathToFileURL(TOOL).href);

describe("kanıt aracı: başarısız testlerin adı, yeri ve hatası", () => {
  const SAMPLE = [
    'import assert from "node:assert/strict";',
    'import { describe, it } from "node:test";',
    'describe("Üst Grup", () => {',
    '  it("geçen", () => {});',
    '  describe("İç Grup", () => {',
    '    it("düşen test", () => assert.equal(1, 2, "bir iki değil"));',
    "  });",
    "});",
    'it("tek başına düşen", () => { throw new Error("patladı"); });',
  ].join("\n");
  // node --test içinden başlatılan çocuk test koşucusu NODE_TEST_CONTEXT'i görünce TAP/spec yerine ikili akış yazar; gerçek CI koşusu
  // gibi olsun diye kaldırılır.
  const childEnv = kanitDir => {
    const env = { ...process.env, KANIT_DIR: kanitDir };
    delete env.NODE_TEST_CONTEXT;
    return env;
  };
  const realRun = reporter => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-bt-"));
    try {
      const file = path.join(dir, "dusen.test.mjs");
      writeFileSync(file, SAMPLE);
      const out = spawnSync(process.execPath, [TOOL, "kos", `bt-${reporter}`, "--", process.execPath, "--test", `--test-reporter=${reporter}`, file], { env: childEnv(path.join(dir, "kanit")), encoding: "utf8", cwd: dir });
      const day = readdirSync(path.join(dir, "kanit"))[0];
      return { out, record: JSON.parse(readFileSync(path.join(dir, "kanit", day, `bt-${reporter}.json`), "utf8")) };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  for (const reporter of ["tap", "spec"]) {
    it(`gerçek node --test (${reporter}): yalnız en içteki düşen testler, üst grup adıyla; yer ve hata; çıktının sonunda`, () => {
      const { out, record } = realRun(reporter);
      assert.equal(record.hukum, "BAŞARISIZ");
      const names = record.basarisiz_testler.map(item => item.ad);
      assert.equal(names.length, 2, JSON.stringify(record.basarisiz_testler));
      // TAP üst grup adlarını verir; spec'in "failing tests" bölümü yalnız testin adını ve dosya:satır'ını verir.
      assert.ok(names.some(name => name.endsWith("düşen test") && (reporter === "spec" || name.includes("Üst Grup › İç Grup"))), names.join(" | "));
      assert.ok(names.includes("tek başına düşen"), names.join(" | "));
      const inner = record.basarisiz_testler.find(item => item.ad.endsWith("düşen test"));
      assert.match(inner.konum, /dusen\.test\.mjs:6:\d+$/);
      assert.match(inner.hata, /bir iki değil/);
      assert.ok(!names.some(name => /^Üst Grup$|^İç Grup$/.test(name)), "suite satırı ('1 subtest failed') listeye girmez");
      const tail = out.stdout.trimEnd().split("\n").slice(-4).join("\n");
      assert.match(tail, /✖ .*düşen test/, "liste çıktının son satırlarında (CI günlüğünün kuyruğunda okunur)");
    });
  }
  it("Windows yolu kısaltılır; senaryo koşucusunun ✗ satırları; geçen koşuda liste boş", () => {
    const tap = "    not ok 1 - x\n      ---\n      location: 'D:\\\\a\\\\repo\\\\test\\\\a.test.mjs:3:5'\n      failureType: 'testCodeFailure'\n      error: 'olmadı'\n      ...\n";
    assert.deepEqual(failedTests(tap), [{ ad: "x", konum: "test/a.test.mjs:3:5", hata: "olmadı" }]);
    assert.deepEqual(failedTests("  ✓ iyi\n  ✗ Düzenle formunda numara (beklenen 1)\n✗ senaryo: 62 geçti, 1 kaldı").map(item => item.ad), ["Düzenle formunda numara (beklenen 1)", "senaryo: 62 geçti, 1 kaldı"]);
    assert.deepEqual(failedTests("# tests 3\n# pass 3\n# fail 0"), []);
    assert.deepEqual(failedTests("not ok 1 - beklenen eksik # TODO K10 (ayrı iş)\n  ---\n  error: 'x'\n  ...\nnot ok 2 - atlanan # SKIP\n"), [], "TODO/SKIP yönergeli satır başarısız sayılmaz (CI 516'da listeye girmişti)");
  });
  it("kapı özeti başarısız testleri adıyla yazar", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-kapi-"));
    try {
      const rec = { ad: "npm-test-windows-latest-node22", hukum: "BAŞARISIZ", neden: "çıkış 1; 1 başarısız", commit: SHA, kirli: 0, platform: "win32 10", node: "v22", sure_sn: 1, cikis_kodu: 1, ozet: { toplam: 2, gecen: 1, basarisiz: 1, iptal: 0, atlanan: 0 }, basarisiz_testler: [{ ad: "Grup › düşen", konum: "test/a.test.mjs:3:5", hata: "olmadı" }] };
      writeFileSync(path.join(dir, "r.json"), JSON.stringify(rec));
      const out = spawnSync(process.execPath, [TOOL, "kapi", dir, "--commit", SHA, "--beklenen", rec.ad], { encoding: "utf8", env: { ...process.env, GITHUB_STEP_SUMMARY: "" } });
      assert.equal(out.status, 1);
      assert.match(out.stdout, /### Başarısız testler\n- npm-test-windows-latest-node22: Grup › düşen \[test\/a\.test\.mjs:3:5\] — olmadı/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("kanıt aracı: ci --bekle push'tan hemen sonra koşunun oluşmasını bekler", () => {
  it("sürüyor ya da henüz koşu yok → bekle; GitHub okunamadı, YEŞİL, KIRMIZI → bekleme", () => {
    assert.equal(shouldWait({ result: "BEKLİYOR", reason: "1 iş sürüyor", runs: [{}] }), true);
    assert.equal(shouldWait({ result: "BELİRSİZ", reason: "bu commit için CI koşusu yok (gönderilmemiş olabilir)", runs: [] }), true);
    assert.equal(shouldWait({ result: "BELİRSİZ", reason: "GitHub okunamadı: 403", runs: [] }), false);
    assert.equal(shouldWait({ result: "YEŞİL", reason: "", runs: [{}] }), false);
    assert.equal(shouldWait({ result: "KIRMIZI", reason: "1 iş yeşil değil", runs: [{}] }), false);
  });
});
