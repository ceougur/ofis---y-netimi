// (c)+(2): kilit DEĞİŞMEDEN yenileme — çıktı dökümü (t253-son-aday ↔ aday2 karşılaştırılır); oturum dosyasına yazım var mı.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { K, ac, adim, takas, raporlar, donmus, at, yenileBaslat, bitir, arsivOf, liveOf, acilislar, kapat, read, Y, nedenMetni, oturum } from "./ortak.mjs";
const s = await ac("Kilitsiz");
const ids = await Y.yenileVerisi(s.api, s.company);
const kilit = process.argv[2] || "";
if (kilit) await adim(s, ids, null, ["kilit", kilit]);
await takas(s.api, { company: s.company });
const job = await yenileBaslat(s.api, s.company);
await Y.duzeltmeler(s.api, s.company, ids, job);
const oturumRap = await raporlar(s.api, p => oturum(p, s.company, job));
const r = await bitir(s.api, job);
const kaynak = path.join(path.dirname(arsivOf(s)), "devir-kaynagi.sqlite");
const out = { durum: r.state, neden: nedenMetni(r), oturumRap, acilis: acilislar(liveOf(s)), arsiv: donmus(arsivOf(s)), yeni: donmus(liveOf(s)), kaynak: donmus(kaynak), iz: read(kaynak, "SELECT type, COUNT(*) AS n FROM audit_events GROUP BY type ORDER BY type"),
  arsivRap: await raporlar(s.api, p => `${at(p, s.company)}&hofArchive=2026`), yeniRap: await raporlar(s.api, p => at(p, s.company), ["2027-01-05"]) };
const text = JSON.stringify(out, null, 1);
writeFileSync(process.env.CIKTI, text);
console.log(r.state, nedenMetni(r).slice(0, 200), "bayt", text.length, "özet", createHash("sha256").update(text).digest("hex").slice(0, 16), "kırmızı", JSON.stringify(out.yeniRap.mutabakat), "kaynak koşu", JSON.stringify(out.kaynak.kosu.map(x => [x.no, x.kind, x.state, x.through])));
await kapat(); process.exit(0);
