/**
 * KDV mahsup taşıması — TEK hesap (2.5.3 P2). KDV Mahsup Fişi ön izlemesi / yazımı, mahsup listesinin 'Mahsuptan Sonra Değişti' durumu, KDV Özeti zinciri, devir ön denetiminin
 * 'mahsuptan sonra değişen ay' maddesi ve devir planının 191 dönem etiketi bu dosyadaki yürüyüşü kullanır (iki formül yok — B 241).
 *
 * Kurallar (kullanıcı kararları; tam metin docs/devir/2.5.3-IS-LISTESI.md D BM-253-SORU-1, BM-253-P2-OKU):
 *  - S4 = A (YIL İÇİ — DEĞİŞMEDİ): mahsuptan sonra girilen, İndirilecek KDV'yi AZALTAN kayıt aynı yılın sonraki mahsubunda düşülür (önceki etkin mahsupların farkı
 *    δ = ayın bugünkü İ'si − fişteki İ birikir; yalnız eksi birikim taşınır). Artıran fark (geç gelen alış) taşınmaz — o ay 'Mahsuptan Sonra Değişti'.
 *  - KB2-1 = A (YIL SINIRI): bir yılın düşülmemiş azalışı sonraki yılın Aralık DIŞI mahsuplarına KATILMAZ; artı birikim de yıl aşmaz.
 *  - KB2-5 = A + S-O1K-1 = A: önceki yılın (Y−1) düşülmemiş azalışını YALNIZ Y'nin Aralık mahsubu düşer, AYRI satırla (dönem etiketi = azalışın ayı).
 *  - 2.5.3 P2b — KB2-2 = A + S-K2DUS-1 = A (kullanıcı 12.12.2026 07:57 / 15:58 UTC, "hepsinde önerin"): iki yıl ve daha önceki yılların (K−2 ve öncesi) düşülmemiş azalışı da
 *    K−1'inki gibi YALNIZ sonraki bir yılın Aralık mahsubunca, AYRI satırla (dönem etiketi = azalışın ayı) düşülür; Aralık dışı mahsuplara katılmaz. Birden çok sonraki Aralık fişi
 *    varsa artığı (artı farkı olan) ilk Aralık fişi düşer; fiş yeniden yapılacaksa yalnız EN SON Aralık fişi işaretlenir (kilitli ara yılın Aralık'ına dokunulmaz — S-K2DUS-1 = A).
 *  - 2.5.3 P2b — S-P2-ESKI-B = A (kullanıcı 12.12.2026 15:43 UTC, "hepsinde önerin"): 2.5.2 ile devredilmiş yeni yıl dosyasında devrin vergi açılışındaki dönem etiketli 191 artığı
 *    (dönem açılış ayından önce — ≤ K; net alacak) yılın İLK mahsubunun taşıması sayılır (opening): yılın başında kendi yılının azalışı gibi bekler, ilk mahsup onu düşer.
 *
 * Fişte ayrı satırın tutarı saklanmaz (vat_offsets'te sütun yok; göç bu pakette yasak): Aralık fişinin düştüğü önceki yıl payı, fişin bugünkü artı farkından ESKİDEN BAŞLAYARAK
 * çıkarılır (önceki yıl artığı önce, sonra yılın kendi azalışları). Bütün sayılar tutarlıyken (devrin geçtiği her durum) kesin; aynı Aralık fişi hem önceki yılın hem kendi yılının
 * azalışını düşmüşken ikisinden biri sonradan değişirse hangi ayın artığı olduğu eskiden başlayarak okunur (rapor 'BİLİNEN SINIR').
 */
const MONTH = /^\d{4}-\d{2}$/;
const yearOf = month => Number(String(month).slice(0, 4));
const isDecember = month => String(month).slice(5, 7) === "12";
const byMonth = (a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0);

function grouped(items) {
  const map = new Map();
  for (const item of items) map.set(item.month, (map.get(item.month) || 0) + item.minor);
  return [...map].map(([period, minor]) => ({ period, minor }));
}

/**
 * Yürüyüş durumu. items: düşülmemiş azalışlar [{ origin: yıl, month, minor (< 0) }] (eskiden yeniye); credit: yılın düşülmemiş artı birikimi (≥ 0; yalnız aynı yılın azalışını karşılar).
 * Havuzlar (durumun yılına göre): kendi yılı = 'tek satır'; önceki yıllar (K−1 ve — 2.5.3 P2b, KB2-2 = A — K−2 ve öncesi) = 'önceki yıl' (yalnız Aralık, ayrı satır).
 */
