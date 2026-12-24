// Rapor Merkezi'nin mali tabloları (2.5.5 tablo-m): Gelir Tablosu ve Bilanço. Tutarlar lib/financial-statements.mjs'in hesabıdır (rapor iş parçacığında); burada yalnız biçim.
// ctx: { store, today, rangeOf, rangeText, openingDay, money, dayText, canUser, financialStatements } (financialStatements bir işlevdir).
import { HttpError } from "../lib/http.mjs";
import { checkRange } from "../lib/financial-statements.mjs";

const HEADERS = ["Hesap", "Kalem", "Önceki Dönem", "Cari Dönem"];
const TYPES = ["", "", "money", "money"];

export function maliReports(ctx) {
  return [
    {
      id: "gelir-tablosu",
      group: "Mali Tablolar",
      title: "Gelir Tablosu",
      description: "Seçilen dönemin gelir ve giderleri, Tek Düzen biçiminde; yanında önceki yılın aynı dönemi.",
      params: ["range"],
      preset: "thisYear",
      presets: "fiscal",
      agir: true,
      build(query) {
        const range = ctx.rangeOf(query, "thisYear");
        try {
          checkRange(range.from, range.to);
        } catch (error) {
          throw new HttpError(error.status || 500, error.message, { code: error.code });
        }
        return { subtitle: ctx.rangeText(range), headers: HEADERS, types: TYPES, rows: [] };
      },
    },
    {
      id: "bilanco",
      group: "Mali Tablolar",
      title: "Bilanço",
      description: "Seçilen günün sonundaki varlıklar ve kaynaklar, Tek Düzen biçiminde; yanında önceki yılın 31 Aralık'ı.",
      params: ["range"],
      preset: "today",
      presets: "asOf",
      agir: true,
      build(query) {
        const { to } = ctx.rangeOf(query, "today");
        return { subtitle: `${ctx.dayText(to || ctx.today())} Tarihli`, headers: HEADERS, types: TYPES, rows: [] };
      },
    },
  ];
}
