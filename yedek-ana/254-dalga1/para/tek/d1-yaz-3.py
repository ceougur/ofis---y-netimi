import io
R = "/root/destek-ortam/ana-yk/para254-d1/"
def oku(p): return io.open(R + p, encoding="utf-8", newline="").read()
def yaz(p, s): io.open(R + p, "w", encoding="utf-8", newline="").write(s)
def ed(p, ciftler):
    s = oku(p)
    for a, b in ciftler:
        assert s.count(a) == 1, (p, s.count(a), a[:110])
        s = s.replace(a, b)
    yaz(p, s)

ed("server/lib/devir/plan.mjs", [
  ('import { UNKNOWN_ITEM, doubtfulPieceOf, invoiceShareKey, isItemPiece } from', 'import { UNKNOWN_ITEM, doubtfulPieceOf, isItemPiece } from'),
  ('// 2.5.4 D1 — S-MSUX-1 = A (kullanıcı 22.12.2026, AYNEN: "önerini uygula"; süren ilke S-KD3-3 = a: devirli = devirsiz): TAMAMI',
   '// 2.5.4 D1 — S-MSUX-1 = A (kullanıcı 21.12.2026, AYNEN: "Önerini uygula, 2.5.4\'te düzeltilsin"; süren ilke S-KD3-3 = a: devirli = devirsiz): TAMAMI'),
  ("""  // 0,00 TL'lik kalem (yukarıda allDoubtful) açık kalem sayılmaz: yalnız kendisi yazılır.
  const carries = balance !== 0 || open.some(row => row.amount > 0);
  if (!carries) {
    // toplam satırı yok
  } else if (option === "sadece-bakiye") {
""", """  // 0,00 TL'lik kalem (yukarıda allDoubtful) açık kalem sayılmaz: toplam satırı gerektirmez, yalnız kendisi yazılır.
  const carries = balance !== 0 || open.some(row => row.amount > 0);
  if (carries && option === "sadece-bakiye") {
"""),
  ("""    if (net) rows.push(base("devir-bakiyesi", net > 0 ? "debt" : "credit", Math.abs(net), "Devir Bakiyesi", { kuyrugaGirenMinor: net }));
  } else {
""", """    if (net) rows.push(base("devir-bakiyesi", net > 0 ? "debt" : "credit", Math.abs(net), "Devir Bakiyesi", { kuyrugaGirenMinor: net }));
  } else if (carries) {
"""),
])

