// Tohumlu rastgele şüpheli / Değersiz / tahsilat dizileri: devirli ↔ devredilmemiş ikiz. node rastgele.mjs <ağaç> <tohum> <secenek>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [agac, tohum, option = "borc-alacak"] = process.argv.slice(2);
const X = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { hucreKurus, kurus } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { borcYaz, cek, elle, fatura, g, kart, kos, tahsilat, SUBAT } = X;
let x = Number(tohum) * 7919 + 17; const r = n => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor((x / 2147483648) * n); };
const gun = i => (i < 30 ? `${String(1 + i).padStart(2, "0")}.11` : i < 60 ? `${String(i - 29).padStart(2, "0")}.12` : `${String(i - 53).padStart(2, "0")}.01`);
// Reddedilebilen işler (sınır aşımı) iki dosyada da aynı yanıtı vermelidir; yanıt kodu saklanır.
const kayitli = f => async (p, o) => { (o.kodlar ||= []).push(await f(p, o)); };
const al = (t, d) => elle(t, kayitli(async (p, o) => (await p.api.post(p.w(`accounts/${o.C}/doubtful`), { amount: String(d), date: g(t), reason: "other", note: "x" })).status));
const kayitSec = async (p, o) => (await p.ok("ş", p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records.filter(k => k.remainingMinor > 0);
const sil = (t, d) => elle(t, kayitli(async (p, o) => { const [k] = await kayitSec(p, o); if (!k) return "yok"; return (await p.api.post(p.w(`accounts/${o.C}/doubtful/${k.id}/write-off`), { amount: String(Math.min(d, k.remainingMinor / 100)), date: g(t) })).status; }));
const coz = t => elle(t, kayitli(async (p, o) => { const k = (await kayitSec(p, o)).at(-1); if (!k) return "yok"; return (await p.api.post(p.w(`accounts/${o.C}/doubtful/${k.id}/release`), { date: g(t), reason: "other", note: "x" })).status; }));
const hucreler = {};
for (let c = 0; c < 10; c++) {
  const adim = []; let i = r(4); adim.push((r(2) ? fatura : borcYaz)(gun(i), 2000 + 100 * r(40), gun(Math.min(59, i + r(40)))));
  const n = 6 + r(6);
  for (let k = 0; k < n; k++) { i += r(9); if (i > 75) break; const t = gun(i), d = 100 * (1 + r(12)); if (i >= 60 && i < 62) i = 62;
    const z = r(12); const T = gun(i);
    adim.push(z < 4 ? al(T, d * 2) : z < 6 ? tahsilat(T, d) : z < 8 ? sil(T, d) : z < 9 ? coz(T) : z < 10 ? borcYaz(T, d) : z < 11 ? kart(T, 2, d, gun(Math.min(74, i + 10))) : fatura(T, d)); }
  adim.push(tahsilat("16.01", 100 * (1 + r(9)))); hucreler[`H${c}`] = { adim };
}
const oku = async ({ p, O }) => { const out = {}; const liste = (await p.ok("l", p.api.get(p.w("accounts?limit=500")))).accounts;
  for (const [no, o] of Object.entries(O)) { const { totals: t } = await p.ok("c", p.api.get(p.w(`accounts/${o.C}`))); const satir = liste.find(k => k.id === o.C);
    const { footer, headers } = await p.rapor("cari-ekstre", `account=${o.C}&from=2026-01-01&to=2028-12-31`); const h = ad => hucreKurus(footer[headers.indexOf(ad)]);
    const ks = (await p.ok("ş", p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records.filter(k => k.remainingMinor > 0);
    out[no] = { toplam: [t.debit, t.credit, satir.debit, satir.credit].map(kurus).concat(h("Borç"), h("Alacak")).join("/"), net: [kurus(t.balance), kurus(t.overdueDebt)].join("/"), degersiz: ks.map(k => `${k.amountMinor}:${k.collectedMinor}:${k.writtenOffMinor}`).join(","), kalan: ks.map(k => k.remainingMinor).join(","), kod: (o.kodlar || []).join(",") }; }
  return out; };
const kosu = devirli => kos({ devirli, option, hucreler, okumalar: [SUBAT], raporlu: false, sonra: oku });
const ikiz = (await kosu(false)).ek; let devirli; try { devirli = (await kosu(true)).ek; } catch (e) { console.log(`tohum ${tohum} ${option} DURDU ${String(e.message).slice(0, 500)}`); process.exit(3); }
const fark = {}; for (const no of Object.keys(hucreler)) for (const alan of Object.keys(ikiz[no])) { if (alan === "toplam" && option === "sadece-bakiye") continue; if (ikiz[no][alan] !== devirli[no][alan]) (fark[alan] ||= []).push(`${no} ${ikiz[no][alan]} ↔ ${devirli[no][alan]}`); }
console.log(JSON.stringify({ tohum, option, hucre: Object.keys(hucreler).length, fark: Object.fromEntries(Object.entries(fark).map(([k, v]) => [k, v.length])), anahtar: Object.entries(fark).flatMap(([k, v]) => v.map(q => `${k}:${q.split(" ")[0]}`)), ayrinti: process.env.HUC ? [ikiz[process.env.HUC], devirli[process.env.HUC], hucreler[process.env.HUC].adim.map(a => a[0])] : "", ornek: Object.entries(fark).map(([k, v]) => `${k} ${v[0]}`) }));
process.exit(0);
