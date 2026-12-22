// VERİ v2.5.3'ün GERÇEK koduyla üretilir, dosya YENİ kodla açılıp devredilir (GOC). Kasa eksiyken Yıl Sonu Devri. Her hücre ayrı şirket (ayrı kurulum). Kullanım: KOD=<test yardımcıları olan ağaç> SURUM=v2.5.3 node eksi-kasa.mjs
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const L = await import("/root/destek-ortam/dk-d1b2/lib.mjs");
const H = {
  "1 yalnız ödeme 900": async (a, w) => { const c = await w.cari("Tedarikçi"); await w.odeme(c, 900, "2026-12-10"); },
  "2 giriş 100, ödeme 900": async (a, w) => { const c = await w.cari("Tedarikçi"); await w.kasa("in", 100, "2026-12-09"); await w.odeme(c, 900, "2026-12-10"); },
  "3 giriş 1000, ödeme 900": async (a, w) => { const c = await w.cari("Tedarikçi"); await w.kasa("in", 1000, "2026-12-09"); await w.odeme(c, 900, "2026-12-10"); },
  "4 yalnız kasa çıkışı 50 (carisiz)": async (a, w) => { await w.kasa("out", 50, "2026-12-10"); },
  "5 kasa çıkışı 50, müşteri tahsilatı 20": async (a, w) => { const c = await w.cari("Müşteri"); await w.kasa("out", 50, "2026-12-10"); await w.tahsilat(c, 20, "2026-12-11"); },
};
const sec = (process.argv[2] || "").split(",").filter(Boolean);
for (const [ad, kur] of Object.entries(H)) {
  if (sec.length && !sec.some(s => ad.startsWith(s))) continue;
  const kok = L.yeniDizin("ek"); const s = L.saat("2026-12-20"); let api, close;
  if (process.env.SURUM) { const e = await L.bootVersion(process.env.SURUM, { ...L.dizinOf(kok), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); api = await e.login(); close = () => e.close(); }
  else { const side = await L.boot({ ...L.dizinOf(kok), now: s.now }); api = side.api; close = () => side.server.app.close(); }
  try {
    const company = (await api.post("/api/companies", { name: "Eksi Kasa" })).data.company.id; const p = L.islemler(api, company);
    const must = async (n, r) => { const x = await r; if (x.status !== 200) throw new Error(`${n}: ${x.status} ${JSON.stringify(x.data).slice(0, 200)}`); return x.data; };
    const w = {
      cari: async name => (await must("cari", api.post(p.w("accounts"), { name }))).account?.id ?? (await must("cari", api.get(p.w("accounts")))).accounts.at(-1).id,
      odeme: (c, amount, date) => must("ödeme", api.post(p.w(`accounts/${c}/entries`), { kind: "out", amount: String(amount), date, method: "cash", cashForce: true })),
      tahsilat: (c, amount, date) => must("tahsilat", api.post(p.w(`accounts/${c}/entries`), { kind: "in", amount: String(amount), date, method: "cash" })),
      kasa: (kind, amount, date) => must("kasa", api.post(p.w("cash"), { kind, amount: String(amount), date, description: "deneme", method: "cash", cashForce: true })),
    };
    await kur(api, w); await close(); s.gun("2027-01-05");
    { const side = await L.boot({ ...L.dizinOf(kok), now: s.now }); api = side.api; close = () => side.server.app.close(); }
    let r; try { r = await L.takas(api, { company }); } catch (e) { console.log(ad, "→ ÖN DENETİM / HATA", String(e.message).slice(0, 700)); continue; }
    const y = L.islemler(api, company); const oku = async yol => { const x = await api.get(y.w(yol)); if (x.status !== 200) throw new Error(yol + ": " + x.status); return x.data; };
    if (r.job.state === "done") {
      const acilis = (await oku("cash/opening")).opening; const kasa = await oku("cash?from=2027-01-01&to=2027-01-31"); const deneme = (await oku("ledger?from=2027-01-01&to=2027-01-31")).trial.accounts;
      const but = await oku("ledger/integrity"); const h = kod => { const x = deneme.find(q => q.code === kod || String(q.code).startsWith(kod + ".")); return x ? (x.debit ?? 0) - (x.credit ?? 0) : 0; };
      console.log(ad, "· açılış", acilis?.amount, "· Kasa", kasa.totals?.balance ?? kasa.balance ?? JSON.stringify(kasa.totals), "· 100:", h("100"), "· 519:", h("519"), "· 770:", h("770"), "· Mutabakat", but.ok ?? but.state ?? JSON.stringify(but).slice(0, 120));
    }
    console.log(ad, "→", r.job.state, r.job.state === "done" ? "" : JSON.stringify((r.job.nedenler || []).map(n => [n.kod, n.baslik, String(n.neOldu).slice(0, 420)])));
  } catch (e) { console.log(ad, "→ kurulum hatası", String(e.message).slice(0, 400)); } finally { await close(); L.sil(kok); }
}
