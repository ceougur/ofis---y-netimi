// Başlık yazımı (v2.0.11): pencere, menü, rapor, kolon ve gösterge adlarında her sözcüğün ilk harfi büyük; bağlaçlar
// ("ve", "ile", "veya", "ya da", "de/da", "ki") küçük; parantez içi açıklama olduğu gibi; kısaltmalar (PDF, KDV) ve
// rakamla başlayan sözcükler değişmez; GİB'in "e-" önekli adları (e-Fatura, e-Arşiv) olduğu gibi kalır. Türkçe kurala göre
// büyütür (i → İ). Kullanıcının yazdığı veriye uygulanmaz.
const SMALL = new Set(["ve", "ile", "veya", "ya", "da", "de", "ki"]);

export function titleCase(text) {
  let depth = 0;
  let seenWord = false;
  return String(text ?? "")
    .split(/(\s+)/)
    .map(word => {
      if (!word || /^\s+$/.test(word)) return word;
      const inside = depth > 0 || word.startsWith("(");
      for (const ch of word) {
        if (ch === "(") depth += 1;
        else if (ch === ")") depth = Math.max(0, depth - 1);
      }
      if (inside) return word;
      const bare = word.replace(/[^\p{L}]/gu, "");
      const first = !seenWord;
      if (bare) seenWord = true;
      if (!first && SMALL.has(bare) && word === word.toLocaleLowerCase("tr-TR")) return word;
      // GİB'in resmî adları küçük "e-" ile yazılır ve öyle kalır: e-Fatura, e-Arşiv, e-Belge, e-SMM, e-İrsaliye.
      if (/^[^\p{L}]*e-[A-ZÇĞİÖŞÜ]/u.test(word)) return word;
      const at = word.search(/\p{L}/u);
      if (at < 0 || (at > 0 && /[\p{L}\p{N}]/u.test(word.slice(0, at)))) return word;
      const head = word.slice(0, at) + word[at].toLocaleUpperCase("tr-TR") + word.slice(at + 1);
      // Tireli sözcükte her parça büyük harfle başlar: "Alım-satım" → "Alım-Satım", "E-posta" → "E-Posta".
      return head.split("-").map((part, index) => (index && /^\p{L}/u.test(part) ? part[0].toLocaleUpperCase("tr-TR") + part.slice(1) : part)).join("-");
    })
    .join("");
}

// Yılın ayrılma ekiyle okunuşu: "2026'dan", "2027'den", "2024'ten" — ek, son okunan sözcüğe göre (altı-dan, yedi-den, dört-ten, otuz-dan, kırk-tan).
const YEAR_FROM = Object.freeze({ 0: "den", 1: "den", 2: "den", 3: "ten", 4: "ten", 5: "ten", 6: "dan", 7: "den", 8: "den", 9: "dan", 10: "dan", 20: "den", 30: "dan", 40: "tan", 50: "den", 60: "tan", 70: "ten", 80: "den", 90: "dan" });
export const fromYear = year => `${year}'${YEAR_FROM[Number(year) % 10 || Number(year) % 100]}`;
