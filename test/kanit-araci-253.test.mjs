// 2.5.3 P00 — kanıt aracının (tools/kanit.mjs) iki açığı ve yayın kapısının git ortamı (Doğrulama Kapısı ve Stop kancasının aracı; çıktı biçimi değişmez).
//   B 234: yalnız belge commit'lerinde CI hükmü için ata araması 30 adımda kesiliyordu (11.12.2026: 31+ ardışık belge commit'inden sonra 'BELİRSİZ').
//   B 265: grup (describe) düzeyinde atlama node özetinin '# skipped' sayısına girmiyor; git'siz kopyada v2.5.1 grupları atlanınca 75 → 73 test, araç
//          '0 atlanan' ve GEÇTİ yazdı (D BM-UD4586E-MUT). Artık atlanan grup sayılır, hüküm BELİRSİZ (ders 2).
//   B 139 (2.5.1 plan §5): yayın kapısı GIT_DIR / GIT_WORK_TREE / GIT_INDEX_FILE verilerek çağrılınca başka deponun HEAD'ini ve durumunu okuyordu.
// DERS 59 — hangi yanlış kod bu testleri geçerdi?
//   * Ata araması: 30 sınırı (eski) → 31 belge commit'inde BELİRSİZ, test YEŞİL bekler; en yakın atayı atlayıp daha eskiye giden kod → KIRMIZI (daha eski ata
//     bilerek KIRMIZI); sınırsız / sınırı yok sayan kod → kopuk geçmişte sınır testi 'ata arama sınırı' nedenini bekler.
//   * Grup atlama: yalnız '# SKIP' satırını sayan kod tek atlanan TESTİ de grup sayar (veride bir atlanan test + bir atlanan grup var: grup 1 olmalı, 2 değil);
//     yalnız son özetin bölümünü saymayan kod iki koşulu çıktıda 2 sayar (beklenen 1); spec biçiminde '﹣' satırlarının hepsini grup sayan kod 2 der (beklenen 1).
//   * Git ortamı: değişkenleri yalnız GIT_DIR için temizleyen kod GIT_INDEX_FILE ile kirli ağacı temiz okur (kurguda başka index verilir).
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOOL = path.join(ROOT, "tools", "kanit.mjs");
const { ciState, parseSummary, verdict, ATA_SINIRI, temizGitOrtami, GIT_YER_DEGISKENLERI } = await import(pathToFileURL(TOOL).href);

// ---- B 234: ata araması ----
const sha = n => n.toString(16).padStart(40, "0");
const job = (name, conclusion = "success") => ({ name, status: "completed", conclusion });
const GREEN = [job("Test (ubuntu-latest, Node 22)"), job("Test (windows-latest, Node 22)"), job("Uçtan uca (Chromium)"), job("Doğrulama Kapısı"), job("Dağıtım paketi")];
const RED = GREEN.map(item => (item.name.includes("windows") ? job(item.name, "failure") : item));

/** Doğrusal geçmiş: commit 1 en yeni (HEAD), commit n+1 onun atası. files[i]: i'nci commit'in değiştirdiği dosyalar; runs[i]: o commit'in CI işleri. */
function history({ files, runs }) {
  const calls = { gh: 0 };
  const gitFn = (...args) => {
    const key = args.join(" ");
    if (key === "remote get-url origin") return "https://github.com/ceougur/ofis---y-netimi";
    let m = key.match(/^rev-parse ([0-9a-f]{40})\^$/);
    if (m) {
      const n = parseInt(m[1], 16);
      return n + 1 <= files.length ? sha(n + 1) : null;
    }
    m = key.match(/^rev-parse ([0-9a-f]{40})$/);
    if (m) return m[1];
    m = key.match(/^diff-tree --no-commit-id --name-only -r --root ([0-9a-f]{40})$/);
    if (m) return files[parseInt(m[1], 16) - 1] ?? null;
    return null;
  };
  const gh = args => {
    calls.gh += 1;
    const url = args[0];
    let m = url.match(/head_sha=([0-9a-f]{40})/);
    if (m) {
      const n = parseInt(m[1], 16);
      return { workflow_runs: runs[n - 1] ? [{ id: n, path: ".github/workflows/ci.yml", name: "CI", run_number: 1000 + n, event: "push", html_url: "u", status: "completed", conclusion: "success" }] : [] };
    }
    m = url.match(/runs\/(\d+)\/jobs/);
    return { jobs: runs[Number(m[1]) - 1] };
  };
  return { gitFn, gh, calls };
}

