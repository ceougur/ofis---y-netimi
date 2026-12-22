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
def arasi(p, bas, son, yeni):
    s = oku(p); i = s.index(bas); j = s.index(son, i); assert s.count(bas) == 1, bas[:80]
    yaz(p, s[:i] + yeni + s[j:])

P = "server/lib/devir/plan.mjs"
arasi(P, "// 2.5.3 P4a (B 236 / B 228 — S-BRLD-2 = A, KULLANICI 11.12.2026 19:56 UTC F-4 = A: \"şüpheli devir satırı kalemlere bölünür\"", "// 2.5.2 KTA-IADE (c) — D4a TUR 14 İş 3", """// 2.5.3 P4a (B 236 / B 228 — S-BRLD-2 = A, KULLANICI 11.12.2026 19:56 UTC F-4 = A: "şüpheli devir satırı kalemlere bölünür"; devirli yaşlandırma = devirsiz). Satırın kimliği payın
// kalemini taşır (biçim ve bütün okuyucular: doubtful-piece.mjs). Kart kalemi kendi kimliğiyle (P345d): taksitin kimliği, taksitlere bölünmemiş kalanda kartın kimliği — yeni yılın borç
// sırası payı karta VADEYLE değil bu kimlikle eşler. 2.5.4 D1 (S-MSUX-1 = A): fatura da öyle — pay yeni yılda faturanın devir kalemiyle birleşir (lib/obligation-queue.mjs withDevir).
const cardRefOf = item => {
  if (!item.planId || item.invoiceId) return "";
  const ref = item.itemId || (item.kind === "plan-rest" ? item.planId : "");
  return ref && !String(ref).includes(":") ? String(ref) : "";
};
/** Faturanın asıl kimliği (kalem anahtarının son parçası: `inv:<fatura>` ya da önceki devrin kalemi `inv:devir-<yıl>-kalem-inv:<fatura>`); fatura değilse "". */
const invoiceRefOf = item => (String(item.key || "").startsWith("inv:") ? String(item.key).split(":").at(-1) : "");
/**
 * Bir carinin borç sırasındaki şüpheli payları (item.doubtful > 0), kalem sırasıyla: [{ gun, minor, tag }]. gun: kalemin devirsiz yaşlandırmadaki günü — faturada vadesi; taksit kartında
 * taksitin vadesi; önceki devrin şüpheli parçasında ve fatura kaleminde (Vade Tarihi asıl gündür) vadesi; öbür faturasız harekette hareket günü (2.5.2 BM-KTB-R (a) kuralı AYNEN).
 */
function doubtfulShares(items) {
  const out = [];
  for (const item of items) {
    const minor = minorOf(item.doubtful);
    if (!(minor > 0)) continue;
    const piece = doubtfulPieceOf(item.lineId);
    const card = cardRefOf(item);
    const invoice = invoiceRefOf(item);
    // 2.5.3 P345b (dar kontrol dk-p345 YÜKSEK-1; S-BRLD-2 = A): taksit kartının kalemi (item.planId — taksit, kart kalanı, taksit iadesi) de kendi VADESİYLE (taksitin vadesi; devirsiz
    // Alacak Yaşlandırma taksiti vadesinden yaşlandırır) — önceden kartın KAYIT gününü (item.date) alıyor, aynı günlü paylar tek parçada birleşiyordu (devirli ≠ devirsiz).
    const kalemli = Boolean(item.invoiceId || item.planId || invoice);
    const gun = kalemli || piece ? item.vade || item.date : item.date;
    // Önceki devrin payı ekini korur; eksiz (2.5.2) satır faturasızdır (2.5.3 P345e, BAŞ MİMAR KARARI). 2.5.3'ün `k` payı yeniden `k` yazılmaz: Açık Faturalar `k` görünce "bu devir eski
    // sürümle yapıldı, Devri Yenile" der — ikinci devri bu sürüm yaptığından o yol faturaları getirmez (BİLİNEN SINIR: böyle dosyada fatura listede görünmez).
    const kept = piece && (piece.tag === "k" ? UNKNOWN_ITEM : piece.tag || "f");
    const own = card ? `t.${card}` : invoice ? `i.${invoice}` : kalemli ? UNKNOWN_ITEM : "f";
    out.push({ gun: gun || "", minor, tag: kept || own });
  }
  // Sıra: gün ↑ (eşitse borç sırasının kendi sırası — dizi sırası; ders 31).
  return out.map((share, index) => ({ share, index })).sort((a, b) => cmp(a.share.gun, b.share.gun) || a.index - b.index).map(({ share }) => share);
}
/** Bir şüpheli kaydın devir parçaları: kaydın kalanı payların sırasıyla (queue tüketilir); paylara düşmeyen artık en eski günle (asilGun) faturasız parça. */
function doubtfulPieces(kimlik, remainingMinor, queue, oldest) {
  const pieces = [];
  let rest = Math.max(0, Number(remainingMinor) || 0);
  const push = (gun, minor, tag) => {
    const last = pieces[pieces.length - 1];
    if (last && last.vade === gun && last.tag === tag) last.minor += minor;
    else pieces.push({ vade: gun, minor, tag });
  };
  while (rest > 0 && queue.length) {
    const head = queue[0];
    const take = Math.min(head.minor, rest);
    push(head.gun, take, head.tag);
    head.minor -= take;
    rest -= take;
    if (!(head.minor > 0)) queue.shift();
  }
  if (rest > 0) push(oldest, rest, "f");
  return pieces.map((piece, index) => ({ kimlik: `${kimlik}:${index + 1}${piece.tag}`, vade: piece.vade, minor: piece.minor, kalem: isItemPiece(piece) }));
}

""")
ed(P, [
  # tamamı şüpheli fatura
  ("""    const amount = minorOf(item.remaining) - minorOf(item.doubtful);
    if (!(amount > 0)) continue;
    const receivable = item.side === "receivable";
""", """    const amount = minorOf(item.remaining) - minorOf(item.doubtful);
    const receivable = item.side === "receivable";
    // 2.5.4 D1 — S-MSUX-1 = A (kullanıcı 22.12.2026, AYNEN: "önerini uygula"; süren ilke S-KD3-3 = a: devirli = devirsiz): TAMAMI şüpheliye alınmış satış faturasının kalemi de yazılır, 0,00 TL —
    // tutarı şüpheli satırda (128) kalır; kalem faturanın künyesi ve Ocak'ta ona yönelen tahsilatın / mahsubun / iadenin hedefidir. Yazılmayınca fatura yeni yılın bütün listelerinden düşüyordu.
    const allDoubtful = amount === 0 && receivable && invoiceRefOf(item) && minorOf(item.doubtful) > 0;
    if (!(amount > 0) && !allDoubtful) continue;
"""),
  ("""  // M12 (EK-1, AYNEN): "Bakiyesi 0 ve açık kalemi olmayan cariye HİÇ satır yazılmaz — iki seçenekte de." (D3 tur 2: hareketli ama K'de bakiyesi 0 olan caride iki eşit toplam satırı yazılıyordu.)
  if (balance === 0 && !open.length) return { rows: [], open, balance, openDebt: 0, openCredit: 0, net: 0 };
  if (option === "sadece-bakiye") {
""", """  // M12 (EK-1, AYNEN): "Bakiyesi 0 ve açık kalemi olmayan cariye HİÇ satır yazılmaz — iki seçenekte de." (D3 tur 2: hareketli ama K'de bakiyesi 0 olan caride iki eşit toplam satırı yazılıyordu.)
  // 0,00 TL'lik kalem (yukarıda allDoubtful) açık kalem sayılmaz: yalnız kendisi yazılır.
  const carries = balance !== 0 || open.some(row => row.amount > 0);
  if (!carries) {
    // toplam satırı yok
  } else if (option === "sadece-bakiye") {
"""),
  ("        acikKalemSayisi: out.open.length,\n", "        acikKalemSayisi: out.open.filter(row => row.amount > 0).length,\n"),
  ("""  const openLines = accounts.flatMap(row => row.satirlar.filter(line => line.tur === "acik-kalem"));
""", """  // Tutarı olan satırlar sayılır: 0,00 TL'lik fatura kalemi (2.5.4 D1 — tutarı şüpheli alacakta) açık fatura / açılış yazılan cari sayısını değiştirmez.
  const openLines = accounts.flatMap(row => row.satirlar.filter(line => line.tur === "acik-kalem" && line.tutarMinor > 0));
"""),
  ("  const withLines = accounts.filter(row => row.satirlar.length);\n", "  const withLines = accounts.filter(row => row.satirlar.some(line => line.tutarMinor > 0));\n"),
])
