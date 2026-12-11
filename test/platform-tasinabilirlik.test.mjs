// Taşınabilirlik (10.10.2026): program müşteride Windows'ta çalışır, CI Windows'ta da koşar. 08.10–10.10 arasında CI'nin
// Windows işi 34 koşu kırmızı kaldı: test dosyaları modülü import(path.join(...)) ile yüklüyordu; Windows'ta "D:\…" geçerli
// bir ESM adresi değil, yükleme düştü. Linux'ta geçtiği için fark edilmedi. Bu test o hata sınıflarını Linux'ta da yakalar:
//   1. import(path.join(…)) / import(path.resolve(…)) — dosya yolu ESM adresi değildir; pathToFileURL(…).href kullanılır.
//   2. new URL(…, import.meta.url).pathname — Windows'ta "/D:/…" verir; fileURLToPath kullanılır.
//   3. Çocuk sürecin signal'ının "SIGKILL" olduğunu iddia etmek — Windows'ta zorla sonlandırılan sürecin sinyal adı dönmez
//      (signal null, status 1); iddia process.platform === "win32" koluyla birlikte yazılır.
//   4. path.relative(…) sonucunu ayırıcısı çevrilmeden bir alana atamak — Windows'ta "server\\routes\\x.mjs" olur, "server/routes/x.mjs"
//      ile karşılaştırma düşer (CI 515/516: banka-210-post-statik); .split(path.sep).join("/") ile çevrilir.
//   5. Depodaki dosya adında Windows'ta geçersiz karakter (< > : " | ? * ya da sonda boşluk/nokta) — Windows'ta git checkout düşer, CI'nin
//      Windows işleri hiç başlamaz (17.10.2026 CI #825 221482c: kanıt dosyası "ilk-test:banka-210-….txt").
//   6. Aynı klasörde yalnız harf büyüklüğüyle ayrışan iki ad (aşağıda caseCollisions; 2.5.2 D4a TUR 11 İş T).
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOTS = ["server", "tools", "client", "test", "scripts"];
const SKIP = new Set(["node_modules", "fixtures", "cikti", ".git"]);

function files() {
  const out = [];
  const walk = dir => {
    let names;
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of names) {
      if (SKIP.has(name)) continue;
      const full = path.join(dir, name);
      const stats = statSync(full);
      if (stats.isDirectory()) walk(full);
      else if (/\.(mjs|js|cjs)$/.test(name) && !/\.min\.js$/.test(name) && stats.size < 2_000_000) out.push(full);
    }
  };
  for (const root of ROOTS) walk(path.join(ROOT, root));
  return out;
}

