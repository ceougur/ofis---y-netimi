// KİLİT TUR 4a — ölçüm (tasarım notu için): ROOT=<kod> ADIMLAR="fis,kilit:2025-11-30,fis,kilit:2025-12-31,fis,ters:<n>,bak" node olc.mjs
// Fikstür surum-2.4.9-s127 (programın ürettiği v2.4.9 verisi). Her adımda yanıt kodu + veri tabanı (fişler, etkin fiş, kilit, kilit izi).
const ROOT = process.env.ROOT;
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { CURRENT, bootVersion } = await import(`${ROOT}/test/guvenilirlik/surumler.mjs`);
const { readFixture, unpackFixture } = await import(`${ROOT}/test/guvenilirlik/fikstur.mjs`);
const URL = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `k4a-olc-${process.pid}-${String(++seq).padStart(8, "0")}`;
const codeOf = res => res.data?.code ?? res.data?.error?.code ?? "";
const class15 = entries => {
  const out = new Map();
  for (const entry of entries) for (const line of entry.lines) if (/^[1-5]/.test(line.account)) out.set(line.account, (out.get(line.account) || 0) + line.debit - line.credit);
  return out;
};
const name = "surum-2.4.9-s127";
const meta = readFixture(name);
const today = meta.oncesi?.today || String(meta.now || "").slice(0, 10);
const fixture = unpackFixture(name);
const server = await bootVersion(CURRENT, { dataDir: fixture.dataDir, backupDir: fixture.backupDir, maxCompanies: 10, now: { time: `${today}T12:00:00+03:00`, fixed: true }, integrityScan: false });
const posted = [];
try {
  const { app } = server;
  await app.ledger.snapshots.runPending();
  const api = await server.login();
  const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
  const state = () => {
    const rows = app.store.all("SELECT v.year, v.no, v.date, v.type, v.description, v.total_minor, v.created_at, (SELECT r.date FROM ledger_vouchers r WHERE r.reversal_of = v.id) AS ters FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' ORDER BY v.rowid");
    return rows.map(v => `${v.year}-${v.no} ${v.date} ${v.total_minor / 100} ters=${v.ters || "-"} «${v.description}»`).join(" | ");
  };
  const runs = () => app.store.all("SELECT no, kind, state, through, rule_version, created_at FROM ledger_snapshot_runs ORDER BY no").map(r => `${r.no}:${r.kind}/${r.state}/${r.through}/${r.rule_version}`).join(" ");
  const bad = () => {
    const karma = class15(app.ledger.book({}));
    const fresh = class15(app.ledger.build().filter(entry => !String(entry.id).startsWith("voucher")));
    return [...new Set([...karma.keys(), ...fresh.keys()])].filter(key => (karma.get(key) || 0) !== (fresh.get(key) || 0)).map(key => `${key}: ${(karma.get(key) || 0) / 100}↔${(fresh.get(key) || 0) / 100}`);
  };
  console.log("bugün", today, "kilit", lockOf(), "koşular", runs());
  for (const step of String(process.env.ADIMLAR || "").split(",").filter(Boolean)) {
    const [op, arg = ""] = step.split(":");
    if (op === "fis") {
      const view = (await api.get(URL)).data;
      if (view.disabled) { console.log(`fis: YAZILAMAZ ${view.code} ${view.reason.slice(0, 160)} (kilit ${lockOf()})`); continue; }
      const res = await api.post(URL, { requestId: rid(), digest: view.digest, confirm: true });
      if (res.status === 200) posted.push(res.data.voucher);
      console.log(`fis: ${res.status} ${res.data?.voucher?.noText || codeOf(res)} tarih ${res.data?.voucher?.date} tutar ${(view.totalMinor || 0) / 100} (kilit ${lockOf()})`);
    } else if (op === "kilit" || op === "kaldir") {
      const target = op === "kaldir" ? "" : arg;
      const res = await api.put("/api/admin/period-lock", { lockedUntil: target, force: true });
      await app.ledger.snapshots.runPending();
      const body = res.data?.error && typeof res.data.error === "object" ? res.data.error : res.data;
      console.log(`kilit ${target || "(kaldır)"}: ${res.status} ${codeOf(res)} → kilit ${lockOf()}${res.status !== 200 ? ` ileti: ${typeof res.data?.error === "string" ? res.data.error : JSON.stringify(body).slice(0, 600)}` : ""}`);
    } else if (op === "ters") {
      const v = posted[Number(arg) - 1];
      const res = await api.post(`/api/admin/ledger/vouchers/${v.id}/reverse`, { requestId: rid() });
      console.log(`ters ${v.noText}: ${res.status} ${res.data?.voucher?.date || codeOf(res)} ${res.status !== 200 ? JSON.stringify(res.data).slice(0, 200) : ""}`);
    } else if (op === "bak") {
      const view = (await api.get(URL)).data;
      const card = (await api.get("/api/workspace/ledger/lock")).data;
      console.log(`bak: kilit ${lockOf()} Kural Farkı yazılabilir ${!view.disabled} ${view.code} ${(view.totalMinor || 0) / 100} · kart unlock ${JSON.stringify(card.unlock)?.slice(0, 300)}`);
    }
    console.log(`   fişler: ${state() || "-"} · defter farkı ${JSON.stringify(bad())}`);
  }
  console.log("koşular", runs());
} finally {
  await server.close().catch(() => {});
  fixture.cleanup();
}
