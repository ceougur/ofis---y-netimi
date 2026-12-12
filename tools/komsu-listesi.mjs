#!/usr/bin/env node
// Komşu test listesi üreticisi (ders 10 / 60; 2.5.3 B 218).
//
// Aday yollar (dosyadan ya da `git grep -l` taramasından) süzülür; listeye YALNIZ var olan `test/**/*.test.mjs` girer. Yardımcı
// modüller (test/helpers.mjs), sürücüler, üreticiler, ölçüm / mutasyon betikleri (`*.mjs` ama `*.test.mjs` değil) `node --test`'e
// verilince test gibi koşar (0 test "geçti" sayılır ya da betik kendi işini yapar) — bu yüzden listeye girmez, nedeniyle elenir.
// 10.12.2026 birleşik koşusunda süzgeç `^test/.*\.mjs$` idi; 586 adayın 26'sı test dosyası değildi (BM-KOMSU2-BRL).
//
// Kullanım:
//   node tools/komsu-listesi.mjs [--kok <depo>] [--aday <dosya>]... [--desen <git grep -E deseni>]... [--elenen <dosya>]
// Çıktı: stdout'a sıralı, tekil liste (satır başına bir yol); elenenler stderr'e (ya da --elenen dosyasına) "yol<TAB>neden".
// Çıkış kodu: 0; aday hiç yoksa ya da liste boşsa 2 (boş liste "komşu yok" demek değildir — ders 4).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEST_DOSYASI = /^test\/(?:[^/]+\/)*[^/]+\.test\.mjs$/;

export const NEDEN = {
  bos: "boş satır",
  testDisi: "test/ altında değil",
  modul: "test dosyası değil (.mjs ama *.test.mjs değil; node --test'e verilince test gibi koşar)",
  mjsDegil: "test dosyası değil (.mjs değil)",
  nodeModules: "node_modules altında",
  yok: "dosya yok",
};

/** Bir aday yolu düzenler: ters bölü → '/', baştaki './' ve kenar boşlukları atılır. */
export function yolDuzenle(yol) {
  return String(yol ?? "").trim().replace(/\\/g, "/").replace(/^(?:\.\/)+/, "");
}

/**
 * Adayları süzer. `varMi(yol)` yolun dosya olarak var olup olmadığını söyler.
 * @returns {{ liste: string[], elenen: { yol: string, neden: string }[] }}
 */
export function komsuSuz(adaylar, { varMi }) {
  const liste = new Set();
  const elenen = [];
  const gorulen = new Set();
  for (const ham of adaylar) {
    const yol = yolDuzenle(ham);
    if (!yol) continue;
    if (gorulen.has(yol)) continue;
    gorulen.add(yol);
    let neden = null;
    if (!yol.startsWith("test/")) neden = NEDEN.testDisi;
    else if (yol.split("/").includes("node_modules")) neden = NEDEN.nodeModules;
    else if (!yol.endsWith(".mjs")) neden = NEDEN.mjsDegil;
    else if (!TEST_DOSYASI.test(yol)) neden = NEDEN.modul;
    else if (!varMi(yol)) neden = NEDEN.yok;
    if (neden) elenen.push({ yol, neden });
    else liste.add(yol);
  }
  return { liste: [...liste].sort(), elenen };
}

/** Aday dosyasını satırlara böler (CRLF dahil — ders 27). */
export function adaySatirlari(metin) {
  return String(metin).split(/\r?\n/);
}

function argumanlar(argv) {
  const secenek = { kok: process.cwd(), aday: [], desen: [], elenen: null };
  for (let i = 0; i < argv.length; i += 1) {
    const ad = argv[i];
    const deger = argv[i + 1];
    if (!["--kok", "--aday", "--desen", "--elenen"].includes(ad) || deger === undefined) {
      throw new Error(`bilinmeyen ya da değersiz seçenek: ${ad}`);
    }
    i += 1;
    if (ad === "--kok") secenek.kok = path.resolve(deger);
    else if (ad === "--aday") secenek.aday.push(deger);
    else if (ad === "--desen") secenek.desen.push(deger);
    else secenek.elenen = deger;
  }
  return secenek;
}

export function calistir(argv, { stdout = process.stdout, stderr = process.stderr } = {}) {
  const secenek = argumanlar(argv);
  const adaylar = [];
  for (const dosya of secenek.aday) adaylar.push(...adaySatirlari(readFileSync(path.resolve(secenek.kok, dosya), "utf8")));
  for (const desen of secenek.desen) {
    let cikti = "";
    try {
      cikti = execFileSync("git", ["grep", "-l", "-E", desen, "--", "test"], { cwd: secenek.kok, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    } catch (hata) {
      // git grep eşleşme yoksa 1 döner; başka her çıkış (depo değil, bozuk desen) hatadır.
      if (hata.status !== 1) throw new Error(`git grep başarısız (${desen}): ${String(hata.stderr || hata.message).trim()}`);
    }
    adaylar.push(...adaySatirlari(cikti));
  }
  const varMi = yol => {
    const tam = path.join(secenek.kok, ...yol.split("/"));
    return existsSync(tam) && statSync(tam).isFile();
  };
  const { liste, elenen } = komsuSuz(adaylar, { varMi });
  stdout.write(liste.map(yol => `${yol}\n`).join(""));
  const elenenSatirlari = elenen.map(({ yol, neden }) => `${yol}\t${neden}\n`);
  if (secenek.elenen) writeFileSync(path.resolve(secenek.kok, secenek.elenen), elenenSatirlari.join(""));
  else stderr.write(elenenSatirlari.map(satir => `[komsu-listesi] elendi: ${satir}`).join(""));
  stderr.write(`[komsu-listesi] ${liste.length} test dosyası, ${elenen.length} elendi\n`);
  return liste.length ? 0 : 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = calistir(process.argv.slice(2));
  } catch (hata) {
    process.stderr.write(`[komsu-listesi] ${hata.message}\n`);
    process.exitCode = 1;
  }
}
