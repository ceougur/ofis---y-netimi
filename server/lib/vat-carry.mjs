/**
 * KDV mahsup taşıması — TEK hesap (2.5.3 P2). KDV Mahsup Fişi ön izlemesi / yazımı, mahsup listesinin 'Mahsuptan Sonra Değişti' durumu, KDV Özeti zinciri, devir ön denetiminin
 * 'mahsuptan sonra değişen ay' maddesi ve devir planının 191 dönem etiketi bu dosyadaki yürüyüşü kullanır (iki formül yok — B 241).
 *
 * Kurallar (kullanıcı kararları; tam metin docs/devir/2.5.3-IS-LISTESI.md D BM-253-SORU-1, BM-253-P2-OKU):
 *  - S4 = A (YIL İÇİ — DEĞİŞMEDİ): mahsuptan sonra girilen, İndirilecek KDV'yi AZALTAN kayıt aynı yılın sonraki mahsubunda düşülür (önceki etkin mahsupların farkı
 *    δ = ayın bugünkü İ'si − fişteki İ birikir; yalnız eksi birikim taşınır). Artıran fark (geç gelen alış) taşınmaz — o ay 'Mahsuptan Sonra Değişti'.
 *  - KB2-1 = A (YIL SINIRI): bir yılın düşülmemiş azalışı sonraki yılın Aralık DIŞI mahsuplarına KATILMAZ; artı birikim de yıl aşmaz.
 *  - KB2-5 = A + S-O1K-1 = A: önceki yılın (Y−1) düşülmemiş azalışını YALNIZ Y'nin Aralık mahsubu düşer, AYRI satırla (dönem etiketi = azalışın ayı).
 *  - KB2-2 (K−2 ve öncesi — KULLANICI / KB-2b YANITI BEKLİYOR, P2'de kodlanmadı): iki yıldan eski artık BUGÜNKÜ gibi bir sonraki mahsupta (tek satır) düşülür.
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
 * Havuzlar (durumun yılına göre): kendi yılı ve iki yıldan eski (KB2-2 — bugünkü gibi) = 'tek satır'; bir önceki yıl = 'önceki yıl' (yalnız Aralık, ayrı satır).
 */
function createState() {
  return { year: null, items: [], credit: 0 };
}
function advance(state, year) {
  if (state.year === year) return;
  if (state.year !== null && year > state.year) state.credit = 0;
  state.year = year;
}
const isPrev = (state, item) => item.origin === state.year - 1;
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
export function vatCarryWalk(inputOf, offsets = [], { closingYear = null, busyMonths = [] } = {}) {
  const list = offsets.filter(item => MONTH.test(String(item.month))).map(item => ({ ...item, month: String(item.month) })).sort(byMonth);
  const delta = item => (Number(inputOf(item.month)) || 0) - (Number(item.inMinor) || 0);
  const decYears = new Set(list.filter(item => isDecember(item.month)).map(item => yearOf(item.month)));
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
      const before = snapshot(state, item.month);
      const d = delta(item);
      const prevTaken = apply(state, item.month, d);
      if (!stop && !until) {
        const remainPrev = isDecember(item.month) && state.items.some(left => isPrev(state, left));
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
      return snapshot(state, month);
    },
    leftover(year, { until = null } = {}) {
      const state = run(null, until);
      advance(state, year);
      const pick = test => state.items.filter(test).map(item => ({ month: item.month, minor: item.minor }));
      return { own: pick(item => item.origin === year), prev: pick(item => item.origin === year - 1), old: pick(item => item.origin < year - 1) };
    },
  };
}

/** Ayın mahsubundan önceki taşıma (ön izleme, KDV Özeti zinciri, mahsupsuz ay): yürüyüşün at(month)'u — tek çağrılık kısa yol. */
export function vatCarryAt(inputOf, offsets, month) {
  return vatCarryWalk(inputOf, offsets).at(month);
}

export function monthLastDay(ym) {
  return new Date(Date.UTC(Number(String(ym).slice(0, 4)), Number(String(ym).slice(5, 7)), 0)).toISOString().slice(0, 10);
}
