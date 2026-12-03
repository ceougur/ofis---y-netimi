// DERS 57 (kullanıcı 30.11.2026 09:42 UTC onayı) — YENİ DENETİM KOMŞUSUYLA AYNI GÖRÜNÜR: bir araç / süzgeç satırındaki bütün görünür yazı kutusu ve seçicilerin
// (input, select; onay kutusu, radyo, gizli ve dosya hariç) hesaplanmış yazı ailesi, puntosu, yüksekliği ve çerçeve kalınlığı AYNI olmalı.
// 2.5.1 Tahsilat Dönemi seçicisi ve tarih kutuları süzgeçlerden farklı yazı stili / puntoyla yayına çıktı, ekran görüntüsünde fark edilmedi (2.5.2 BKT-1).
// Kullanım: const r = await controlStyles(page, [".a .hof-acc-filters", ".a .hof-acc-period"]); r.diffs.length === 0 → uyumlu; r.text ham döküm.
//   { sameRowAs: "<seçici>" } verilirse kutulardaki denetimlerden yalnız o öğeyle EKRANDA AYNI SATIRDA duranlar (dikey ortası öğenin yüksekliği içinde) alınır.
// Karşılaştırma ilk görünür denetime (satırın ilk kutusu — çoğunlukla arama kutusu) göredir; yükseklik tam piksele yuvarlanır.
// Karşılaştırılan: DERS 57'nin dört özelliği (yazı ailesi, punto, yükseklik, çerçeve). Yazı kalınlığı yalnız dökümde (arama kutusu programın her yerinde bilerek
// kalın — simgeli, yeşil zeminli ortak arama kutusu, hof-ui.css "input[type=search]").
export const STYLE_KEYS = ["fontFamily", "fontSize", "height", "borderTopWidth"];

export async function controlStyles(page, selectors, { keys = STYLE_KEYS, sameRowAs = "" } = {}) {
  const compared = keys;
  const listed = keys.includes("fontWeight") ? keys : [...keys, "fontWeight"];
  const rows = await page.evaluate(
    ([sels, keyList, rowSel]) => {
      const shown = node => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
      };
      const label = node => {
        const data = [...node.attributes].filter(attr => attr.name.startsWith("data-")).map(attr => (attr.value ? `${attr.name}=${attr.value}` : attr.name));
        const aria = node.getAttribute("aria-label");
        return `${node.tagName.toLowerCase()}${node.type && node.tagName === "INPUT" ? `[type=${node.type}]` : ""}${data.length ? `[${data.join(" ")}]` : ""}${aria ? ` «${aria}»` : ""}`;
      };
      const ref = rowSel ? document.querySelector(rowSel)?.getBoundingClientRect() : null;
      const inRow = node => {
        if (!ref) return true;
        const r = node.getBoundingClientRect();
        const mid = (r.top + r.bottom) / 2;
        return mid >= ref.top && mid <= ref.bottom;
      };
      const out = [];
      const seen = new Set();
      for (const sel of sels)
        for (const box of document.querySelectorAll(sel))
          for (const node of box.querySelectorAll("input, select")) {
            if (seen.has(node) || ["checkbox", "radio", "hidden", "file"].includes(node.type) || !shown(node) || !inRow(node)) continue;
            seen.add(node);
            const style = getComputedStyle(node);
            const row = { who: label(node), where: sel };
            for (const key of keyList) row[key] = key === "height" ? `${Math.round(node.getBoundingClientRect().height)}px` : style[key];
            out.push(row);
          }
      return out;
    },
    [selectors, listed, sameRowAs],
  );
  const base = rows[0] || null;
  const diffs = base ? rows.filter(row => compared.some(key => row[key] !== base[key])).map(row => ({ who: row.who, differs: Object.fromEntries(compared.filter(key => row[key] !== base[key]).map(key => [key, `${row[key]} (ilk denetim ${base[key]})`])) })) : [];
  const text = rows.map(row => `${row.who}: ${listed.map(key => `${key}=${row[key]}`).join(" ")}`).join("\n");
  return { rows, base, diffs, text };
}
