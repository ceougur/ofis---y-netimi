process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2];
const { dosyaAc } = await import(`${R}/test/fixtures/fatura-255-ortak.mjs`);
const KOD = ["100", "120", "600", "391", "191", "190", "360", "770"];
const miz = async (D, on) => { const m = await D.mizan(on); return on + " " + KOD.filter(k => m[k]).map(k => `${k}=${m[k]}`).join(" "); };
const J = x => JSON.stringify(x);
const rap = async (D, id, q) => { const r = await D.api.get(D.w(`report-center/${id}?${q}`)); if (r.status !== 200) return `${id} ${r.status} ${J(r.data).slice(0, 200)}`; const d = r.data; return `${id} satır ${d.rows.length} ${J(d.rows).slice(0, 700)} | özet ${J(d.summary).slice(0, 500)} | not ${J(d.notes || []).slice(0, 700)}`; };
const kayip = async D => { const s = await D.oku("ledger/integrity"); return `Mutabakat ${s.ok} ${J(s.checks.filter(c => c.ok === false).map(c => c.code))}`; };
const uyari = async (D, id) => { const x = await D.oku(`invoices/${id}`); const f = {}; const gez = (o, p) => { for (const [k, v] of Object.entries(o || {})) { if (/cancel/i.test(k)) f[p + k] = v; else if (v && typeof v === "object" && !Array.isArray(v)) gez(v, p + k + "."); } }; gez(x, ""); return J(f); };

console.log("===== U2 peşin ödemeli fatura sonraki ay iptal (üç hâl: formda peşin / ayrı tahsilat / açık)");
for (const hal of process.argv[3] === "u2" ? ["formda", "ayri", "acik"] : []) {
  const D = await dosyaAc("2026-10-10"); const C = await D.cari("Ahmet Yılmaz");
  const f = await D.fatura(C, "2026-10-10", { net: 1000, kdv: 20, payment: hal === "formda" ? { cash: [{ amount: "1200", method: "cash" }] } : {} });
  if (hal === "ayri") await D.kayit(C, "in", 1200, "2026-10-10");
  D.gun("2026-10-31"); console.log(hal, "ÖNCE ", await miz(D, "2026-10-31"));
  D.gun("2026-11-05"); console.log(hal, "kart", await uyari(D, f));
  await D.iptal(f);
  console.log(hal, "SONRA", await miz(D, "2026-10-09"), "|", await miz(D, "2026-10-31"), "|", await miz(D, "2026-11-04"), "|", await miz(D, "2026-11-05"), "| cari bakiye", (await D.oku(`accounts/${C}`)).totals.balance, J(await D.ekstre(C)));
  for (const [id, q] of [["satis-faturalari", "from=2026-10-01&to=2026-10-31"], ["gelir-tablosu", "from=2026-10-01&to=2026-10-31"], ["gelir-tablosu", "from=2026-11-01&to=2026-11-30"], ["kasa-hareketleri", "from=2026-10-01&to=2026-11-30"], ["cari-mizani", "from=2026-10-01&to=2026-10-31"]]) console.log("  ", q.slice(5, 12), await rap(D, id, q));
  console.log("  ", await kayip(D)); await D.close();
}

