// .xlsx (zip) içindeki bütün parçaların metni (test yardımcısı): dosyada bir metnin geçip geçmediği aranır. Yalnız programın kendi yazdığı arşiv düzeni (merkezi dizin, deflate / saklı).
import { inflateRawSync } from "node:zlib";

export function zipParts(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new Error("zip değil");
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const parts = new Map();
  for (let k = 0; k < count; k += 1) {
    const method = buffer.readUInt16LE(at + 10);
    const size = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.toString("utf8", at + 46, at + 46 + nameLength);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const body = buffer.subarray(start, start + size);
    parts.set(name, (method === 8 ? inflateRawSync(body) : body).toString("utf8"));
    at += 46 + nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
  }
  return parts;
}
/** Bütün parçalar tek metin (parça adlarıyla). */
export const unzipSync = buffer => [...zipParts(buffer)].map(([name, text]) => `${name}\n${text}`).join("\n");