describe("B 234 — yalnız belge commit'inde hüküm koşusu olan İLK atadan; 30 adım sınırı yok", () => {
  it("31 ardışık yalnız belge commit'i → hüküm 32. commit'in (kod, koşusu YEŞİL) koşusundan; daha eski KIRMIZI ata okunmaz", () => {
    const docs = Array.from({ length: 31 }, (_, i) => (i % 2 ? "CLAUDE.md" : "docs/2.5.3-IS-LISTESI.md"));
    const files = [...docs, "tools/kanit.mjs", "server/app.mjs"];
    const runs = [...docs.map(() => null), GREEN, RED];
    const { gitFn, gh } = history({ files, runs });
    const result = ciState(sha(1), { gh, gitFn });
    assert.equal(result.result, "YEŞİL", result.reason);
    assert.equal(result.from, sha(32));
    assert.match(result.reason, /yalnız belge değişti; hüküm 0000000 koşusundan/);
  });
  it("çok uzun belge zincirinde de (300) ilk koşulu ata bulunur", () => {
    const files = [...Array.from({ length: 300 }, () => "docs/devir/2.5.3-DEVAM/p00-rapor.md"), "server/app.mjs"];
    const runs = [...files.slice(0, 300).map(() => null), RED];
    const { gitFn, gh } = history({ files, runs });
    const result = ciState(sha(1), { gh, gitFn });
    assert.equal(result.result, "KIRMIZI");
    assert.equal(result.from, sha(301));
  });
  it("arama sınırına varınca BELİRSİZ ve nedeni yazılır (asla YEŞİL değil); varsayılan sınır 30'dan büyük", () => {
    assert.ok(ATA_SINIRI >= 300, `ATA_SINIRI ${ATA_SINIRI}`);
    const files = [...Array.from({ length: 6 }, () => "CLAUDE.md"), "server/app.mjs"];
    const runs = [null, null, null, null, null, null, GREEN];
    const { gitFn, gh, calls } = history({ files, runs });
    const result = ciState(sha(1), { gh, gitFn, ataSiniri: 5 });
    assert.equal(result.result, "BELİRSİZ");
    assert.match(result.reason, /5 ardışık commit'te koşusu olan ata bulunamadı \(ata arama sınırı 5\)/);
    assert.equal(calls.gh, 6, "commit'in kendisi + 5 ata sorgulandı");
    assert.equal(ciState(sha(1), { gh, gitFn, ataSiniri: 6 }).result, "YEŞİL", "sınır yetince hüküm atadan");
  });
  it("zincirde kod commit'i koşusuz ise ata kullanılmaz (BELİRSİZ, eski davranış)", () => {
    const files = ["CLAUDE.md", "server/app.mjs", "server/app.mjs"];
    const { gitFn, gh } = history({ files, runs: [null, null, GREEN] });
    const result = ciState(sha(1), { gh, gitFn });
    assert.equal(result.result, "BELİRSİZ");
    assert.doesNotMatch(result.reason, /arama sınırı/);
  });
});

// ---- B 265: grup (describe) düzeyinde atlama ----
// Örnek çıktılar node 22'nin gerçek TAP / spec biçiminden (bir atlanan grup, bir atlanan test, bir TODO, bir iç atlanan grup YOK — sayılar ayırt edici).
const TAP = [
  "TAP version 13",
  "# Subtest: v2.5.1 karşılaştırması",
  "ok 1 - v2.5.1 karşılaştırması # SKIP v2.5.1 etiketi yok",
  "  ---",
  "  duration_ms: 0.3",
  "  type: 'suite'",
  "  ...",
  "# Subtest: koşan",
  "    # Subtest: y1",
  "    ok 1 - y1",
  "      ---",
  "      duration_ms: 0.2",
  "      type: 'test'",
  "      ...",
  "    # Subtest: y2 atla",
  "    ok 2 - y2 atla # SKIP neden",
  "      ---",
  "      duration_ms: 0.1",
  "      type: 'test'",
  "      ...",
  "    1..2",
  "ok 2 - koşan",
  "  ---",
  "  duration_ms: 1.3",
  "  type: 'suite'",
  "  ...",
  "1..2",
  "# tests 2",
  "# suites 2",
  "# pass 1",
  "# fail 0",
  "# cancelled 0",
  "# skipped 1",
  "# todo 0",
  "# duration_ms 50",
  "",
].join("\n");
const SPEC = ["﹣ v2.5.1 karşılaştırması (0.3ms) # v2.5.1 etiketi yok", "▶ koşan", "  ✔ y1 (0.2ms)", "  ﹣ y2 atla (0.1ms) # neden", "✔ koşan (1.5ms)", "ℹ tests 2", "ℹ suites 2", "ℹ pass 1", "ℹ fail 0", "ℹ cancelled 0", "ℹ skipped 1", "ℹ todo 0", "ℹ duration_ms 45", ""].join("\n");

// İç içe node:test: üst koşucunun NODE_TEST_CONTEXT değişkeni alt koşuya geçerse alt süreç dosyaları koşmaz ("run() is being called recursively").
const childEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== "NODE_TEST_CONTEXT"));

