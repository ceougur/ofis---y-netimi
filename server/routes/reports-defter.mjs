// Rapor Merkezi'nin defter raporları (2.5.5 tablo-b doldurur; iskelet tablo-m): Büyük Defter ve Yevmiye Defteri'nin hesap süzgeci / hesap hücresi.
// ctx: { store, today, rangeOf, rangeText, openingDay, money, dayText, canUser, financialStatements } (financialStatements bir işlevdir).
export function defterReports(ctx) {
  return [
    {
      id: "buyuk-defter",
      group: "Ana Defter",
      title: "Büyük Defter",
      description: "Seçilen hesabın dönem içindeki her hareketi ve yürüyen bakiyesi.",
      params: ["range", "glAccount"],
      preset: "thisYear",
      agir: true,
      build(query) {
        const range = ctx.rangeOf(query, "thisYear");
        return { subtitle: ctx.rangeText(range), headers: ["Tarih", "İşlem", "Açıklama", "Borç", "Alacak", "Bakiye"], types: ["", "", "", "money", "money", "money"], rows: [] };
      },
    },
  ];
}

/** Yevmiye Defteri'nin Hesap süzgeci: maddelerden, hesabı (ana ya da alt) taşıyanlar. Boş süzgeçte maddeler aynen. */
export function yevmiyeSuz(entries, hesap) {
  return entries;
}

/** Hesap hücresinin bağlamı (alt hesap adları vb.); rapor başına bir kez kurulur. banka: kullanıcının Banka Raporları yetkisi (yoksa banka / POS adı yazılmaz — 2.4.3 C14). */
export function hesapBaglami(store, { banka = true } = {}) {
  return {};
}

/** Yevmiye Defteri satırının Hesap hücresi. */
export function hesapHucresi(line, entry, baglam) {
  return line.sub || line.account;
}
