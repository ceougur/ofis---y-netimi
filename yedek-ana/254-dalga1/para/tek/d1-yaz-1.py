import io, sys
R = "/root/destek-ortam/ana-yk/para254-d1/"
def oku(p): return io.open(R + p, encoding="utf-8", newline="").read()
def yaz(p, s): io.open(R + p, "w", encoding="utf-8", newline="").write(s)
def ed(p, ciftler):
    s = oku(p)
    for a, b in ciftler:
        assert s.count(a) == 1, (p, s.count(a), a[:110])
        s = s.replace(a, b)
    yaz(p, s)

# ---------------------------------------------------------------- 1. ortak kimlik modülü
yaz("server/lib/devir/doubtful-piece.mjs", """// Devrin ŞÜPHELİ ALACAK satırlarının kimliği — tek yer (2.5.4 D1). Yazan: plan.mjs. Okuyan: tek borç sırası, Alacak Yaşlandırma, defter, Devri Yenile, Mahsup Et, Açık Faturalar.
//
// Kimlik `devir-<yıl>-supheli-<kayıt>[:<sıra><ek>]`; ek, payın K'de hangi kalemde durduğunu söyler (S-BRLD-2 = A: satır kalemlere bölünür):
//   i.<fatura>    satış faturası (asıl belgenin kimliği; ikinci devirde de aynı kalır)      t.<kalem>  taksit kartının kalemi
//   i.bilinmiyor  bir kalemin payı, hangi kalem olduğu bilinmiyor                             f          faturasız pay
// Önceki sürümlerin yazdıkları (yeni sürüm yazmaz): `k` — 2.5.3'ün fatura payı, faturası yazılmamış; eksiz — 2.5.2'nin bölünmemiş tek satırı, faturasız okunur.
// Tutar / gün satırın kendisindedir (amount, due_date); göç yok. Bağımsız modül: hiçbir şey içe aktarmaz (döngü olmasın).
const PIECE = /^devir-(\\d{4})-supheli-([^:]+)(?::\\d+([kf]|[ti]\\.[^:]+))?$/;
const INVOICE_ITEM = /^devir-(\\d{4})-kalem-inv:(?:.+:)?([^:]+)$/;

export const UNKNOWN_ITEM = "i.bilinmiyor";

/** Şüpheli alacak satırı → { year, record, tag } (tag: yukarıdaki ek; eksizde ""); başka satır → null. */
export function doubtfulPieceOf(id) {
  const match = PIECE.exec(String(id || ""));
  return match ? { year: match[1], record: match[2], tag: match[3] || "" } : null;
}

/** Fatura / taksit kaleminin payı mı (devirsizde kalemin içinde yaşlanır, 'Faturasız' sütununa girmez)? */
export const isItemPiece = piece => Boolean(piece?.tag) && piece.tag !== "f";

/**
 * Şüpheliye alınmış fatura yeni yılda iki satırdadır: kalem (`devir-<yıl>-kalem-inv:<fatura>` — şüpheli olmayan kalan; tamamı şüpheliyse 0,00 TL) ve şüpheli pay. İkisinin ortak anahtarı
 * "<yıl>|<fatura>"; başka satırda "".
 */
export function invoiceShareKey(id) {
  const item = INVOICE_ITEM.exec(String(id || ""));
  if (item) return `${item[1]}|${item[2]}`;
  const piece = doubtfulPieceOf(id);
  return piece?.tag.startsWith("i.") && piece.tag !== UNKNOWN_ITEM ? `${piece.year}|${piece.tag.slice(2)}` : "";
}

/** Tamamı şüpheliye alınmış faturanın 0,00 TL'lik devir kalemi: bağ / mahsup hedefidir; hareket listelerinde (kart, ekstre, Tüm Cari Hareketleri) gösterilmez. */
export const isEmptyInvoiceItem = line => !line.debit && !line.credit && INVOICE_ITEM.test(String(line.id || ""));
""")

# ---------------------------------------------------------------- 2. plan.mjs
s = oku("server/lib/devir/plan.mjs")
a = s.index("export const DOUBTFUL_PIECE_LINE = ")
b = s.index("const cardRefOf = item => {")
s = s[:a] + s[b:]
yaz("server/lib/devir/plan.mjs", s)
ed("server/lib/devir/plan.mjs", [
  ('import { balanceSheet, incomeStatement } from "../financial-statements.mjs";\n',
   'import { balanceSheet, incomeStatement } from "../financial-statements.mjs";\nimport { UNKNOWN_ITEM, doubtfulPieceOf, invoiceShareKey, isItemPiece } from "./doubtful-piece.mjs";\n'),
])
