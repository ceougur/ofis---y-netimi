// node devir-hiz.mjs devir|hiz <ağaç>  (GS_YOL)
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [is, R] = process.argv.slice(2);
const { boot } = await import(`${R}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`);
const kutu = (p, C, id, t, g, v) => p.ok("kutu", p.api.put(p.w(`accounts/${C}/entries/${id}`), { kind: "out", amount: String(t), date: g, method: "cash", cashForce: true, expense: v, ...(v ? { expenseCode: "rent" } : {}) }));
if (is === "devir") {
  const { devret } = await import(`${R}/test/fixtures/ikiz-255-ortak.mjs`);
  for (const devirli of [false, true]) for (const ters of [false, true]) {
    const s = saat("2026-12-20"); const side = await boot({ now: s.now });
    const co = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, co);
    const C = await p.cari("Ortak", "supplier"); await p.kayit(C, "in", 10000, "2026-12-01"); await p.fatura(C, "2026-12-05", 1, { rest: "open" }, { kind: "purchase", fiyat: 6000 });
    const eski = (await p.kayit(C, "out", 1000, "2026-12-10", { expense: true, expenseCode: "rent" })).entryId;
    s.gun("2027-01-05"); if (devirli) await devret(side.api, co);
    const a = (await p.kayit(C, "out", 8000, "2027-01-05")).entryId; const b = (await p.kayit(C, "out", 4000, "2027-01-05")).entryId; s.gun("2027-01-20");
    for (const [id, t] of ters ? [[b, 4000], [a, 8000]] : [[a, 8000], [b, 4000]]) await kutu(p, C, id, t, "2027-01-05", true);
    const k = await p.ok("kart", p.api.get(p.w(`accounts/${C}`)));
    const r = devirli ? await p.api.put(p.w(`accounts/${C}/entries/${eski}`), { kind: "out", amount: "1000", date: "2026-12-10", method: "cash", cashForce: true, expense: false }) : { status: "-" };
    console.log(`${devirli ? "devredilmiş" : "devredilmemiş"} · ${ters ? "yeniden eskiye" : "eskiden yeniye"}`.padEnd(40), "bakiye", k.totals.balance, "gider", [a, b].map(id => JSON.stringify(k.ledger.find(l => l.entryId === id || l.id === id)?.expense?.amount ?? k.ledger.find(l => String(l.entryId || l.id).includes(id))?.expense ?? null)).join(" / "), devirli ? `geçen yılın kutusu: ${r.status} ${r.error || ""}`.slice(0, 200) : "");
    await p.mutabakat("son");
  }
} else {
  const s = saat("2026-12-20"); const side = await boot({ now: s.now }); const co = (await side.api.post("/api/companies", { name: "Hız" })).data.company.id; const p = islemler(side.api, co);
  for (const [n, alinan] of [[24, true], [120, true], [240, true], [240, false]]) {
    const C = await p.cari(`Kişi ${n} ${alinan}`, "supplier"); if (alinan) await p.kayit(C, "in", 500000, "2026-01-02");
    const ids = []; const gun = i => new Date(Date.UTC(2026, 0, 3 + Math.floor((i * 340) / n))).toISOString().slice(0, 10);
    for (let i = 0; i < n; i += 1) { if (i % 2) await p.kayit(C, "credit", 1000, gun(i)); ids.push([(await p.kayit(C, "out", 1500, gun(i), { expense: true, expenseCode: "rent" })).entryId, gun(i)]); }
    const sure = []; for (const [id, g] of [ids[0], ids[n >> 1], ids[n - 1]]) for (const v of [false, true]) { const t = performance.now(); await kutu(p, C, id, 1500, g, v); sure.push(Math.round(performance.now() - t)); }
    console.log(`GS_YOL=${process.env.GS_YOL || ""} işaretli ödeme ${n}, alınan para ${alinan ? "var" : "yok"}: kaldır / işaretle ms — en eski ${sure[0]} / ${sure[1]}, ortadaki ${sure[2]} / ${sure[3]}, en yeni ${sure[4]} / ${sure[5]}`);
  }
}
process.exit(0);
