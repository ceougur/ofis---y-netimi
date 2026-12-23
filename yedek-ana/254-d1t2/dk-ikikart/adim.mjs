// adim.mjs <tohum> <no> — rastgele dizinin tek müşterisinin adımları (PROFIL ortamdan)
import { musteri } from "./dk.mjs";
const [t, n] = process.argv.slice(2).map(Number);
for (const x of musteri(t * 7919 + n * 31).adimlar || musteri(t * 7919 + n * 31)) console.log(JSON.stringify(x));
process.exit(0);