function createState() {
  return { year: null, items: [], credit: 0, opened: 0 };
}
function advance(state, year) {
  if (state.year === year) return;
  if (state.year !== null && year > state.year) state.credit = 0;
  state.year = year;
}
const isPrev = (state, item) => item.origin < state.year;
function snapshot(state, month) {
  const single = state.items.filter(item => !isPrev(state, item)).reduce((sum, item) => sum + item.minor, 0) + state.credit;
  const prev = isDecember(month) ? grouped(state.items.filter(item => isPrev(state, item))) : [];
  const singleMinor = Math.min(0, single);
  const prevMinor = prev.reduce((sum, part) => sum + part.minor, 0);
  return { singleMinor, prev, prevMinor, carriedMinor: singleMinor + prevMinor };
}
/** Fişin farkını uygula. Dönüş: Aralık fişinin düştüğü önceki yıl payları [{ period, minor (> 0) }]. */
function apply(state, month, delta) {
  let rest = delta;
  const taken = [];
  const consume = (filter, collect) => {
    for (const item of state.items) {
      if (rest <= 0) break;
      if (!filter(item) || item.minor >= 0) continue;
      const take = Math.min(rest, -item.minor);
      item.minor += take;
      rest -= take;
      if (collect) collect.push({ month: item.month, minor: take });
    }
    state.items = state.items.filter(item => item.minor < 0);
  };
  if (rest > 0 && isDecember(month)) {
    const parts = [];
    consume(item => isPrev(state, item), parts);
    for (const part of grouped(parts)) taken.push(part);
  }
  if (rest > 0) {
    consume(item => !isPrev(state, item), null);
    state.credit += rest;
  } else if (rest < 0) {
    const used = Math.min(state.credit, -rest);
    state.credit -= used;
    rest += used;
    if (rest < 0) state.items.push({ origin: state.year, month, minor: rest });
  }
  return taken;
}

/**
 * Etkin mahsupların yürüyüşü. inputOf(month) → ayın bugünkü İndirilecek KDV'si (mahsup fişleri hariç; 'KDV İndirim Dönemi' ayıyla); offsets: etkin mahsuplar
 * [{ month, inMinor, … }] (sıra önemsiz). Dönüş:
 *  - steps: Map ay → { delta, before (fişten önceki taşıma: singleMinor, prev [{ period, minor }], prevMinor, carriedMinor), prevTaken [{ period, minor > 0 }],
 *           redo (fiş yeniden yapılmalı: Aralık fişinden sonra önceki yılın azalışı kaldı ya da — yıl devredilecek yıl ya da sonrasıysa (closingYear) ve sonraki yılın Aralık fişi
 *           yokken — kendi yılının azalışı kaldı; daha eski yılın artığını sonraki yılın Aralık mahsubu düşer (KB2-5 = A), o yılın Aralık fişi işaretlenmez. Devredilecek yılın
 *           (closingYear — bitmiş yıl) Aralık'ı mahsupsuz ve hareketsizse yılın SON fişi aynı kuralla işaretlenir — devir ön denetiminin yeniden yapılacak mahsubuyla aynı fiş) }
 * closingYear: devredilecek yıl (liste: bugünün yılı − 1); verilmezse her yıl. busyMonths: KDV hareketi (391 ya da 191) olan aylar — devredilecek yılın son fişinden sonra mahsupsuz
 * hareketli ay varsa azalışı o ayın mahsubu düşer, son fiş işaretlenmez (ön denetimin 'mahsup yapılmamış ay' maddesi).
 *  - at(month): ayın mahsubundan ÖNCEKİ taşıma (o aydan önceki etkin fişlerle; ön izleme ve mahsupsuz ay)
 *  - leftover(year, { until }): ay sonu ≤ until olan fişlerden sonra, 'year' yılının işinde düşülmemiş kalan azalışlar — { own, prev, old } her biri [{ month, minor < 0 }]
 */
