// Windows benzetimi (yalnız uyarı): taşınan / silinen dosyanın açık tutamağı varsa yazar. Linux'ta açık dosya taşınır, Windows'ta EBUSY / EPERM. node --import win-tutamak.mjs … ; çıktı TUTAMAK_DOSYA
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import path from "node:path";
const [oku, bag, yaz] = [fs.readdirSync, fs.readlinkSync, fs.appendFileSync];
const acik = hedef => {
  const H = path.resolve(String(hedef instanceof URL ? hedef.pathname : hedef)); const out = new Set();
  for (const fd of oku("/proc/self/fd")) { try { const l = bag(`/proc/self/fd/${fd}`); if (l === H || l.startsWith(`${H}/`)) out.add(l.slice(H.length) || path.basename(l)); } catch { /* kapandı */ } }
  return [...out];
};
const bak = (ad, h) => {
  const o = acik(h); if (!o.length) return;
  const yer = String(new Error().stack).split("\n").slice(2).filter(x => !x.includes("node:internal") && !x.includes("win-tutamak")).slice(0, 2).map(x => x.trim().replace(/^at /, "").replace(/file:\/\/\/root\/destek-ortam\/ana-yk\/[^/]+\//, "")).join(" ← ");
  yaz(process.env.TUTAMAK_DOSYA || "/tmp/tutamak.txt", `${path.basename(process.argv[1] || "")} · ${ad} ${path.basename(String(h))} · açık: ${o.slice(0, 4).join(", ")} · ${yer}\n`);
};
for (const [kok, adlar] of [[fs, ["renameSync", "rmSync", "unlinkSync", "rmdirSync", "rename", "rm", "unlink"]], [fs.promises, ["rename", "rm", "unlink"]]]) {
  for (const ad of adlar) { const asil = kok[ad]; kok[ad] = function (h, ...a) { bak(ad, h); return asil.call(this, h, ...a); }; }
}
syncBuiltinESMExports();
