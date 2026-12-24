// Büyük Defter'in hesabı (2.5.5 tablo-b doldurur; iskelet tablo-m). Tek hesabın (ana ya da alt) dönem hareketleri ve yürüyen bakiyesi, Ana Defter'in karma yevmiyesinden.
// Tutarlar kuruş tamsayı; bakiyede borç artı. Satır: { id, tarih, islem, aciklama, account, sub, party, borcMinor, alacakMinor, bakiyeMinor }.
export function accountLedgerOf({ store, ledger, hesap, cari = "", from = "", to = "" }) {
  return { hesap, cari, from, to, devredenMinor: 0, satirlar: [], donem: { borcMinor: 0, alacakMinor: 0 }, sonMinor: 0 };
}