export function vatCarryWalk(inputOf, offsets = [], { closingYear = null, busyMonths = [], opening = [] } = {}) {
  const list = offsets.filter(item => MONTH.test(String(item.month))).map(item => ({ ...item, month: String(item.month) })).sort(byMonth);
  const delta = item => (Number(inputOf(item.month)) || 0) - (Number(item.inMinor) || 0);
  const decYears = new Set(list.filter(item => isDecember(item.month)).map(item => yearOf(item.month)));
  // 2.5.3 P2b (S-K2DUS-1 = A): yılın Aralık fişinden SONRA bir Aralık fişi daha varsa önceki yılların artığını o (en son) fiş düşer — bu fiş 'yeniden yapılacak' sayılmaz.
  const laterDecember = year => [...decYears].some(other => other > year);
  // 2.5.3 P2b (S-P2-ESKI-B = A): 2.5.2 devrinin açılışındaki dönem etiketli 191 artığı — yılı gelince kendi yılının azalışı gibi bekler (yılın ilk mahsubu düşer).
  const openings = (Array.isArray(opening) ? opening : []).filter(item => Number.isInteger(item?.year) && Number(item.minor) < 0).sort((a, b) => a.year - b.year);
  const inject = (state, year) => {
    while (state.opened < openings.length && openings[state.opened].year <= year) {
      const item = openings[state.opened];
      state.items.push({ origin: item.year, month: String(item.month || ""), minor: Number(item.minor) });
      state.opened += 1;
    }
  };
  const offsetMonths = new Set(list.map(item => item.month));
  const lastOfYear = item => !list.some(other => other.month > item.month && yearOf(other.month) === yearOf(item.month));
  const busyAfter = item => busyMonths.some(month => MONTH.test(String(month)) && month > item.month && yearOf(month) === yearOf(item.month) && !offsetMonths.has(month));
  const steps = new Map();
  const run = (stop, until = null) => {
    const state = createState();
    for (const item of list) {
      if (stop && item.month >= stop) break;
      if (until && monthLastDay(item.month) > until) break;
      advance(state, yearOf(item.month));
      inject(state, state.year);
      const before = snapshot(state, item.month);
      const d = delta(item);
      const prevTaken = apply(state, item.month, d);
      if (!stop && !until) {
        // 2.5.3 P2b (KB2-2 = A, S-K2DUS-1 = A): önceki yılların (K−1 ve öncesi) artığı kaldıysa yeniden yapılacak fiş yalnız devredilecek yılın (ya da sonrasının) EN SON Aralık fişi.
        const remainPrev = isDecember(item.month) && (closingYear === null || state.year >= closingYear) && !laterDecember(state.year) && state.items.some(left => isPrev(state, left));
        const closingLast = closingYear !== null && state.year === closingYear && lastOfYear(item) && !busyAfter(item);
        const remainOwn = (isDecember(item.month) || closingLast) && (closingYear === null || state.year >= closingYear) && !decYears.has(state.year + 1) && state.items.some(left => left.origin === state.year);
        steps.set(item.month, { delta: d, before, prevTaken, redo: remainPrev || remainOwn });
      }
    }
    return state;
  };
  run(null);
  return {
    steps,
    at(month) {
      const state = run(month);
      advance(state, yearOf(month));
      inject(state, state.year);
      return snapshot(state, month);
    },
    leftover(year, { until = null } = {}) {
      const state = run(null, until);
      advance(state, year);
      inject(state, year);
      const pick = test => state.items.filter(test).map(item => ({ month: item.month, minor: item.minor }));
      return { own: pick(item => item.origin === year), prev: pick(item => item.origin === year - 1), old: pick(item => item.origin < year - 1) };
    },
  };
}

/** Ayın mahsubundan önceki taşıma (ön izleme, KDV Özeti zinciri, mahsupsuz ay): yürüyüşün at(month)'u — tek çağrılık kısa yol. */
export function vatCarryAt(inputOf, offsets, month, options = {}) {
  return vatCarryWalk(inputOf, offsets, options).at(month);
}

