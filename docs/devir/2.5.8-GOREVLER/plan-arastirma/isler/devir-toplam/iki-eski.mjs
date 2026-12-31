// ET-47 (c): iki ESKİ belgenin mahsubu veriden yazılsa borç sırası ve Mutabakat doğru okur mu (ekran ve uç nokta yok; veri tabanına doğrudan, yalnız deneme). node iki-eski.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { DatabaseSync } = await import("node:sqlite");
const { fatura, alis, kos, OCAK, SUBAT, elle, g } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const H = { ESKI: { adim: [fatura("05.12", 400, "20.12"), alis("10.12", 400, "20.12")] }, FARKLI: { adim: [fatura("05.12", 900, "20.12"), alis("10.12", 400, "20.12")] } };
for (const devirli of [false, true]) {
  const x = await kos({ devirli, hucreler: H, okumalar: [OCAK], raporlu: false, sonra: async ({ p, O, dosya, s }) => { const out = {}; for (const [no, o] of Object.entries(O)) {
    const once = (await p.rapor("acik-faturalar", `account=${o.C}`)).rows.length;
    if (!devirli) await p.mahsup(o.f[0].id, "invoice", o.f[1].id, 400, "2027-01-20");
    else { const db = new DatabaseSync(dosya); const run = db.prepare("SELECT run_id AS r FROM devir_history LIMIT 1").get().r; const ids = [o.f[0].id, o.f[1].id].map(id => `devir-2026-kalem-inv:${id}`);
      ids.forEach((id, i) => { if (!db.prepare("SELECT 1 AS x FROM account_entries WHERE id = ?").get(id)) db.prepare("INSERT INTO account_entries (id, account_id, kind, amount, date, note, source, source_id, due_date, expected_date, is_opening, created_by, created_at, devir_run, devir_role) VALUES (?, ?, ?, 0, '2027-01-01', ?, '', '', '2026-12-20', '', 0, 'system', '2027-01-01T00:00:00.000Z', ?, '')").run(id, o.C, i ? "credit" : "debt", `Devir: ${o.f[i].no} (${i ? "10" : "05"}.12.2026)`, run); });
      db.prepare("INSERT INTO invoice_offsets (id, account_id, invoice_id, counter_type, counter_id, amount, date, note, created_by, created_at) VALUES (?, ?, ?, 'entry', ?, 400, '2027-01-20', '', 'system', '2027-01-20T10:00:00.000Z')").run(`offset-x-${no}`, o.C, ids[0], ids[1]); db.close(); }
    let m = "yeşil"; try { await p.mutabakat("x"); } catch (e) { m = e.message.slice(0, 260); }
    const t = await p.oku(o.C); out[no] = `açık satır ${once} → ${(await p.rapor("acik-faturalar", `account=${o.C}`)).rows.map(r => r[6]).join(" + ") || 0} · bakiye ${t.bakiye / 100} gecikmiş ${t.gecikmis} · Mutabakat ${m}`; } return out; } });
  console.log(devirli ? "devirli " : "devirsiz", JSON.stringify(x.ek, null, 1));
}
process.exit(0);
