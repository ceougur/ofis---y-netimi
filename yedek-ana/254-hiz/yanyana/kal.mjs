// Makinenin o anki hızı: sürümden bağımsız sabit iş (3 kez, orta) + başlangıçtan beri çalınan işlemci süresi (ms, dört çekirdek toplamı).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const kal = () => { const s = performance.now(); let h = Buffer.alloc(1 << 16, 7); for (let i = 0; i < 2500; i += 1) h = Buffer.concat([createHash("sha256").update(h).digest(), h.subarray(32)]); let t = 0; for (let i = 0; i < 6e7; i += 1) t = (t * 31 + i) % 1000003; return Math.round(performance.now() - s) + (t < 0 ? 1 : 0); };
const l = [kal(), kal(), kal()].sort((a, b) => a - b);
console.log(`hız ayarı ${l[1]} ms (${l.join("/")}) · çalınan ${Number(readFileSync("/proc/stat", "utf8").split("\n")[0].split(/\s+/)[8]) * 10} ms`);