if (process.argv[3] === "u2") process.exit(0);
console.log("===== U3 ayın son günü mahsup + aynı gün iptal (Kasım 30) ve ikiz: ertesi gün iptal");
for (const hal of ["ayniGun", "ertesiGun", "alis"]) {
  const D = await dosyaAc("2026-11-10"); const C = await D.cari("Ahmet Yılmaz"); const S = await D.cari("Satıcı", "supplier");
  const f = await D.fatura(C, "2026-11-10", { net: 5000, kdv: 20 }); D.gun("2026-11-12"); await D.fatura(C, "2026-11-11", { net: 3000, kdv: 20 });
  const a = await D.fatura(S, "2026-11-12", { kind: "purchase", net: 2000, kdv: 20 });
  D.gun("2026-11-30"); await D.mahsup("2026-11"); console.log(hal, "mahsup", await miz(D, "2026-11-30"));
  if (hal === "ertesiGun") D.gun("2026-12-01");
  const h = hal === "alis" ? a : f;
  console.log(hal, "kart", await uyari(D, h)); await D.iptal(h);
  const oku = async ad => { console.log(hal, ad, await miz(D, "2026-11-30"), "|", await miz(D, "2026-12-31"));
    for (const [x, y] of [["2026-11-01", "2026-11-30"], ["2026-12-01", "2026-12-31"]]) { const k = await D.kdv(x, y); console.log("   KDV", x.slice(0, 7), J(k.satirlar), J(k.ozet), "NOT", J(k.notlar).slice(0, 900)); }
    console.log("   fişler", J((await D.fisler()).map(r => [r.month, r.status, r.outMinor, r.inMinor, r.payableMinor, r.carryOutMinor, r.stale, r.staleReason]))); };
  await oku("iptal sonrası");
  D.gun("2026-12-31"); const p = await D.onizle("2026-12"); console.log("   Aralık ön izleme", J(p));
  if (hal !== "ertesiGun") { D.gun("2026-12-02"); await D.fisGeriAl("2026-11"); console.log("   Kasım yeniden ön izleme", J(await D.onizle("2026-11"))); await D.mahsup("2026-11"); await oku("ÇARE geri al + yeniden"); }
  console.log("  ", await kayip(D)); await D.close();
}
{ // çare yapılmadan Aralık mahsubu yapılırsa
  const D = await dosyaAc("2026-11-10"); const C = await D.cari("Ahmet Yılmaz");
  const f = await D.fatura(C, "2026-11-10", { net: 5000, kdv: 20 }); D.gun("2026-11-12"); await D.fatura(C, "2026-11-11", { net: 3000, kdv: 20 });
  D.gun("2026-11-30"); await D.mahsup("2026-11"); await D.iptal(f);
  D.gun("2026-12-15"); await D.fatura(C, "2026-12-15", { net: 10000, kdv: 20 });
  D.gun("2026-12-31"); const r = await D.dene("tax/vat-offset", { month: "2026-12" }); console.log("çaresiz Aralık mahsubu", r.status, r.error || "", await miz(D, "2026-12-31"), J(await D.onizle("2026-12").catch(e => String(e).slice(0, 200)))); await D.close();
}

console.log("===== U7 pencere gece yarısını geçerse");
for (const [ad, kes, gece, sonra, ekMahsup] of [["yıl sonu", "2026-12-20", "2026-12-31", "2027-01-01"], ["yıl sonu, fatura bugün", "2026-12-31", "2026-12-31", "2027-01-01"], ["yıl sonu + Aralık mahsubu yapılmış", "2026-12-20", "2026-12-31", "2027-01-01", "2026-12"], ["ay sonu", "2026-11-20", "2026-11-30", "2026-12-01"]]) {
  const D = await dosyaAc(kes); const C = await D.cari("Ahmet Yılmaz"); const f = await D.fatura(C, kes, { net: 5000, kdv: 20 });
  if (ekMahsup) { D.gun("2026-12-31"); await D.mahsup("2026-12"); }
  D.saat.set(`${gece}T23:59:00`); const once = await uyari(D, f);
  D.saat.set(`${sonra}T00:01:00`); const r = await D.iptalDene(f);
  console.log(ad, "| pencere:", once, "| yanıt", r.status, r.error || "", "| kart sonrası", await uyari(D, f));
  console.log("   ", J(await D.yevmiye("2026-11-01", "2027-01-31")), await miz(D, "2026-11-30"), "|", await miz(D, "2026-12-31"), "|", await miz(D, "2027-01-31"));
  for (const [x, y] of [["2026-11-01", "2026-11-30"], ["2026-12-01", "2026-12-31"], ["2027-01-01", "2027-01-31"]]) console.log("    KDV", x.slice(0, 7), J((await D.kdv(x, y)).satirlar)); await D.close();
}
process.exit(0);