# ---------------------------------------------------------------- tek borç sırası
Q = "server/lib/obligation-queue.mjs"
ed(Q, [
  ('import { chooseCover, ownSaleOf as ownSaleBy, withEditCuts } from "./cover-scope.mjs";\n',
   'import { chooseCover, ownSaleOf as ownSaleBy, withEditCuts } from "./cover-scope.mjs";\nimport { invoiceShareKey } from "./devir/doubtful-piece.mjs";\n'),
  ("""//   (4) BM-T4-1 — iki tarafı da ≤K belgeye yönelen K sonrası Mahsup Et ('k-de-kapandi': iki bağ değeri devir kalemi ya da '') yeniden uygulanmaz.
""", """//   (4) BM-T4-1 — iki tarafı da ≤K belgeye yönelen K sonrası Mahsup Et ('k-de-kapandi': iki bağ değeri devir kalemi ya da '') yeniden uygulanmaz;
//   (0) 2.5.4 D1 — şüpheliye alınmış faturanın kalemi ile şüpheli payı tek yükümlülüktür (joinInvoiceShares).
"""),
  ("""// 2.5.3 P345c: devrin şüpheli açılış satırı (lib/devir/plan.mjs DOUBTFUL_PIECE_LINE — eksiz 2.5.2 satırı ya da parça) ve onun KALEM payı parçası (ek `k`; taksit / fatura kaleminin payı).
""", """// 2.5.3 P345c: devrin şüpheli açılış satırı (biçim: lib/devir/doubtful-piece.mjs — eksiz 2.5.2 satırı ya da parça).
"""),
  ("""// 2.5.3 P345d (dk-p345c YÜKSEK-1): kart kaleminin payı parçası ek `t.<kalem>` taşır (kalem: taksit kimliği; taksitlere bölünmemiş kalanda kart kimliği — lib/devir/plan.mjs DOUBTFUL_PIECE_LINE).
""", """// 2.5.3 P345d (dk-p345c YÜKSEK-1): kart kaleminin payı parçası ek `t.<kalem>` taşır (kalem: taksit kimliği; taksitlere bölünmemiş kalanda kart kimliği).
"""),
  ("""export function withDevir(input) {
  const lines = input?.lines || [];
  if (!lines.some(line => line.devirCard || line.devirOpening || String(line.id || "").startsWith("devir-"))) return input;
  const next = lines.map(line => ({ ...line }));
""", """// 2.5.4 D1 — S-MSUX-1 = A (S-KD3-3 = a: devirli = devirsiz): devir, şüpheliye alınmış faturayı iki satıra ayırır — kalem (şüpheli olmayan kalan; tamamı şüpheliyse 0,00 TL) ve şüpheli pay
// (ek `i.<fatura>`). Kuyruğa devirsizdeki gibi TEK fatura girer: pay kalemin borcuna eklenir, pay satırının borcu 0 olur; açık tutar, şüpheli pay ve bağlı tahsilat faturanın kendisinde hesaplanır.
// Kalem sıradaki yerini (gün, kayıt anı, yazım sırası; eşit vadede öncelik — devirLead) İLK PAYINDAN alır: şüpheli kuyruğu payları o sırayla tutar; kalemin kendi yeri kalsa aynı vadeli taksit
// faturanın önüne geçer, pay taksite düşer. Kalemi olmayan pay (faturası bilinmeyen) kendi başına kalır. lines: withDevir'in KOPYA satırları (yerinde değişir); defter / ekstre satırları değişmez.
const isInvoiceShare = line => cents(line.debit) > 0 && DEVIR_DOUBTFUL_LINE.test(String(line.id)) && invoiceShareKey(line.id) !== "";
function joinInvoiceShares(lines) {
  const shares = lines.filter(isInvoiceShare);
  if (!shares.length) return lines;
  const itemOf = new Map(lines.filter(line => DEVIR_INVOICE_ITEM.test(String(line.id))).map(line => [invoiceShareKey(line.id), line]));
  const firstShare = new Map();
  for (const share of shares) {
    const item = itemOf.get(invoiceShareKey(share.id));
    if (!item) continue;
    if (!firstShare.has(item)) {
      firstShare.set(item, share);
      Object.assign(item, { at: share.at, devirLead: 1 });
    }
    if (share.date < item.date) item.date = share.date;
    item.debit = roundMoney((cents(item.debit) + cents(share.debit)) / 100);
    share.debit = 0;
  }
  const itemBefore = new Map([...firstShare].map(([item, share]) => [share, item]));
  return lines.filter(line => !firstShare.has(line)).flatMap(line => (itemBefore.has(line) ? [itemBefore.get(line), line] : [line]));
}
export function withDevir(input) {
  const lines = input?.lines || [];
  if (!lines.some(line => line.devirCard || line.devirOpening || String(line.id || "").startsWith("devir-"))) return input;
  const next = joinInvoiceShares(lines.map(line => ({ ...line })));
"""),
  ("...(sign > 0 && DEVIR_DOUBTFUL_LINE.test(String(line.id)) ? { lead: 1 } : {})", "...(sign > 0 && (line.devirLead || DEVIR_DOUBTFUL_LINE.test(String(line.id))) ? { lead: 1 } : {})"),
  ("""  const input = withEditCuts(given); // S241 = A (§20.1): kuyrukla aynı girdi
  const lines = input.lines || [];
  const cut = lines.find(line => line.id === lineId);
""", """  const plain = withEditCuts(given); // S241 = A (§20.1): kuyrukla aynı girdi
  // 2.5.4 D1: şüpheli fatura payı olan devirli caride devir ön geçişi de (fatura tek kalem; bağ onun kalemine) — öbür carilerde girdi AYNEN.
  const input = (plain.lines || []).some(isInvoiceShare) ? withDevir(plain) : plain;
  const lines = input.lines || [];
  const cut = lines.find(line => line.id === lineId);
"""),
])

