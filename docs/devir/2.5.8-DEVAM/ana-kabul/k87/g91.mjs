// node g91.mjs <ağaç>: iki kartlı müşteri; 1. işin faturasına mahsup (ya da düğmesiz alış / tahsilat / Alacak Yaz / bağlı tahsilat), sonra 1. fatura iptal; ikiz: 1. iş hiç yok
import path from "node:path"; import { pathToFileURL } from "node:url";
const [A] = process.argv.slice(2); const al = f => import(pathToFileURL(path.join(A, "test/fixtures", f)));
const X = await al("ikiz-255-ortak.mjs"); const { DEVIR_GUNU, OCAK, alis, elle, faturaya, g, karttan, kos, parcaliFatura, tahsilat } = X;
const KASIM = "2026-11-20", ARALIK = "2026-12-20";
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => { const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: `Kart ${o.k.length + 1}`, registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true })); o.k.push(id); for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) })); });
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const mahsup = (gun, tutar, alisTutar, satis = 0) => elle(gun, async (p, o) => { const { id } = await p.fatura(o.C, g(gun), 1, { rest: "open" }, { kind: "purchase", fiyat: alisTutar }); await p.mahsup(id, "invoice", o.f[satis].id, tutar, g(gun)); });
const mahsupKayit = (gun, tutar, satis = 0) => elle(gun, async (p, o) => { const r = await p.kayit(o.C, "credit", tutar, g(gun)); await p.mahsup(o.f[satis].id, "entry", r.entryId, tutar, g(gun)); });
const iptal = (gun, n = 0) => elle(gun, (p, o) => p.iptal(o.f[n].id));
const IS1 = [parcaliFatura("01.10", 500, "01.12"), kart("01.10", 500, [["01.12", 500]])];
const IS1B = [parcaliFatura("01.10", 500, "01.12"), kart("01.10", 500, [["01.11", 200], ["01.12", 300]])];
const IS2 = [parcaliFatura("10.10", 600, "10.11"), kart("10.10", 600, [["10.11", 200], ["10.12", 200], ["10.01", 200]])];
const IS2T = IS2;
const yol = { "yok": () => [], "Mahsup Et 500 (alış 500)": gun => [mahsup(gun, 500, 500)], "Mahsup Et 300 (alış 300)": gun => [mahsup(gun, 300, 300)], "Mahsup Et 500 (alış 800)": gun => [mahsup(gun, 500, 800)], "Mahsup Et Alacak Yaz 500": gun => [mahsupKayit(gun, 500)], "düğmesiz alış 500": gun => [alis(gun, 500)], "düğmesiz alış 300": gun => [alis(gun, 300)], "tahsilat 500": gun => [tahsilat(gun, 500)], "Alacak Yaz 500": gun => [alacakYaz(gun, 500)], "faturaya bağlı 500": gun => [faturaya(gun, 0, 500)] };
const H = {};
for (const [ad, f] of Object.entries(yol)) { H[`${ad}`] = { adim: [...IS1, ...IS2T, ...f("15.10"), iptal("20.10")] }; H[`${ad} · iki taksitli`] = { adim: [...IS1B, ...IS2T, ...f("15.10"), iptal("20.10")] }; }
H["İKİZ: 1. iş hiç yok, alış 500"] = { adim: [...IS2T, alis("15.10", 500)] };
H["İKİZ: 1. iş hiç yok, alış 300"] = { adim: [...IS2T, alis("15.10", 300)] };
H["İKİZ: 1. iş hiç yok, alış 800"] = { adim: [...IS2T, alis("15.10", 800)] };
H["İKİZ: 1. iş hiç yok"] = { adim: [...IS2T] };
const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, { k: await Promise.all(o.k.map(async id => { const r = await p.api.get(p.w(`plans/${id}`)); return r.status === 200 ? r.data.data ?? r.data : null; })) }])));
const oku = await kos({ devirli: false, hucreler: H, okumalar: [KASIM, ARALIK, OCAK], raporlu: false, sonra });
for (const ad of Object.keys(H)) {
  const e = oku.ek[ad]; let top = 0; const t = e.k.map(k => { if (!k) return "kart yok"; const x = k.totals; if (k.status === "active") top += x.remaining; return `${k.status === "active" ? "açık" : "KAPALI"} T ${x.total} Tah ${x.paid} Alış ${x.nettedBuy ?? 0} Kalan ${x.remaining} [${k.items.map(i => `${i.remaining}`).join("/")}]`; }).join(" ‖ ");
  const borc = oku[OCAK][ad].bakiye / 100;
  console.log(ad.padEnd(42), "borç", String(borc).padStart(5), "Kalan top", String(top).padStart(5), top === borc ? "  " : "✗ ", "| Gec 20.11/20.12/Ocak", [KASIM, ARALIK, OCAK].map(d => oku[d][ad].gecikmis / 100).join("/").padEnd(14), "|", t);
}
process.exit(0);
