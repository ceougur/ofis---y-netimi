// ET-55 taraması: yalnız EKRANIN sunduğu bağlarla (open>0.004, !planId) devir duruyor mu? node f55.mjs <kök> <tohum> [api=1: açığı 0 olan faturaya da bağla]
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [kok, tohum, apiKip] = process.argv.slice(2); const { kos, g } = await import(`${kok}/test/fixtures/ikiz-255-ortak.mjs`); const j = JSON.stringify;
let s = Number(tohum) * 7919 + 17; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; const sec = a => a[Math.floor(rnd() * a.length)]; const yuz = (a, b) => 100 * (a + Math.floor(rnd() * (b - a + 1)));
const say = { bagli: 0, red: 0, bagsiz: 0 }; const H = {}; const TARIF = {};
const dene = async (o, ad, f) => { try { await f(); } catch (e) { say.red++; o.iz.push(`${ad} RED`); } };
const N = 24;
for (let i = 0; i < N; i++) {
  const adim = []; const iz = [];
  const ekle = (gun, ad, f, once) => { iz.push(`${gun} ${ad}`); adim.push([g(gun), async (p, o) => { o.iz ||= []; await dene(o, `${gun} ${ad}`, () => f(p, o)); }, once ? { once: true } : undefined]); };
  const nf = sec([1, 2, 2]); let top = 0;
  for (let k = 0; k < nf; k++) { const t = yuz(3, 12); top += t; const gun = ["01.12", "05.12"][k], v = sec(["10.12", "20.12", "15.01"]); ekle(gun, `fatura ${t} v${v}`, async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), 1, { rest: "open" }, { fiyat: t, vade: g(v) })); }); }
  if (rnd() < 0.3) { const t = yuz(1, 3); top -= t; ekle("07.12", `bağsız tahsilat ${t}`, (p, o) => p.kayit(o.C, "in", t, g("07.12"))); }
  const kt = Math.min(top, yuz(2, Math.max(2, top / 100))); const kn = sec([1, 2, 3]); const kv = sec(["10.01", "20.12", "10.02"]);
  const kartAdim = (gun, once) => ekle(gun, `mevcut borç kartı ${kt}/${kn}`, async (p, o) => { o.k.push(await p.borcKarti(o.C, g(gun === "04.01" ? "28.12" : gun), kt, kn, g(kv))); }, once);
  const kn2 = rnd(); const su = Math.min(top, yuz(1, 8));
  const supheliAdim = gun => ekle(gun, `şüpheli ${su}`, (p, o) => p.supheli(o.C, su, g(gun)));
  if (kn2 < 0.35) { kartAdim("10.12"); supheliAdim("20.12"); } else if (kn2 < 0.7) { supheliAdim("09.12"); kartAdim("12.12"); }
  else supheliAdim("20.12");
  const oc = sec([1, 2]);
  const tahs = gun => { const t = yuz(1, 6); const r = rnd(); const cek = rnd() < 0.3; ekle(gun, `${cek ? "çek" : "tahsilat"} ${t} (r${r.toFixed(2)})`, async (p, o) => {
    const l = (await p.ok("s", p.api.get(p.w(`invoices?tab=all&status=issued&pay=open&side=sale&account=${o.C}&limit=200`)))).invoices || [];
    const adaylar = apiKip ? l : l.filter(x => !x.planId && x.open > 0.004); const f = adaylar.length ? adaylar[Math.floor(r * adaylar.length)] : null; f ? say.bagli++ : say.bagsiz++;
    const x = cek ? await p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(t), issueDate: g(gun), dueDate: g("01.03"), serialNo: `S${o.ad}${gun}`, bank: "Ziraat", planId: "", invoiceId: f?.id || "" }) : await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: String(t), date: g(gun), method: "cash", similarOk: true, cashForce: true, invoiceId: f?.id || "" });
    if (x.status >= 300) throw new Error(x.error); }, true); };
  tahs("02.01"); if (kn2 >= 0.7) kartAdim("04.01", true); if (oc > 1) tahs("04.01");
  H[`T${String(i).padStart(2, "0")}`] = { adim }; TARIF[`T${String(i).padStart(2, "0")}`] = iz;
}
const oku = { okumalar: ["2027-01-20", "2027-02-20"], raporlu: false, mutabakat: false };
const a = await kos({ devirli: false, kilit: process.argv[5] !== "kilitsiz", hucreler: H, ...oku }); console.log("tohum", tohum, "bağlı", say.bagli, "bağsız", say.bagsiz, "red", say.red);
try { const b = await kos({ devirli: true, hucreler: H, ...oku }); let fark = 0;
  for (const gun of oku.okumalar) for (const no of Object.keys(H)) { const o = v => j([v.bakiye, v.gecikmis, v.supheli, v.kartlar.map(k => k.satirlar)]); if (o(a[gun][no]) !== o(b[gun][no])) { fark++; console.log("FARK", gun, no, o(a[gun][no]), o(b[gun][no]), "·", TARIF[no].join(" | ")); } }
  console.log("DEVİR GEÇTİ, fark", fark);
} catch (e) { const m = String(e.message); console.log("DURDU", m.slice(0, 1500)); for (const no of Object.keys(H)) if (m.includes(`Cari ${no}`)) console.log("  ", no, TARIF[no].join(" | ")); }
process.exit(0);
