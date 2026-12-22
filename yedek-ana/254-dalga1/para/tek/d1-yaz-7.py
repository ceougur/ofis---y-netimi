import io
R = "/root/destek-ortam/ana-yk/para254-d1/"
def oku(p): return io.open(R + p, encoding="utf-8", newline="").read()
def yaz(p, s): io.open(R + p, "w", encoding="utf-8", newline="").write(s)
def ed(p, ciftler):
    s = oku(p)
    for a, b in ciftler:
        assert s.count(a) == 1, (p, s.count(a), a[:120])
        s = s.replace(a, b)
    yaz(p, s)

ed("server/lib/devir/open-items.mjs", [
  ("""// 2.5.4 D1 — S-254-D1 = A (kullanıcı 22.12.2026, AYNEN: "Hepsinde öneri"): önceki sürümün yazdığı devirde şüpheli payın hangi faturaya ait olduğu dosyada yoktur (ek `k` ya da eksiz tek satır) →
// o faturalar Açık Faturalar'da görünmez; rapor bunu söyler, Devri Yenile düzeltir. Faturasız pay (`f`) sayılmaz: onun faturası yoktur.
/** Önceki sürümün devrettiği, faturası yazılmamış şüpheli alacak: [{ year, amount }] (yıl sırasıyla). accountId verilirse o carinin. Silinmiş cari sayılmaz (raporun satırları gibi). */
""", """// 2.5.4 D1 — S-254-D1 = A (kullanıcı 22.12.2026, AYNEN: "Hepsinde öneri"): önceki sürümün yazdığı devirde şüpheli payın hangi faturaya ait olduğu dosyada yoktur (ek `k` ya da eksiz tek satır) →
// o faturalar Açık Faturalar'da görünmez; rapor bunu söyler. 2.5.3'ün devrini (`k`) Devri Yenile düzeltir; 2.5.2'ninki (eksiz) yenilenemez — kaynağının şeması eski ("sema-farki" reddi) — faturalar
// o yılın arşivindedir. Faturasız pay (`f`) sayılmaz: onun faturası yoktur.
/** Önceki sürümün devrettiği, faturası yazılmamış şüpheli alacak: [{ year, amount, renewable }] (yıl sırasıyla). accountId verilirse o carinin. Silinmiş cari sayılmaz (raporun satırları gibi). */
"""),
  ("""  const minorOf = new Map();
  for (const row of rows) {
    const piece = doubtfulPieceOf(row.id);
    if (piece && (piece.tag === "" || piece.tag === "k")) minorOf.set(piece.year, (minorOf.get(piece.year) || 0) + cents(row.amount));
  }
  return [...minorOf].sort(([a], [b]) => (a < b ? -1 : 1)).map(([year, minor]) => ({ year, amount: minor / 100 }));
""", """  const years = new Map();
  for (const row of rows) {
    const piece = doubtfulPieceOf(row.id);
    if (!piece || (piece.tag !== "" && piece.tag !== "k")) continue;
    const year = years.get(piece.year) || { minor: 0, renewable: false };
    years.set(piece.year, { minor: year.minor + cents(row.amount), renewable: year.renewable || piece.tag === "k" });
  }
  return [...years].sort(([a], [b]) => (a < b ? -1 : 1)).map(([year, { minor, renewable }]) => ({ year, amount: minor / 100, renewable }));
"""),
])
ed("server/routes/report-center.mjs", [
  ("""        const notes = unlistedDoubtful(store, query.account || "").map(({ year, amount }) => `${fromYear(year)} devreden ${money(amount)} şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › Devri Yenile.`);
""", """        const notes = unlistedDoubtful(store, query.account || "").map(({ year, amount, renewable }) => `${fromYear(year)} devreden ${money(amount)} şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › ${renewable ? "Devri Yenile" : "Arşivi Aç"}.`);
"""),
])

T = "test/d1-supheli-fatura-devir-254.test.mjs"
s = oku(T)
i = s.index("const cumle"); print(s[i:s.index("\n", i)])
ed(T, [
  ("const ESKILER = [\"v2.5.2\", \"v2.5.3\"]; // şüpheli payı faturasız (2.5.2: tek satır) ya da fatura kimliği olmadan (2.5.3: `:<n>k`) yazan yayımlanmış sürümler\n",
   "// Şüpheli payı faturasız (2.5.2: tek satır) ya da fatura kimliği olmadan (2.5.3: `:<n>k`) yazan yayımlanmış sürümler. 2.5.2'nin devri yenilenemez (kaynağının şeması eski) → cümle arşivi gösterir.\nconst ESKILER = { \"v2.5.2\": { yol: \"Arşivi Aç\" }, \"v2.5.3\": { yol: \"Devri Yenile\", yenilenir: true } };\n"),
])