describe("B 265 — atlanan grup (describe) görülür, hüküm BELİRSİZ", () => {
  it("TAP: atlanan grup sayılır, atlanan test ikinci kez sayılmaz", () => {
    assert.deepEqual(parseSummary(TAP), { bicim: "node:test", toplam: 2, gecen: 1, basarisiz: 0, iptal: 0, atlanan: 2, atlanan_grup: 1 });
  });
  it("spec (Windows CI biçimi): '﹣' satırları − skipped = grup", () => {
    assert.deepEqual(parseSummary(SPEC), { bicim: "node:test", toplam: 2, gecen: 1, basarisiz: 0, iptal: 0, atlanan: 2, atlanan_grup: 1 });
  });
  it("aynı çıktıda iki koşu: yalnız SON özetin bölümü sayılır", () => {
    const twice = `${TAP}\n${TAP}`;
    assert.equal(parseSummary(twice).atlanan_grup, 1);
    const firstOnly = `${TAP}\n# tests 3\n# pass 3\n# fail 0\n# skipped 0\n`;
    assert.equal(parseSummary(firstOnly).atlanan_grup, undefined, "ikinci koşuda atlama yok");
  });
  it("hüküm: çıkış 0 ve başarısız yok ama grup atlandıysa BELİRSİZ (GEÇTİ değil); atlanan grup yoksa eski hüküm aynen", () => {
    const result = verdict({ exitCode: 0, summary: parseSummary(TAP) });
    assert.equal(result.hukum, "BELİRSİZ");
    assert.match(result.neden, /1 test grubu \(describe\) atlandı/);
    const noGroup = TAP.replace("ok 1 - v2.5.1 karşılaştırması # SKIP v2.5.1 etiketi yok", "ok 1 - v2.5.1 karşılaştırması");
    const plain = parseSummary(noGroup);
    assert.equal(plain.atlanan_grup, undefined);
    assert.deepEqual(verdict({ exitCode: 0, summary: plain }), { hukum: "GEÇTİ", neden: "1 atlanan/todo" });
    assert.equal(verdict({ exitCode: 1, summary: { ...parseSummary(TAP), basarisiz: 1 } }).hukum, "BAŞARISIZ", "başarısızlık önce gelir");
  });
  it("gerçek node:test koşusu: atlanan grup kanıt kaydında BELİRSİZ, çıkış 1, atlanan sayıda görünür", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-grup-"));
    try {
      const file = path.join(dir, "grup.test.mjs");
      writeFileSync(file, 'import { describe, it } from "node:test";\ndescribe("atlanan grup", { skip: "etiket yok" }, () => { it("a", () => {}); it("b", () => {}); });\ndescribe("koşan", () => { it("c", () => {}); });\n');
      const out = spawnSync(process.execPath, [TOOL, "kos", "grup-atlama", "--", process.execPath, "--test", file], { cwd: dir, encoding: "utf8", env: { ...childEnv(), KANIT_DIR: path.join(dir, "kanit") } });
      assert.equal(out.status, 1, out.stdout + out.stderr);
      assert.match(out.stdout, /\[kanit\] grup-atlama: BELİRSİZ \(1 test grubu \(describe\) atlandı/);
      assert.match(out.stdout, /1\/1 geçti, 0 başarısız, 0 iptal, 1 atlanan/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ---- B 139: yayın kapısı git ortam değişkenleriyle başka depoyu okumaz ----
// Testin kendi git'i aracın temizleyicisine dayanmaz (eski kodda o işlev yok; ders 54: teste ana deponun git değişkeni verilmez).
const ownEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
const cleanGit = (cwd, ...args) => spawnSync("git", args, { cwd, encoding: "utf8", env: { ...ownEnv(), GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" } });
const rootHead = cleanGit(ROOT, "rev-parse", "HEAD");
const rootIsRepo = rootHead.status === 0;

describe("B 139 — yayın kapısının git'i deponun yerini değiştiren ortam değişkenlerini almaz", () => {
  it("temizGitOrtami deponun yerini değiştiren değişkenleri siler, öbürlerini korur", () => {
    const env = temizGitOrtami({ GIT_DIR: "/x/.git", GIT_WORK_TREE: "/x", GIT_INDEX_FILE: "/x/i", git_dir: "/y", GIT_AUTHOR_NAME: "a", PATH: "/bin", HUKUK_LICENSE_URL: "http://127.0.0.1:9" });
    assert.deepEqual(env, { GIT_AUTHOR_NAME: "a", PATH: "/bin", HUKUK_LICENSE_URL: "http://127.0.0.1:9" });
    for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) assert.ok(GIT_YER_DEGISKENLERI.includes(key), key);
  });
  it("GIT_DIR / GIT_WORK_TREE / GIT_INDEX_FILE başka depoyu gösterirken kapı yine KENDİ deposunun HEAD'ini ve YAPIM AŞAMASI listesini okur", { skip: !rootIsRepo && "depo git'siz kopya (git worktree kopyasında koşar)" }, () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "kanit-gitortam-"));
    try {
      assert.equal(cleanGit(dir, "init", "-q").status, 0);
      writeFileSync(path.join(dir, "baska.txt"), "başka depo\n");
      assert.equal(cleanGit(dir, "add", "baska.txt").status, 0);
      assert.equal(cleanGit(dir, "commit", "-q", "-m", "baska").status, 0);
      const other = cleanGit(dir, "rev-parse", "HEAD").stdout.trim();
      assert.notEqual(other, rootHead.stdout.trim());
      const code = `const k = await import(${JSON.stringify(pathToFileURL(TOOL).href)});
let seen = null;
const g = k.releaseGate({ ciFn: head => { seen = head; return { result: "YEŞİL", reason: "", runs: [], commit: head }; } });
const y = k.yapimAsamasiGate();
console.log(JSON.stringify({ seen, yapim: y.problems.filter(p => /commit'ten okunamadı/.test(p)) }));`;
      const env = { ...process.env, GIT_DIR: path.join(dir, ".git"), GIT_WORK_TREE: dir, GIT_INDEX_FILE: path.join(dir, ".git", "index"), HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
      const out = spawnSync(process.execPath, ["--input-type=module", "-e", code], { cwd: ROOT, encoding: "utf8", env });
      assert.equal(out.status, 0, out.stderr);
      const result = JSON.parse(out.stdout.trim().split(/\r?\n/).pop());
      // İkisi birlikte: eski kodda farkta hem başka deponun HEAD'i hem 'commit'ten okunamadı' görünür.
      assert.deepEqual(result, { seen: rootHead.stdout.trim(), yapim: [] }, "kapı başka deponun HEAD'ini / YAPIM AŞAMASI listesini okudu");
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
  });
});
