// düzenek: ac(agac) → go + adımlar. Kullanım: node x.mjs <ağaç>
export async function ac(agac) {
  const { bootGO, ACC, must } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
  const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
  let n = 0;
  const api = {
    go,
    /** adımlar: ["al",t,g] ["mal",t,g] ["ode",ad,t,g] ["gid",ad,t,g] ["kutu",ad] ["kaldir",ad] ["sil",ad] ["geri",ad] ["tutar",ad,t] ["tarih",ad,g] ["alacak",t,g] ["borc",t,g] ["not",ad] ["tasi",ad,kisi] */
    async yur(adimlar, { iz = false, kisi = null } = {}) {
      const c = kisi || await go.cari(`K ${++n}`, "other");
      const o = {}; const cikti = []; const soz = [];
      const hal = async () => [await go.bakiye(c), Object.fromEntries(Object.entries(o).filter(([, x]) => x.p).map(([k, x]) => [k, go.tutar(x.id)]))];
      const govde = (x, on) => ({ kind: "out", amount: x.t, date: x.g, expense: on, ...(on ? { expenseCode: "rent" } : {}) });
      for (const [tur, a, b, d] of adimlar) {
        const x = o[a];
        if (tur === "al") await go.yaz(c, { kind: "in", amount: a, date: b });
        else if (tur === "alad") o[a] = { id: (await go.yaz(c, { kind: "in", amount: b, date: d })).entryId, t: b, g: d };
        else if (tur === "mal") await go.alis(c, a, b);
        else if (tur === "alacak") await go.alacak(c, a, b);
        else if (tur === "borc") await go.borc(c, a, b);
        else if (tur === "satis") await go.satis(c, a, b);
        else if (tur === "cek") await go.cek(c, a, b);
        else if (tur === "ode") o[a] = { id: (await go.odeme(c, b, d)).entryId, t: b, g: d, p: 1, on: false };
        else if (tur === "gid") {
          const s = await must("ön", go.api.get(`${ACC}/${c}/open-payable?date=${d}&amount=${b}`));
          o[a] = { id: (await go.gider(c, b, d)).entryId, t: b, g: d, p: 1, on: true };
          const yaz = go.tutar(o[a].id);
          const de = Math.max(0, b - s.open);
          if (Math.abs(yaz - de) > 0.005) soz.push(`${a}: form gider ${de}, yazılan ${yaz}`);
        } else if (tur === "kutu" || tur === "kaldir") {
          const s = await must("ön", go.api.get(`${ACC}/${c}/open-payable?date=${x.g}&amount=${x.t}&payment=${x.id}${tur === "kaldir" ? "&box=clear" : ""}`));
          const once = Object.fromEntries(Object.entries(o).filter(([, y]) => y.p).map(([k, y]) => [k, go.tutar(y.id)]));
          await go.duzelt(c, x.id, govde(x, tur === "kutu")); x.on = tur === "kutu";
          if (tur === "kutu" && Math.abs((s.expense ?? 0) - go.tutar(x.id)) > 0.005) soz.push(`${a}: form ${s.expense}, yazılan ${go.tutar(x.id)}`);
          const gercek = Object.entries(o).filter(([k, y]) => y.p && k !== a && once[k] !== go.tutar(y.id)).map(([k, y]) => `${y.g}:${y.t}:${once[k]}>${go.tutar(y.id)}`).sort().join();
          const dedi = (s.others || []).map(y => `${y.date}:${y.amount}:${y.from}>${y.to}`).sort().join();
          if (gercek !== dedi) soz.push(`${a}: öbürleri form [${dedi}] yazılan [${gercek}]`);
        } else if (tur === "alc") o[a] = { id: (await go.alacak(c, b, d)).entryId, t: b, g: d, k: "credit" };
        else if (tur === "kduz") { if (b) x.t = b; if (d) x.g = d; await go.duzelt(c, x.id, { kind: x.k || "in", amount: x.t, date: x.g, note: "d" }); }
        else if (tur === "sil") await go.sil(c, x.id);
        else if (tur === "geri") await go.geriAl(x.id);
        else if (tur === "tutar") { x.t = b; await go.duzelt(c, x.id, x.p ? govde(x, x.on) : { kind: "in", amount: b, date: x.g }); }
        else if (tur === "tarih") { x.g = b; await go.duzelt(c, x.id, govde(x, x.on)); }
        else if (tur === "not") await go.duzelt(c, x.id, { ...govde(x, x.on), note: "n" + Math.random() });
        else if (tur === "tasi") await go.duzelt(c, x.id, { kind: "out", amount: x.t, date: x.g, accountId: b });
        else if (tur === "kilit") await go.kilit(a);
        else throw new Error(tur);
        if (iz) cikti.push([[tur, a, b, d].filter(v => v !== undefined).join(" "), await hal()]);
      }
      const fat = {}; for (const f of go.store.all("SELECT id, issue_date AS d FROM invoices WHERE account_id = ? ORDER BY issue_date, rowid", c)) fat[f.d] = (fat[f.d] || 0) + await go.faturaKalan(f.id);
      return { c, o, fat, son: await hal(), iz: cikti, soz };
    },
    kapat: () => go.server.close(),
  };
  return api;
}
