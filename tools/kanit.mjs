// Kanıt kaydı (10.10.2026; CLAUDE.md → "Geçmiş test hatalarından dersler" 1, 2, 4, 16). Bir testin "geçti" sayılması için
// gerçek çıkış kodu + sayılar okunur ve depoya yazılır; ajan ya da insan beyanı kanıt değildir.
//
//   node tools/kanit.mjs kos <ad> [--sure <dk>] -- <komut> [arg…]   komutu koşar; docs/kanit/<gün>/<ad>.json + ham çıktı
//   node tools/kanit.mjs ci [commit]                                  o commit'in GitHub CI işlerini okur (gh gerekir)
//   node tools/kanit.mjs ozet [klasör]                                kayıtların tablosu; biri bile geçmediyse çıkış 1
//   node tools/kanit.mjs kapi <klasör> --commit <sha> --beklenen a,b,… [--ayni-sayi önek] [--atlanan-yok önek] [--parca önek:N]
//                                     CI'nin "Doğrulama Kapısı" işi: bütün kayıtlar bu commit'te GEÇTİ, beklenenlerin hepsi var,
//                                     aynı önekli kayıtlar (Linux/Windows npm test) aynı sayıda test koştu, needs işleri başarılı;
//                                     --parca: N parçaya bölünmüş npm test, her platformda depodaki BÜTÜN test dosyalarını bir kez koştu
//   node tools/kanit.mjs durum [--hook]                               makine durumu: değişmiş dosya, gönderilmemiş commit, CI;
//                                     --hook: Claude Code Stop kancası (durum yeşil değilse bir kez durdurur, durumu yanıta dayatır)
//
// Hüküm: GEÇTİ yalnız çıkış 0 + tanınan özet + başarısız 0 + iptal 0 + en az 1 test. Çıkış 0 ama özet yoksa BELİRSİZ; çıkış 0 ama
// özette başarısız varsa (ya da tersi) ÇELİŞKİ — ikisi de geçmedi sayılır. Zaman aşımı/sinyal YARIDA.
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

// ROOT: aracın kendi deposu (imzalı paket kapısı onu denetler). WORK: aracın ÇAĞRILDIĞI klasörün deposu — kos komutu orada koşar, commit
// ve kirli dosya oradan okunur (10.10.2026: ana depodaki araç başka bir worktree'den çağrılınca komut ana depoda koşmuş, kayıt ana deponun
// commit'ini yazmıştı — doğrulama yanlış kodu koştu; kayıttaki commit alanı sayesinde fark edildi).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GZIP_OVER = 1024 * 1024;

// Birleşik tur 7 (DK-B6 DÜŞÜK-3): yerine koyma nesneleri (`git replace`) okunmaz — `git replace <dolu listenin blob'u> <boş liste>` + skip-worktree ile commit'teki
// YAPIM AŞAMASI listesi boş görünüp çalışma ağacı temiz kalıyordu (yayın kapısı geçiyordu). Kapı her zaman commit'in GERÇEK nesnelerini okur.
// 2.5.3 P00 (B 139; 2.5.0 birleşik tur 7 dar kontrolü DÜŞÜK-2): yayın kapısı git ortam değişkenleriyle (GIT_DIR / GIT_WORK_TREE / GIT_INDEX_FILE …) çağrılınca
// git `cwd`yi yok sayıp BAŞKA deponun HEAD'ini, durumunu ve YAPIM AŞAMASI listesini okuyordu. Kapının git'i depoyu yalnız kendi yolundan bulur: deponun yerini
// değiştiren değişkenler alt sürece geçmez (yalnız kapı; `kos`un koştuğu komutun ortamı değişmez — mutasyon araçları kopyaya bilerek GIT_DIR verir).
export const GIT_YER_DEGISKENLERI = ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR", "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES", "GIT_NAMESPACE"];
export const temizGitOrtami = (env = process.env) => Object.fromEntries(Object.entries(env).filter(([key]) => !GIT_YER_DEGISKENLERI.includes(key.toUpperCase())));
export const gitIn = (cwd, { temizOrtam = false } = {}) => (...args) => {
  try {
    return execFileSync("git", ["--no-replace-objects", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], ...(temizOrtam ? { env: temizGitOrtami() } : {}) }).trim();
  } catch {
    return null;
  }
};
const kapiGit = () => gitIn(ROOT, { temizOrtam: true });
const WORK = (() => {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: process.cwd(), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || process.cwd();
  } catch {
    return process.cwd();
  }
})();
const git = gitIn(WORK);
const KANIT = process.env.KANIT_DIR ? path.resolve(process.env.KANIT_DIR) : path.join(WORK, "docs", "kanit");

const last = (text, regex) => {
  let match = null;
  for (const m of text.matchAll(regex)) match = m;
  return match;
};

