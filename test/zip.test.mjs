import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { createZip, readZip, safeEntryName } from "../server/lib/zip.mjs";

describe("ZIP yazma/okuma", () => {
  it("yazdığını aynen okur (UTF-8 adlar, boş ve ikili dosyalar)", () => {
    const binary = Buffer.from([0, 1, 2, 250, 255]);
    const zip = createZip([
      { name: "klasör/ğüşiöç.txt", data: Buffer.from("Merhaba DestekOfis ".repeat(50)) },
      { name: "bos.txt", data: Buffer.alloc(0) },
      { name: "a/b/ikili.bin", data: binary },
    ]);
    const entries = readZip(zip);
    assert.deepEqual(entries.map(entry => entry.name), ["klasör/ğüşiöç.txt", "bos.txt", "a/b/ikili.bin"]);
    assert.equal(entries[0].data.toString(), "Merhaba DestekOfis ".repeat(50));
    assert.deepEqual(entries[2].data, binary);
  });

  const reader = systemZipReader();
  it("sistem ZIP aracıyla (unzip ya da Windows tar) uyumludur", { skip: !reader }, t => {
    t.diagnostic(`bağımsız okuyucu: ${reader.name}`);
    const dir = mkdtempSync(path.join(tmpdir(), "zip-"));
    try {
      const file = path.join(dir, "test.zip");
      writeFileSync(file, createZip([{ name: "x/y.txt", data: Buffer.from("tamam") }]));
      const output = reader.read(file, "x/y.txt");
      assert.equal(output, "tamam");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("zip-slip girişlerini reddeder", () => {
    assert.equal(safeEntryName("../kotu.txt"), null);
    assert.equal(safeEntryName("a/../../kotu.txt"), null);
    assert.equal(safeEntryName("/etc/passwd"), null);
    assert.equal(safeEntryName("C:/Windows/x"), null);
    assert.equal(safeEntryName("a\\b\\c.txt"), "a/b/c.txt");
    const evil = createZip([{ name: "../kotu.txt", data: Buffer.from("x") }]);
    assert.throws(() => readZip(evil), /Güvensiz/);
  });

  it("bozulmuş içeriği CRC ile yakalar", () => {
    const zip = createZip([{ name: "a.txt", data: Buffer.from("a".repeat(1000)) }]);
    const broken = Buffer.from(zip);
    broken[40] ^= 0xff;
    assert.throws(() => readZip(broken));
  });
});

// Programın yazdığı ZIP'i programdan bağımsız bir araç okumalı: önce `unzip`; yoksa Windows'un yerleşik
// tar.exe'si (bsdtar / libarchive, ZIP okur). GitHub'ın Windows görüntüsü 20261207'den beri `unzip`
// taşımıyor — CI #1170'te bu test atlandı ve Doğrulama Kapısı kırmızı oldu. Git Bash'in GNU tar'ı ZIP
// okumaz; bu yüzden System32'deki tar.exe tam yoluyla çağrılır. Hiçbiri yoksa test atlanır ve kapı
// bunu "o platformda doğrulanmadı" diye kırmızı gösterir (sessizce geçmez).
function systemZipReader() {
  try {
    execFileSync("unzip", ["-v"], { stdio: "ignore" });
    return { name: "unzip", read: (file, entry) => execFileSync("unzip", ["-p", file, entry], { encoding: "utf8" }) };
  } catch {}
  if (process.platform === "win32") {
    const tar = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe");
    try {
      const version = execFileSync(tar, ["--version"], { encoding: "utf8" });
      if (/bsdtar|libarchive/i.test(version)) {
        return { name: `${tar} (${version.split(/\r?\n/)[0].trim()})`, read: (file, entry) => execFileSync(tar, ["-xOf", file, entry], { encoding: "utf8" }) };
      }
    } catch {}
  }
  return null;
}
