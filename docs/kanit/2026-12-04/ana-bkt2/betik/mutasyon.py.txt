# BKT-2 mutasyon koşucusu. Kullanım: python3 -I mutasyon.py <kopya kökü> <TZ> <mutant kimlikleri virgülle>
# Her mutant: dosyada TAM BİR eşleşme değişir → testi koşulur → dosya git ile geri alınır. Yakalandı = test çıkışı ≠ 0.
import json, os, subprocess, sys, time

ROOT, TZ, IDS = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
E2E_GRUP = ["node", "test/e2e/senaryo-grup-raporu-252.mjs"]
E2E_BKT1 = ["node", "test/e2e/senaryo-bkt1-cari-252.mjs"]
E2E_F1 = ["node", "test/e2e/senaryo-bkt2-rapor-merkezi-252.mjs"]
E2E_F2 = ["node", "test/e2e/senaryo-bkt2-canli-252.mjs"]
U_GRT = ["node", "--test", "test/bkt2-grup-tahsilat-acilis-252.test.mjs"]
U_IMLEC = ["node", "--test", "test/bkt2-canli-imlec-252.test.mjs"]
RC = "client/assets/hof-report-center.js"
M = {
  "M09": (RC, '        center.params.subgroup = "";\n', "", E2E_GRUP),
  "M10": (RC, "thisWeek: { from: iso(y, m, d - weekday), to: iso(y, m, d - weekday + 6) },", "thisWeek: { from: iso(y, m, d - weekday + 1), to: iso(y, m, d - weekday + 7) },", E2E_GRUP),
  "M21": ("client/assets/hof-core.js", "      if (input && changed.has(input)) setTimeout(() => run(input), 0);", "      void input;", E2E_BKT1),
  "M26": ("server/routes/report-center.mjs", "      const group = account.groupName ? account.groupId : NO_GROUP;", "      const group = account.groupId || NO_GROUP;", U_GRT),
  "M32": (RC, 'const group = saved.group === NO_GROUP || (center?.groups || []).some(item => item.id === saved.group) ? saved.group : "";', 'const group = saved.group || "";', E2E_GRUP),
  "M33": (RC, "sub.disabled = !subgroupsOf(center.params.group).length;", "sub.disabled = false;", E2E_GRUP),
  "M36": ("client/assets/hof-core.js", 'if (event.key === "Enter") run(input);', "if (false) run(input);", E2E_BKT1),
  "M38": ("client/assets/hof-accounts.js", "    if (hint && next) hint.textContent = next.textContent;", "    if (hint && next) void 0;", E2E_BKT1),
  # Yeni kodun kendi mutantları
  "K-F1-ESKI": (RC, '    if (range.state === "ok") applyRange(range);', "    void applyRange;", E2E_F1),
  "K-F1-NOT": (RC, '    setRangeNote(range.state === "invalid" ? `${range.why}; rapor önceki dönemle (${periodText()}) gösteriliyor.` : "");', '    setRangeNote("");', E2E_F1),
  "K-F2-IMLEC-YOK": ("server/lib/events.mjs", '    write(client, frame("cursor", {}, `${epoch}.${sequence}`));', "", U_IMLEC + ["test/e2e/senaryo-bkt2-canli-252.mjs"]),
  "K-F2-KART": ("client/assets/hof-overview.js", "      if (data?.resumed) render();\n      else reloadSoon(300);", "      reloadSoon(300);", E2E_F2),
  "K-F2-TAKVIM": ("client/assets/hof-promises.js", 'HOF.on("live:hello", data => !data?.resumed && liveSoon());', 'HOF.on("live:hello", () => liveSoon());', E2E_F2),
  "K-F2-KACAN-YOK": ("server/lib/events.mjs", "    const resumed = last !== null && last <= sequence && (history[0]?.seq ?? sequence + 1) <= last + 1;", "    const resumed = last !== null && last <= sequence;", U_IMLEC),
  "K-GRT-KATMA": ("server/routes/accounts.mjs", "total: roundMoney((Math.round(row.collected.total * 100) + Math.round(row.collected.opening * 100)) / 100)", "total: row.collected.total", U_GRT),
  "K-GRT-IKI-KEZ": ("server/routes/accounts.mjs", "total: roundMoney((Math.round(row.collected.total * 100) + Math.round(row.collected.opening * 100)) / 100)", "total: roundMoney((Math.round(row.collected.total * 100) + 2 * Math.round(row.collected.opening * 100)) / 100)", U_GRT),
}
env = dict(os.environ, TZ=TZ)
out = []
for mid in IDS:
  path, old, new, cmd = M[mid]
  full = os.path.join(ROOT, path)
  src = open(full, encoding="utf-8").read()
  n = src.count(old)
  if n != 1:
    out.append({"id": mid, "tz": TZ, "sonuc": f"UYGULANAMADI (eşleşme {n})"}); print(out[-1], flush=True); continue
  open(full, "w", encoding="utf-8").write(src.replace(old, new))
  t0 = time.time()
  if cmd[1] == "--test" and len(cmd) > 3 and cmd[3].startswith("test/e2e/"):
    runs = [cmd[:3], ["node", cmd[3]]]
  else:
    runs = [cmd]
  codes, why = [], ""
  try:
    for c in runs:
      p = subprocess.run(c, cwd=ROOT, env=env, capture_output=True, text=True, timeout=1500)
      codes.append(p.returncode)
      text = p.stdout + p.stderr
      open(f"/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt2/log/mut-{mid}-{TZ.replace('/', '-')}.log", "a", encoding="utf-8").write(f"### {' '.join(c)}\n{text}\n")
      fails = [line.strip() for line in text.splitlines() if line.strip().startswith(("✗", "not ok", "error:")) ]
      if fails and not why: why = " | ".join(fails[:3])[:400]
  except subprocess.TimeoutExpired:
    codes.append("süre"); why = why or "süre sınırı"
  finally:
    subprocess.run(["git", "checkout", "--", path], cwd=ROOT, check=True)
  caught = any(code != 0 for code in codes)
  out.append({"id": mid, "tz": TZ, "dosya": path, "test": " + ".join(" ".join(c) for c in runs), "cikis": codes, "sonuc": "YAKALANDI" if caught else "YAŞADI", "neden": why, "sn": round(time.time() - t0)})
  print(json.dumps(out[-1], ensure_ascii=False), flush=True)
status = subprocess.run(["git", "status", "-s", "--", "client", "server"], cwd=ROOT, capture_output=True, text=True).stdout
print("kopya temiz" if not status.strip() else f"KOPYA KİRLİ: {status}", flush=True)
