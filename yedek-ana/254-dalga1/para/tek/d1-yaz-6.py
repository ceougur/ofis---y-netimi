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

s = oku("server/lib/text-case.mjs")
yaz("server/lib/text-case.mjs", s.rstrip("\n") + """

// Yılın ayrılma ekiyle okunuşu: "2026'dan", "2027'den", "2024'ten" — ek, son okunan sözcüğe göre (altı-dan, yedi-den, dört-ten, otuz-dan, kırk-tan).
const YEAR_FROM = Object.freeze({ 0: "den", 1: "den", 2: "den", 3: "ten", 4: "ten", 5: "ten", 6: "dan", 7: "den", 8: "den", 9: "dan", 10: "dan", 20: "den", 30: "dan", 40: "tan", 50: "den", 60: "tan", 70: "ten", 80: "den", 90: "dan" });
export const fromYear = year => `${year}'${YEAR_FROM[Number(year) % 10 || Number(year) % 100]}`;
""")
ed("server/routes/report-center.mjs", [
  ('import { devirOpenInvoiceItems, withOriginalPayables } from "../lib/devir/open-items.mjs";', 'import { devirOpenInvoiceItems, unlistedDoubtful, withOriginalPayables } from "../lib/devir/open-items.mjs";'),
  ("""    // rowMarks (2.4.5 madde 6d): satır türü ("item" = fatura kalemi; ekranda girintili). Yalnız veren raporda döner.
""", """    // rowMarks (2.4.5 madde 6d): satır türü ("item" = fatura kalemi; ekranda girintili). Yalnız veren raporda döner.
    // notes (2.5.4 D1): raporun not cümleleri — ekranda ve PDF'te özet kutularının altında, Excel'de başlık satırlarının sonunda. Yalnız doluysa döner.
"""),
])
s = oku("server/routes/report-center.mjs")
import re
m = [x for x in s.split("\n") if x.startswith("import") and "text-case" in x]
print("text-case içe aktarımı:", m)
if m:
    yaz("server/routes/report-center.mjs", s.replace(m[0], re.sub(r"\{ (.*?) \}", lambda k: "{ " + ", ".join(sorted(k.group(1).split(", ") + ["fromYear"])) + " }", m[0])))
else:
    a = 'import { devirOpenInvoiceItems, unlistedDoubtful, withOriginalPayables } from "../lib/devir/open-items.mjs";\n'
    yaz("server/routes/report-center.mjs", s.replace(a, a + 'import { fromYear } from "../lib/text-case.mjs";\n'))

# ---------------------------------------------------------------- PDF ve Excel
ed("server/lib/report-files.mjs", [
  ("    summary: data.summary || [],\n    officeName: companyLabel,\n", "    summary: data.summary || [],\n    notes: data.notes || [],\n    officeName: companyLabel,\n"),
  ("{ text: `Oluşturma: ${made}${userName ? ` · Hazırlayan: ${userName}` : \"\"}` }];\n", "{ text: `Oluşturma: ${made}${userName ? ` · Hazırlayan: ${userName}` : \"\"}` }, ...(data.notes || []).map(text => ({ text }))];\n"),
])
ed("server/lib/report-pdf.mjs", [
  ("function drawTablePdf({ title, subtitle = \"\", headers, rows, types = [], summary = [], footer = null,", "function drawTablePdf({ title, subtitle = \"\", headers, rows, types = [], summary = [], notes = [], footer = null,"),
  ("""        top += Math.ceil(summary.length / perRow) * (cardHeight + gap) - gap + 10;
      }
""", """        top += Math.ceil(summary.length / perRow) * (cardHeight + gap) - gap + 10;
      }
      // 2.5.4 D1: raporun not cümleleri özet kutularının altında, tam genişlikte; kesilmez, sözcük sınırından alt satıra iner.
      const noteLines = notes.flatMap(note => doc.wrap(String(note), W, "regular", 9));
      noteLines.forEach((line, index) => page.text(M, top + 8 + index * 12, line, { size: 9, color: "#374151" }));
      if (noteLines.length) top += noteLines.length * 12 + 6;
"""),
  (" * brand: altbilgideki ad (varsayılan \"DestekOfis\"); boş metin yalnız başlığı yazar (müşteriye verilen belgeler, v2.0.6).\n",
   " * brand: altbilgideki ad (varsayılan \"DestekOfis\"); boş metin yalnız başlığı yazar (müşteriye verilen belgeler, v2.0.6).\n * notes (2.5.4 D1): ilk sayfada özet kutularının altındaki not cümleleri (string[]); verilmezse sayfa düzeni aynıdır.\n"),
])
# ---------------------------------------------------------------- ekran
ed("client/assets/hof-report-center.js", [
  ("""    const notes = preview ? (preview.summary || []).filter(noteCard) : [];
""", """    // 2.5.4 D1: raporun kendi not cümleleri (preview.notes) aynı blokta; PDF ve Excel'de de aynı cümle.
    const notes = preview ? [...(preview.summary || []).filter(noteCard).map(item => card(item, true)), ...(preview.notes || []).map(text => `<span class="is-note"><b>${esc(text)}</b></span>`)] : [];
"""),
  ("""${notes.length ? `<div class="hof-rc-summary is-kdv-notes">${notes.map(item => card(item, true)).join("")}</div>` : ""}""", """${notes.length ? `<div class="hof-rc-summary is-kdv-notes">${notes.join("")}</div>` : ""}"""),
])
