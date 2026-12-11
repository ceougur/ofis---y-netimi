import sys
# BKT-3 mutasyonları: python3 -I mut-uygula.py <kök> <ad>. Her mutasyon tam bir yerde (sayısı 1) değişir; yoksa düşer.
kok, ad = sys.argv[1], sys.argv[2]
A = "server/routes/accounts.mjs"
C = "server/lib/account-collections.mjs"
H = "client/assets/hof-core.js"
L = "client/assets/hof-live.js"
K = "docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html"
M = {
  "m1-acilisi-katmama": [(A, "const collected = collections ? withOpening(collections.get(row.id) || emptyCollected()) : null;",
                             "const collected = collections ? (collections.get(row.id) || emptyCollected()) : null;")],
  "m2-iki-kez-katma": [(A, "const collected = collections ? withOpening(collections.get(row.id) || emptyCollected()) : null;",
                           "const collected = collections ? withOpening(withOpening(collections.get(row.id) || emptyCollected())) : null;")],
  "m3-paid-acilis-saymama": [(A, "if (collections && paid && !(collected.total > 0.005)) continue;",
                                 "if (collections && paid && !(collected.total - collected.opening > 0.005)) continue;")],
  "m4-ncari-acilis-saymama": [(A, "if (collected.total > 0.005) totals.collectedCount += 1;",
                                  "if (collected.total - collected.opening > 0.005) totals.collectedCount += 1;")],
  "m5-devir-acilisi-katma": [(C, "WHERE e.kind = 'in' AND e.devir_run = '' AND e.date >= ? AND e.date <= ? GROUP BY p.account_id, e.method, opening, evrak, instrument",
                                 "WHERE e.kind = 'in' AND e.date >= ? AND e.date <= ? GROUP BY p.account_id, e.method, opening, evrak, instrument")],
  "m6-isaret-koymama": [(H, "    if (failed) HOF.live?.loadFailed?.(path);\n", "    if (failed) void 0;\n")],
  "m7-basarida-silmeme": [(H, "    else HOF.live?.loadOk?.(path);\n", "    else void 0;\n")],
  "m8-403-isaretleme": [(H, "      if (response.status >= 500) noteLoad(method, path, true);",
                            "      if (response.status >= 500 || response.status === 403) noteLoad(method, path, true);")],
  "m9-isaretsiz-de-yukleme": [(L, "if ((everConnected && !data.resumed) || failed) HOF.emit(\"live:resync\");",
                                  "if ((everConnected && !data.resumed) || failed || everConnected) HOF.emit(\"live:resync\");")],
  "m11-tablo-isaret-koymama": [(H, "      error => error?.name !== \"AbortError\" && HOF.live?.loadFailed?.(ROWS_KEY),\n", "      () => {},\n")],
  "m12-rapor-merkezi-yeniden-denememe": [("client/assets/hof-report-center.js", "center?.host?.isConnected && (center.preview || center.failed) ? run({ quiet: true }) : null)",
                                          "center?.host?.isConnected && center.preview ? run({ quiet: true }) : null)")],
  "m10-kilavuz-cumlesi-silme": [(K, "Tahsilat, Excel'den gelen önceden ödenen tutarı da içerir; yalnız önceden ödemesi olan cari de <b>Bu Dönemde Ödeme Yapanlar</b>'da görünür. ", "")],
}
for path, old, new in M[ad]:
    p = kok + "/" + path
    s = open(p, encoding="utf-8").read()
    assert s.count(old) == 1, (ad, path, s.count(old))
    open(p, "w", encoding="utf-8").write(s.replace(old, new, 1))
print("mutasyon uygulandı:", ad)
