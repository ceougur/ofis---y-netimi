// node genel.mjs <ağaç> <çıktı> <tohum> <adet> : üç sınıf — parasiz (cariden para alınmamış), tek (en çok 1 işaretli ödeme), sirali (para alınmış, her şey tarih sırasıyla ve baştan işaretli). Satış, Borç Yaz, Alacak Yaz, çek dahil.
import { writeFileSync } from "node:fs";
const [A, cikti, tohum, adet] = process.argv.slice(2);
const { bootGO } = await import(`${A}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
const gunu = g => new Date(Date.UTC(2026, 8, 1 + g)).toISOString().slice(0, 10);
const out = [];
for (let i = 0; i < Number(adet); i += 1) {
  let t = (Number(tohum) * 7919 + i * 104729) % 2147483648; const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; }; for (let k = 0; k < 5; k += 1) r();
  const sec = n => Math.floor(r() * n), sinif = ["parasiz", "tek", "sirali"][i % 3];
  const c = await go.cari(`K ${i}`, r() < 0.5 ? "supplier" : "other"); const iz = [], P = []; const yaz = async ad => iz.push([ad, await go.bakiye(c), P.filter(p => p.var).map(p => (p.by ? go.tutar(p.id) : "-")).join("/")].join(" | "));
  let g = 0;
  for (let k = 0; k < 9; k += 1) {
    g = sinif === "sirali" ? g + sec(3) : sec(50); const date = gunu(g), amount = 500 * (1 + sec(20)); const z = r();
    if (k === 0 && sinif !== "parasiz") { await go.yaz(c, { kind: "in", amount, date }); await yaz(`al ${date} ${amount}`); continue; }
    if (z < 0.2) { await go.alis(c, amount, date); await yaz(`alış ${date} ${amount}`); }
    else if (z < 0.28) { await go.borc(c, amount, date); await yaz(`satış ${date} ${amount}`); }
    else if (z < 0.36) { await go.yaz(c, { kind: r() < 0.5 ? "debt" : "credit", amount, date }); await yaz(`not ${date} ${amount}`); }
    else if (z < 0.42) { await go.cek(c, amount, date); await yaz(`çek ${date} ${amount}`); }
    else if (z < 0.48 && sinif !== "parasiz") { await go.yaz(c, { kind: "in", amount, date }); await yaz(`al ${date} ${amount}`); }
    else { const isaretli = sinif === "sirali" || (r() < 0.6 && (sinif !== "tek" || !P.some(p => p.by))); const p = { id: (await go[isaretli ? "gider" : "odeme"](c, amount, date)).entryId, amount, date, by: isaretli, var: true }; P.push(p); await yaz(`${isaretli ? "gider" : "ödeme"} ${date} ${amount}`);
      if (sinif !== "sirali" && r() < 0.5) { const q = P[sec(P.length)]; const w = sec(3);
        if (w === 0 && q.var) { await go.sil(c, q.id); q.var = false; await yaz("sil"); await go.geriAl(q.id); q.var = true; await yaz("geri"); }
        else if (q.var && (sinif !== "tek" || q.by || !P.some(x => x.by))) { q.by = !q.by; await go.duzelt(c, q.id, { kind: "out", amount: q.amount, date: q.date, expense: q.by, ...(q.by ? { expenseCode: "rent" } : {}) }); await yaz(q.by ? "kutu" : "kaldır"); } } }
  }
  out.push({ i, sinif, iz });
}
await go.mutabakat("son"); writeFileSync(cikti, JSON.stringify(out)); console.log(out.length, "kişi, adım", out.reduce((s, x) => s + x.iz.length, 0)); await go.server.close(); process.exit(0);
