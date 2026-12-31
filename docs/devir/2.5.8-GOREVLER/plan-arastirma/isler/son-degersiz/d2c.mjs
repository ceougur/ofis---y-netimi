// D2c (T2-15): Değersiz iki yıla bölünür; pay toplamı faturanın KDV'sine eşit mi, ara toplam kümülatif orana eşit mi. devirli (bu kod / 2.5.5 / 2.5.6 devri) ↔ devredilmemiş ikiz.
const agac = process.argv[2];
const { dosyaAc, islemler, klasor } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const { degersiz } = await import(`${agac}/test/fixtures/degersiz-kdv-255-ortak.mjs`);
const { previewOf } = await import(`${agac}/test/fixtures/devir-d4b1-ortak.mjs`);
const { at, waitJob } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
let t = 58201; const R = () => { t |= 0; t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const V = Array.from({ length: 24 }, (_, i) => ({ f: Array.from({ length: 1 + (i % 2) }, () => ({ net: Math.round(3000 + R() * 200000) / 100, kdv: [1, 10, 20][Math.floor(R() * 3)] })), a: 0.1 + R() * 0.5, b: 0.2 + R() * 0.6 }));
const TL = m => (m / 100).toFixed(2);
for (const surum of ["", "v2.5.6", "v2.5.5"]) {
  const yer = klasor(); let D = await dosyaAc("2026-11-10", { ...(surum ? { surum } : {}), yer }); D.tik(); const co = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
  let Q; const bagla = () => { Q = { devirli: degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, co) })), ikiz: degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, "sirket-001") })) }; }; bagla(); const x = { devirli: [], ikiz: [] };
  const her = async f => { for (const n of ["devirli", "ikiz"]) await f(Q[n], x[n], n); };
  await her(async (q, k) => { for (const [i, v] of V.entries()) { const C = await q.cari("K" + i); let top = 0, kdv = 0; for (const [j, f] of v.f.entries()) { const id = await q.fatura(C, "2026-11-10", { net: f.net, kdv: f.kdv, vade: `2026-11-${15 + j}` }); const v1 = Math.round(f.net * f.kdv); kdv += v1; top += Math.round(f.net * 100) + v1; if (Math.round(Number((await q.oku(`invoices/${id}`)).open) * 100) !== Math.round(f.net * 100) + v1) console.log('TUTAR FARKLI', JSON.stringify(f)); } k.push({ C, top, kdv }); } });
  D.gun("2026-12-01"); await her(async (q, k) => { for (const o of k) o.d = await q.supheliAl(o.C, TL(o.top), "2026-12-01"); });
  const wr = async (q, o, m, gun) => { const r = await q.dene(`accounts/${o.C}/doubtful/${o.d}/write-off`, { amount: TL(m), date: gun, vatShare: true }); if (r.status !== 200) return { red: `${r.status} ${r.error.slice(0, 160)}` }; return r.data.vatMinor; };
  D.gun("2026-12-10"); await her(async (q, k) => { for (const [i, o] of k.entries()) { o.w = Math.round(o.top * V[i].a); o.p = [await wr(q, o, o.w, "2026-12-10")]; } });
  D.gun("2027-01-02"); await her(async q => { await q.mahsup("2026-11"); await q.mahsup("2026-12"); }); D.gun("2027-01-05"); const p = await previewOf(D.api, { company: co, cutoff: "2026-12-31" }); const st = await D.api.post("/api/admin/devir/uygula", { company: co, cutoff: "2026-12-31", option: "borc-alacak", previewId: p.id }); if (st.status !== 200) { console.log("DEVİR BAŞLAMADI", st.status, JSON.stringify(p.result?.onDenetim?.durdurur || st.data).slice(0, 900)); process.exit(1); } const job = await waitJob(D.api, st.data.id); if (job.state !== "done") console.log("devir", JSON.stringify(job).slice(0, 300));
  if (surum) { await D.close(); D = await dosyaAc("2027-01-06", { yer }); D.tik(); bagla(); }
  D.gun("2027-02-20"); await her(async (q, k) => { for (const [i, o] of k.entries()) { const k1 = o.top - o.w; const y = Math.round(k1 * V[i].b); o.p.push(await wr(q, o, y, "2027-02-20"), await wr(q, o, k1 - y, "2027-02-20")); } });
  let ara = 0, araFark = 0, tam = 0, fark = 0, ayri = 0, red = 0; for (let i = 0; i < V.length; i++) { for (const n of ["devirli", "ikiz"]) { const o = x[n][i]; if (o.p.some(z => typeof z !== "number")) { red++; if (red < 4) console.log("red", n, i, JSON.stringify(o.p).slice(0, 300)); continue; } const s = o.p.reduce((a, b) => a + b, 0); if (V[i].f.length === 1) { const kum = o.w + Math.round((o.top - o.w) * V[i].b); ara++; const bek = Math.round(o.kdv * kum / o.top); if (o.p[0] + o.p[1] !== bek) { araFark++; if (araFark < 4) console.log(`ARA ${n} K${i} ${o.p[0] + o.p[1]} beklenen ${bek}`); } } if (s === o.kdv) tam++; else { fark++; if (fark < 8) console.log(`FARK ${surum || "bu kod"} ${n} K${i} toplam ${TL(o.top)} KDV ${TL(o.kdv)} paylar ${o.p.map(TL)} = ${TL(s)}`); } } if (JSON.stringify(x.devirli[i].p) !== JSON.stringify(x.ikiz[i].p)) { ayri++; if (ayri < 4) console.log(`DEVİRLİ ≠ İKİZ K${i} ${x.devirli[i].p.map(String)} ↔ ${x.ikiz[i].p.map(String)}`); } }
  console.log(`${surum || "bu kod"}: toplam = KDV ${tam}, farklı ${fark}, red ${red}, ara toplam ${ara} farklı ${araFark}, devirli ≠ ikiz ${ayri}`); await D.close(); removeTestDir(yer.root);
}
process.exit(0);
