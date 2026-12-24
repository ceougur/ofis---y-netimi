# Devirde evrak: (A) açılış çeki / senedi (Excel "carilere dokunmadan") portföydeyken devir tamamlanır; (B) geçen yıl ciro edilmiş evrak yeni yılda karşılıksız dönebilir. Kullanım: python3 -I … <ağaç>
import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:140])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("server/lib/ledger-opening.mjs", [
    ("""    const posted = "EXISTS (SELECT 1 FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.source = 'cheque' AND e.source_id = c.id AND e.account_id = c.account_id AND e.kind = ?)";
    parts.cheques = sum(
      `SELECT COALESCE(SUM(CASE WHEN c.direction = 'in' THEN""", """    const posted = "EXISTS (SELECT 1 FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.source = 'cheque' AND e.source_id = c.id AND e.account_id = c.account_id AND e.kind = ?)";
    // 2.5.5: devirle gelen açılış evrakının yeni yıldaki açılışı devir olayıdır (aşağıda devirCheques); işareti (is_opening) durduğu için burada ikinci kez sayılıyordu — "carilere dokunmadan"
    // yüklenmiş evrak 31 Aralık'ta portföydeyse devrin son denetimi tutmuyor, devir tamamlanmıyordu (2.5.2'den beri). Yeni yıldaki karşılıksızı AYNEN sayılır (routes/ledger.mjs free-bounce).
    const carried = has(store, "cheque_events") && hasColumn(store, "cheque_events", "devir_run") ? "WHEN EXISTS (SELECT 1 FROM cheque_events d WHERE d.cheque_id = c.id AND d.kind = 'devir' AND d.devir_run <> '') THEN 0 " : "";
    parts.cheques = sum(
      `SELECT COALESCE(SUM(CASE ${carried}WHEN c.direction = 'in' THEN"""),
])
degis("server/routes/cheques.mjs", [
    ("""      const endorseEffects = effectsOf(history.filter(event => event.kind === "endorse").at(-1));
""", """      // 2.5.5: geçen yıl ciro edilmiş evrakın ciro olayı arşivdedir; yeni yıldaki tek olayı devir satırıdır. Ciro edilen carinin alacağı yine geri gelir (ciro her zaman cariye yazılır).
      const endorsedOn = history.filter(event => event.kind === "endorse").at(-1);
      const endorseEffects = endorsedOn || cheque.status !== "endorsed" || !history.some(event => event.kind === "devir") ? effectsOf(endorsedOn) : [{ op: "insert", table: "account_entries" }];
"""),
])