/**
 * 2.5.3 P2b (S-P2-ESKI-B = A): devrin vergi açılışındaki (`voucher-open:devir-vat:<devir>:<dönem>`) dönem etiketli 191'in, dönemi açılış ayından ÖNCE (≤ K) olan EKSİ (alacak) artığı —
 * 2.5.2'nin devrinde Aralık artığı açılışa böyle geçiyordu ve yılın ilk (devirden önce yapılmış) mahsubu onu taşımıştı. Dönüş: [{ year (açılışın yılı), month (artığın dönemi), minor < 0 }]
 * (tutar eksi dönem hücrelerine en yeniden başlayarak dağıtılır). KDV Mahsup Fişi (routes/tax.mjs figureTable — liste, ön izleme, yazım, KDV Özeti zinciri) ve devir ön denetimi
 * (plan-reader kdvMahsupsuzAylar → preflight kdvMahsupSonrasiAylar) AYNI işlevi okur (tek ölçü).
 * 2.5.3 P2c (Y-1; S-P2-ESKI-B = A + S-D4A8-2 = B): 2.5.2'nin taşıdığı artık = devirden önce mahsubu YAPILMIŞ ayların hücrelerinin (azalış ve onu karşılayan sonraki mahsubun artı yarısı —
 * S4 çifti, yıl aşsa da) neti. Önceki yılların MAHSUPSUZ ayının 191'i (S-D4A8-2 = B: dönem etiketiyle açılışa geçen, yeni yılda mahsup edilemeyen bilinen fark — artı hücre) artığı
 * YEMEZ. Hücreler dönem sırasıyla okunur: eksi hücre bekleyen azalıştır; artı hücre önce bekleyen azalışı karşılar (S4 çiftinin ikinci yarısı — yıl içi ya da yıl aşan); karşılayacak
 * azalış kalmayan artı kısım önceki yıllarda (dönemi açılışın yılından en az iki yıl önce) mahsupsuz ayın 191'idir — sayılmaz; devredilen yılda (açılışın yılı − 1; 2.5.2'nin devrinde
 * mahsupsuz ayı devri durdurduğundan bütün ayları mahsupludur) önceki gibi nete girer. Önceden (P2b) yılın BÜTÜN hücreleri netleşiyordu: önceki yılın mahsupsuz alışı (ör. 2025-12 +10)
 * artığı (2026-12 −60) −50'ye indiriyor, Ocak mahsubu 'Mahsuptan Sonra Değişti' görünüyor ve yeniden mahsupta 10 TL eksik taşınıyordu.
 * 2.5.3 P2d (dk-p2c Y-1c + Y-1 kalıntısı E2; S-D4A8-2 = B + S-P2-ESKI-B = A): P2c'nin SIRALI eşlemesi önceki yılın mahsupsuz ayının eksi hücresini kendinden ÖNCEKİ mahsupsuz artıyla
 * netleştirmiyordu (2.5.3'ün kendi devrinde net SIFIR önceki yıl hareketinden sahte artık; arada mahsupsuz artı ay varken 2.5.2'nin taşıdığı artık eksik). Ölçü (residueOfYear):
 *  (1) devredilen yılın (açılışın yılı − 1) artı hücresi kendinden önceki EN YAKIN eksiyle eşleşir (yıl aşan ya da yıl içi S4 çiftinin ikinci yarısı; kısmi tutarda kalan taraf sürer:
 *      artının kalanı bir önceki eksiye geçer, eksinin kalanı sonraki artıyı bekler);
 *  (2) eşlenmeyen daha eski yıl hücreleri (artı ve eksi) SIRADAN BAĞIMSIZ tek blok olarak netleşir; blok net artı ya da sıfırsa atılır (önceki yılların mahsupsuz ayı 191'de yerinde kalır);
 *  (3) artık = devredilen yılın eşlenmeyen eksileri + eşlenmeyen artıları (önceki gibi nete girer).
 * NET EKSİ kalan eski yıl bloğu (ör. önceki yılın mahsuplu ayının alışı mahsupsuz ayda eski yönde iade edilmiş) da atılır — S-P2D-1 = A (kullanıcı 13.12.2026, ders 43):
 * yeni yılın ilk mahsubunda düşülmez, 191'de yerinde kalır (devirli = devirsiz; vergisi önceki yılın beyannamesinde, program dışında düzeltilir).
 */