# ---------------------------------------------------------------- defter ve yaşlandırma
ed("server/lib/general-ledger.mjs", [
  ('import { NO_SHIFT, oldCollection, oldReturnVat } from "./ledger-rule-shift.mjs";\n', 'import { NO_SHIFT, oldCollection, oldReturnVat } from "./ledger-rule-shift.mjs";\nimport { doubtfulPieceOf } from "./devir/doubtful-piece.mjs";\n'),
  ("""      // 2.5.3 P4a (S-BRLD-2 = A): satır kalemlere bölünmüş olabilir (kimlik eki `:<sıra><k|f>` — lib/devir/plan.mjs DOUBTFUL_PIECE_LINE); kayıt kimliği ekten önceki kısım. Her parça nete girmez.
      // 2.5.3 P345d: kart kaleminin payı ek `:<sıra>t.<kalem>` (yalnız ek okunur — defter DEĞİŞMEZ).
      const doubtfulOf = /^devir-\\d{4}-supheli-([^:]+)(?::\\d+(?:[kf]|t\\.[^:]+))?$/.exec(String(row.id));
      if (doubtfulOf) {
        devirDoubtful.add(doubtfulOf[1]);
""", """      // 2.5.3 P4a (S-BRLD-2 = A): satır kalemlere bölünmüş olabilir (kimlik eki — lib/devir/doubtful-piece.mjs); her parça kendi kaydına bağlıdır ve nete girmez.
      const piece = doubtfulPieceOf(row.id);
      if (piece) {
        devirDoubtful.add(piece.record);
"""),
])
A = "server/lib/receivable-aging.mjs"
s = oku(A)
i = s.index("// 2.5.3 P4a: devrin şüpheli satırının KALEM payı parçası (lib/devir/plan.mjs DOUBTFUL_PIECE_LINE, ek `k`).")
j = s.index("/**\n * 2.5.3 P4a (B 235 — S-BRLD-1 = A): borçlu (bakiyesi artı) carilerin AÇIK alıştan iade")
s = s[:i] + """// 2.5.3 P4a: devrin şüpheli satırının KALEM payı (fatura / taksit; kimlik eki — lib/devir/doubtful-piece.mjs).
const isKalemPiece = id => isItemPiece(doubtfulPieceOf(id));
// 2.5.3 P345e (ikinci devir — S-P345D-1 = A "ikinci devir yılın kendi ekranlarını izler"): önceki devrin KALEM payının yıl içinde şüpheliden düşen (şüphesiz) kalanını sonraki devir cari
// satırı kalemi olarak yazar — `devir-<yıl>-kalem-line:<parçanın kimliği>` (lib/devir/plan.mjs accountRows; açıklaması "Devir: Borç Yaz (<gün>)"). O pay önceki yılın ekranında parçanın
// içinde KALEM payıydı; devirsizde faturanın / taksitin kalemi — 'Faturasız' sütununa GİRMEZ, kalemin VADESİYLE yaşlanır (parça gibi). Önceden faturasız hareket sayılıp açıklamadaki günle
// yaşlanıyordu (iki kez devredilmiş dosyada 2028 'Faturasız Alacak' 400 — matris M43 / M45). `f` / eksiz parçanın kalanı AYNEN faturasız.
const KALEM_REST = /^devir-\\d{4}-kalem-line:(?=devir-)/;
const isKalemPieceRest = id => KALEM_REST.test(id) && isKalemPiece(id.replace(KALEM_REST, ""));

""" + s[j:]
yaz(A, s)
ed(A, [
  ('import { buildObligations } from "./obligation-queue.mjs";\n', 'import { buildObligations } from "./obligation-queue.mjs";\nimport { doubtfulPieceOf, isItemPiece } from "./devir/doubtful-piece.mjs";\n'),
  ("""(Alacak Yaşlandırma cari kartı bakiyesini verir, şüpheli pay içinde): devrin kalemlere bölünmüş şüpheli satırının KALEM payı (kimlik eki
 * `:<sıra>k` — lib/devir/plan.mjs DOUBTFUL_PIECE_LINE) kalem olarak döner""" if False else "devrin kalemlere bölünmüş şüpheli satırının KALEM payı (kimlik eki\n * `:<sıra>k` — lib/devir/plan.mjs DOUBTFUL_PIECE_LINE) kalem olarak döner", "devrin kalemlere bölünmüş şüpheli satırının KALEM payı (kimlik eki —\n * lib/devir/doubtful-piece.mjs) kalem olarak döner"),
  ("if (names && hasDevirRows && (KALEM_PIECE.test(row.id) || KALEM_PIECE_REST.test(row.id))) {", "const rest = names && hasDevirRows && isKalemPieceRest(row.id);\n      if (names && hasDevirRows && (rest || isKalemPiece(row.id))) {"),
  ("        // Kalem payı parçasının kalanı (KALEM_PIECE_REST) parçanın vadesiyle", "        // Kalem payı parçasının kalanı (isKalemPieceRest) parçanın vadesiyle"),
  ("        const date = KALEM_PIECE_REST.test(row.id) ? row.dueDate || row.date : row.date;", "        const date = rest ? row.dueDate || row.date : row.date;"),
])
