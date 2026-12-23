// cok.mjs <kaynak> <hedef>: kapalı veri klasörünün kopyası
import { cpSync, rmSync } from "node:fs"; const [a, b] = process.argv.slice(2); rmSync(b, { recursive: true, force: true }); cpSync(a, b, { recursive: true });