export function vatOpeningResidue(entries = []) {
  const prefix = "voucher-open:devir-vat:";
  const byYear = new Map();
  for (const entry of entries) {
    const id = String(entry?.id || "");
    if (!id.startsWith(prefix)) continue;
    const period = id.slice(prefix.length).split(":").at(-1);
    const month = String(entry.date || "").slice(0, 7);
    if (!MONTH.test(period) || !MONTH.test(month) || period >= month) continue;
    for (const line of entry.lines || []) {
      if (String(line.account) !== "191") continue;
      const cells = byYear.get(yearOf(month)) || new Map();
      cells.set(period, (cells.get(period) || 0) + (Number(line.debit) || 0) - (Number(line.credit) || 0));
      byYear.set(yearOf(month), cells);
    }
  }
  const out = [];
  for (const [year, cells] of [...byYear].sort((a, b) => a[0] - b[0])) {
    const sorted = [...cells].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    let rest = residueOfYear(sorted, year);
    if (rest >= 0) continue;
    const parts = [];
    for (const [month, minor] of sorted.filter(([, minor]) => minor < 0).reverse()) {
      if (rest >= 0) break;
      const take = Math.max(rest, minor);
      parts.push({ year, month, minor: take });
      rest -= take;
    }
    out.push(...parts.reverse());
  }
  return out;
}

/** P2d ölçüsü (yukarıda): açılış yılının artığı (≤ 0 artık; > 0 yok). Eşlemeden sonra kalan eski yıl hücreleri işareti ne olursa olsun sayılmaz (S-D4A8-2 = B, S-P2D-1 = A). */
function residueOfYear(sorted, year) {
  const closing = year - 1;
  const open = [];
  let kept = 0;
  for (const [period, minor] of sorted) {
    if (minor < 0) {
      open.push({ period, minor });
      continue;
    }
    if (yearOf(period) < closing) continue;
    let left = minor;
    while (left > 0 && open.length) {
      const near = open[open.length - 1];
      const take = Math.min(left, -near.minor);
      near.minor += take;
      left -= take;
      if (near.minor === 0) open.pop();
    }
    kept += left;
  }
  return open.filter(cell => yearOf(cell.period) >= closing).reduce((sum, cell) => sum + cell.minor, kept);
}

/**
 * Etkin mahsupların kullandığı devreden (before) ile ay başına kadarki bugünkü 190 (balance; eksi olabilir) — KDV Mahsup Fişi ön izlemesinin kuralı (routes/tax.mjs figureTable; devrin vergi
 * açılışı kesim gününde sayılır). Fiş kesildikten sonra 190 Devri Yenile ile (geçen yılın son mahsubu başka devredenle yeniden yapılır) ya da elle yazılmış fişle değişir.
 */
export function vatOffsetCarries(offsets, entries) {
  const moves = [];
  for (const entry of entries) {
    for (const line of entry.lines || []) {
      if (line.account === "190") moves.push([String(entry.id).startsWith("voucher-open:devir-vat:") ? dayBefore(entry.date) : entry.date, (Number(line.debit) || 0) - (Number(line.credit) || 0)]);
    }
  }
  return [...offsets].sort((a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0)).map(row => {
    const balance = moves.reduce((sum, [date, minor]) => (date < `${row.month}-01` ? sum + minor : sum), 0);
    return { month: row.month, before: Number(row.carryInMinor) || 0, balance, now: Math.max(0, balance), net: (Number(row.outMinor) || 0) - (Number(row.inMinor) || 0) };
  });
}
/**
 * 2.5.8 S-258-67 (6): devredeni değişmiş, yeniden yapılacak ilk mahsup; yoksa undefined. Mahsuplar sırayla bugünkü devredenle yeniden yürütülür (net: hesaplanan − indirilecek KDV); 190 yeniden bugünkü
 * bakiyesine gelirse farkın tamamını sonraki mahsup kullanmıştır — yeni yıla yanlış sayı geçmez. Gelmezse (sonraki ay farkın bir kısmını kullandı ya da yeniden devretti) ödenecek ve devreden KDV yanlıştır.
 */
export function vatPendingCarry(rows) {
  let first;
  let shift = 0; // yeniden yürütülen 190 − bugünkü 190
  for (const row of rows) {
    const carry = Math.max(0, row.balance + shift);
    if (carry !== row.before) first ||= row;
    shift += Math.max(0, carry - row.net) - carry - (Math.max(0, row.before - row.net) - row.before);
    if (!shift) first = undefined;
  }
  return first;
}
export function dayBefore(day) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function monthLastDay(ym) {
  return new Date(Date.UTC(Number(String(ym).slice(0, 4)), Number(String(ym).slice(5, 7)), 0)).toISOString().slice(0, 10);
}
