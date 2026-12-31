// İkiz sürücü: aynı adımlar devirsiz (Dönem Kilidi) ve devirli dosyada. Devir günleri 05.01.2027 ve (iki=true) 05.01.2028.
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export async function hazir(agac) {
  const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
  const O5 = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
  const { islemler, saat, kurus } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
  const { yenileBaslat, bitir, oturum } = await import(`${agac}/test/fixtures/d4c2-yenile-ortak.mjs`);
  const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
  const ay = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10); };
  // adım: [gün, tür, tutar, ek]
  const yap = {
    satis: async (p, o, d, t, ek = {}) => { o.f.push({ ...(await p.fatura(o.C, d, t / 10, { rest: "open" }, { fiyat: 10, vade: ek.vade || "" })), d }); },
    alis: async (p, o, d, t, ek = {}) => { o.f.push({ ...(await p.fatura(o.C, d, t / 10, { rest: "open" }, { fiyat: 10, kind: "purchase", vade: ek.vade || "" })), d }); },
    taksitli: async (p, o, d, t, ek) => { const f = await p.fatura(o.C, d, t / 10, { cash: [], rest: "installments", installments: { count: ek.n, firstDue: ek.ilk, everyMonths: 1 } }, { fiyat: 10 }); f.d = d; o.f.push(f); o.k.push((await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).planId); },
    kart: async (p, o, d, t, ek) => { o.k.push(await p.kart(o.C, d, t, ek.n, ek.ilk, Boolean(ek.mevcut))); },
    elleKart: async (p, o, d, t, ek) => { const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: d, total: String(t), accountId: o.C, mode: "manual", coversBalance: ek.mevcut !== false }))).id; o.k.push(id); for (const [v, x] of ek.tak) await p.ok("t", p.api.post(p.w(`plans/${id}/items`), { dueDate: v, amount: String(x) })); },
    borc: async (p, o, d, t, ek = {}) => { o.e.push((await p.kayit(o.C, "debt", t, d, ek.vade ? { dueDate: ek.vade } : {})).entryId); },
    alacak: async (p, o, d, t) => { o.e.push((await p.kayit(o.C, "credit", t, d)).entryId); },
    in: async (p, o, d, t) => { o.e.push((await p.kayit(o.C, "in", t, d)).entryId); },
    out: async (p, o, d, t) => { o.e.push((await p.kayit(o.C, "out", t, d)).entryId); },
    bagli: async (p, o, d, t, ek) => { const no = o.f[ek.f].no; const x = (await p.secici(o.C, ek.taraf || "sale")).find(r => r.no === no); if (!x) throw new Error(`listede yok: ${no}`); await p.kayit(o.C, ek.taraf === "purchase" ? "out" : "in", t, d, { invoiceId: x.id }); },
    iade: (p, o, d, t, ek = {}) => p.iade(o.C, { ...o.f[ek.f || 0], arsiv: o.f[ek.f || 0].arsiv }, d, t / 10),
    supheli: (p, o, d, t) => p.supheli(o.C, t, d),
    degersiz: (p, o, d, t) => p.degersiz(o.C, t, d),
    cek: (p, o, d, t, ek = {}) => p.ok("çek", p.api.post(p.w("cheques"), { direction: ek.yon || "in", instrument: "cheque", accountId: o.C, amount: String(t), issueDate: d, dueDate: ek.vade || ay(d, 3), serialNo: `S${o.C.slice(-6)}-${t}`, bank: "Ziraat", similarOk: true })),
    sil: (p, o, d, t, ek) => p.ok("sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.e[ek.e]}?cashForce=1`))),
    geri: async (p, o, d, t, ek) => { const c = (await p.ok("silinenler", p.api.get(p.w("x").replace("/api/workspace/x", "/api/admin/trash")))).find(r => r.ref === o.e[ek.e] || r.id.endsWith(`:${o.e[ek.e]}`)); return p.ok("geri", p.api.post(p.w("x").replace("/api/workspace/x", "/api/admin/trash/restore"), { id: c.id, force: true, cashForce: true })); },
    karttan: (p, o, d, t, ek = {}) => p.karttan(o.C, t, d, o.k[ek.k || 0]),
  };
  async function oku(p, o) {
    const r = await p.oku(o.C);
    const af = await p.rapor("acik-faturalar", `account=${o.C}`);
    const i = ad => af.headers.indexOf(ad);
    const yas = (await p.rapor("alacak-yaslandirma"));
    return { bakiye: r.bakiye / 100, gecikmis: r.gecikmis, supheli: r.supheli / 100, kart: r.kart, acik: af.rows.map(x => `${/Satış\)/.test(x[i("Taraf")]) ? "S" : "A"} ${x[i("Kalan")].replace(/,00 TL$/, "")}`).sort().join(" + "), secici: (await p.secici(o.C)).map(x => x.kalan / 100).join(","), yas: (yas.rows.find(x => x[0] === o.ad) || []).slice(1).join("|") };
  }
  /** hucreler: { ad: { adim: [[gün, tür, tutar, ek]…], oku: [gün…] } } */
  async function kos(hucreler, { devirli, iki = false, hata = true, sonra = null, ilkGun = "2026-09-01" } = {}) {
    const s = saat(ilkGun);
    const side = await boot({ log: createLogger("silent"), now: s.now });
    const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
    const p = islemler(side.api, company);
    const O = {};
    for (const no in hucreler) { O[no] = { ad: `Cari ${no}`, f: [], k: [], e: [], red: [] }; O[no].C = await p.cari(O[no].ad); }
    const dg = ["2027-01-05", ...(iki ? ["2028-01-05"] : [])];
    const gunler = [...new Set([...Object.values(hucreler).flatMap(h => [...h.adim.map(a => a[0]), ...h.oku]), ...dg])].sort();
    const out = Object.fromEntries(Object.keys(hucreler).map(no => [no, {}]));
    for (const gun of gunler) {
      s.gun(gun);
      if (dg.includes(gun)) {
        const K = `${Number(gun.slice(0, 4)) - 1}-12-31`;
        if (devirli) { await O5.devret(side.api, company, K); for (const o of Object.values(O)) for (const f of o.f) if (!f.arsiv && f.d <= K) f.arsiv = `arsiv:${K.slice(0, 4)}:${f.id}`; }
        else if (!process.env.KILITSIZ) await p.kilit(K);
      }
      for (const [no, h] of Object.entries(hucreler)) for (const [g, tur, t, ek] of h.adim) if (g === gun) {
        try { await yap[tur](p, O[no], gun, t, ek); } catch (e) { O[no].red.push(`${gun} ${tur} ${t}: ${e.message.slice(0, 500)}`); }
      }
      for (const [no, h] of Object.entries(hucreler)) if (h.oku.includes(gun)) out[no][gun] = await oku(p, O[no]);
    }
    let mut = "ok"; try { await p.mutabakat("son"); } catch (e) { mut = e.message.slice(0, 300); }
    const ek = sonra ? await sonra({ p, O, side, company, s }) : null;
    await side.server.close();
    return { out, red: Object.fromEntries(Object.entries(O).map(([n, o]) => [n, o.red])), mut, ek };
  }
  return { kos, yap, boot, O5, islemler, saat, kurus, yenileBaslat, bitir, oturum, createLogger, oku };
}