// 2.5.3 P00 (B 265; ana oturum mutant koşusu D BM-UD4586E-MUT): grup (describe) düzeyinde atlama node özetinin "# skipped" sayısına GİRMEZ — grubun testleri
// hiç koşmaz, toplamdan da düşer (git'siz kopyada v2.5.1 grupları atlanınca 75 → 73 test, araç "0 atlanan" yazdı). Atlanan grup sayısı çıktının kendisinden okunur,
// yalnız SON özete ait bölümde (aynı çıktıda birden çok koşu olabilir): TAP'ta "ok N - ad # SKIP" satırının YAML bloğunda type: 'suite'; spec biçiminde (Windows CI)
// "﹣" satırları atlanan testlerle grupların TOPLAMIDIR, grup = satır sayısı − "skipped".
export function skippedGroups(clean, skipped = 0) {
  const summaries = [...clean.matchAll(/^\s*(?:#|ℹ)\s+tests\s+\d+\s*$/gm)];
  if (!summaries.length) return 0;
  const end = summaries[summaries.length - 1].index;
  const start = summaries.length > 1 ? summaries[summaries.length - 2].index : 0;
  const lines = clean.slice(start, end).split(/\r?\n/);
  if (lines.some(line => /^\s*# Subtest: /.test(line))) {
    let groups = 0;
    for (let i = 0; i < lines.length; i += 1) {
      if (!/^\s*ok \d+ - .*\s#\s*SKIP\b/i.test(lines[i]) || !/^\s*---\s*$/.test(lines[i + 1] || "")) continue;
      for (let j = i + 2; j < lines.length && !/^\s*\.\.\.\s*$/.test(lines[j]); j += 1) {
        if (/^\s*type:\s*'?suite'?\s*$/.test(lines[j])) {
          groups += 1;
          break;
        }
      }
    }
    return groups;
  }
  const marks = lines.filter(line => /^\s*﹣ /.test(line)).length;
  return Math.max(0, marks - skipped);
}

// Projedeki test koşucularının özet satırları. Tanınmayan çıktı BELİRSİZ'dir; buraya biçim eklenmeden "geçti" denmez.
export function parseSummary(text) {
  const clean = text.replace(/\x1b\[[0-9;]*m/g, "");
  const node = {};
  for (const key of ["tests", "suites", "pass", "fail", "cancelled", "skipped", "todo"]) {
    const m = last(clean, new RegExp(`^\\s*(?:#|ℹ)\\s+${key}\\s+(\\d+)\\s*$`, "gm"));
    if (m) node[key] = Number(m[1]);
  }
  if (node.tests !== undefined && node.pass !== undefined && node.fail !== undefined) {
    const grup = skippedGroups(clean, node.skipped ?? 0);
    return { bicim: "node:test", toplam: node.tests, gecen: node.pass, basarisiz: node.fail, iptal: node.cancelled ?? 0, atlanan: (node.skipped ?? 0) + (node.todo ?? 0) + grup, ...(grup ? { atlanan_grup: grup } : {}) };
  }
  // test:kahin-defter (test/bagimsiz/defter/kos.mjs, 2.4.4): kâhinin kendisi atlanan/reddedilen olayı ve yakalanmayan mutasyonu da kırmızı sayar
  // (çıkış 1); burada da başarısıza eklenir, yoksa çıkış 1 + "temiz özet" ÇELİŞKİ olurdu.
  let m = last(clean, /ÖZET: (\d+) denetim, (\d+) fark, (\d+) atlanan olay, (\d+) reddedilen olay, (\d+) yakalanmayan mutasyon/g);
  if (m) {
    const [denetim, fark, atlanan, reddedilen, kacan] = m.slice(1, 6).map(Number);
    return { bicim: "kahin-defter", toplam: denetim, gecen: denetim - fark, basarisiz: fark + atlanan + reddedilen + kacan, iptal: 0, atlanan: 0 };
  }
  m = last(clean, /(\d+) geçti, (\d+) kaldı/g);
  if (m) return { bicim: "senaryo", toplam: Number(m[1]) + Number(m[2]), gecen: Number(m[1]), basarisiz: Number(m[2]), iptal: 0, atlanan: 0 };
  m = last(clean, /(\d+) denetim geçti, (\d+) başarısız/g);
  if (m) return { bicim: "senaryo", toplam: Number(m[1]) + Number(m[2]), gecen: Number(m[1]), basarisiz: Number(m[2]), iptal: 0, atlanan: 0 };
  m = last(clean, /(\d+)\s*\/\s*(\d+) (?:denetim|kontrol) geçti/g);
  if (m) return { bicim: "senaryo", toplam: Number(m[2]), gecen: Number(m[1]), basarisiz: Number(m[2]) - Number(m[1]), iptal: 0, atlanan: 0 };
  m = last(clean, /(\d+) adım başarılı\./g);
  if (m) return { bicim: "e2e-run", toplam: Number(m[1]), gecen: Number(m[1]), basarisiz: 0, iptal: 0, atlanan: 0 };
  // test:mutabakat — tohum başına bir "Tohum n:" satırı ve ardından ✓ ya da ✗ UYUŞMAZLIK.
  const seeds = [...clean.matchAll(/^Tohum \d+: /gm)].length;
  if (seeds) {
    const bad = [...clean.matchAll(/✗ UYUŞMAZLIK/g)].length;
    const good = [...clean.matchAll(/✓ Her işlemden sonra/g)].length;
    return { bicim: "mutabakat", toplam: seeds, gecen: good, basarisiz: bad, iptal: Math.max(0, seeds - good - bad), atlanan: 0 };
  }
  // test:guvenilirlik — "✓ Tohum n · taban …" ya da "✗ …".
  const okSeeds = [...clean.matchAll(/^✓ Tohum \d+ · taban /gm)].length;
  const badSeeds = [...clean.matchAll(/^✗ /gm)].length;
  if (okSeeds || badSeeds) return { bicim: "guvenilirlik", toplam: okSeeds + badSeeds, gecen: okSeeds, basarisiz: badSeeds, iptal: 0, atlanan: 0 };
  m = last(clean, /(\d+)\/(\d+) dosya sözdizimi denetiminden geçti/g);
  if (m) return { bicim: "check", toplam: Number(m[2]), gecen: Number(m[1]), basarisiz: Number(m[2]) - Number(m[1]), iptal: 0, atlanan: 0 };
  return null;
}

// Başarısız testlerin adları, yeri ve hata satırı (10.10.2026). CI günlüğünün tamamı her zaman okunamıyor (GitHub aracı yalnız son 5.000
// satırı veriyor, tam günlük indirmesi bu ortamda ağ politikasıyla kapalı); node:test TAP'ta başarısız test günlüğün ortasında kalır.
// Bu liste çıktının SONUNA, kayda ve kapının özetine yazılır ki hangi testin düştüğü kısa günlükten okunabilsin. En içteki başarısız
// test alınır ("N subtests failed" diyen üst suite değil); tanınmayan biçimde liste boş kalır (özet hükmü değişmez).
export function failedTests(text, limit = 25) {
  const clean = String(text).replace(/\x1b\[[0-9;]*m/g, "").replace(/\r/g, "");
  const lines = clean.split("\n");
  const short = loc => {
    const value = String(loc || "").replace(/^'|'$/g, "").replace(/\\+/g, "/");
    const at = value.lastIndexOf("/test/");
    return at >= 0 ? value.slice(at + 1) : value;
  };
  const out = [];
  // node:test TAP: "<girinti>not ok N - ad" ve ardından YAML bloğu.
  const parents = [];
  for (let i = 0; i < lines.length && out.length < limit; i += 1) {
    const sub = lines[i].match(/^(\s*)# Subtest: (.*)$/);
    if (sub) {
      const depth = sub[1].length;
      while (parents.length && parents[parents.length - 1].depth >= depth) parents.pop();
      parents.push({ depth, name: sub[2].trim() });
      continue;
    }
    const bad = lines[i].match(/^(\s*)not ok \d+ - (.*)$/);
    // "# TODO"/"# SKIP" yönergeli test beklenen başarısızlıktır, sayımda da başarısız değildir.
    if (!bad || /\s#\s*(?:TODO|SKIP)\b/i.test(bad[2])) continue;
    const depth = bad[1].length;
    const field = {};
    if (/^\s*---\s*$/.test(lines[i + 1] || "")) {
      let j = i + 2;
      for (; j < lines.length && !/^\s*\.\.\.\s*$/.test(lines[j]); j += 1) {
        const kv = lines[j].match(/^\s*(location|failureType|error|expected|actual|type):\s?(.*)$/);
        if (!kv) continue;
        if (kv[1] === "error" && /^\|-?$/.test(kv[2].trim())) {
          const body = [];
          for (let k = j + 1; k < lines.length && body.length < 3; k += 1) {
            if (/^\s*[a-zA-Z_]+:\s/.test(lines[k]) && lines[k].search(/\S/) <= lines[j].search(/\S/)) break;
            if (lines[k].trim()) body.push(lines[k].trim());
          }
          field.error = body.join(" · ");
        } else field[kv[1]] = kv[2].trim().replace(/^['"]|['"]$/g, "");
      }
    }
    if (field.failureType === "subtestsFailed" || /^\d+ subtests? failed$/.test(field.error || "")) continue;
    const path_ = parents.filter(item => item.depth < depth).map(item => item.name);
    const name = bad[2].trim();
    if (path_.length && path_[path_.length - 1] === name) path_.pop();
    const extra = field.expected !== undefined && field.actual !== undefined ? ` (beklenen ${field.expected}, gelen ${field.actual})` : "";
    out.push({ ad: [...path_, name].join(" › "), konum: short(field.location), hata: `${field.error || field.failureType || ""}${extra}`.trim() });
  }
  if (out.length) return out;
  // node:test spec: "✖ failing tests:" bölümü — "test at <yer>" + "✖ ad (süre)" + girintili hata.
  const start = lines.findIndex(line => /^✖ failing tests:/.test(line.trim()));
  if (start >= 0) {
    for (let i = start + 1; i < lines.length && out.length < limit; i += 1) {
      const at = lines[i].match(/^test at (.+)$/);
      if (!at) continue;
      const head = (lines[i + 1] || "").match(/^\s*✖ (.+?)(?: \([\d.]+m?s\))?$/);
      if (!head) continue;
      const body = [];
      for (let k = i + 2; k < lines.length && body.length < 2 && !/^test at /.test(lines[k]); k += 1) if (lines[k].trim()) body.push(lines[k].trim());
      if (/^\d+ subtests? failed$/.test(body[0] || "")) continue;
      out.push({ ad: head[1].trim(), konum: short(at[1]), hata: body.join(" · ") });
    }
    if (out.length) return out;
  }
  // Projenin senaryo/mutabakat/güvenilirlik koşucuları: "✗ …" satırları.
  for (const line of lines) {
    const m = line.match(/^\s*✗ (.+)$/);
    if (m) out.push({ ad: m[1].trim().slice(0, 300), konum: "", hata: "" });
    if (out.length >= limit) break;
  }
  return out;
}

// PARÇALI npm test (2.5.5; CLAUDE.md "İŞ SÜRESİ SINIRI": GitHub'da bir iş en çok 360 dakika sürer, Windows test işi 2.5.4'te 226 dakikaydı). Test dosyaları her
// platformda aynı sıraya dizilir (bölü çizgili yol, karakter koduyla) ve sırayla dağıtılır: 1. dosya 1. parçaya, 2. dosya 2. parçaya … — elle tutulan liste yok,
// yeni dosya kendiliğinden girer, adı benzeyen ağır testler parçalara dağılır. Koşan araç (tools/test-parca.mjs) hangi dosyaları koştuğunu "[parca] {…}" satırıyla
// yazar; kapı aynı bölmeyi KENDİ çıkardığı dosya listesinden (git ls-files) yeniden kurup karşılaştırır.
export const parcaDosyalari = (files, no, total) => [...files].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).filter((_, index) => index % total === no - 1);
export const listeOzeti = files => createHash("sha256").update(files.join("\n")).digest("hex");
// İLK satır okunur: koşan araç onu testlerden önce yazar; bir testin kendi çıktısındaki benzer satır parçayı değiştiremez.
export function parseShard(text) {
  const m = String(text).replace(/\x1b\[[0-9;]*m/g, "").match(/^\[parca\] (\{.*\})\s*$/m);
  if (!m) return null;
  try {
    const { no, toplam, dosya, depo, ozet } = JSON.parse(m[1]);
    return [no, toplam, dosya, depo].every(Number.isInteger) && typeof ozet === "string" ? { no, toplam, dosya, depo, ozet } : null;
  } catch {
    return null;
  }
}

export function verdict({ exitCode, signal, timedOut, summary }) {
  if (timedOut || signal) return { hukum: "YARIDA", neden: timedOut ? "zaman aşımı" : `sinyal ${signal}` };
  if (!summary) return { hukum: exitCode === 0 ? "BELİRSİZ" : "BAŞARISIZ", neden: "özet satırı tanınmadı" };
  const bad = summary.basarisiz > 0 || summary.iptal > 0;
  if (exitCode === 0 && bad) return { hukum: "ÇELİŞKİ", neden: `çıkış 0 ama özet: ${summary.basarisiz} başarısız, ${summary.iptal} iptal` };
  if (exitCode !== 0 && !bad) return { hukum: "ÇELİŞKİ", neden: `özet temiz ama çıkış ${exitCode}` };
  if (exitCode !== 0) return { hukum: "BAŞARISIZ", neden: `çıkış ${exitCode}; ${summary.basarisiz} başarısız, ${summary.iptal} iptal` };
  if (!summary.toplam) return { hukum: "BELİRSİZ", neden: "hiç test koşmadı" };
  // B 265 / ders 2: atlanan grubun testleri koşmadı ve sayıya girmedi — kaç test eksik bilinmez; GEÇTİ denmez.
  if (summary.atlanan_grup) return { hukum: "BELİRSİZ", neden: `${summary.atlanan_grup} test grubu (describe) atlandı — içindeki testler koşmadı ve toplama girmedi` };
  return { hukum: "GEÇTİ", neden: summary.atlanan ? `${summary.atlanan} atlanan/todo` : "" };
}

function environment() {
  const status = git("status", "--porcelain");
  const lines = status === null ? null : status.split("\n").filter(Boolean);
  return {
    commit: git("rev-parse", "HEAD"),
    dal: git("rev-parse", "--abbrev-ref", "HEAD"),
    // kirli: izlenen dosyada değişiklik (koşulan kod commit'ten farklı); izlenmeyen: yeni dosyalar (ör. önceki adımın artığı).
    kirli: lines === null ? null : lines.filter(line => !line.startsWith("??")).length,
    izlenmeyen: lines === null ? null : lines.filter(line => line.startsWith("??")).length,
    platform: `${process.platform} ${os.release()} ${process.arch}`,
    node: process.version,
    cpu: os.cpus().length,
    bellek_gb: Math.round(os.totalmem() / 2 ** 30),
  };
}

// Komut KABUKSUZ çalıştırılır: Windows'ta shell: true argümanları kaçışsız birleştirir (boşluklu argüman bölünür; CI koşu 474,
// 180a8a5, Windows Node 24). Windows'ta npm/npx birer .cmd dosyasıdır ve kabuksuz çalışmaz; onlar bu Node'un kendi npm-cli.js /
// npx-cli.js'iyle çalıştırılır. Başka .cmd/.bat komutu güvenle çalıştırılamaz, açıkça reddedilir.
export function resolveCommand(command, { platform = process.platform, execPath = process.execPath, env = process.env, exists = existsSync } = {}) {
  const [file, ...args] = command;
  if (!file) return { error: "komut yok" };
  if (platform !== "win32") return { file, args };
  const base = path.win32.basename(file).toLowerCase().replace(/\.(cmd|bat|exe)$/, "");
  if (base === "node") return { file: execPath, args };
  if (base === "npm" || base === "npx") {
    const candidates = [
      base === "npm" && env.npm_execpath && /npm-cli\.js$/i.test(env.npm_execpath) ? env.npm_execpath : null,
      path.win32.join(path.win32.dirname(execPath), "node_modules", "npm", "bin", `${base}-cli.js`),
    ].filter(Boolean);
    const cli = candidates.find(item => exists(item));
    if (!cli) return { error: `${base}-cli.js bulunamadı (${candidates.join(", ")}); komut kabuksuz çalıştırılamadı` };
    return { file: execPath, args: [cli, ...args] };
  }
  if (/\.(cmd|bat)$/i.test(file)) return { error: `${file}: Windows'ta .cmd/.bat komutu kabuksuz çalıştırılamaz` };
  return { file, args };
}

async function run(name, command, minutes) {
  if (!name || !command.length) throw new Error("kullanım: kos <ad> [--sure <dk>] -- <komut> [arg…]");
  const day = new Date().toISOString().slice(0, 10);
  const dir = path.join(KANIT, day);
  // Ad alt klasör içerebilir (ör. 244-m30/test-senaryo): klasör komuttan ÖNCE açılır; yoksa komut bitince kayıt ENOENT ile yazılamıyor, sonuç
  // kayboluyordu (22.10.2026, madde 30).
  mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
  const env = environment();
  const started = new Date();
  const chunks = [];
  const target = resolveCommand(command);
  let timedOut = false;
  let timer = null;
  const { exitCode, signal } = target.error
    ? (chunks.push(Buffer.from(`[kanit] başlatılamadı: ${target.error}\n`)), { exitCode: null, signal: null })
    : await new Promise(resolve => {
        const child = spawn(target.file, target.args, { cwd: process.cwd(), env: process.env });
        if (minutes) timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, minutes * 60_000);
        for (const stream of [child.stdout, child.stderr]) {
          stream.on("data", data => {
            chunks.push(data);
            process.stdout.write(data);
          });
        }
        child.on("error", error => {
          chunks.push(Buffer.from(`\n[kanit] başlatılamadı: ${error.message}\n`));
          resolve({ exitCode: null, signal: null });
        });
        child.on("close", (code, sig) => resolve({ exitCode: code, signal: sig }));
      });
  if (timer) clearTimeout(timer);
  const raw = Buffer.concat(chunks);
  const summary = parseSummary(raw.toString("utf8"));
  const result = verdict({ exitCode, signal, timedOut, summary });
  const failures = result.hukum === "GEÇTİ" ? [] : failedTests(raw.toString("utf8"));
  const parca = parseShard(raw.toString("utf8"));
  const logName = raw.length > GZIP_OVER ? `${name}.log.gz` : `${name}.log`;
  writeFileSync(path.join(dir, logName), raw.length > GZIP_OVER ? gzipSync(raw) : raw);
  const record = {
    ad: name,
    komut: command.join(" "),
    ...env,
    basladi: started.toISOString(),
    sure_sn: Math.round((Date.now() - started.getTime()) / 100) / 10,
    cikis_kodu: exitCode,
    sinyal: signal,
    zaman_asimi: timedOut,
    ozet: summary,
    ...(parca ? { parca } : {}),
    ...result,
    basarisiz_testler: failures,
    ham_cikti: path.relative(WORK, path.join(dir, logName)).split(path.sep).join("/"),
    klasor: WORK,
    ham_cikti_sha256: createHash("sha256").update(raw).digest("hex"),
    ham_cikti_bayt: raw.length,
  };
  writeFileSync(path.join(dir, `${name}.json`), `${JSON.stringify(record, null, 2)}\n`);
  if (failures.length) {
    console.log(`\n[kanit] başarısız testler (${failures.length}${failures.length >= 25 ? "+" : ""}):`);
    for (const item of failures) console.log(`  ✖ ${item.ad}${item.konum ? ` [${item.konum}]` : ""}${item.hata ? ` — ${item.hata}` : ""}`);
  }
  const s = summary ? `${summary.gecen}/${summary.toplam} geçti, ${summary.basarisiz} başarısız, ${summary.iptal} iptal, ${summary.atlanan} atlanan` : "özet yok";
  console.log(`\n[kanit] ${name}: ${result.hukum}${result.neden ? ` (${result.neden})` : ""} · çıkış ${exitCode} · ${s} · commit ${env.commit?.slice(0, 7)}${env.kirli ? ` +${env.kirli} değişmiş dosya` : ""}${env.izlenmeyen ? ` +${env.izlenmeyen} izlenmeyen` : ""} · ${env.platform} · Node ${env.node}`);
  return result.hukum === "GEÇTİ" ? 0 : 1;
}

function summaryOf(dir) {
  const target = dir ? path.resolve(dir) : path.join(KANIT, new Date().toISOString().slice(0, 10));
  const records = readdirSync(target).filter(name => name.endsWith(".json")).map(name => JSON.parse(readFileSync(path.join(target, name), "utf8")));
  if (!records.length) {
    console.log(`${target}: kayıt yok — BELİRSİZ`);
    return 1;
  }
  for (const r of records.sort((a, b) => a.basladi.localeCompare(b.basladi))) {
    const s = r.ozet ? `${r.ozet.gecen}/${r.ozet.toplam}` : "-";
    console.log(`${r.hukum.padEnd(9)} ${r.ad.padEnd(34)} ${s.padStart(11)}  çıkış ${String(r.cikis_kodu).padEnd(4)} ${r.commit?.slice(0, 7)}${r.kirli ? "*" : " "} ${r.platform.split(" ")[0]} ${r.node}  ${r.neden || ""}`);
  }
  const bad = records.filter(r => r.hukum !== "GEÇTİ");
  console.log(`\n${records.length} kayıt: ${records.length - bad.length} GEÇTİ, ${bad.length} geçmedi${bad.length ? ` (${bad.map(r => `${r.ad}: ${r.hukum}`).join(", ")})` : ""}.`);
  return bad.length ? 1 : 0;
}

// GitHub CI (yalnız ci.yml koşuları): bir commit ancak bütün koşuları bitmiş, bütün işleri "success" ve içlerinde
// "Doğrulama Kapısı" işi varsa YEŞİL'dir. Atlanan iş (ör. test kırmızıyken "Dağıtım paketi") yeşil sayılmaz; kapısı olmayan
// (eski) commit YEŞİL değildir. gh okunamazsa BELİRSİZ.
export const GATE_JOB = "Doğrulama Kapısı";
const CI_WORKFLOW = ".github/workflows/ci.yml";
// Yalnız belge (kullanıcı kararı 13.10.2026: "sadece doküman/plan değiştiğinde CI testleri koşmasın, sadece gerçek kod değiştiğinde çalışsın").
// ci.yml'deki push "paths-ignore" listesiyle AYNI olmalı (test/kanit-araci.test.mjs denetler). Yalnız hiçbir testin ya da aracın okumadığı
// belgeler: plan/kanıt/kılavuz belgelerini testler okuduğu için onlar listede YOK. PR koşusu (master'a) her zaman tamdır.
// 2.5.3 P00 (BAŞ MİMAR KARARI 12.12.2026; plan 'BELGE_YOLLARI += docs/2.5.3-IS-LISTESI.md ve -KAYIT.md'): sürüm iş listeleri GENEL DESENLE — her yeni sürümde kod
// değişikliği + CI gerekmesin. Desen GitHub'ın paths-ignore sözdiziminin yalnız şu alt kümesi: `*` (bölü dışında her şey), `**` (her şey), `[0-9]` (tek karakter sınıfı);
// başka özel karakter (`?`, `+`, `!`) GitHub'da başka anlama geldiği için KULLANILMAZ (belgeDeseni hata verir). Eşleyici ci.yml ile aynı anlamı taşır (test denetler).
export const BELGE_YOLLARI = ["CLAUDE.md", "docs/GECMIS-KARARLAR.md", "docs/DURUM-VE-DEVAM.md", "docs/[0-9]*-IS-LISTESI.md", "docs/[0-9]*-IS-LISTESI-KAYIT.md", "docs/devir/**", "docs/erp/**", "docs/fatura/**", "docs/pazarlama/**"];
export function belgeDeseni(pattern) {
  let out = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === "*" && pattern[i + 1] === "*") {
      out += ".*";
      i += 1;
    } else if (ch === "*") out += "[^/]*";
    else if (ch === "[") {
      const close = pattern.indexOf("]", i);
      const body = close > i ? pattern.slice(i + 1, close) : "";
      if (!/^(?:[0-9a-zA-Z](?:-[0-9a-zA-Z])?)+$/.test(body)) throw new Error(`belge deseni desteklenmiyor: ${pattern}`);
      out += `[${body}]`;
      i = close;
    } else if ("?+!]".includes(ch)) throw new Error(`belge deseni desteklenmiyor: ${pattern}`);
    else out += ch.replace(/[.^$(){}|\\/]/g, "\\$&");
  }
  return new RegExp(`^${out}$`);
}
const BELGE_DESENLERI = BELGE_YOLLARI.map(belgeDeseni);
export const yalnizBelge = files => files.length > 0 && files.every(file => BELGE_DESENLERI.some(re => re.test(file)));
const changedFiles = (gitFn, sha) => {
  const out = gitFn("diff-tree", "--no-commit-id", "--name-only", "-r", "--root", sha);
  return out === null || out === undefined ? null : String(out).split(/\r?\n/).filter(Boolean);
};

function repoSlug(gitFn = git) {
  const remote = gitFn("remote", "get-url", "origin") || "";
  return remote.replace(/\.git$/, "").match(/github\.com[/:]([^/]+\/[^/]+)$/)?.[1] || null;
}

const ghCli = args => JSON.parse(execFileSync("gh", ["api", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 30_000 }));

// 2.5.3 P00 (B 234): ata araması 30 adımla sınırlıydı — 30'dan çok ardışık yalnız belge commit'inden sonra hüküm 'BELİRSİZ' (11.12.2026'da görüldü, ata elle
// bulundu). Arama artık koşusu olan ilk ataya kadar sürer; her adım bir git + bir GitHub sorgusu, liste tutulmaz. Üst sınır yalnız kopuk / bozuk geçmişe karşı:
// sınıra varınca hüküm BELİRSİZ ve nedeni yazılır (asla kendiliğinden YEŞİL değil).
export const ATA_SINIRI = 500;
export function ciState(sha, { gh = ghCli, gitFn = git, ataSiniri = ATA_SINIRI } = {}) {
  const commit = gitFn("rev-parse", sha || "HEAD") || sha;
  const own = ciStateOf(commit, { gh, gitFn });
  if (own.runs.length || own.result !== "BELİRSİZ" || !/koşusu yok/.test(own.reason)) return own;
  // Koşu yok: commit yalnız belge değiştirdiyse (ci.yml paths-ignore) hüküm, koşusu olan en yakın ata commit'ten okunur; aradaki
  // her commit de yalnız belge olmalı. Belirlenemezse BELİRSİZ kalır (asla kendiliğinden YEŞİL değil).
  let cursor = commit;
  for (let step = 0; ; step += 1) {
    if (step >= ataSiniri) return { ...own, reason: `${own.reason} · yalnız belge değişen ${ataSiniri} ardışık commit'te koşusu olan ata bulunamadı (ata arama sınırı ${ataSiniri})` };
    const files = changedFiles(gitFn, cursor);
    if (!files || !yalnizBelge(files)) return own;
    const parent = gitFn("rev-parse", `${cursor}^`);
    if (!parent) return own;
    const base = ciStateOf(parent, { gh, gitFn });
    if (base.runs.length || base.result !== "BELİRSİZ" || !/koşusu yok/.test(base.reason)) {
      return { ...base, commit, reason: [base.reason, `yalnız belge değişti; hüküm ${String(parent).slice(0, 7)} koşusundan`].filter(Boolean).join(" · "), from: parent };
    }
    cursor = parent;
  }
}

function ciStateOf(commit, { gh, gitFn }) {
  const repo = repoSlug(gitFn);
  if (!commit || !repo) return { commit, result: "BELİRSİZ", reason: "commit ya da GitHub deposu bulunamadı", runs: [] };
  let runs;
  try {
    runs = gh([`repos/${repo}/actions/runs?head_sha=${commit}&per_page=50`]).workflow_runs.filter(run => run.path === CI_WORKFLOW);
    for (const run of runs) run.jobs = gh([`repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`]).jobs;
  } catch (error) {
    return { commit, result: "BELİRSİZ", reason: `GitHub okunamadı: ${String(error.stderr || error.message).trim().split("\n")[0]}`, runs: [] };
  }
  if (!runs.length) return { commit, result: "BELİRSİZ", reason: "bu commit için CI koşusu yok (gönderilmemiş olabilir)", runs: [] };
  let pending = 0;
  let red = 0;
  let gate = false;
  for (const run of runs) {
    // Koşu sürerken sonraki işler (ör. kapı, "Dağıtım paketi") henüz listede olmayabilir; bitmemiş koşu hiçbir zaman yeşil değildir.
    if (run.status !== "completed") pending += 1;
    for (const job of run.jobs) {
      if (job.status !== "completed") pending += 1;
      else if (job.conclusion !== "success") red += 1;
      else if (job.name === GATE_JOB) gate = true;
    }
  }
  const result = red ? "KIRMIZI" : pending ? "BEKLİYOR" : gate ? "YEŞİL" : "KIRMIZI";
  const reason = red ? `${red} iş yeşil değil` : pending ? `${pending} iş/koşu sürüyor` : gate ? "" : `"${GATE_JOB}" işi yok`;
  return { commit, result, reason, runs: runs.map(run => ({ name: run.name, number: run.run_number, event: run.event, url: run.html_url, status: run.status, conclusion: run.conclusion, jobs: run.jobs.map(job => ({ name: job.name, status: job.status, conclusion: job.conclusion, minutes: jobMinutes(job) })) })) };
}

// İŞ SÜRESİ SINIRI (kullanıcı 22.12.2026; CLAUDE.md): GitHub'da bir iş en çok 360 dakika sürer, sınıra takılan iş kapıyı programla ilgisi olmadan kırmızıya düşürür. 240 dakikayı aşan iş hükmü
// DEĞİŞTİRMEZ, yalnız uyarılır: takılmadan kısaltılır ya da bölünür. Süren işte geçen süre okunur (son = şimdi).
export const IS_SURESI_UYARI_DK = 240;
export function jobMinutes(job, now = Date.now()) {
  const start = Date.parse(job.started_at || "");
  const end = job.status === "completed" ? Date.parse(job.completed_at || "") : now;
  return Number.isFinite(start) && Number.isFinite(end) && end >= start ? Math.floor((end - start) / 60_000) : null;
}
export const longJobs = state => state.runs.flatMap(run => run.jobs.filter(job => job.minutes > IS_SURESI_UYARI_DK).map(job => ({ run: run.number, name: job.name, minutes: job.minutes })));

function printCi(state) {
  for (const run of state.runs) {
    console.log(`${run.name} #${run.number} (${run.event}) ${run.status}/${run.conclusion ?? "-"}  ${run.url}`);
    for (const job of run.jobs) console.log(`  ${(job.status !== "completed" ? "BEKLİYOR" : job.conclusion === "success" ? "YEŞİL" : `KIRMIZI (${job.conclusion})`).padEnd(22)} ${job.name}${job.minutes === null || job.minutes === undefined ? "" : ` · ${job.minutes} dk`}`);
  }
  for (const job of longJobs(state)) console.log(`\nUYARI: "${job.name}" ${job.minutes} dakika sürdü (#${job.run}); GitHub'ın iş başına sınırı 360 dakika. ${IS_SURESI_UYARI_DK} dakikayı aşan iş takılmadan kısaltılır ya da bölünür.`);
  console.log(`\n${String(state.commit).slice(0, 7)}: CI ${state.result}${state.reason ? ` (${state.reason})` : ""}`);
}

// --bekle: koşu sürüyorsa ya da push'tan hemen sonra koşu henüz oluşmadıysa beklenir; GitHub okunamıyorsa beklenmez (BELİRSİZ).
export const shouldWait = state => state.result === "BEKLİYOR" || (state.result === "BELİRSİZ" && !state.runs.length && /koşusu yok/.test(state.reason));

async function ciCommand(sha, waitMinutes) {
  const until = Date.now() + waitMinutes * 60_000;
  let state = ciState(sha);
  while (shouldWait(state) && Date.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 30_000));
    state = ciState(sha);
  }
  printCi(state);
  return state.result === "YEŞİL" ? 0 : 1;
}

// CI'nin "Doğrulama Kapısı" işi. Kayıtlar test işlerinin yüklediği kanıt dosyalarıdır (tools/kanit.mjs kos); işlerin kendi
// sonuçları (needs) ayrıca okunur. Çıkış kodu ile kayıt çelişirse, bir platform eksik ya da az test koştuysa kapı kırmızıdır.
// shards ({ prefix, total, files }): parçalı npm test — files kapının kendi çıkardığı test dosyaları. Kayıt adı "<önek><parça no>-<platform>".
function shardProblems(records, { prefix, total, files }) {
  const problems = [];
  if (!Number.isInteger(total) || total < 2) return [`${prefix}*: parça sayısı okunamadı (${total})`];
  if (!files?.length) return [`${prefix}*: depodaki test dosyaları okunamadı — tamlık denetlenemedi`];
  const lists = Array.from({ length: total }, (_, index) => parcaDosyalari(files, index + 1, total));
  const covered = lists.flat();
  if (covered.length !== files.length || new Set(covered).size !== files.length || files.some(file => !covered.includes(file))) problems.push(`${prefix}*: ${total} parça depodaki ${files.length} test dosyasını bir kez ve eksiksiz bölmüyor`);
  const platforms = new Map();
  for (const record of records.filter(item => item.ad.startsWith(prefix))) {
    const name = record.ad.slice(prefix.length).match(/^(\d+)-(.+)$/);
    if (!name) {
      problems.push(`${record.ad}: adında parça numarası yok`);
      continue;
    }
    const no = Number(name[1]);
    if (!platforms.has(name[2])) platforms.set(name[2], new Set());
    platforms.get(name[2]).add(no);
    const part = record.parca;
    const list = lists[no - 1];
    if (!part) problems.push(`${record.ad}: kayıtta parça bilgisi yok (hangi dosyaların koştuğu bilinmiyor)`);
    else if (!list || part.no !== no || part.toplam !== total) problems.push(`${record.ad}: ${part.no}/${part.toplam} parçasını koştu`);
    else if (part.depo !== files.length) problems.push(`${record.ad}: depoda ${files.length} test dosyası var, koşan iş ${part.depo} gördü`);
    else if (part.dosya !== list.length || part.ozet !== listeOzeti(list)) problems.push(`${record.ad}: koşan dosyalar bu parçanın dosyaları değil (${part.dosya} koştu, ${list.length} beklenir)`);
  }
  if (!platforms.size) problems.push(`${prefix}*: hiç parça kaydı yok`);
  for (const [platform, seen] of platforms) for (let no = 1; no <= total; no += 1) if (!seen.has(no)) problems.push(`${platform}: ${no}/${total} parçası koşmadı`);
  return problems;
}

export function gateVerdict({ records, commit, expected = [], sameCount = [], noSkip = [], needs = null, shards = null }) {
  const problems = [];
  const byName = new Map();
  for (const record of records) {
    if (byName.has(record.ad)) problems.push(`${record.ad}: iki kayıt var`);
    byName.set(record.ad, record);
  }
  for (const name of expected) if (!byName.has(name)) problems.push(`${name}: kayıt yok (koşmadı ya da yüklenmedi)`);
  for (const record of records) {
    if (record.hukum !== "GEÇTİ") problems.push(`${record.ad}: ${record.hukum}${record.neden ? ` — ${record.neden}` : ""}`);
    if (commit && record.commit !== commit) problems.push(`${record.ad}: başka commit'te koştu (${String(record.commit).slice(0, 7)} ≠ ${commit.slice(0, 7)})`);
    if (record.kirli) problems.push(`${record.ad}: çalışma ağacında ${record.kirli} değişmiş dosya varken koştu`);
  }
  for (const prefix of sameCount) {
    const group = records.filter(record => record.ad.startsWith(prefix));
    const counts = new Set(group.map(record => record.ozet?.toplam));
    if (group.length && counts.size !== 1) problems.push(`${prefix}*: platformlar farklı sayıda test koştu (${group.map(record => `${record.ad} ${record.ozet?.toplam ?? "?"}`).join(", ")})`);
  }
  for (const prefix of noSkip) {
    for (const record of records.filter(item => item.ad.startsWith(prefix) && item.ozet?.atlanan)) problems.push(`${record.ad}: ${record.ozet.atlanan} test atlandı (o platformda doğrulanmadı)`);
  }
  if (shards) problems.push(...shardProblems(records, shards));
  if (needs) {
    for (const [job, value] of Object.entries(needs)) if (value?.result !== "success") problems.push(`${job} işi: ${value?.result ?? "bilinmiyor"}`);
  }
  return { ok: problems.length === 0, problems };
}

/** Commit'teki test dosyaları (git ls-files; npm test'in "test/**\/*.test.mjs" deseniyle aynı küme). Okunamazsa boş dizi → kapı kırmızı. */
export const depoTestleri = (gitFn = git) => (gitFn("ls-files", "-z", "--", "test") || "").split("\0").filter(file => file.endsWith(".test.mjs"));

function readRecords(dir) {
  const out = [];
  const walk = folder => {
    for (const name of readdirSync(folder, { withFileTypes: true })) {
      const full = path.join(folder, name.name);
      if (name.isDirectory()) walk(full);
      else if (name.name.endsWith(".json")) {
        // Yalnız `kos` kaydı (ad + hukum) sayılır; aynı klasöre düşen başka JSON (kâhin fark/ham çıktısı) kayıt değildir.
        // Beklenen kayıtların hepsi --beklenen ile ayrıca aranır, yok sayılan dosya eksik kaydı gizleyemez (Uzun Doğrulama 19.10.2026).
        const data = JSON.parse(readFileSync(full, "utf8"));
        if (data && typeof data.ad === "string" && typeof data.hukum === "string") out.push(data);
      }
    }
  };
  try {
    walk(path.resolve(dir));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return out;
}

function gateCommand(args) {
  const opt = name => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : null;
  };
  const list = name => (opt(name) || "").split(",").map(item => item.trim()).filter(Boolean);
  const records = readRecords(args[0] || "kanit");
  const needs = process.env.NEEDS_JSON ? JSON.parse(process.env.NEEDS_JSON) : null;
  const split = opt("--parca")?.match(/^(.+):(\d+)$/);
  const shards = opt("--parca") === null ? null : { prefix: split?.[1] ?? opt("--parca"), total: split ? Number(split[2]) : NaN, files: depoTestleri() };
  const result = gateVerdict({ records, commit: opt("--commit"), expected: list("--beklenen"), sameCount: list("--ayni-sayi"), noSkip: list("--atlanan-yok"), needs, shards });
  const lines = [`## ${GATE_JOB}: ${result.ok ? "GEÇTİ" : "GEÇMEDİ"}`, "", "| Kayıt | Hüküm | Test | Geçen | Başarısız | İptal | Atlanan | Çıkış | Platform | Node | Süre |", "|---|---|---|---|---|---|---|---|---|---|---|"];
  for (const r of records.sort((a, b) => a.ad.localeCompare(b.ad))) {
    lines.push(`| ${r.ad} | ${r.hukum} | ${r.ozet?.toplam ?? "-"} | ${r.ozet?.gecen ?? "-"} | ${r.ozet?.basarisiz ?? "-"} | ${r.ozet?.iptal ?? "-"} | ${r.ozet?.atlanan ?? "-"} | ${r.cikis_kodu} | ${r.platform.split(" ")[0]} | ${r.node} | ${r.sure_sn} sn |`);
  }
  if (shards) lines.push("", `Test dosyası (depoda): ${shards.files.length} · parça sayısı: ${shards.total}`);
  if (!result.ok) lines.push("", "### Sorunlar", ...result.problems.map(item => `- ${item}`));
  const failed = records.filter(r => r.basarisiz_testler?.length);
  if (failed.length) {
    lines.push("", "### Başarısız testler");
    for (const r of failed) for (const item of r.basarisiz_testler) lines.push(`- ${r.ad}: ${item.ad}${item.konum ? ` [${item.konum}]` : ""}${item.hata ? ` — ${item.hata}` : ""}`);
  }
  const text = lines.join("\n");
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`, { flag: "a" });
  return result.ok ? 0 : 1;
}

// Makine durumu: yerelde değişmiş dosya, gönderilmemiş commit ve HEAD'in CI'si. Hepsi temiz ve CI YEŞİL değilse "doğrulandı"
// denemez. Claude Code Stop kancası olarak (--hook) durum yeşil değilse yanıtın bitmesini BİR KEZ durdurur ve durumu modele
// verir; ikinci denemede (stop_hook_active) bırakır ki döngü olmasın.
export function machineState({ gitFn = git, ciFn = ciState } = {}) {
  const status = gitFn("status", "--porcelain");
  const dirty = status === null ? null : status.split("\n").filter(Boolean).length;
  const upstream = gitFn("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}");
  const ahead = upstream ? Number(gitFn("rev-list", "--count", "@{u}..HEAD")) : null;
  const head = gitFn("rev-parse", "HEAD");
  const ci = ciFn(head, { gitFn });
  const green = dirty === 0 && ahead === 0 && ci.result === "YEŞİL";
  const parts = [`HEAD ${String(head).slice(0, 7)}`, `CI ${ci.result}${ci.reason ? ` (${ci.reason})` : ""}`];
  if (dirty) parts.push(`${dirty} değişmiş/izlenmeyen dosya`);
  if (dirty === null) parts.push("git durumu okunamadı");
  if (ahead) parts.push(`${ahead} commit gönderilmedi`);
  if (upstream === null) parts.push("uzak dal yok (gönderilmemiş)");
  const jobs = ci.runs.flatMap(run => run.jobs.filter(job => job.status !== "completed" || job.conclusion !== "success").map(job => `${job.name}: ${job.status !== "completed" ? "sürüyor" : job.conclusion}`));
  return { green, line: parts.join(" · "), jobs, ci };
}

export function hookDecision(input, state) {
  if (state.green) return { code: 0, message: "" };
  if (input?.stop_hook_active) return { code: 0, message: "" };
  const message = [
    `KANIT KAPISI (makine durumu, kanca tarafından): ${state.line}`,
    ...state.jobs.map(job => `  - ${job}`),
    "Bu durumda yanıtta hiçbir iş \"doğrulandı\", \"geçti\", \"yeşil\" ya da \"tamamlandı\" diye bildirilemez. Yanıta bu durumu olduğu gibi",
    "yaz: hangi denetim sürüyor/kırmızı, neyin doğrulanmadığı. (CLAUDE.md → Geçmiş test hatalarından dersler 1, 2, 16.)",
  ].join("\n");
  return { code: 2, message };
}

// tools/release.mjs ve release.yml için: imzalı paket yalnız temiz çalışma ağacından ve CI'si (Windows dahil, kapı işiyle) YEŞİL
// commit'ten üretilir. Atlatma seçeneği yoktur.
export function releaseGate({ gitFn = kapiGit(), ciFn = ciState } = {}) {
  const problems = [];
  const status = gitFn("status", "--porcelain");
  if (status === null) problems.push("git durumu okunamadı");
  else if (status.trim()) problems.push(`çalışma ağacında ${status.split("\n").filter(Boolean).length} değişmiş/izlenmeyen dosya var (paket commit'ten farklı olur)`);
  const head = gitFn("rev-parse", "HEAD");
  const ci = ciFn(head, { gitFn });
  if (ci.result !== "YEŞİL") problems.push(`CI ${ci.result}${ci.reason ? `: ${ci.reason}` : ""} (${String(head).slice(0, 7)})`);
  return { ok: problems.length === 0, problems, ci };
}

// YAPIM AŞAMASI kapısı (S100 = A, KULLANICI KARARI 10.11.2026 17:54 UTC; docs/2.5.0-IS-LISTESI.md D): cari kâhini ↔ program adımının YAPIM AŞAMASI listesi
// (test/bagimsiz/cari/YAPIM-ASAMASI.json) yayın adayında BOŞ olmak zorunda — dolu listeyle imzalı paket üretilmez. Okunamayan / bozuk / "kayitlar" dizisi olmayan
// dosya BOŞ SAYILMAZ (ders 4). Atlatma seçeneği yoktur; `yol` yalnız testler içindir (tools/release.mjs varsayılanla çağırır).
export const YAPIM_ASAMASI_YOLU = path.join(ROOT, "test", "bagimsiz", "cari", "YAPIM-ASAMASI.json");
// Birleşik tur 6 (dar kontrol DK-D2T3 DOĞRULANMADI → denendi, ATLATILABİLİYORDU): `git update-index --skip-worktree test/bagimsiz/cari/YAPIM-ASAMASI.json` + listeyi
// çalışma ağacında boşaltmak → `git status --porcelain` dosyayı göstermiyor (temiz ağaç denetimi geçer), kapı çalışma ağacındaki BOŞ listeyi okuyup geçiyordu; commit'teki
// liste dolu. Artık varsayılan yolda (deponun listesi) liste commit'ten de (git show HEAD:<yol>) okunur: commit'teki liste boş değilse ya da çalışma ağacındakiyle aynı
// değilse (JSON olarak; CRLF / LF farkı sayılmaz — ders 27) ret; commit'ten okunamıyorsa da ret (okunamayan boş sayılmaz). `yol` verilirse (testler) yalnız o dosya;
// `commit: true` + `gitFn` + `kok` (deponun kökü) yalnız testler içindir (tools/release.mjs varsayılanla çağırır).
function yapimListesi(metin, ad) {
  let ham;
  try {
    ham = JSON.parse(metin);
  } catch (error) {
    return { hata: `YAPIM AŞAMASI listesi okunamadı (${ad}: ${error.code || error.message}) — okunamayan liste boş sayılmaz` };
  }
  if (!ham || !Array.isArray(ham.kayitlar)) return { hata: `YAPIM AŞAMASI listesinde "kayitlar" dizisi yok (${ad}) — boş sayılmaz` };
  return { ham };
}
export function yapimAsamasiGate(yol = YAPIM_ASAMASI_YOLU, { gitFn = kapiGit(), commit = yol === YAPIM_ASAMASI_YOLU, kok = ROOT } = {}) {
  let metin;
  try {
    metin = readFileSync(yol, "utf8");
  } catch (error) {
    return { ok: false, problems: [`YAPIM AŞAMASI listesi okunamadı (${path.basename(yol)}: ${error.code || error.message}) — okunamayan liste boş sayılmaz`], sayi: null, paketler: {} };
  }
  const agac = yapimListesi(metin, path.basename(yol));
  if (agac.hata) return { ok: false, problems: [agac.hata], sayi: null, paketler: {} };
  const ham = agac.ham;
  const problems = [];
  if (commit) {
    const rel = path.relative(kok, yol).split(path.sep).join("/");
    // Birleşik tur 7 (DK-B6 DÜŞÜK-3): verilen gitFn ne olursa olsun yerine koyma nesnesi okunmaz (gitIn de aynı bayrakla çağırır).
    const kayitli = gitFn("--no-replace-objects", "show", `HEAD:${rel}`);
    const commitListesi = kayitli === null ? { hata: `YAPIM AŞAMASI listesi commit'ten okunamadı (git show HEAD:${rel}) — okunamayan liste boş sayılmaz` } : yapimListesi(kayitli, `HEAD:${rel}`);
    if (commitListesi.hata) problems.push(commitListesi.hata);
    else {
      if (JSON.stringify(commitListesi.ham) !== JSON.stringify(ham)) problems.push(`YAPIM AŞAMASI listesi çalışma ağacında commit'tekinden FARKLI (commit'te ${commitListesi.ham.kayitlar.length}, çalışma ağacında ${ham.kayitlar.length} kayıt) — değişiklik git'ten gizlenmiş olabilir (update-index --skip-worktree / --assume-unchanged); paket commit'in listesiyle denetlenir`);
      if (commitListesi.ham.kayitlar.length && !ham.kayitlar.length) problems.push(`YAPIM AŞAMASI listesi commit'te boş değil: ${commitListesi.ham.kayitlar.length} kayıt — cari kâhini ↔ program farkları kapanmadan yayın adayı olmaz (S100; ${rel})`);
    }
  }
  const paketler = {};
  for (const k of ham.kayitlar) paketler[k?.paket ?? "paketsiz"] = (paketler[k?.paket ?? "paketsiz"] || 0) + 1;
  const n = ham.kayitlar.length;
  if (n) {
    const dagilim = Object.entries(paketler).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([p, s]) => `${p} ${s}`).join(", ");
    problems.unshift(`YAPIM AŞAMASI listesi boş değil: ${n} kayıt (paketlere göre: ${dagilim}) — cari kâhini ↔ program farkları kapanmadan yayın adayı olmaz (S100; test/bagimsiz/cari/YAPIM-ASAMASI.json)`);
  }
  return { ok: problems.length === 0, problems, sayi: n, paketler };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...rest] = process.argv.slice(2);
  const opt = name => {
    const at = rest.indexOf(name);
    return at >= 0 ? rest[at + 1] : null;
  };
  let code;
  if (cmd === "kos") {
    // kos <ad> [--sure <dk>] [--] <komut…>; "--" isteğe bağlı (Windows'ta PowerShell onu yutabilir).
    const [name, ...tail] = rest;
    let minutes = 0;
    let at = 0;
    if (tail[at] === "--sure") {
      minutes = Number(tail[at + 1]);
      at += 2;
    }
    if (tail[at] === "--") at += 1;
    code = await run(name, tail.slice(at), minutes);
  } else if (cmd === "ci") code = await ciCommand(rest[0] && !rest[0].startsWith("--") ? rest[0] : null, Number(opt("--bekle") || 0));
  else if (cmd === "ozet") code = summaryOf(rest[0]);
  else if (cmd === "kapi") code = gateCommand(rest);
  else if (cmd === "durum") {
    if (rest.includes("--hook")) {
      let input = {};
      try {
        input = JSON.parse(readFileSync(0, "utf8") || "{}");
      } catch {
        input = {};
      }
      // Kancada durum, kancayı tetikleyen oturumun (ya da yardımcı ajanın kendi worktree'sinin) klasöründen okunur.
      const state = machineState({ gitFn: input.cwd ? gitIn(input.cwd) : git });
      const decision = hookDecision(input, state);
      if (decision.message) process.stderr.write(`${decision.message}\n`);
      code = decision.code;
    } else {
      const state = machineState();
      console.log(state.line);
      for (const job of state.jobs) console.log(`  - ${job}`);
      code = state.green ? 0 : 1;
    }
  } else {
    console.log("kullanım: node tools/kanit.mjs kos <ad> [--sure <dk>] -- <komut…> | ci [commit] [--bekle <dk>] | ozet [klasör] | kapi <klasör> … | durum [--hook]");
    code = 2;
  }
  process.exit(code);
}
