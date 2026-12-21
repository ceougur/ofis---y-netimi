// (1) büyük dönem (2.500 kasa satırı; kilit başa kadar geri → K) + (2) K'de kilitli, kilit değişmeden yalnız kart fiyatı; (5) ikinci yılın devrinde kilit / devir tabanı.
import { K, NOW, AGAC, ac, adim, veri, takas, raporlar, donmus, fark, at, oturum, yenileBaslat, bitir, arsivOf, liveOf, acilislar, kapat, nedenMetni, must, restart, servers, read, F, A, G, Y } from "./ortak.mjs";
import path from "node:path";
const mod = process.argv[2];
if (mod === "buyuk") {
  const kur = async ad => { const s = await ac(ad, { gateVerify: false }); const ids = await veri(s); await adim(s, ids, null, ["kilit", "2025-12-31"]);
    for (let i = 0; i < 2500; i += 1) await must("k", s.api.post(at("/api/workspace/cash", s.company), { kind: i % 3 ? "in" : "out", amount: String(1 + (i % 7)), date: `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`, description: `h ${i}`, cashForce: true }));
    await adim(s, ids, null, ["kilit", K]); return { s, ids }; };
  const k = await kur("K"); const o = await kur("O"); const D1 = [["kilit", "2025-12-31"], ["borc", 900], ["gider", 40, "2026-03-05"], ["kilit", K]];
  for (const x of D1) await adim(k.s, k.ids, null, x); await takas(k.s.api, { company: k.s.company }); await takas(o.s.api, { company: o.s.company });
  const job = await yenileBaslat(o.s.api, o.s.company); for (const x of D1) await adim(o.s, o.ids, job, x);
  const t0 = Date.now(); const r = await bitir(o.s.api, job); console.log("Bitir", r.state, nedenMetni(r).slice(0, 300), Date.now() - t0, "ms");
  const src = donmus(path.join(path.dirname(arsivOf(o.s)), "devir-kaynagi.sqlite")); console.log("kaynak satır", src.satir.length, "son koşu", JSON.stringify(src.kosu.at(-1)));
  console.log("arşiv donmuş farkı", JSON.stringify(fark(donmus(arsivOf(k.s)).satir, donmus(arsivOf(o.s)).satir)).slice(0, 400), "açılış", JSON.stringify(fark(acilislar(liveOf(k.s)), acilislar(liveOf(o.s)))));
}
if (mod === "fiyat") {
  const s = await ac("F"); const ids = await veri(s); await takas(s.api, { company: s.company }); const job = await yenileBaslat(s.api, s.company);
  await adim(s, ids, job, ["fiyat", 150]);
  const b = (await s.api.get(oturum(`/api/workspace/financial-statements/balance-sheet?date=${K}`, s.company, job))).data; console.log("oturum (kilit değişmedi, kart 150) 31.12 aktif", b.toplamlar.aktifMinor);
  const r = await bitir(s.api, job); console.log("Bitir", r.state, nedenMetni(r).slice(0, 300)); const a = (await s.api.get(`${at(`/api/workspace/financial-statements/balance-sheet?date=${K}`, s.company)}&hofArchive=2026`)).data; console.log("arşiv", a.toplamlar.aktifMinor);
}
if (mod === "ikinci") {
  const K2 = "2027-12-31"; const NOW2 = { time: new Date("2028-01-05T10:00:00+03:00"), fixed: true };
  let s = await ac("İki"); const ids = await veri(s); const co = s.company; await takas(s.api, { company: co });
  s = Object.assign(await restart(s, { now: NOW2 }), { company: co }); servers.push(s.server);
  const e = await must("borç", s.api.post(at(`/api/workspace/accounts/${ids.cari}/entries`, co), { kind: "debt", amount: "100", date: "2027-12-30", note: "2027" })); ids.entry = e.entry?.id || e.entryId || e.id;
  await must("k2", s.api.put(at("/api/admin/period-lock", co), { lockedUntil: K2 }));
  const { previewOf } = await import(`${AGAC}/test/fixtures/devir-d4b1-ortak.mjs`); const pj = await previewOf(s.api, { company: co, cutoff: K2 }); const p = { status: 200 };
  console.log("ön izleme 2027", p.status, pj.state, JSON.stringify((pj.result?.onDenetim?.durdurur || []).map(x => x.kod)));
  const u = await s.api.post("/api/admin/devir/uygula", { company: co, cutoff: K2, option: "borc-alacak", previewId: pj.id }); const dj = await F.waitJob(s.api, u.data.id); console.log("devir 2027", dj.state, nedenMetni(dj).slice(0, 400));
  for (const tutar of [150, 175]) {
    const job = await yenileBaslat(s.api, co, { year: "2027", ikinciOnay: true });
    const o = q => `${at(q, co)}&hofArchive=2027&yenile=${job.id}`;
    if (tutar === 150) for (const g of ["2026-11-30", ""]) { const r = await s.api.put(o("/api/admin/period-lock"), { lockedUntil: g }); console.log(`taban engeli '${g}'`, r.status, r.data.code, "\n ", r.data.error); }
    await must("k", s.api.put(o("/api/admin/period-lock"), { lockedUntil: tutar === 150 ? "2027-12-29" : "2026-12-31" }));
    await must("b", s.api.put(o(`/api/workspace/accounts/${ids.cari}/entries/${ids.entry}`), { kind: "debt", amount: String(tutar), date: "2027-12-30", note: "2027" }));
    const k = await must("k", s.api.put(o("/api/admin/period-lock"), { lockedUntil: K2 }));
    const r = await bitir(s.api, job); const acc = (await s.api.get(at("/api/workspace/accounts?limit=9", co))).data; const m = (await s.api.get(at("/api/workspace/ledger/integrity", co))).data; const ma = (await s.api.get(`${at("/api/workspace/ledger/integrity", co)}&hofArchive=2027`)).data;
    console.log("2027 yenileme", tutar, JSON.stringify(k.freeze.pending), r.state, nedenMetni(r).slice(0, 400), (acc.items || acc.accounts || acc.rows).map(x => `${x.name}=${x.balance}`).join(" "), "mutabakat", m.ok, JSON.stringify(m.failures), "arşiv", ma.ok, JSON.stringify(ma.failures));
  }
}
await kapat(); process.exit(0);
