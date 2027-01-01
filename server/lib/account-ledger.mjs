// Büyük Defter'in hesabı (2.5.5 tablo-b): tek hesabın (ana ya da alt) dönem hareketleri ve yürüyen bakiyesi, Ana Defter'in karma yevmiyesinden (kilitli dönem donmuş defterden). İş
// parçacığında ve yerinde aynı kodla çalışır; hiçbir şey yazmaz.
// Tutarlar kuruş tamsayı; bakiyede borç artı. Satır: { id, tarih, islem, aciklama, account, sub, party, maddeParty?, borcMinor, alacakMinor, bakiyeMinor }.

/** Defter satırı bu hesabın mı: ana hesap ("102") bütün alt hesaplarını kapsar, alt hesap ("102.01") yalnız kendini. */
export const hesapEslesir = hesap => (hesap.includes(".") ? line => line.sub === hesap : line => line.account === hesap);

const ertesiGun = day => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

/** Carinin satırlarındaki kimlikler: cari ve carinin taksit kartları (carisiz yazılmış kartın satırında "plan:<kart>" durur). */
function partiesOf(store, cari) {
  const plans = store.all("SELECT id FROM plans WHERE account_id = ?", cari);
  return [cari, ...plans.map(row => `plan:${row.id}`)];
}

/** Donmuş satırlardan devreden: tek toplam sorgusu. Kapsamdan sonraki satırlar bayat olabilir (date <= kapsam şart). */
function donmusDevreden(store, { hesap, parties, from, kapsam }) {
  const row = store.get(
    `SELECT SUM(debit_minor - credit_minor) AS net FROM ledger_snapshots WHERE date <= ? AND date < ? AND ${hesap.includes(".") ? "sub" : "account"} = ?${parties ? " AND party IN (SELECT value FROM json_each(?))" : ""}`,
    kapsam, from, hesap, ...(parties ? [JSON.stringify(parties)] : []),
  );
  return Number(row?.net) || 0;
}

export function accountLedgerOf({ store, ledger, hesap, cari = "", from = "", to = "" }) {
  const parties = cari ? partiesOf(store, cari) : null;
  const partySet = parties && new Set(parties);
  const hesapta = hesapEslesir(hesap);
  const kapsam = from ? ledger.snapshots.state().coverage : "";
  let devredenMinor = kapsam ? donmusDevreden(store, { hesap, parties, from, kapsam }) : 0;
  // book({ from }) başlangıçtan önceki maddeleri garanti etmez: kapsam ile başlangıç arasındaki dilim ancak kapsamın ertesi gününden istenirse gelir (bekleyen eski kurallı koşu dahil).
  const okumaBasi = !kapsam ? "" : from <= kapsam ? from : ertesiGun(kapsam);
  const satirlar = [];
  const donem = { borcMinor: 0, alacakMinor: 0 };
  for (const entry of ledger.book({ from: okumaBasi, to })) {
    if ((to && entry.date > to) || entry.date < okumaBasi) continue;
    const once = from && entry.date < from;
    // 2.5.8 a3 (S-258-16 = A): carisi olmayan satırda (Kasa, Banka) paranın kimden geldiği ya da kime gittiği — yalnız maddede tek cari varsa. Süzgeç ve bakiye satırın kendi carisinden.
    const kisiler = once ? [] : [...new Set(entry.lines.map(line => line.party).filter(Boolean))];
    for (const line of entry.lines) {
      if (!hesapta(line) || (partySet && !partySet.has(line.party))) continue;
      if (once) {
        devredenMinor += line.debit - line.credit;
        continue;
      }
      satirlar.push({ id: entry.id, tarih: entry.date, islem: entry.source, aciklama: entry.text || "", account: line.account, sub: line.sub || "", party: line.party || "", ...(!line.party && kisiler.length === 1 ? { maddeParty: kisiler[0] } : {}), borcMinor: line.debit, alacakMinor: line.credit, bakiyeMinor: 0 });
      donem.borcMinor += line.debit;
      donem.alacakMinor += line.credit;
    }
  }
  let bakiyeMinor = devredenMinor;
  for (const satir of satirlar) satir.bakiyeMinor = bakiyeMinor += satir.borcMinor - satir.alacakMinor;
  return { hesap, cari, from, to, devredenMinor, satirlar, donem, sonMinor: bakiyeMinor };
}
