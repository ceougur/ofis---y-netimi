# Beş gözün küçük bulguları (24.12.2026): makbuz / kart PDF'i, + Tahsilat ipucu, kârın ikinci aktarımı, çok carili uyarı yazısı. Kullanım: python3 -I goz-turu-son.py <ağaç>
import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:160])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("server/lib/plan-report.mjs", [
    ("""      // Birleşik tur 8 (S151 = B, S158 = A): faturasız iade / Değersiz Alacak ile kapanan kısım tahsilat sayılmaz, ayrı yazılır (Toplam = Tahsil edilen + Kalan + bu tutar).
      if (Number(plan.totals.returned) > 0.005) {
        page.text(M, top, `İade / değersiz ile kapanan: ${tl(plan.totals.returned)} (tahsilat sayılmaz)`, { size: 9, color: muted });
        top += 16;
      }
""", """      for (const [label, value] of closedOtherwise(plan.totals)) {
        page.text(M, top, `${label}: ${tl(value)} (tahsilat sayılmaz)`, { size: 9, color: muted });
        top += 16;
      }
"""),
    ("""    // Birleşik tur 8 (S151 = B, S158 = A): iade / Değersiz Alacak ile kapanan kısım ayrı (tahsilat sayılmaz).
    if (Number(plan.totals.returned) > 0.005) row("İade / değersiz ile kapanan", tl(plan.totals.returned));
""", """    for (const [label, value] of closedOtherwise(plan.totals)) row(label, tl(value));
"""),
])
t = open(K + "server/lib/plan-report.mjs", encoding="utf-8").read()
ad = "export function planStatementPdf("
assert t.count(ad) == 1
t = t.replace(ad, """/**
 * Kartın para dışı kapanan tutarları, kendi adıyla: iade / Değersiz Alacak (S151 = B, S158 = A), Alacak Yaz ve alış (S-254-KART-KALAN = B, S-255-9 = A). Tahsilat sayılmaz;
 * Toplam = Tahsil edilen + Kalan + bu tutarlar.
 */
const closedOtherwise = totals => [["İade / değersiz ile kapanan", totals.returned], ["Alacak Yaz ile kapanan", totals.nettedNote], ["Alış ile kapanan", totals.nettedBuy]].filter(([, value]) => Number(value) > 0.005);
""" + ad)
open(K + "server/lib/plan-report.mjs", "w", encoding="utf-8").write(t)

degis("client/assets/hof-plans.js", [
    ("""paidOff ? ' title="Kart ödendi; girilen tutar avans (fazla tahsilat) olur, kaydederken onay sorulur"' : ""}>+ Tahsilat</button>`;""",
     """paidOff ? ` title="${(t.ownRemaining ?? 0) > 0.005 ? "Kartın kalanı tahsilat dışında kapandı; girilen tutar carinin avansı olur" : "Kart ödendi; girilen tutar avans (fazla tahsilat) olur, kaydederken onay sorulur"}"` : ""}>+ Tahsilat</button>`;"""),
])
degis("server/lib/financial-statements.mjs", [
    (""" * Kullanıcının Mahsup Fişi 590'ı borçlandırır (591'i alacaklandırır) ise geçmiş yılın payını kullanmıştır""", """ * Kullanıcının Açılış Eşleştirme'si (ya da Mahsup Fişi) 590'ı borçlandırır (591'i alacaklandırır) ise geçmiş yılın payını kullanmıştır"""),
    ("l.account IN ('590', '591') AND COALESCE(o.type, v.type) = 'manual' GROUP BY", "l.account IN ('590', '591') AND COALESCE(o.type, v.type) IN ('opening-match', 'manual') GROUP BY"),
])
degis("server/lib/integrity.mjs", [
    ("""const doubtfulRecordsHint = (problems, nameOf) => {
  const texts = [...new Set(problems.map(item => {
    const figure = item.figure || item.line;
    if (!figure) return `${item.party ? `${nameOf(item.party)}: ` : ""}${plainSample(item.sample)}`;
    const line = `${nameOf(figure.party)}: ${figure.date.split("-").reverse().join(".")} tarihli ${money(figure.minor / 100)} Değersiz Alacak satırı`;
    return figure.kind === "writeoff-balance"
      ? `${line} cariyi alacaklıya düşürüyor (bakiye ${money(figure.balanceMinor / 100)})`
      : `${line}, o gün kayıtta kalan şüpheli tutarı (${money(figure.roomMinor / 100)}) aşıyor`;
  }))];
  const what = `${texts.slice(0, 3).join("; ")}${texts.length > 3 ? ` (ve ${texts.length - 3} satır daha)` : ""}`;
  if (!problems.every""", """// Kapı, bozukluk birden çok carideyken tek carinin düzeltmesini de reddeder (sapmanın sayısı değişince yeni sapma sayılır): tek tek düzeltme yolu yazılmaz.
const MANY_PARTIES = "Birden çok caride olduğu için program tek tek düzeltmeyi kabul etmez; DestekOfis desteğine başvurun.";
const doubtfulRecordsHint = (problems, nameOf) => {
  const parties = new Map(); // cari → satır → cümle (aynı satırın iki sapması bir kez yazılır)
  for (const item of problems) {
    const figure = item.figure || item.line;
    const party = figure?.party || item.party || `?${item.sample}`;
    if (!parties.has(party)) parties.set(party, new Map());
    const rows = parties.get(party);
    const key = figure ? `${figure.date}|${figure.minor}` : plainSample(item.sample);
    if (rows.has(key)) continue;
    const line = figure && `${nameOf(figure.party)}: ${figure.date.split("-").reverse().join(".")} tarihli ${money(figure.minor / 100)} Değersiz Alacak satırı`;
    rows.set(key, !figure ? `${item.party ? `${nameOf(item.party)}: ` : ""}${plainSample(item.sample)}`
      : figure.kind === "writeoff-balance" ? `${line} cariyi alacaklıya düşürüyor (bakiye ${money(figure.balanceMinor / 100)})`
      : `${line}, o gün kayıtta kalan şüpheli tutarı (${money(figure.roomMinor / 100)}) aşıyor`);
  }
  const many = parties.size > 1;
  const texts = many ? [...parties.values()].map(rows => rows.values().next().value) : [...parties.values()].flatMap(rows => [...rows.values()]);
  const what = `${texts.slice(0, 3).join("; ")}${texts.length > 3 ? ` (ve ${texts.length - 3} ${many ? "cari" : "satır"} daha)` : ""}`;
  if (many) return `${what}. Ne yapmalı: ${MANY_PARTIES}`;
  if (!problems.every"""),
    ("""${count > 3 ? ` (ve ${count - 3} cari daha)` : ""}. Ne yapmalı: ${SPLIT_PAYMENT} Tahsilat, şüpheliye alma gününden önceki b""", """${count > 3 ? ` (ve ${count - 3} cari daha)` : ""}. Ne yapmalı: ${count > 1 ? MANY_PARTIES : `${SPLIT_PAYMENT} Tahsilat, şüpheliye alma gününden önceki b"""),
])
t = open(K + "server/lib/integrity.mjs", encoding="utf-8").read()
i = t.index("Ne yapmalı: ${count > 1 ? MANY_PARTIES : `"); j = t.index("`;\n", i)
t = t[:j] + "`}`;\n" + t[j + 3:]
open(K + "server/lib/integrity.mjs", "w", encoding="utf-8").write(t)
