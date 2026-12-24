// npm test'in bir parçası (2.5.5; CLAUDE.md "İŞ SÜRESİ SINIRI"): GitHub'da bir iş en çok 360 dakika sürer; Windows test işi 2.5.4'te 226 dakikaya çıkmıştı.
//
//   node tools/test-parca.mjs <no>/<toplam>            test dosyalarının o parçasını npm test ile AYNI bayraklarla koşar
//   node tools/test-parca.mjs <no>/<toplam> --liste    koşmadan yalnız dosya adlarını yazar
//
// Bölme kuralı ve kapının tamlık denetimi tools/kanit.mjs'te (parcaDosyalari, shardProblems). İlk satır "[parca] {no, toplam, dosya, depo, ozet}": kanıt kaydına
// girer; kapı, depodaki dosya listesinden aynı parçayı yeniden kurup özetini karşılaştırır — listeden düşen dosya kapıyı kırmızı yapar.
import { spawn } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listeOzeti, parcaDosyalari } from "./kanit.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Windows'ta bir sürecin komut satırı en çok 32.767 karakterdir; sınıra yaklaşan liste sessizce kesilmesin, parça sayısı artırılsın.
const WIN_SATIR = 30_000;

/** test/ altındaki *.test.mjs dosyaları, bölü çizgili göreli yollarla. */
export function testDosyalari(root = ROOT, dir = "test") {
  const out = [];
  for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") out.push(...testDosyalari(root, `${dir}/${entry.name}`));
    } else if (entry.name.endsWith(".test.mjs")) out.push(`${dir}/${entry.name}`);
  }
  return out;
}

/** package.json'daki "test" betiğinin bayrakları. Biçim değişirse hata: parça, npm test'ten başka bir şey koşmasın. */
export function testBayraklari(script) {
  const m = String(script || "").match(/^node((?: --[\w-]+(?:=[\w-]+)?)+) "test\/\*\*\/\*\.test\.mjs"$/);
  const flags = m ? m[1].trim().split(" ") : [];
  if (!flags.includes("--test")) throw new Error(`package.json'daki "test" betiği tanınmadı: ${script}`);
  return flags;
}

export function parcaOku(text) {
  const m = String(text || "").match(/^(\d+)\/(\d+)$/);
  const [no, toplam] = m ? [Number(m[1]), Number(m[2])] : [0, 0];
  if (!m || no < 1 || no > toplam) throw new Error("kullanım: node tools/test-parca.mjs <no>/<toplam> [--liste]   (ör. 1/2)");
  return { no, toplam };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { no, toplam } = parcaOku(process.argv[2]);
    const depo = testDosyalari();
    const files = parcaDosyalari(depo, no, toplam);
    if (process.argv.includes("--liste")) {
      process.stdout.write(`${files.join("\n")}\n`);
      process.exit(0);
    }
    const flags = testBayraklari(JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts?.test);
    if (!files.length) throw new Error(`${no}/${toplam}: bu parçada test dosyası yok`);
    const args = [...flags, ...files];
    const length = args.reduce((sum, item) => sum + item.length + 3, process.execPath.length);
    if (length > WIN_SATIR) throw new Error(`komut satırı ${length} karakter (sınır ${WIN_SATIR}): parça sayısı artırılmalı`);
    console.log(`[parca] ${JSON.stringify({ no, toplam, dosya: files.length, depo: depo.length, ozet: listeOzeti(files) })}`);
    const child = spawn(process.execPath, args, { cwd: ROOT, stdio: "inherit" });
    child.on("error", error => {
      console.error(`[parca] başlatılamadı: ${error.message}`);
      process.exit(1);
    });
    child.on("close", (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
  } catch (error) {
    console.error(`[parca] ${error.message}`);
    process.exit(1);
  }
}