const RULES = [
  {
    name: "import(path.join/resolve(…)) yerine import(pathToFileURL(…).href)",
    test: line => /\bimport\(\s*(?:path\.)?(?:join|resolve)\(/.test(line),
  },
  {
    name: "new URL(…, import.meta.url).pathname yerine fileURLToPath(…)",
    test: line => /import\.meta\.url\s*\)\s*\.pathname\b/.test(line),
  },
  {
    name: "signal === \"SIGKILL\" iddiası Windows kolu olmadan (process.platform === \"win32\")",
    test: line => /\.signal\s*(?:,|===|==)\s*["']SIGKILL["']/.test(line) && !/win32/.test(line),
  },
  {
    name: "path.relative(…) bir alana ayırıcısı çevrilmeden atanmaz (.split(path.sep).join(\"/\"))",
    test: line => /\b\w+\s*:\s*path\.relative\([^()]*(?:\([^()]*\)[^()]*)*\)(?!\s*\.split\(\s*path\.sep\s*\))/.test(line),
  },
];

describe("platform taşınabilirliği: Windows'ta kırılan kalıplar kaynakta yok", () => {
  const list = files();
  it("taranan dosya var", () => assert.ok(list.length > 100, `yalnız ${list.length} dosya bulundu`));
  for (const rule of RULES) {
    it(rule.name, () => {
      const hits = [];
      for (const file of list) {
        if (file === fileURLToPath(import.meta.url)) continue;
        const lines = readFileSync(file, "utf8").split(/\r?\n/);
        lines.forEach((line, index) => {
          if (rule.test(line)) hits.push(`${path.relative(ROOT, file)}:${index + 1}: ${line.trim().slice(0, 140)}`);
        });
      }
      assert.deepEqual(hits, [], `Windows'ta kırılan kalıp:\n${hits.join("\n")}`);
    });
  }
});

// Depodaki (git'in izlediği) bütün dosya adları; git yoksa (ör. git archive kopyası) dosya ağacı taranır.
function trackedNames() {
  try {
    return execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\0").filter(Boolean);
  } catch {
    const out = [];
    const walk = (dir, rel) => {
      for (const name of readdirSync(dir)) {
        if (name === "node_modules" || name === ".git") continue;
        const full = path.join(dir, name);
        const relName = rel ? `${rel}/${name}` : name;
        if (statSync(full).isDirectory()) walk(full, relName);
        else out.push(relName);
      }
    };
    walk(ROOT, "");
    return out;
  }
}

describe("platform taşınabilirliği: depodaki dosya adları Windows'ta açılır", () => {
  it("dosya adlarında < > : \" | ? * yok, ad boşluk ya da noktayla bitmiyor", () => {
    const names = trackedNames();
    assert.ok(names.length > 100, `yalnız ${names.length} dosya bulundu`);
    const bad = names.filter(name => name.split("/").some(part => /[<>:"|?*\\]/.test(part) || /[ .]$/.test(part)));
    assert.deepEqual(bad, [], `Windows'ta geçersiz dosya adı:\n${bad.join("\n")}`);
  });
});

// 6. (2.5.2 D4a TUR 11 İş T — ders 33 eki, S-DERS33-1 = A) Aynı klasörde YALNIZ HARF BÜYÜKLÜĞÜYLE ayrışan iki ad (dosya ya da klasör) — Windows'un dosya
//    sistemi harf büyüklüğüne duyarsız: biri ötekinin üstüne yazılır, git iki dosyayı değişmiş görür (04.12.2026 CI #1152: bütün testler geçtiği hâlde
//    Doğrulama Kapısı kırmızı — docs/kanit/2026-12-03/d4a2-ice-UTC.json ↔ d4a2-ice-utc.json; ~4 saatlik Windows işinden sonra görüldü). Her yol DÜZEYİNDE
//    karşılaştırılır (yalnız tam yolu karşılaştırmak "Kanit/a" ↔ "kanit/b" gibi klasör düzeyindeki çakışmayı kaçırır); büyük harfe çevirme yerel ayarsız
//    (String.prototype.toUpperCase — Windows'un kuralına yakın). Farklı klasörde aynı ad çakışma DEĞİLDİR.
export function caseCollisions(names) {
  const seen = new Map(); // "<üst klasör>\0<AD>" → ilk görülen gerçek ad
  const hits = new Set();
  for (const name of names) {
    const parts = name.split("/");
    for (let level = 0; level < parts.length; level += 1) {
      const parent = parts.slice(0, level).join("/");
      const key = `${parent}\0${parts[level].toUpperCase()}`;
      const first = seen.get(key);
      if (first === undefined) seen.set(key, parts[level]);
      else if (first !== parts[level]) {
        const join = part => (parent ? `${parent}/${part}` : part);
        hits.add([join(first), join(parts[level])].sort().join(" ↔ "));
      }
    }
  }
  return [...hits].sort();
}

describe("platform taşınabilirliği: aynı klasörde yalnız harf büyüklüğüyle ayrışan iki ad yok (ders 33)", () => {
  it("sentetik listeler: dosya çifti ve klasör çifti çakışır, farklı klasörde aynı ad çakışmaz", () => {
    assert.deepEqual(caseCollisions(["docs/kanit/d4a2-ice-UTC.json", "docs/kanit/d4a2-ice-utc.json"]), ["docs/kanit/d4a2-ice-UTC.json ↔ docs/kanit/d4a2-ice-utc.json"]);
    assert.deepEqual(caseCollisions(["docs/Kanit/a.json", "docs/kanit/b.json"]), ["docs/Kanit ↔ docs/kanit"], "klasör düzeyindeki çakışma (tam yollar ayrı)");
    assert.deepEqual(caseCollisions(["a/x.txt", "b/X.txt", "a/b/x.txt"]), [], "farklı klasörde aynı ad çakışma değil");
    assert.deepEqual(caseCollisions(["a/x.txt", "a/x.txt", "a/y.txt"]), [], "aynı ad iki kez (çakışma değil)");
    assert.deepEqual(caseCollisions(["Readme.md", "README.md", "src/i.js", "src/I.js"]), ["README.md ↔ Readme.md", "src/I.js ↔ src/i.js"]);
  });
  it("depodaki (izlenen) adlarda harf büyüklüğü çakışması yok", () => {
    const names = trackedNames();
    assert.ok(names.length > 100, `yalnız ${names.length} dosya bulundu`);
    const hits = caseCollisions(names);
    assert.deepEqual(hits, [], `Windows'ta biri ötekinin üstüne yazılır — aynı klasörde yalnız harf büyüklüğüyle ayrışan adlar:\n${hits.join("\n")}`);
  });
});
