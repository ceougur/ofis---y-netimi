// Oturumda yanlışlıkla Ocak tarihli kasa satırı girilir → Bitir 'k-sonrasi' durur → satır silinir (iletinin 1. adımı) → Bitir yine durur mu? (kilit yok; t0'da da koşar)
import { DEPO, ac, bitir, kapat, must, oturum, takas, veri, yenileBaslat } from "./ortak.mjs";
console.log("DEPO", DEPO);
const o = await ac(); await veri(o); await takas(o.api, { company: o.company }); const job = await yenileBaslat(o.api, o.company);
const ek = await must("Ocak", o.api.post(oturum("/api/workspace/cash", o.company, job), { kind: "out", amount: "9", date: "2027-01-04", description: "yanlış yıl" }));
console.log(JSON.stringify(ek).slice(0, 200));
let b = await bitir(o.api, job); console.log("1. Bitir", b.state, (b.nedenler || []).map(x => x.kod));
const id = ek.entry?.id || ek.id; const s = await o.api.del(oturum(`/api/workspace/cash/${id}`, o.company, job)); console.log("sil", s.status);
b = await bitir(o.api, job); console.log("2. Bitir", b.state, (b.nedenler || []).map(x => x.kod));
await kapat(); process.exit(0);
